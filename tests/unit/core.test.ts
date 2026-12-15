import { describe, it, expect } from "vitest";
import { zipSync, strToU8 } from "fflate";
import {
  analyze,
  cleanPath,
  normalizeFiles,
  redact,
  retrieve,
} from "../../server/core";
import { demoFiles } from "../../server/demo";
import { readArchive } from "../../server/archive";
import { verifyAi } from "../../server/ai";
describe("repository indexing and retrieval", () => {
  it("indexes demo entries, scripts, languages and resolved imports", () => {
    const r = analyze("Atlas", demoFiles);
    expect(r.files).toHaveLength(10);
    expect(r.entries).toContain("server/index.ts");
    expect(r.scripts.dev).toBe("tsx server/index.ts");
    expect(r.links).toContainEqual({
      from: "server/routes/tasks.ts",
      to: "server/store.ts",
    });
    expect(r.dependencies.some((d) => d.name === "express")).toBe(true);
  });
  it("fingerprints depend on source, not generated IDs", () => {
    const a = analyze("a", demoFiles),
      b = analyze("b", demoFiles);
    expect(a.fingerprint).toBe(b.fingerprint);
    expect(a.id).not.toBe(b.id);
  });
  it("preserves line numbers and referenced excerpts", () => {
    const r = analyze("a", demoFiles),
      sources = retrieve(r, "createTask");
    expect(sources.length).toBeGreaterThan(0);
    for (const s of sources) {
      const f = r.files.find((f) => f.path === s.path)!;
      expect(s.excerpt).toBe(
        f.content
          .split("\n")
          .slice(s.start - 1, s.end)
          .join("\n"),
      );
      expect(s.start).toBeGreaterThan(0);
      expect(s.end).toBeLessThanOrEqual(f.lines);
    }
  });
  it("does not invent evidence for unrelated terms", () =>
    expect(retrieve(analyze("a", demoFiles), "zzzzunknownneedlezzzz")).toEqual(
      [],
    ));
  it("restricts search to one known file", () => {
    const hits = retrieve(analyze("a", demoFiles), "task", "server/store.ts");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((s) => s.path === "server/store.ts")).toBe(true);
  });
  it("rejects traversal and absolute paths", () => {
    for (const p of [
      "../a.ts",
      "/etc/passwd",
      "C:\\secret.ts",
      "src/../../a.ts",
      "a\u0000.ts",
    ])
      expect(() => cleanPath(p)).toThrow();
    expect(cleanPath("src\\App.tsx")).toBe("src/App.tsx");
  });
  it("strips one wrapper folder and omits dependencies and secret files", () => {
    const { files, skipped } = normalizeFiles([
      { path: "repo/src/a.ts", content: "export const a = 1" },
      { path: "repo/.env", content: "TOP_SECRET=yes" },
      { path: "repo/node_modules/x/index.js", content: "code" },
      { path: "repo/key.pem", content: "SECRET" },
    ]);
    expect(files.map((f) => f.path)).toEqual(["src/a.ts"]);
    expect(skipped).toHaveLength(3);
  });
  it("redacts common API tokens and quoted secrets", () => {
    expect(redact('const password = "very-secret"')).not.toContain(
      "very-secret",
    );
    expect(redact("sk-abcdefghijklmnopqrstuvwxyz")).not.toContain(
      "abcdefghijklmnopqrstuvwxyz",
    );
  });
  it("rejects duplicate normalized paths and unsupported-only uploads", () => {
    expect(() =>
      normalizeFiles([
        { path: "a.ts", content: "" },
        { path: "a.ts", content: "" },
      ]),
    ).toThrow(/trùng/);
    expect(() =>
      normalizeFiles([{ path: "image.png", content: "binary" }]),
    ).toThrow(/Không tìm/);
  });
  it("caps the number and total size of indexed text files", () => {
    expect(() =>
      normalizeFiles(
        Array.from({ length: 301 }, (_, i) => ({
          path: `a${i}.ts`,
          content: "a",
        })),
      ),
    ).toThrow(/300/);
    expect(() =>
      normalizeFiles(
        Array.from({ length: 20 }, (_, i) => ({
          path: `a${i}.ts`,
          content: "a".repeat(120 * 1024),
        })),
      ),
    ).toThrow(/2 MB/);
  });
  it("ignores binary and oversized files without reading them as source", () => {
    const { files, skipped } = normalizeFiles([
      { path: "ok.ts", content: "const x=1" },
      { path: "nul.ts", content: "\0" },
      { path: "large.ts", content: "a".repeat(129 * 1024) },
    ]);
    expect(files).toHaveLength(1);
    expect(skipped).toHaveLength(2);
  });
  it("reads a ZIP in memory and omits secrets", async () => {
    const bytes = zipSync({
      "repo/main.ts": strToU8("export const hi=1"),
      "repo/.env": strToU8("password=secret"),
    });
    const result = await readArchive(Buffer.from(bytes));
    expect(result.files).toHaveLength(1);
    expect(result.skipped).toHaveLength(1);
  });
  it("rejects invalid and traversal ZIP archives", async () => {
    await expect(readArchive(Buffer.from("not a zip"))).rejects.toThrow();
    await expect(
      readArchive(Buffer.from(zipSync({ "../main.ts": strToU8("bad") }))),
    ).rejects.toThrow();
  });
  it("AI citations can only refer to supplied evidence", () => {
    const sources = retrieve(analyze("a", demoFiles), "createTask");
    expect(() =>
      verifyAi(
        { answer: "A", sourceIds: ["S9999"], uncertain: false },
        sources,
        "test",
      ),
    ).toThrow(/dẫn chứng/);
    expect(() =>
      verifyAi(
        { answer: "A", sourceIds: [], uncertain: false },
        sources,
        "test",
      ),
    ).toThrow();
    expect(
      verifyAi(
        { answer: "A", sourceIds: [sources[0].id], uncertain: false },
        sources,
        "test",
      ).sources[0].path,
    ).toBe(sources[0].path);
  });
});
