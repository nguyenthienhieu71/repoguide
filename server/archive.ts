import yauzl from "yauzl";
import { cleanPath, skipReason, MAX_FILE, MAX_TEXT } from "./core";
export async function readArchive(buffer: Buffer) {
  return new Promise<{
    files: { path: string; content: string }[];
    skipped: { path: string; reason: string }[];
  }>((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, validateEntrySizes: true, strictFileNames: true },
      (error, zip) => {
        if (error || !zip) {
          reject(
            new Error(
              "Không đọc được ZIP. Hãy chọn file ZIP hợp lệ, không mã hóa.",
            ),
          );
          return;
        }
        const files: { path: string; content: string }[] = [],
          skipped: { path: string; reason: string }[] = [];
        let count = 0,
          total = 0,
          readBytes = 0,
          finished = false;
        function fail(err: Error) {
          if (finished) return;
          finished = true;
          zip.close();
          reject(err);
        }
        zip.on("error", () =>
          fail(new Error("ZIP không hợp lệ hoặc đường dẫn không an toàn.")),
        );
        zip.on("end", () => {
          if (!finished) {
            finished = true;
            resolve({ files, skipped });
          }
        });
        zip.on("entry", (entry: yauzl.Entry) => {
          if (++count > 5000) {
            fail(new Error("ZIP vượt giới hạn 5000 mục."));
            return;
          }
          if (entry.fileName.endsWith("/")) {
            zip.readEntry();
            return;
          }
          let p: string;
          try {
            p = cleanPath(entry.fileName);
          } catch {
            fail(new Error("ZIP chứa đường dẫn không an toàn."));
            return;
          }
          total += entry.uncompressedSize;
          if (total > 30 * 1024 * 1024) {
            fail(new Error("ZIP vượt 30 MB sau giải nén."));
            return;
          }
          if ((entry.generalPurposeBitFlag & 1) !== 0) {
            fail(new Error("Không hỗ trợ ZIP được mã hóa."));
            return;
          }
          const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
          if (mode === 0o120000) {
            skipped.push({ path: p, reason: "Symlink" });
            zip.readEntry();
            return;
          }
          const reason =
            skipReason(p) ||
            (entry.uncompressedSize > MAX_FILE ? "Vượt 128 KB/tệp" : "");
          if (reason) {
            skipped.push({ path: p, reason });
            zip.readEntry();
            return;
          }
          zip.openReadStream(entry, (err, stream) => {
            if (err || !stream) {
              fail(new Error("Không đọc được nội dung ZIP."));
              return;
            }
            const chunks: Buffer[] = [];
            let size = 0;
            stream.on("error", () => fail(new Error("Dữ liệu ZIP bị hỏng.")));
            stream.on("data", (chunk: Buffer) => {
              size += chunk.length;
              readBytes += chunk.length;
              if (size > MAX_FILE || readBytes > MAX_TEXT) {
                stream.destroy();
                fail(new Error("Vượt giới hạn 2 MB văn bản được đọc."));
                return;
              }
              chunks.push(chunk);
            });
            stream.on("end", () => {
              if (finished) return;
              const content = Buffer.concat(chunks).toString("utf8");
              files.push({ path: p, content });
              zip.readEntry();
            });
          });
        });
        zip.readEntry();
      },
    );
  });
}
