import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import type {
  FileInfo,
  Link,
  Repo,
  SourceFile,
  SourceRef,
  SymbolInfo,
} from "../shared/types";
export const MAX_FILES = 300,
  MAX_TEXT = 2 * 1024 * 1024,
  MAX_FILE = 128 * 1024;
const ignored = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  ".next",
  ".nuxt",
  ".venv",
  "venv",
  "vendor",
  "Library",
  "Temp",
  "obj",
  "bin",
  "__pycache__",
]);
const extensions: Record<string, string> = {
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".py": "Python",
  ".java": "Java",
  ".cs": "C#",
  ".go": "Go",
  ".rs": "Rust",
  ".cpp": "C++",
  ".c": "C",
  ".h": "C/C++",
  ".html": "HTML",
  ".css": "CSS",
  ".scss": "CSS",
  ".vue": "Vue",
  ".svelte": "Svelte",
  ".json": "JSON",
  ".md": "Markdown",
  ".yml": "YAML",
  ".yaml": "YAML",
  ".sql": "SQL",
  ".sh": "Shell",
  ".toml": "TOML",
  ".xml": "XML",
  ".txt": "Text",
};
export function cleanPath(input: string) {
  const value = input.replaceAll("\\", "/");
  if (
    value.length > 240 ||
    value.startsWith("/") ||
    /^[A-Za-z]:/.test(value) ||
    value.split("/").some((x) => x === ".." || x === "." || !x) ||
    Array.from(value).some((c) => c.charCodeAt(0) < 32)
  )
    throw new Error("Đường dẫn không an toàn.");
  return value;
}
export function skipReason(p: string) {
  const parts = p.split("/"),
    base = parts.at(-1)!;
  if (parts.some((x) => ignored.has(x))) return "Thư mục phụ thuộc / đầu ra";
  if (/^\.env($|\.)/i.test(base) && base !== ".env.example")
    return "Tệp cấu hình bí mật";
  if (
    /\.(pem|key|p12|pfx|keystore)$/i.test(base) ||
    /^(credentials|secrets|id_rsa|id_ed25519)(\.|$)/i.test(base)
  )
    return "Tệp có thể chứa thông tin bí mật";
  if (/(^package-lock\.json$|^yarn\.lock$|^pnpm-lock\.yaml$)/.test(base))
    return "Lockfile";
  if (
    !extensions[path.posix.extname(base).toLowerCase()] &&
    !["Dockerfile", ".gitignore", ".env.example", "Makefile"].includes(base)
  )
    return "Không thuộc định dạng văn bản hỗ trợ";
  return "";
}
export function redact(text: string) {
  return text
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, "[REDACTED_API_KEY]")
    .replace(
      /\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{15,}\b/g,
      "[REDACTED_GITHUB_TOKEN]",
    )
    .replace(
      /((?:api[_-]?key|secret|password|access[_-]?token)["']?\s*[:=]\s*["'])([^"'\r\n]+)(["'])/gi,
      "$1[REDACTED]$3",
    );
}
export function normalizeFiles(input: { path: string; content: string }[]) {
  if (!Array.isArray(input) || input.length > 5000)
    throw new Error("Quá nhiều tệp (tối đa 5000 mục).");
  const cleaned = input.map((f) => ({ ...f, path: cleanPath(f.path) }));
  const first = cleaned[0]?.path.split("/")[0];
  const strip = first && cleaned.every((f) => f.path.startsWith(first + "/"));
  const files: SourceFile[] = [],
    skipped: Repo["skipped"] = [];
  let bytes = 0;
  const seen = new Set<string>();
  for (const item of cleaned) {
    const p = strip ? item.path.slice(first!.length + 1) : item.path;
    if (seen.has(p)) throw new Error("Đường dẫn tệp bị trùng.");
    seen.add(p);
    const reason = skipReason(p);
    if (reason) {
      skipped.push({ path: p, reason });
      continue;
    }
    const size = Buffer.byteLength(item.content);
    if (size > MAX_FILE) {
      skipped.push({ path: p, reason: "Vượt 128 KB/tệp" });
      continue;
    }
    if (item.content.includes("\0")) {
      skipped.push({ path: p, reason: "Nội dung nhị phân" });
      continue;
    }
    bytes += size;
    if (bytes > MAX_TEXT || files.length >= MAX_FILES)
      throw new Error(
        "Vượt giới hạn 300 tệp hoặc 2 MB văn bản. Hãy chọn repo nhỏ hơn.",
      );
    const content = redact(item.content.replace(/\r\n/g, "\n"));
    files.push({
      path: p,
      content,
      language: extensions[path.posix.extname(p).toLowerCase()] ?? "Config",
      lines: content.split("\n").length,
      bytes: Buffer.byteLength(content),
    });
  }
  if (!files.length)
    throw new Error("Không tìm thấy tệp mã nguồn hoặc tài liệu được hỗ trợ.");
  return { files: files.sort((a, b) => a.path.localeCompare(b.path)), skipped };
}
export function extractSymbols(content: string): SymbolInfo[] {
  const symbols: SymbolInfo[] = [];
  content.split("\n").forEach((line, i) => {
    const match =
      line.match(
        /\b(class|interface|enum|struct|function|def)\s+([A-Za-z_$][\w$]*)/,
      ) ??
      line.match(
        /\b(const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|function)/,
      );
    if (match && symbols.length < 100)
      symbols.push({ name: match[2], kind: match[1], line: i + 1 });
  });
  return symbols;
}
function imports(content: string) {
  return Array.from(
    content.matchAll(
      /(?:\bfrom\s*|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s*)["']([^"']+)["']/g,
    ),
    (m) => m[1],
  ).slice(0, 100);
}
function purpose(f: SourceFile) {
  const p = f.path.toLowerCase();
  if (/readme/.test(p)) return "Tài liệu giới thiệu và hướng dẫn chạy dự án";
  if (/package\.json$|pyproject\.toml$|pom\.xml$/.test(p))
    return "Khai báo dự án, phụ thuộc và lệnh chạy";
  if (/(test|spec)[./]/.test(p))
    return "Kiểm thử hành vi hoặc logic của ứng dụng";
  if (/(route|controller|api)/.test(p))
    return "Có thể chứa định tuyến hoặc xử lý yêu cầu";
  if (/(model|schema|types)/.test(p))
    return "Có thể định nghĩa cấu trúc dữ liệu";
  if (/(main|index|app)\.(tsx?|jsx?|py|java|cs)$/.test(p))
    return "Ứng viên điểm bắt đầu hoặc nơi kết nối các thành phần";
  if (/(component|view|page)/.test(p))
    return "Có thể chứa thành phần giao diện";
  return "Tệp " + f.language + " trong dự án";
}
export function analyze(
  name: string,
  input: { path: string; content: string }[],
  extraSkipped: Repo["skipped"] = [],
): Repo {
  const { files, skipped } = normalizeFiles(input);
  const enriched: FileInfo[] = files.map((f) => ({
    ...f,
    symbols: extractSymbols(f.content),
    imports: imports(f.content),
    purpose: purpose(f),
  }));
  const paths = new Set(files.map((f) => f.path));
  const links: Link[] = [];
  for (const f of enriched)
    for (const imp of f.imports) {
      if (!imp.startsWith(".")) continue;
      const base = path.posix.normalize(
        path.posix.join(path.posix.dirname(f.path), imp),
      );
      const target = [
        base,
        ...[
          ".ts",
          ".tsx",
          ".js",
          ".jsx",
          ".mjs",
          "/index.ts",
          "/index.tsx",
          "/index.js",
        ].map((ext) => base + ext),
      ].find((p) => paths.has(p));
      if (target && !links.some((l) => l.from === f.path && l.to === target))
        links.push({ from: f.path, to: target });
    }
  const dependencies: Repo["dependencies"] = [],
    scripts: Record<string, string> = {};
  for (const f of files.filter((x) => x.path.endsWith("package.json"))) {
    try {
      const pkg = JSON.parse(f.content);
      if (
        f.path === "package.json" &&
        pkg.scripts &&
        typeof pkg.scripts === "object"
      )
        for (const [k, v] of Object.entries(pkg.scripts))
          if (typeof v === "string") scripts[k] = v;
      for (const field of ["dependencies", "devDependencies"])
        if (pkg[field] && typeof pkg[field] === "object")
          for (const [k, v] of Object.entries(pkg[field]))
            if (typeof v === "string" && dependencies.length < 150)
              dependencies.push({
                name: k,
                version: v,
                dev: field === "devDependencies",
              });
    } catch {
      /* A malformed manifest is still viewable as source. */
    }
  }
  const languages = Object.values(
    files.reduce<
      Record<string, { name: string; lines: number; files: number }>
    >((acc, f) => {
      acc[f.language] ??= { name: f.language, lines: 0, files: 0 };
      acc[f.language].lines += f.lines;
      acc[f.language].files++;
      return acc;
    }, {}),
  ).sort((a, b) => b.lines - a.lines);
  const score = (f: SourceFile) =>
    /readme\.md$/i.test(f.path)
      ? 100
      : /^(src\/)?(main|index)\./.test(f.path)
        ? 90
        : /(main|index|app|server|program)\.(tsx?|jsx?|py|cs|java)$/i.test(
              f.path,
            )
          ? 80
          : f.path === "package.json"
            ? 95
            : 0;
  const entries = [...files]
    .sort((a, b) => score(b) - score(a))
    .filter((f) => score(f) > 0)
    .slice(0, 6)
    .map((f) => f.path);
  return {
    id: randomUUID(),
    name: name.trim().slice(0, 80) || "Untitled repository",
    createdAt: new Date().toISOString(),
    files: enriched,
    links,
    languages,
    dependencies,
    scripts,
    entries,
    skipped: [...skipped, ...extraSkipped].slice(0, 5000),
    totalLines: files.reduce((n, f) => n + f.lines, 0),
    fingerprint: createHash("sha256")
      .update(files.map((f) => f.path + "\0" + f.content).join("\0"))
      .digest("hex")
      .slice(0, 12),
  };
}
const stop = new Set([
  "the",
  "and",
  "what",
  "where",
  "how",
  "this",
  "that",
  "with",
  "code",
  "file",
  "trong",
  "cua",
  "nay",
  "nhung",
  "duoc",
  "nhu",
  "nao",
  "cho",
  "toi",
  "mot",
  "cac",
  "nhung",
  "source",
  "repo",
  "repository",
]);
export function tokens(text: string) {
  const clean = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
  const words = clean.match(/[a-z0-9_$]{2,}/g) ?? [];
  const synonyms: Record<string, string[]> = {
    dang: ["auth", "login"],
    nhap: ["login", "auth"],
    xac: ["auth"],
    thuc: ["auth"],
    bat: ["main", "index", "app"],
    dau: ["main", "index", "app"],
    khoi: ["main", "start"],
    chay: ["scripts", "start", "dev"],
    phu: ["dependencies"],
    thuoc: ["dependencies"],
    kiem: ["test", "spec"],
    thu: ["test", "spec"],
    du: ["model", "types", "schema"],
    lieu: ["model", "types", "schema"],
    dinh: ["route", "router"],
    tuyen: ["route", "router"],
    thanh: ["payment", "checkout"],
    toan: ["payment", "checkout"],
  };
  return [
    ...new Set(
      words
        .filter((w) => !stop.has(w))
        .flatMap((w) => [w, ...(synonyms[w] ?? [])]),
    ),
  ];
}
export function retrieve(
  repo: Repo,
  question: string,
  onlyPath?: string,
): SourceRef[] {
  const query = tokens(question).slice(0, 60);
  if (!query.length) return [];
  const chunks: SourceRef[] = [];
  let n = 0;
  for (const f of repo.files) {
    if (onlyPath && f.path !== onlyPath) continue;
    const lines = f.content.split("\n");
    for (let start = 0; start < lines.length; start += 48) {
      const end = Math.min(start + 60, lines.length),
        excerpt = lines.slice(start, end).join("\n"),
        body = tokens(
          excerpt +
            " " +
            f.symbols
              .filter((s) => s.line > start && s.line <= end)
              .map((s) => s.name)
              .join(" "),
        ),
        pathWords = tokens(f.path.replace(/([a-z])([A-Z])/g, "$1 $2"));
      let score = 0;
      for (const q of query) {
        if (pathWords.some((w) => w.includes(q))) score += 4;
        if (body.includes(q)) score += 2;
        else if (excerpt.toLowerCase().includes(q)) score += 0.8;
      }
      if (score > 0)
        chunks.push({
          id: `S${++n}`,
          path: f.path,
          start: start + 1,
          end,
          excerpt: excerpt.slice(0, 6500),
          score,
        });
      if (end === lines.length) break;
    }
  }
  return chunks
    .sort(
      (a, b) =>
        b.score - a.score || a.path.localeCompare(b.path) || a.start - b.start,
    )
    .filter(
      (s, i, all) =>
        all.findIndex(
          (x) => x.path === s.path && Math.abs(x.start - s.start) < 48,
        ) === i,
    )
    .slice(0, 6)
    .map((s, i) => ({ ...s, id: `S${i + 1}` }));
}
