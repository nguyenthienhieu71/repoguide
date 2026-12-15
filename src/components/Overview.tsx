import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  Check,
  Code2,
  FileCode2,
  GitBranch,
  Package,
  Route,
  Terminal,
} from "lucide-react";
import type { Repo } from "../../shared/types";
import { FileIcon } from "./Explorer";
export function Overview({
  repo,
  onOpen,
  onAsk,
  onMap,
}: {
  repo: Repo;
  onOpen: (path: string) => void;
  onAsk: (q: string) => void;
  onMap: () => void;
}) {
  const colors = [
    "#74d7bd",
    "#9ca6ec",
    "#e3ba7b",
    "#d794b6",
    "#8bb9d9",
    "#b2c77d",
  ];
  return (
    <div className="overview-content">
      <section className="repo-hero">
        <div>
          <span className="eyebrow">
            <span className="status-dot" /> REPOSITORY INTELLIGENCE
          </span>
          <h1>
            Hiểu code.
            <br />
            <span>Tự tin bắt đầu.</span>
          </h1>
          <p>
            Đi từ bức tranh tổng thể đến từng dòng mã.
            <br />
            Mọi khám phá đều có nguồn để bạn kiểm chứng.
          </p>
          <button
            className="button primary"
            onClick={() => onOpen(repo.entries[0] ?? repo.files[0].path)}
          >
            Khám phá điểm bắt đầu <ArrowRight size={15} />
          </button>
        </div>
        <div className="hero-diagram" aria-hidden="true">
          <div className="diagram-halo" />
          <div className="diagram-center">
            <Braces size={38} />
          </div>
          <div className="diagram-node n1">
            <FileCode2 size={16} />
            <span>entry point</span>
          </div>
          <div className="diagram-node n2">
            <GitBranch size={16} />
            <span>modules</span>
          </div>
          <div className="diagram-node n3">
            <BookOpen size={16} />
            <span>context</span>
          </div>
          <div className="diagram-caption">READ. CONNECT. UNDERSTAND.</div>
        </div>
      </section>
      <div className="metrics">
        <Metric
          icon={<FileCode2 size={17} />}
          value={String(repo.files.length)}
          label="Tệp đã đọc"
        />
        <Metric
          icon={<Code2 size={17} />}
          value={repo.totalLines.toLocaleString("vi-VN")}
          label="Dòng văn bản"
        />
        <Metric
          icon={<GitBranch size={17} />}
          value={String(repo.links.length)}
          label="Import nội bộ"
        />
        <Metric
          icon={<Package size={17} />}
          value={String(repo.dependencies.length)}
          label="Phụ thuộc npm"
        />
      </div>
      <section className="panel start-panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">START HERE</span>
            <h2>Lộ trình đọc mã nguồn</h2>
          </div>
          <span className="subtle-badge">Gợi ý theo quy tắc</span>
        </div>
        <div className="reading-path">
          {(repo.entries.length
            ? repo.entries
            : repo.files.slice(0, 4).map((f) => f.path)
          ).map((path, i) => (
            <button
              className="reading-step"
              key={path}
              onClick={() => onOpen(path)}
            >
              <span className="step-index">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <strong>{path}</strong>
                <p>{repo.files.find((f) => f.path === path)?.purpose}</p>
              </div>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      </section>
      <div className="overview-columns">
        <section className="panel language-panel">
          <div className="section-head">
            <h2>Ngôn ngữ & định dạng</h2>
            <Code2 size={17} />
          </div>
          <div className="language-strip">
            {repo.languages.map((l, i) => (
              <span
                key={l.name}
                style={{
                  width: `${(l.lines / repo.totalLines) * 100}%`,
                  background: colors[i % colors.length],
                }}
              />
            ))}
          </div>
          {repo.languages.slice(0, 7).map((l, i) => (
            <div className="language-row" key={l.name}>
              <i style={{ background: colors[i % colors.length] }} />
              <strong>{l.name}</strong>
              <span>{l.files} tệp</span>
              <small>{Math.round((l.lines / repo.totalLines) * 100)}%</small>
            </div>
          ))}
        </section>
        <section className="panel questions-panel">
          <div className="section-head">
            <h2>Bắt đầu bằng một câu hỏi</h2>
            <Route size={17} />
          </div>
          <p>Tìm dẫn chứng trước khi kết luận.</p>
          {[
            "Dự án này bắt đầu chạy từ đâu?",
            "Dữ liệu được lưu ở đâu?",
            "Có những kiểm thử nào?",
          ].map((q) => (
            <button
              className="suggested-question"
              key={q}
              onClick={() => onAsk(q)}
            >
              {q}
              <ArrowRight size={14} />
            </button>
          ))}
          <div className="small-note">
            <Check size={12} />
            Tra cứu mã nguồn không cần API key.
          </div>
        </section>
      </div>
      <section className="panel commands-panel">
        <div className="section-head">
          <div>
            <span className="eyebrow">PROJECT MANIFEST</span>
            <h2>Lệnh được khai báo</h2>
          </div>
          <Terminal size={17} />
        </div>
        {Object.keys(repo.scripts).length ? (
          Object.entries(repo.scripts)
            .slice(0, 12)
            .map(([k, v]) => (
              <div className="script-row" key={k}>
                <code>{k}</code>
                <pre>{v}</pre>
              </div>
            ))
        ) : (
          <p className="empty-note">
            Không thấy scripts trong package.json ở thư mục gốc. Hãy đọc README
            hoặc tệp cấu hình tương ứng.
          </p>
        )}
        <p className="caution-note">
          Các lệnh chỉ được đọc từ manifest; RepoGuide chưa chạy hoặc xác minh
          chúng.
        </p>
      </section>
      <section className="panel dependencies-panel">
        <div className="section-head">
          <h2>Phụ thuộc được khai báo</h2>
          <span className="subtle-badge">package.json</span>
        </div>
        <div className="dependency-list">
          {repo.dependencies.slice(0, 30).map((d, i) => (
            <span key={d.name + i}>
              <Package size={12} />
              <strong>{d.name}</strong>
              <code>{d.version}</code>
              {d.dev && <small>dev</small>}
            </span>
          ))}
          {!repo.dependencies.length && (
            <p className="empty-note">
              Chưa tìm thấy phụ thuộc npm; các hệ sinh thái khác chưa được phân
              tích manifest.
            </p>
          )}
        </div>
      </section>
      <button className="map-banner" onClick={onMap}>
        <span>
          <GitBranch size={22} />
        </span>
        <div>
          <strong>Kết nối các mảnh ghép</strong>
          <p>Xem tệp nào đang import tệp nào trong dự án.</p>
        </div>
        <ArrowUpRight size={19} />
      </button>
    </div>
  );
}
function Metric({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div>
      <span>{icon}</span>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}
export function DependencyMap({
  repo,
  onOpen,
}: {
  repo: Repo;
  onOpen: (p: string) => void;
}) {
  return (
    <section className="map-view">
      <div className="section-head">
        <div>
          <span className="eyebrow">FOLLOW THE CONNECTIONS</span>
          <h1>Bản đồ import</h1>
          <p>
            Liên kết tĩnh được giải từ import tương đối của JavaScript /
            TypeScript.
          </p>
        </div>
        <span className="subtle-badge">{repo.links.length} liên kết</span>
      </div>
      <div className="map-legend">
        <span>
          <i />
          Tệp nguồn
        </span>
        <ArrowRight size={13} />
        <span>Tệp được import</span>
      </div>
      {repo.links.length ? (
        <div className="connection-list">
          {repo.links.map((l, i) => (
            <div className="connection" key={i}>
              <button onClick={() => onOpen(l.from)}>
                <FileIcon file={l.from} />
                {l.from}
              </button>
              <ArrowRight size={16} />
              <button onClick={() => onOpen(l.to)}>
                <FileIcon file={l.to} />
                {l.to}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel empty-state">
          <GitBranch size={30} />
          <h2>Chưa giải được liên kết nội bộ</h2>
          <p>
            Alias, dynamic import với biến và import của các ngôn ngữ khác chưa
            được giải. Bạn vẫn có thể đọc từng tệp và tìm kiếm mã nguồn.
          </p>
        </div>
      )}
      <p className="caution-note">
        Đây là bản đồ import tĩnh, không phải call graph hay sơ đồ chạy thực tế.
      </p>
    </section>
  );
}
