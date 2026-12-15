import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  FileCode2,
  LoaderCircle,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Answer, Health, Repo, SourceRef } from "../../shared/types";
import { api, saveText } from "../api";
type Turn = { question: string; answer: Answer };
export function Chat({
  repo,
  health,
  onOpen,
  seed,
  onSeedUsed,
}: {
  repo: Repo;
  health: Health | null;
  onOpen: (p: string, start: number, end: number) => void;
  seed: string;
  onSeedUsed: () => void;
}) {
  const [question, setQuestion] = useState(""),
    [mode, setMode] = useState<"search" | "ai">("search"),
    [scope, setScope] = useState(""),
    [turns, setTurns] = useState<Turn[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<{
      question: string;
      sources: SourceRef[];
      path: string;
    } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null),
    bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!seed) return;
    const frame = requestAnimationFrame(() => {
      setQuestion(seed);
      input.current?.focus();
      onSeedUsed();
    });
    return () => cancelAnimationFrame(frame);
  }, [seed, onSeedUsed]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [turns, busy]);
  async function ask() {
    const q = question.trim();
    if (q.length < 2 || busy) return;
    setError("");
    setBusy(true);
    try {
      const found = await api<Answer>("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoId: repo.id,
          question: q,
          mode: "search",
          path: scope || undefined,
        }),
      });
      if (mode === "ai" && found.sources.length) {
        setPreview({ question: q, sources: found.sources, path: scope });
      } else {
        setTurns((t) => [...t, { question: q, answer: found }]);
        setQuestion("");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!preview) return;
    setBusy(true);
    setError("");
    try {
      const answer = await api<Answer>("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoId: repo.id,
          question: preview.question,
          mode: "ai",
          path: preview.path || undefined,
          consent: true,
        }),
      });
      setTurns((t) => [...t, { question: preview.question, answer }]);
      setPreview(null);
      setQuestion("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function exportChat() {
    saveText(
      "repoguide-questions.md",
      `# RepoGuide — ${repo.name}\n\n` +
        turns
          .map(
            (t) =>
              `## ${t.question}\n\nMode: ${t.answer.mode}\n\n${t.answer.answer}\n\n` +
              t.answer.sources
                .map((s) => `- ${s.path}:L${s.start}–L${s.end}`)
                .join("\n"),
          )
          .join("\n\n"),
    );
  }
  return (
    <aside className="chat-panel" aria-label="Trợ lý mã nguồn">
      <div className="chat-head">
        <span className="assistant-icon">
          <Sparkles size={18} />
        </span>
        <div>
          <h2>Hỏi mã nguồn</h2>
          <p>Khám phá có dẫn chứng</p>
        </div>
        <button
          className="icon-button"
          aria-label="Xuất lịch sử câu hỏi"
          disabled={!turns.length}
          onClick={exportChat}
        >
          <ArrowDownToLine size={15} />
        </button>
        <button
          className="icon-button"
          aria-label="Xóa lịch sử câu hỏi"
          disabled={!turns.length || busy}
          onClick={() => setTurns([])}
        >
          <Trash2 size={14} />
        </button>
      </div>
      <div className="chat-mode">
        <button
          aria-pressed={mode === "search"}
          className={mode === "search" ? "active" : ""}
          onClick={() => {
            setMode("search");
            setPreview(null);
          }}
          disabled={busy}
        >
          <Search size={13} />
          Tra cứu
        </button>
        <button
          aria-pressed={mode === "ai"}
          className={mode === "ai" ? "active" : ""}
          disabled={!health?.aiConfigured || busy}
          title={
            !health?.aiConfigured
              ? "Cấu hình API key và model trên backend để bật AI"
              : "Tạo lời giải thích từ các đoạn nguồn"
          }
          onClick={() => setMode("ai")}
        >
          <Sparkles size={13} />
          Hỏi AI{!health?.aiConfigured && <span>Chưa bật</span>}
        </button>
      </div>
      <div className="chat-scroll">
        {!turns.length && !preview && (
          <div className="chat-welcome">
            <div className="chat-orbit">
              <MessageSquare size={23} />
            </div>
            <span className="eyebrow">YOUR CODEBASE, EXPLAINED</span>
            <h3>
              Bắt đầu từ điều
              <br />
              bạn chưa hiểu.
            </h3>
            <p>Hỏi về điểm bắt đầu, cấu trúc dữ liệu hoặc một hàm cụ thể.</p>
            <div className="chat-prompts">
              {[
                "Dự án bắt đầu từ đâu?",
                "Tìm hàm lưu dữ liệu",
                "Các kiểm thử nằm ở đâu?",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setQuestion(q);
                    input.current?.focus();
                  }}
                >
                  {q}
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
            <div className="search-explainer">
              <BookOpen size={16} />
              <p>
                <strong>Tra cứu ≠ AI</strong>Kết quả tra cứu là các đoạn mã khớp
                từ khóa. AI chỉ tạo lời giải thích khi được cấu hình và bạn xác
                nhận gửi mã.
              </p>
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div className="conversation-turn" key={i}>
            <div className="user-question">
              <span>BẠN</span>
              <p>{t.question}</p>
            </div>
            <div className="answer-head">
              <Sparkles size={14} />
              <strong>
                {t.answer.mode === "ai" ? "RepoGuide AI" : "Tra cứu mã nguồn"}
              </strong>
              <span>{t.answer.sources.length} nguồn</span>
            </div>
            <p
              className={`answer-text ${t.answer.uncertain ? "uncertain" : ""}`}
            >
              {t.answer.answer}
            </p>
            {t.answer.model && (
              <p className="model-label">
                {t.answer.model}
                {t.answer.usage &&
                  ` · ${t.answer.usage.input + t.answer.usage.output} tokens`}
              </p>
            )}
            <div className="evidence-list">
              {t.answer.sources.map((s) => (
                <SourceCard key={s.id} source={s} onOpen={onOpen} />
              ))}
            </div>
          </div>
        ))}
        {preview && (
          <div className="ai-preview">
            <div>
              <ShieldCheck size={18} />
              <h3>Xem trước dữ liệu gửi AI</h3>
            </div>
            <p>
              Câu hỏi và {preview.sources.length} đoạn mã bên dưới (tối đa
              24.000 ký tự nội dung) sẽ được gửi tới OpenAI. Có thể phát sinh
              phí API. Chỉ tiếp tục nếu bạn có quyền chia sẻ mã nguồn này.
            </p>
            {preview.sources.map((s) => (
              <SourceCard key={s.id} source={s} onOpen={onOpen} />
            ))}
            <div className="button-row">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setPreview(null)}
              >
                Hủy
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={confirm}
              >
                {busy ? (
                  <LoaderCircle size={14} className="spin" />
                ) : (
                  <Check size={14} />
                )}
                Gửi cho AI
              </button>
            </div>
          </div>
        )}
        {busy && (
          <div className="chat-loading" role="status">
            <LoaderCircle size={15} className="spin" />
            {preview ? "AI đang đọc dẫn chứng…" : "Đang tìm trong mã nguồn…"}
          </div>
        )}
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div ref={bottom} />
      </div>
      <form
        className="chat-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        <label className="scope-select">
          <FileCode2 size={12} />
          <span className="sr-only">Phạm vi tìm kiếm</span>
          <select
            aria-label="Phạm vi tìm kiếm"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            disabled={busy || !!preview}
          >
            <option value="">Toàn bộ repo</option>
            {repo.files.map((f) => (
              <option key={f.path} value={f.path}>
                {f.path}
              </option>
            ))}
          </select>
          <ChevronDown size={11} />
        </label>
        <div className="composer-box">
          <textarea
            ref={input}
            aria-label="Câu hỏi về mã nguồn"
            placeholder="Ví dụ: hàm createTask làm gì?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            maxLength={1000}
            disabled={busy || !!preview}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void ask();
              }
            }}
          />
          <div>
            <span>
              {mode === "ai"
                ? "Có bước xác nhận trước khi gửi"
                : "Tra cứu cục bộ · Không gọi AI"}
            </span>
            <button
              className="send-button"
              type="submit"
              aria-label="Gửi câu hỏi"
              disabled={busy || !!preview || question.trim().length < 2}
            >
              {busy ? (
                <LoaderCircle size={15} className="spin" />
              ) : (
                <Send size={15} />
              )}
            </button>
          </div>
        </div>
        <p className="composer-note">
          Mỗi câu hỏi độc lập · Ctrl + Enter để gửi
        </p>
      </form>
    </aside>
  );
}
function SourceCard({
  source: s,
  onOpen,
}: {
  source: SourceRef;
  onOpen: (p: string, start: number, end: number) => void;
}) {
  return (
    <div className="source-card">
      <button
        className="source-link"
        onClick={() => onOpen(s.path, s.start, s.end)}
      >
        <span className="source-id">{s.id}</span>
        <strong>{s.path}</strong>
        <span>
          L{s.start}–{s.end}
        </span>
        <ArrowUpRight size={12} />
      </button>
      <details>
        <summary>
          Xem đoạn mã <ChevronDown size={11} />
        </summary>
        <pre>{s.excerpt}</pre>
      </details>
    </div>
  );
}
