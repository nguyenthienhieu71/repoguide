import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  Braces,
  Check,
  ChevronRight,
  CloudUpload,
  Database,
  FileCode2,
  FolderOpen,
  GitBranch,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  Menu,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { Health, Repo } from "../shared/types";
import { api, readSession, saveText, writeSession } from "./api";
import { Chat } from "./components/Chat";
import { Dialog } from "./components/Dialog";
import { Explorer } from "./components/Explorer";
import { DependencyMap, Overview } from "./components/Overview";
import { SourceViewer } from "./components/SourceViewer";
import "./App.css";
type Tab = "overview" | "source" | "map" | "chat";
export default function App() {
  const [health, setHealth] = useState<Health | null>(null),
    [connectionError, setConnectionError] = useState(""),
    [repo, setRepo] = useState<Repo | null>(null),
    [tab, setTab] = useState<Tab>("overview"),
    [selection, setSelection] = useState<{
      path: string;
      start: number;
      end: number;
    } | null>(null);
  const [dialog, setDialog] = useState<
      "import" | "help" | "settings" | "access" | "forget" | null
    >(null),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState(""),
    [mobileNav, setMobileNav] = useState(false),
    [seed, setSeed] = useState("");
  const mainScroll = useRef<HTMLDivElement>(null);
  const notify = useCallback((text: string) => setToast(text), []);
  const clearSeed = useCallback(() => setSeed(""), []);
  const refresh = useCallback(async () => {
    try {
      const status = await api<Health>("/api/health");
      setHealth(status);
      setConnectionError("");
      if (status.requiresAccess && !readSession("repoguide.access")) {
        setDialog("access");
        return;
      }
      const saved = readSession("repoguide.repo");
      if (saved) {
        try {
          setRepo(await api<Repo>(`/api/repos/${saved}`));
        } catch {
          writeSession("repoguide.repo", "");
          notify("Phiên repo đã hết hạn. Hãy mở repo mẫu hoặc nhập lại ZIP.");
        }
      }
    } catch {
      setConnectionError(
        "Không kết nối được backend. Hãy chạy npm run dev trong thư mục dự án.",
      );
    }
  }, [notify]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(timer);
  }, [toast]);
  function accept(next: Repo) {
    setRepo(next);
    writeSession("repoguide.repo", next.id);
    setSelection(null);
    setTab("overview");
    setDialog(null);
    setMobileNav(false);
    mainScroll.current?.scrollTo(0, 0);
  }
  async function demo() {
    if (busy) return;
    setBusy(true);
    try {
      accept(await api<Repo>("/api/demo", { method: "POST" }));
      notify("Đã mở Atlas Tasks — repo mẫu có thể khám phá ngay.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function open(path: string, start = 0, end = start) {
    setSelection({ path, start, end });
    setTab("source");
    setMobileNav(false);
  }
  function ask(q: string) {
    setSeed(q);
    setMobileNav(false);
    if (window.innerWidth < 1200) setTab("chat");
  }
  function navigate(next: Tab) {
    setTab(next);
    setMobileNav(false);
    if (next !== "source") mainScroll.current?.scrollTo(0, 0);
  }
  function exportReport() {
    if (!repo) return;
    saveText(
      "repoguide-report.md",
      `# RepoGuide — ${repo.name}\n\nPhân tích tĩnh theo quy tắc; chưa chạy mã nguồn.\n\n- Fingerprint: ${repo.fingerprint}\n- ${repo.files.length} tệp, ${repo.totalLines} dòng văn bản\n- ${repo.links.length} import nội bộ đã giải\n- ${repo.skipped.length} tệp bỏ qua\n\n## Gợi ý điểm bắt đầu\n${repo.entries.map((p) => "- " + p).join("\n")}\n\n## Ngôn ngữ\n${repo.languages.map((l) => `- ${l.name}: ${l.files} tệp / ${l.lines} dòng`).join("\n")}\n\n## Import nội bộ\n${repo.links.map((l) => `- ${l.from} → ${l.to}`).join("\n")}\n\n## Tệp bỏ qua\n${repo.skipped.map((f) => `- ${f.path}: ${f.reason}`).join("\n")}\n`,
    );
  }
  const file =
    repo?.files.find((f) => f.path === selection?.path) ?? repo?.files[0];
  return (
    <div className={`app ${repo ? "has-repo" : ""}`}>
      <a className="skip-link" href="#main">
        Bỏ qua điều hướng
      </a>
      {mobileNav && (
        <button
          className="nav-shade"
          aria-label="Đóng điều hướng"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <button className="brand" onClick={() => navigate("overview")}>
          <span>
            <Braces size={23} />
          </span>
          RepoGuide<i>AI</i>
        </button>
        <div className="workspace-label">
          <span className="status-dot" />
          DEVELOPER WORKSPACE
        </div>
        <button className="repo-switch" onClick={() => setDialog("import")}>
          <span className="repo-symbol">
            <Layers size={19} />
          </span>
          <div>
            <strong>{repo?.name ?? "Chưa mở repository"}</strong>
            <small>
              {repo ? "Phiên phân tích cục bộ" : "Chọn mã nguồn để bắt đầu"}
            </small>
          </div>
          <Plus size={14} />
        </button>
        <p className="nav-label">KHÁM PHÁ</p>
        <nav className="main-nav" aria-label="Điều hướng workspace">
          {(
            [
              {
                id: "overview",
                label: "Tổng quan",
                icon: <LayoutDashboard size={16} />,
              },
              {
                id: "source",
                label: "Mã nguồn",
                icon: <FileCode2 size={16} />,
              },
              {
                id: "map",
                label: "Bản đồ import",
                icon: <GitBranch size={16} />,
              },
              {
                id: "chat",
                label: "Hỏi mã nguồn",
                icon: <MessageSquare size={16} />,
              },
            ] as const
          ).map((n) => (
            <button
              key={n.id}
              className={tab === n.id ? "active" : ""}
              aria-current={tab === n.id ? "page" : undefined}
              disabled={!repo && n.id !== "overview"}
              onClick={() => navigate(n.id)}
            >
              {n.icon}
              {n.label}
              {n.id === "source" && repo && <span>{repo.files.length}</span>}
            </button>
          ))}
        </nav>
        {repo && (
          <>
            <div className="nav-label file-label">
              REPOSITORY FILES <span>{repo.files.length}</span>
            </div>
            <Explorer
              files={repo.files}
              selected={selection?.path ?? ""}
              onSelect={open}
            />
          </>
        )}
        {!repo && (
          <div className="sidebar-note">
            <GitBranch size={27} />
            <strong>
              Bớt lạc trong code.
              <br />
              Thêm thời gian xây dựng.
            </strong>
            <p>
              Một người bạn đồng hành
              <br />
              khi bước vào repo mới.
            </p>
          </div>
        )}
        <div className="sidebar-bottom">
          <button onClick={() => setDialog("settings")}>
            <ShieldCheck size={15} />
            Kết nối & quyền riêng tư
            <span className={`connection-dot ${health ? "connected" : ""}`} />
          </button>
          <button onClick={() => setDialog("help")}>
            <HelpCircle size={15} />
            Hướng dẫn sử dụng
          </button>
          <div className="sidebar-signature">
            <span>RG</span>
            <div>
              <strong>Read. Connect. Understand.</strong>
              <small>REPOGUIDE / V1.0</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace-shell">
        <header className="topbar">
          <div>
            <button
              className="icon-button mobile-toggle"
              aria-label="Mở điều hướng"
              onClick={() => setMobileNav(!mobileNav)}
            >
              <Menu size={20} />
            </button>
            <span className="breadcrumb-label">Workspace</span>
            <ChevronRight size={12} />
            <strong>{repo?.name ?? "Welcome"}</strong>
            {repo && <span className="session-badge">ZIP / LOCAL</span>}
          </div>
          <div className="top-actions">
            <span className="privacy-label">
              <ShieldCheck size={12} />
              Chỉ đọc mã nguồn
            </span>
            {repo && (
              <button
                className="button secondary compact"
                onClick={exportReport}
              >
                <ArrowDownToLine size={13} />
                Xuất báo cáo
              </button>
            )}
            <button
              className="button primary compact"
              onClick={() => setDialog("import")}
            >
              <Plus size={14} />
              Mở repo
            </button>
          </div>
        </header>
        {connectionError && (
          <div className="connection-error" role="alert">
            <p>{connectionError}</p>
            <button className="text-link" onClick={() => void refresh()}>
              Thử kết nối lại
            </button>
          </div>
        )}
        <div
          className={`workspace-body ${tab === "chat" ? "chat-focused" : ""}`}
        >
          <main
            id="main"
            tabIndex={-1}
            className="main-content"
            ref={mainScroll}
          >
            {!repo ? (
              <div className="landing">
                <span className="landing-badge">
                  <Sparkles size={13} /> A CLEARER WAY INTO CODE
                </span>
                <h1>
                  Repo mới.
                  <br />
                  <span>Không còn xa lạ.</span>
                </h1>
                <p>
                  Khám phá cấu trúc, theo dấu các tệp liên quan
                  <br />
                  và đặt câu hỏi ngay trên mã nguồn của bạn.
                </p>
                <div className="landing-actions">
                  <button
                    className="button primary"
                    onClick={demo}
                    disabled={busy || !health}
                  >
                    {busy ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <BookOpen size={16} />
                    )}
                    Khám phá repo mẫu
                    <ArrowRight size={15} />
                  </button>
                  <button
                    className="button secondary"
                    onClick={() => setDialog("import")}
                  >
                    <Upload size={16} />
                    Nhập ZIP của bạn
                  </button>
                </div>
                <div className="landing-terminal">
                  <div>
                    <span />
                    <span />
                    <span />
                    <small>repoguide / getting-started</small>
                  </div>
                  <pre>
                    <span>$</span> open a codebase
                    <br />
                    <span>✓</span> discover the structure
                    <br />
                    <span>✓</span> follow the evidence
                    <br />
                    <span className="terminal-cursor">▌</span> understand what
                    matters
                  </pre>
                  <div className="terminal-decor">
                    <Braces size={75} />
                  </div>
                </div>
                <div className="landing-features">
                  <div>
                    <GitBranch size={20} />
                    <h3>Kết nối cấu trúc</h3>
                    <p>Cây tệp, điểm bắt đầu và import nội bộ.</p>
                  </div>
                  <div>
                    <MessageSquare size={20} />
                    <h3>Hỏi với dẫn chứng</h3>
                    <p>Mở đúng tệp và dòng code liên quan.</p>
                  </div>
                  <div>
                    <ShieldCheck size={20} />
                    <h3>Chủ động chia sẻ</h3>
                    <p>Xem đoạn mã trước khi gửi tới AI.</p>
                  </div>
                </div>
                <p className="landing-foot">
                  React + TypeScript · Node.js · Source-grounded Q&A
                </p>
              </div>
            ) : tab === "overview" ? (
              <Overview
                repo={repo}
                onOpen={open}
                onAsk={ask}
                onMap={() => navigate("map")}
              />
            ) : tab === "map" ? (
              <DependencyMap repo={repo} onOpen={open} />
            ) : tab === "source" && file ? (
              <SourceViewer
                file={file}
                repo={repo}
                range={
                  selection?.start
                    ? { start: selection.start, end: selection.end }
                    : null
                }
                onOpen={open}
                onNotify={notify}
              />
            ) : (
              <div className="chat-focus-placeholder">
                <MessageSquare size={25} />
                <h2>Hỏi trực tiếp trên mã nguồn</h2>
                <p>
                  Mỗi kết quả đều đi kèm các đoạn nguồn có thể mở để kiểm chứng.
                </p>
              </div>
            )}
          </main>
          {repo && (
            <Chat
              key={repo.id}
              repo={repo}
              health={health}
              onOpen={open}
              seed={seed}
              onSeedUsed={clearSeed}
            />
          )}
        </div>
      </div>
      {dialog && (
        <Dialog
          title={
            dialog === "import"
              ? "Mở một repository"
              : dialog === "settings"
                ? "Kết nối & quyền riêng tư"
                : dialog === "access"
                  ? "Mở khóa workspace"
                  : dialog === "forget"
                    ? "Xóa phiên mã nguồn?"
                    : "Làm quen với RepoGuide"
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "import" ? (
            <ImportForm
              busy={busy}
              onImport={async (file, name) => {
                setBusy(true);
                try {
                  const form = new FormData();
                  form.append("archive", file);
                  form.append("name", name);
                  accept(
                    await api<Repo>("/api/import", {
                      method: "POST",
                      body: form,
                    }),
                  );
                  notify("Đã lập chỉ mục mã nguồn.");
                } finally {
                  setBusy(false);
                }
              }}
              onDemo={demo}
            />
          ) : dialog === "access" ? (
            <AccessForm
              onSave={async (token) => {
                writeSession("repoguide.access", token);
                try {
                  await api("/api/access");
                  setDialog(null);
                  await refresh();
                } catch (e) {
                  writeSession("repoguide.access", "");
                  throw e;
                }
              }}
            />
          ) : dialog === "settings" ? (
            <div className="settings-content">
              <div className="settings-status">
                <span
                  className={`connection-dot ${health ? "connected" : ""}`}
                />
                <strong>
                  {health ? "Backend đã kết nối" : "Chưa kết nối backend"}
                </strong>
                <code>Node.js / localhost</code>
              </div>
              <section>
                <h3>
                  <Sparkles size={16} />
                  Trạng thái AI
                </h3>
                <p>
                  {health?.aiConfigured
                    ? `Đã cấu hình model: ${health.model}. Mỗi lần gửi AI đều có bước xem trước dẫn chứng.`
                    : "Chưa bật AI. Tra cứu, đọc code và phân tích cấu trúc vẫn hoạt động."}
                </p>
                <p>
                  Để bật: tạo file <code>.env</code> ở thư mục gốc, điền{" "}
                  <code>OPENAI_API_KEY</code> và <code>OPENAI_MODEL</code>, rồi
                  khởi động lại backend. Đọc README để cấu hình. Không dùng biến
                  VITE_ cho API key.
                </p>
              </section>
              <section>
                <h3>
                  <Database size={16} />
                  Dữ liệu phiên
                </h3>
                <p>
                  Repo nằm trong RAM của backend, tối đa 8 phiên; hết hạn sau 30
                  phút không sử dụng hoặc khi khởi động lại. File ZIP không được
                  giải nén xuống ổ đĩa. Lịch sử hỏi đáp chỉ giữ trong tab hiện
                  tại.
                </p>
              </section>
              <section>
                <h3>
                  <ShieldCheck size={16} />
                  Bạn quyết định mã nào được chia sẻ
                </h3>
                <p>
                  Tra cứu không gọi AI. AI chỉ nhận câu hỏi và tối đa 6 đoạn
                  code sau bước xác nhận. Bộ lọc tệp bí mật và che token chỉ là
                  biện pháp hỗ trợ; hãy tự kiểm tra trước khi nhập repo hoặc gửi
                  mã.
                </p>
              </section>
              {repo && (
                <>
                  <div className="ignored-files">
                    <h3>{repo.skipped.length} tệp đã bỏ qua</h3>
                    {repo.skipped.length ? (
                      <details>
                        <summary>Xem danh sách</summary>
                        <ul>
                          {repo.skipped.slice(0, 100).map((s, i) => (
                            <li key={i}>
                              <code>{s.path}</code>
                              <span>{s.reason}</span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <p>Không có tệp bị bỏ qua trong repo này.</p>
                    )}
                  </div>
                  <button
                    className="button danger"
                    onClick={() => setDialog("forget")}
                  >
                    Xóa mã nguồn khỏi phiên backend
                  </button>
                </>
              )}
              {health?.requiresAccess && (
                <button
                  className="text-link"
                  onClick={() => {
                    writeSession("repoguide.access", "");
                    writeSession("repoguide.repo", "");
                    setRepo(null);
                    setDialog("access");
                  }}
                >
                  Khóa workspace trên trình duyệt này
                </button>
              )}
            </div>
          ) : dialog === "forget" ? (
            <div className="confirm-body">
              <p>
                Mã nguồn và chỉ mục của repo này sẽ được xóa khỏi RAM backend.
                Bạn có thể nhập lại ZIP khi cần.
              </p>
              <div className="button-row">
                <button
                  className="button secondary"
                  onClick={() => setDialog(null)}
                >
                  Hủy
                </button>
                <button
                  className="button danger"
                  disabled={busy}
                  onClick={async () => {
                    if (!repo) return;
                    setBusy(true);
                    try {
                      await api(`/api/repos/${repo.id}`, { method: "DELETE" });
                      setRepo(null);
                      writeSession("repoguide.repo", "");
                      setDialog(null);
                      notify("Đã xóa phiên mã nguồn.");
                    } catch (e) {
                      notify((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Xác nhận xóa phiên
                </button>
              </div>
            </div>
          ) : (
            <div className="help-content">
              <section>
                <span>01</span>
                <div>
                  <h3>Thử repo mẫu hoặc nhập ZIP</h3>
                  <p>
                    GitHub → Code → Download ZIP, rồi tải vào RepoGuide. Hỗ trợ
                    tối đa 5 MB ZIP, 300 tệp và 2 MB văn bản; bỏ thư mục phụ
                    thuộc, build và tệp bí mật phổ biến.
                  </p>
                </div>
              </section>
              <section>
                <span>02</span>
                <div>
                  <h3>Đọc cấu trúc trước</h3>
                  <p>
                    Khám phá lộ trình đọc, cây tệp, ký hiệu và bản đồ import.
                    Đây là phân tích theo quy tắc, không phải kết quả chạy code
                    hay phân tích AST đầy đủ.
                  </p>
                </div>
              </section>
              <section>
                <span>03</span>
                <div>
                  <h3>Tra cứu, rồi hỏi AI</h3>
                  <p>
                    Tìm bằng tên hàm, tên tệp hoặc từ khóa. Với AI đã cấu hình,
                    xem trước các đoạn mã và xác nhận gửi. Mỗi câu hỏi độc lập;
                    không tự đọc theo lịch sử hội thoại.
                  </p>
                </div>
              </section>
              <section>
                <span>04</span>
                <div>
                  <h3>Kiểm chứng dẫn nguồn</h3>
                  <p>
                    Bấm S1, S2… để mở file tại đúng khoảng dòng. Dẫn chứng hợp
                    lệ không đảm bảo lời giải thích của AI luôn đúng; đọc lại
                    nguồn trước khi kết luận.
                  </p>
                </div>
              </section>
            </div>
          )}
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          <span>{toast}</span>
          <button
            className="icon-button"
            aria-label="Đóng thông báo"
            onClick={() => setToast("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
function ImportForm({
  busy,
  onImport,
  onDemo,
}: {
  busy: boolean;
  onImport: (file: File, name: string) => Promise<void>;
  onDemo: () => void;
}) {
  const [file, setFile] = useState<File | null>(null),
    [name, setName] = useState(""),
    [error, setError] = useState("");
  function choose(f: File | undefined) {
    if (!f) return;
    setError("");
    if (!f.name.toLowerCase().endsWith(".zip") || f.size > 5 * 1024 * 1024) {
      setFile(null);
      setError("Hãy chọn ZIP tối đa 5 MB.");
      return;
    }
    setFile(f);
    setName(f.name.replace(/\.zip$/i, ""));
  }
  return (
    <form
      className="import-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!file) return;
        setError("");
        try {
          await onImport(file, name);
        } catch (err) {
          setError((err as Error).message);
        }
      }}
    >
      <p>
        Chọn bản ZIP mã nguồn trên máy. RepoGuide chỉ đọc và lập chỉ mục, không
        chạy code trong repo.
      </p>
      <label
        className="upload-zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          choose(e.dataTransfer.files[0]);
        }}
      >
        <span>
          <CloudUpload size={28} />
        </span>
        <strong>{file ? file.name : "Kéo ZIP vào đây hoặc chọn tệp"}</strong>
        <small>
          {file
            ? `${(file.size / 1024).toFixed(1)} KB · Sẵn sàng đọc`
            : "ZIP ≤ 5 MB · Mã nguồn văn bản ≤ 2 MB"}
        </small>
        <input
          type="file"
          accept=".zip,application/zip"
          aria-label="Chọn ZIP mã nguồn"
          onChange={(e) => choose(e.target.files?.[0])}
          disabled={busy}
        />
      </label>
      <label className="field">
        Tên repository
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
          placeholder="Ví dụ: my-awesome-project"
        />
      </label>
      <div className="privacy-note">
        <ShieldCheck size={17} />
        <p>
          Không tải repo có bí mật hoặc mã bạn không có quyền chia sẻ. Nhập ZIP
          chưa gửi mã tới OpenAI; bạn sẽ xác nhận riêng khi dùng AI.
        </p>
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <button
        className="button primary full"
        type="submit"
        disabled={!file || busy}
      >
        {busy ? (
          <LoaderCircle size={16} className="spin" />
        ) : (
          <FolderOpen size={16} />
        )}
        Đọc & lập chỉ mục
      </button>
      <div className="or-divider">
        <span />
        HOẶC
        <span />
      </div>
      <button
        className="button secondary full"
        type="button"
        disabled={busy}
        onClick={onDemo}
      >
        <BookOpen size={16} />
        Mở Atlas Tasks — repo mẫu
      </button>
    </form>
  );
}
function AccessForm({ onSave }: { onSave: (value: string) => Promise<void> }) {
  const [value, setValue] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="import-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSave(value);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        Nhập mã truy cập của máy chủ RepoGuide, không phải OpenAI API key. Mã
        chỉ giữ trong sessionStorage của tab này.
      </p>
      <label className="field">
        Mã truy cập
        <input
          type="password"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
        />
      </label>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        <LockKeyhole size={15} />
        {busy ? "Đang kiểm tra…" : "Mở khóa"}
      </button>
    </form>
  );
}
