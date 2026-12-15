import express from "express";
import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { analyze, MAX_FILES, retrieve } from "./core";
import { readArchive } from "./archive";
import { demoFiles } from "./demo";
import { openAiGenerator, verifyAi } from "./ai";
import type { Generator } from "./ai";
import type { Repo } from "../shared/types";
export type Options = {
  key?: string;
  model?: string;
  accessToken?: string;
  generate?: Generator;
  now?: () => number;
};
const querySchema = z.object({
  repoId: z.string().uuid(),
  question: z.string().trim().min(2).max(1000),
  mode: z.enum(["search", "ai"]),
  path: z.string().max(240).optional(),
  consent: z.boolean().optional(),
});
export function createApp(options: Options = {}) {
  const app = express();
  app.disable("x-powered-by");
  const sessions = new Map<string, { repo: Repo; accessed: number }>(),
    busy = new Set<string>();
  const now = options.now ?? Date.now,
    ttl = 30 * 60 * 1000;
  const generator =
    options.generate ??
    (options.key && options.model
      ? openAiGenerator(options.key, options.model)
      : undefined);
  function prune() {
    for (const [id, s] of sessions)
      if (now() - s.accessed > ttl && !busy.has(id)) sessions.delete(id);
  }
  function add(repo: Repo) {
    prune();
    if (sessions.size >= 8) {
      const oldest = [...sessions.entries()]
        .filter(([id]) => !busy.has(id))
        .sort((a, b) => a[1].accessed - b[1].accessed)[0];
      if (!oldest) throw new Error("Máy chủ đang bận. Vui lòng thử lại.");
      sessions.delete(oldest[0]);
    }
    sessions.set(repo.id, { repo, accessed: now() });
    return repo;
  }
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });
  app.get("/api/health", (_req, res) =>
    res.json({
      aiConfigured: !!generator,
      requiresAccess: !!options.accessToken,
      model: options.model ?? null,
      limits: { files: MAX_FILES, zipMB: 5, ttlMinutes: 30 },
    }),
  );
  app.use("/api", (req, res, next) => {
    if (options.accessToken) {
      const header = req.header("x-workspace-key") ?? "";
      const expected = Buffer.from(options.accessToken),
        actual = Buffer.from(header);
      if (
        actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)
      ) {
        res.status(401).json({ error: "Cần mã truy cập workspace hợp lệ." });
        return;
      }
    }
    const origin = req.header("origin");
    const allowed = new Set([
      "http://localhost:5175",
      "http://127.0.0.1:5175",
      `http://${req.get("host")}`,
      `https://${req.get("host")}`,
    ]);
    if (origin && !allowed.has(origin)) {
      res.status(403).json({ error: "Nguồn yêu cầu không được phép." });
      return;
    }
    next();
  });
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 200,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Đã vượt giới hạn yêu cầu. Hãy thử lại sau." },
    }),
  );
  app.use("/api", express.json({ limit: "16kb" }));
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 200 },
  });
  app.get("/api/access", (_req, res) => res.status(204).end());
  app.post("/api/demo", (_req, res) =>
    res.status(201).json(add(analyze("Atlas Tasks", demoFiles))),
  );
  app.post("/api/import", upload.single("archive"), async (req, res) => {
    if (!req.file || !req.file.originalname.toLowerCase().endsWith(".zip")) {
      res.status(400).json({ error: "Hãy chọn một file ZIP, tối đa 5 MB." });
      return;
    }
    const { files, skipped } = await readArchive(req.file.buffer);
    const name =
      typeof req.body?.name === "string"
        ? req.body.name
        : req.file.originalname.replace(/\.zip$/i, "");
    res.status(201).json(add(analyze(name, files, skipped)));
  });
  app.get("/api/repos/:id", (req, res) => {
    prune();
    const session = sessions.get(String(req.params.id));
    if (!session) {
      res.status(404).json({
        error:
          "Repo đã hết phiên hoặc máy chủ đã khởi động lại. Hãy nhập lại ZIP.",
      });
      return;
    }
    session.accessed = now();
    res.json(session.repo);
  });
  app.delete("/api/repos/:id", (req, res) => {
    const id = String(req.params.id);
    if (busy.has(id)) {
      res
        .status(409)
        .json({ error: "Repo đang có câu hỏi AI xử lý. Vui lòng đợi." });
      return;
    }
    sessions.delete(id);
    res.status(204).end();
  });
  app.post(
    "/api/ask",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30,
      legacyHeaders: false,
      message: {
        error: "Tối đa 30 câu hỏi mỗi 15 phút trên mỗi địa chỉ truy cập.",
      },
    }),
    async (req, res) => {
      const parsed = querySchema.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: "Câu hỏi cần 2–1000 ký tự và một repo hợp lệ." });
        return;
      }
      const q = parsed.data;
      prune();
      const session = sessions.get(q.repoId);
      if (!session) {
        res.status(404).json({ error: "Phiên repo đã hết hạn. Hãy nhập lại." });
        return;
      }
      session.accessed = now();
      if (q.path && !session.repo.files.some((f) => f.path === q.path)) {
        res
          .status(400)
          .json({ error: "Không tìm thấy tệp giới hạn tìm kiếm." });
        return;
      }
      const sources = retrieve(session.repo, q.question, q.path);
      let budget = 24000;
      const evidence = sources
        .map((s) => {
          const excerpt = s.excerpt.slice(0, Math.max(0, budget));
          budget -= excerpt.length;
          return { ...s, excerpt };
        })
        .filter((s) => s.excerpt.length);
      if (q.mode === "search") {
        res.json({
          mode: "search",
          answer: evidence.length
            ? "Đây là các đoạn mã khớp từ khóa và tên tệp của câu hỏi. Đây là kết quả tra cứu, chưa phải lời giải thích do AI tạo."
            : "Chưa tìm thấy đoạn mã khớp. Thử tên hàm, từ khóa tiếng Anh hoặc bỏ giới hạn tệp. Kết quả này không chứng minh chức năng không tồn tại.",
          sources: evidence,
          uncertain: !evidence.length,
        });
        return;
      }
      if (!generator) {
        res.status(503).json({
          error:
            "Chưa cấu hình OPENAI_API_KEY và OPENAI_MODEL trên backend. Bạn vẫn có thể tra cứu mã nguồn.",
        });
        return;
      }
      if (!q.consent) {
        res.status(400).json({
          error: "Cần xác nhận gửi các đoạn mã liên quan tới OpenAI.",
        });
        return;
      }
      if (!evidence.length) {
        res.json({
          mode: "ai",
          answer:
            "Chưa có dẫn chứng phù hợp để gửi cho AI. Hãy thử tên hàm hoặc một câu hỏi cụ thể hơn.",
          sources: [],
          uncertain: true,
        });
        return;
      }
      if (busy.has(q.repoId) || busy.size >= 2) {
        res
          .status(429)
          .json({ error: "Đang có câu hỏi AI được xử lý. Vui lòng đợi." });
        return;
      }
      busy.add(q.repoId);
      try {
        const result = await generator(q.question, evidence);
        res.json(
          verifyAi(result, evidence, options.model ?? "configured-model"),
        );
      } catch (error) {
        const status = (error as { status?: number }).status;
        res.status(status === 429 ? 429 : 502).json({
          error:
            status === 401
              ? "API key không hợp lệ. Kiểm tra cấu hình backend."
              : status === 429
                ? "Nhà cung cấp AI từ chối vì hạn mức hoặc tần suất. Kiểm tra tài khoản API."
                : "Không nhận được câu trả lời AI có dẫn chứng hợp lệ. Hãy kiểm tra model, kết nối hoặc thử lại. Không có câu trả lời giả được thay thế.",
        });
      } finally {
        busy.delete(q.repoId);
      }
    },
  );
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "Không tìm thấy API." }),
  );
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      res.status(413).json({
        error: "File ZIP quá lớn hoặc biểu mẫu tải lên không hợp lệ.",
      });
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(400).json({ error: "JSON không hợp lệ." });
      return;
    }
    if (error?.type === "entity.too.large") {
      res.status(413).json({ error: "Yêu cầu vượt dung lượng cho phép." });
      return;
    }
    res.status(400).json({
      error:
        error instanceof Error ? error.message : "Không thể xử lý yêu cầu.",
    });
  };
  app.use(errors);
  return app;
}
