import { useEffect, useRef } from "react";
import { ArrowUpRight, Braces, Copy, Link2 } from "lucide-react";
import type { FileInfo, Repo } from "../../shared/types";
import { FileIcon } from "./Explorer";
function ColorLine({ text }: { text: string }) {
  const regex =
    /(\/\/.*$|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:import|from|export|default|const|let|var|function|return|if|else|class|interface|type|new|async|await|try|catch|throw|public|private|void|def|true|false|null|undefined)\b|\b\d+\b)/g;
  return text.split(regex).map((part, i) => {
    const type = /^(\/\/|#)/.test(part)
      ? "comment"
      : /^["']/.test(part)
        ? "string"
        : /^\d+$/.test(part)
          ? "number"
          : regex.test(part)
            ? "keyword"
            : "";
    regex.lastIndex = 0;
    return (
      <span className={type} key={i}>
        {part}
      </span>
    );
  });
}
export function SourceViewer({
  file,
  repo,
  range,
  onOpen,
  onNotify,
}: {
  file: FileInfo;
  repo: Repo;
  range: { start: number; end: number } | null;
  onOpen: (path: string, line?: number) => void;
  onNotify: (text: string) => void;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (range)
      lineRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [file.path, range]);
  const related = repo.links.filter(
    (l) => l.from === file.path || l.to === file.path,
  );
  return (
    <section className="source-view">
      <div className="source-tab">
        <FileIcon file={file.path} />
        <strong>{file.path}</strong>
        <span>{file.language}</span>
        <button
          className="icon-button"
          aria-label="Sao chép nội dung tệp"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(file.content);
              onNotify("Đã sao chép nội dung tệp.");
            } catch {
              onNotify(
                "Trình duyệt không cho phép sao chép. Bạn có thể chọn văn bản trực tiếp.",
              );
            }
          }}
        >
          <Copy size={14} />
        </button>
      </div>
      <div className="file-info">
        <span>
          <Braces size={13} />
          {file.lines} dòng
        </span>
        <span>{(file.bytes / 1024).toFixed(1)} KB</span>
        <span>{file.purpose}</span>
      </div>
      <div
        className="code-scroll"
        role="region"
        aria-label={`Nội dung ${file.path}`}
        tabIndex={0}
      >
        {file.content.split("\n").map((text, i) => (
          <div
            className={`code-line ${range && i + 1 >= range.start && i + 1 <= range.end ? "highlighted" : ""}`}
            key={i}
            ref={range && i + 1 === range.start ? lineRef : undefined}
          >
            <span className="line-number" aria-hidden="true">
              {i + 1}
            </span>
            <code>
              <ColorLine text={text} />
              {!text && " "}
            </code>
          </div>
        ))}
      </div>
      <div className="source-bottom">
        <section>
          <h3>
            <Braces size={13} />
            Ký hiệu phát hiện <span>{file.symbols.length}</span>
          </h3>
          {file.symbols.length ? (
            <div className="symbol-list">
              {file.symbols.map((s, i) => (
                <button key={i} onClick={() => onOpen(file.path, s.line)}>
                  <span>{s.kind}</span>
                  <strong>{s.name}</strong>
                  <small>L{s.line}</small>
                </button>
              ))}
            </div>
          ) : (
            <p>Không phát hiện ký hiệu bằng bộ quy tắc hiện tại.</p>
          )}
        </section>
        <section>
          <h3>
            <Link2 size={13} />
            Liên kết tệp <span>{related.length}</span>
          </h3>
          {related.length ? (
            related.map((l, i) => (
              <button
                className="related-file"
                key={i}
                onClick={() => onOpen(l.from === file.path ? l.to : l.from)}
              >
                <span>{l.from === file.path ? "imports" : "imported by"}</span>
                <strong>{l.from === file.path ? l.to : l.from}</strong>
                <ArrowUpRight size={12} />
              </button>
            ))
          ) : (
            <p>Chưa giải được import tương đối tới tệp khác.</p>
          )}
        </section>
      </div>
    </section>
  );
}
