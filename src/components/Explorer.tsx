import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  Search,
  X,
} from "lucide-react";
import type { FileInfo } from "../../shared/types";
type Node = { name: string; path: string; children?: Node[]; file?: FileInfo };
function tree(files: FileInfo[]) {
  const root: Node = { name: "", path: "", children: [] };
  for (const file of files) {
    let current = root;
    const parts = file.path.split("/");
    parts.forEach((name, i) => {
      let next = current.children!.find((n) => n.name === name);
      if (!next) {
        next = {
          name,
          path: parts.slice(0, i + 1).join("/"),
          ...(i === parts.length - 1 ? { file } : { children: [] }),
        };
        current.children!.push(next);
      }
      current = next;
    });
  }
  const sort = (nodes: Node[]): Node[] =>
    nodes
      .sort(
        (a, b) =>
          Number(!!b.children) - Number(!!a.children) ||
          a.name.localeCompare(b.name),
      )
      .map((n) => ({
        ...n,
        children: n.children ? sort(n.children) : undefined,
      }));
  return sort(root.children!);
}
export function FileIcon({ file, size = 14 }: { file: string; size?: number }) {
  return file.endsWith(".json") ? (
    <FileJson size={size} className="json-icon" />
  ) : /\.(md|txt)$/.test(file) ? (
    <FileText size={size} className="doc-icon" />
  ) : (
    <FileCode2 size={size} className="code-icon" />
  );
}
export function Explorer({
  files,
  selected,
  onSelect,
}: {
  files: FileInfo[];
  selected: string;
  onSelect: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = files.filter((f) =>
    f.path.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="explorer">
      <label className="file-search">
        <Search size={13} />
        <input
          aria-label="Tìm tệp"
          placeholder="Tìm tệp…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            className="icon-button"
            aria-label="Xóa tìm tệp"
            onClick={() => setQuery("")}
          >
            <X size={12} />
          </button>
        )}
      </label>
      <div className="file-tree" aria-label="Cây mã nguồn">
        {query
          ? filtered.map((f) => (
              <button
                key={f.path}
                className={`tree-file search-result ${selected === f.path ? "selected" : ""}`}
                onClick={() => onSelect(f.path)}
                title={f.path}
              >
                <FileIcon file={f.path} />
                <span>{f.path}</span>
              </button>
            ))
          : tree(files).map((node) => (
              <Branch
                key={node.path}
                node={node}
                depth={0}
                selected={selected}
                onSelect={onSelect}
              />
            ))}
        {!filtered.length && <p className="tree-empty">Không tìm thấy tệp.</p>}
      </div>
      <div className="explorer-footer">
        <span className="status-dot" />
        {files.length} tệp đã lập chỉ mục
      </div>
    </div>
  );
}
function Branch({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: Node;
  depth: number;
  selected: string;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const pad = 9 + Math.min(depth, 7) * 11;
  if (node.children)
    return (
      <div>
        <button
          className="tree-folder"
          style={{ paddingLeft: pad }}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <Folder size={14} />
          <span>{node.name}</span>
        </button>
        {open &&
          node.children.map((n) => (
            <Branch
              key={n.path}
              node={n}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
      </div>
    );
  return (
    <button
      className={`tree-file ${selected === node.path ? "selected" : ""}`}
      style={{ paddingLeft: pad + 15 }}
      title={node.path}
      onClick={() => onSelect(node.path)}
      aria-label={`Mở tệp ${node.path}`}
    >
      <FileIcon file={node.path} />
      <span>{node.name}</span>
    </button>
  );
}
