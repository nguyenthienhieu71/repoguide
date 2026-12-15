import { describe, it, expect } from "vitest";
import request from "supertest";
import { zipSync, strToU8 } from "fflate";
import { createApp } from "../../server/app";
async function repo(app: ReturnType<typeof createApp>) {
  return (await request(app).post("/api/demo")).body;
}
describe("API contract", () => {
  it("exposes configuration state, never a key", async () => {
    const app = createApp({ key: "private-key", model: "test-model" });
    const res = await request(app).get("/api/health");
    expect(res.body.aiConfigured).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain("private-key");
  });
  it("supports demo, restored session, grounded search and explicit deletion", async () => {
    const app = createApp(),
      r = await repo(app);
    expect((await request(app).get(`/api/repos/${r.id}`)).status).toBe(200);
    const a = await request(app)
      .post("/api/ask")
      .send({ repoId: r.id, question: "createTask", mode: "search" });
    expect(a.status).toBe(200);
    expect(a.body.mode).toBe("search");
    expect(a.body.sources.length).toBeGreaterThan(0);
    expect((await request(app).delete(`/api/repos/${r.id}`)).status).toBe(204);
    expect((await request(app).get(`/api/repos/${r.id}`)).status).toBe(404);
  });
  it("validates questions, file scopes and missing sessions", async () => {
    const app = createApp(),
      r = await repo(app);
    expect(
      (
        await request(app)
          .post("/api/ask")
          .send({ repoId: r.id, question: "x", mode: "search" })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app).post("/api/ask").send({
          repoId: r.id,
          question: "hello",
          mode: "search",
          path: "missing.ts",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app).post("/api/ask").send({
          repoId: crypto.randomUUID(),
          question: "hello",
          mode: "search",
        })
      ).status,
    ).toBe(404);
  });
  it("never substitutes a fake answer when AI is not configured", async () => {
    const app = createApp(),
      r = await repo(app);
    const res = await request(app).post("/api/ask").send({
      repoId: r.id,
      question: "createTask",
      mode: "ai",
      consent: true,
    });
    expect(res.status).toBe(503);
    expect(res.body.error).toContain("Chưa cấu hình");
  });
  it("requires consent then verifies provider citations with a mock generator", async () => {
    let calls = 0;
    const app = createApp({
        model: "mock",
        generate: async (_q, sources) => {
          calls++;
          return {
            answer: "Đây là hàm tạo task.",
            sourceIds: [sources[0].id],
            uncertain: false,
          };
        },
      }),
      r = await repo(app);
    const payload = { repoId: r.id, question: "createTask", mode: "ai" };
    expect((await request(app).post("/api/ask").send(payload)).status).toBe(
      400,
    );
    expect(calls).toBe(0);
    const res = await request(app)
      .post("/api/ask")
      .send({ ...payload, consent: true });
    expect(res.status).toBe(200);
    expect(res.body.mode).toBe("ai");
    expect(res.body.sources[0].path).toBeTruthy();
    expect(calls).toBe(1);
  });
  it("rejects hallucinated citations and reports provider failures", async () => {
    const app = createApp({
        generate: async () => ({
          answer: "invented",
          sourceIds: ["not-in-context"],
          uncertain: false,
        }),
      }),
      r = await repo(app);
    const res = await request(app).post("/api/ask").send({
      repoId: r.id,
      question: "createTask",
      mode: "ai",
      consent: true,
    });
    expect(res.status).toBe(502);
    expect(res.body.answer).toBeUndefined();
  });
  it("does not call AI without retrieved evidence", async () => {
    let calls = 0;
    const app = createApp({
        generate: async () => {
          calls++;
          throw new Error("never");
        },
      }),
      r = await repo(app);
    const res = await request(app).post("/api/ask").send({
      repoId: r.id,
      question: "zzzzunknownneedlezzzz",
      mode: "ai",
      consent: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.uncertain).toBe(true);
    expect(calls).toBe(0);
  });
  it("imports valid ZIP and rejects wrong files", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/import")
      .attach(
        "archive",
        Buffer.from(
          zipSync({
            "hello/main.ts": strToU8("export function hello() { return 1 }"),
          }),
        ),
        "hello.zip",
      );
    expect(res.status).toBe(201);
    expect(res.body.files[0].path).toBe("main.ts");
    expect(
      (
        await request(app)
          .post("/api/import")
          .attach("archive", Buffer.from("hi"), "x.txt")
      ).status,
    ).toBe(400);
  });
  it("requires workspace access token when configured", async () => {
    const app = createApp({
      accessToken: "test-secret-at-least-24-characters",
    });
    expect((await request(app).post("/api/demo")).status).toBe(401);
    expect((await request(app).get("/api/health")).status).toBe(200);
    expect(
      (
        await request(app)
          .post("/api/demo")
          .set("x-workspace-key", "test-secret-at-least-24-characters")
      ).status,
    ).toBe(201);
  });
  it("rejects cross-origin API requests", async () => {
    const app = createApp();
    expect(
      (
        await request(app)
          .post("/api/demo")
          .set("Origin", "https://evil.example")
      ).status,
    ).toBe(403);
  });
  it("expires sessions after 30 minutes and keeps at most eight", async () => {
    let clock = 0;
    const app = createApp({ now: () => clock }),
      r = await repo(app);
    clock = 31 * 60 * 1000;
    expect((await request(app).get(`/api/repos/${r.id}`)).status).toBe(404);
    const first = await repo(app);
    for (let i = 0; i < 8; i++) {
      clock++;
      await repo(app);
    }
    expect((await request(app).get(`/api/repos/${first.id}`)).status).toBe(404);
  });
});
