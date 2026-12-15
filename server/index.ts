import "dotenv/config";
import express from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createApp } from "./app";
const host = process.env.HOST ?? "127.0.0.1",
  port = Number(process.env.PORT ?? 3001);
if (
  host !== "127.0.0.1" &&
  host !== "localhost" &&
  (!process.env.REPOGUIDE_ACCESS_TOKEN ||
    process.env.REPOGUIDE_ACCESS_TOKEN.length < 24)
)
  throw new Error(
    "Khi mở máy chủ ra mạng, cần REPOGUIDE_ACCESS_TOKEN tối thiểu 24 ký tự.",
  );
const app = createApp({
  key: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL,
  accessToken: process.env.REPOGUIDE_ACCESS_TOKEN,
});
const dist = resolve("dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("/", (_req, res) => res.sendFile(resolve(dist, "index.html")));
}
app.listen(port, host, () =>
  console.log(
    `RepoGuide API: http://${host}:${port} · AI ${process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL ? "configured" : "not configured; source search available"}`,
  ),
);
