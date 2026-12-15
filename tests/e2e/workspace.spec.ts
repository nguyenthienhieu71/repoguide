import { test, expect } from "@playwright/test";
import { zipSync, strToU8 } from "fflate";
import type { Page } from "@playwright/test";
async function demo(page: Page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Khám phá repo mẫu", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}
test("opens sample, follows entry points, symbols and imports", async ({
  page,
}) => {
  await demo(page);
  await page.getByRole("button", { name: /^02 package.json/ }).click();
  await expect(
    page.getByRole("region", { name: "Nội dung package.json", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Mở tệp server/store.ts", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Nội dung server/store.ts", exact: true }),
  ).toContainText("createTask");
  await page.getByRole("button", { name: /function createTask L/ }).click();
  await expect(page.locator(".code-line.highlighted")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Bản đồ import", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Bản đồ import", exact: true }),
  ).toBeVisible();
  await page.locator(".connection").first().getByRole("button").first().click();
  await expect(page.getByRole("region", { name: /Nội dung/ })).toBeVisible();
});
test("source search returns real references and highlights cited lines", async ({
  page,
}) => {
  await demo(page);
  await page.getByRole("button", { name: "Hỏi mã nguồn", exact: true }).click();
  await page
    .getByLabel("Câu hỏi về mã nguồn", { exact: true })
    .fill("createTask");
  await page.getByRole("button", { name: "Gửi câu hỏi", exact: true }).click();
  await expect(page.locator(".conversation-turn")).toHaveCount(1);
  await expect(page.locator(".answer-text")).toContainText(
    "chưa phải lời giải thích do AI",
  );
  await page.locator(".source-link").first().click();
  await expect(page.getByRole("region", { name: /Nội dung/ })).toBeVisible();
  await expect(page.locator(".code-line.highlighted").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Hỏi AI/ })).toBeDisabled();
});
test("search filters and empty results do not invent conclusions", async ({
  page,
}) => {
  await demo(page);
  await page.getByLabel("Tìm tệp", { exact: true }).fill("store");
  await expect(page.locator(".tree-file")).toHaveCount(2);
  await page.getByRole("button", { name: "Hỏi mã nguồn", exact: true }).click();
  await page.getByLabel("Phạm vi tìm kiếm").selectOption("package.json");
  await page.getByLabel("Câu hỏi về mã nguồn").fill("zzzzunknownneedlezzzz");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.locator(".answer-text")).toContainText(
    "không chứng minh chức năng không tồn tại",
  );
  await expect(page.locator(".source-card")).toHaveCount(0);
});
test("imports ZIP, rejects malformed ZIP, and preserves repo on error", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở repo", exact: true }).click();
  const input = page.getByLabel("Chọn ZIP mã nguồn");
  await input.setInputFiles({
    name: "bad.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("broken"),
  });
  await page.getByRole("button", { name: "Đọc & lập chỉ mục" }).click();
  await expect(page.getByRole("alert")).toContainText("Không đọc được ZIP");
  await input.setInputFiles({
    name: "hello.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(
      zipSync({
        "repo/main.ts": strToU8("export function hello() { return 42 }"),
        "repo/.env": strToU8("SECRET=do-not-read"),
      }),
    ),
  });
  await page.getByRole("button", { name: "Đọc & lập chỉ mục" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page
    .getByRole("button", { name: "Kết nối & quyền riêng tư", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "1 tệp đã bỏ qua", exact: true }),
  ).toBeVisible();
});
test("session restores on reload, report exports, and forgetting removes source", async ({
  page,
}) => {
  await demo(page);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất báo cáo", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("repoguide-report.md");
  await page
    .getByRole("button", { name: "Kết nối & quyền riêng tư", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Xóa mã nguồn khỏi phiên backend",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Xác nhận xóa phiên", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Khám phá repo mẫu", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Khám phá repo mẫu", exact: true }),
  ).toBeVisible();
});
test("mobile navigation, source inspection, questions and no horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await demo(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Mở điều hướng" }).click();
  await page.getByRole("button", { name: "Hỏi mã nguồn", exact: true }).click();
  await page.getByLabel("Câu hỏi về mã nguồn").fill("createTask");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(page.locator(".source-link").first()).toBeVisible();
  await page.locator(".source-link").first().click();
  await expect(page.getByRole("region", { name: /Nội dung/ })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("keyboard closes import and accessibility checks cover main views", async ({
  page,
}) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.goto("/");
  await page.getByRole("button", { name: "Mở repo", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await demo(page);
  for (const name of [
    "Tổng quan",
    "Mã nguồn",
    "Bản đồ import",
    "Hỏi mã nguồn",
  ]) {
    await page
      .getByRole("button", { name: new RegExp("^" + name + "(?: \\d+)?$") })
      .click();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    ).toEqual([]);
  }
});

test("AI preview requires an explicit send, supports cancellation, and opens returned citations (mock provider)", async ({
  page,
}) => {
  let aiCalls = 0;
  let evidence: unknown[] = [];
  await page.route("**/api/health", (route) =>
    route.fulfill({
      json: {
        aiConfigured: true,
        requiresAccess: false,
        model: "mock-provider",
        limits: { files: 300, zipMB: 5, ttlMinutes: 30 },
      },
    }),
  );
  await page.route("**/api/ask", async (route) => {
    const body = route.request().postDataJSON();
    if (body.mode === "ai") {
      expect(body.consent).toBe(true);
      aiCalls++;
      await route.fulfill({
        json: {
          mode: "ai",
          answer: "Mock provider: tìm thấy hàm tạo task trong dẫn chứng.",
          sources: evidence.slice(0, 1),
          uncertain: false,
          model: "mock-provider",
        },
      });
    } else {
      const response = await route.fetch();
      const data = await response.json();
      evidence = data.sources;
      await route.fulfill({ response, json: data });
    }
  });
  await demo(page);
  await page.getByRole("button", { name: "Hỏi mã nguồn", exact: true }).click();
  await page.getByRole("button", { name: "Hỏi AI", exact: true }).click();
  await page.getByLabel("Câu hỏi về mã nguồn").fill("createTask");
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Xem trước dữ liệu gửi AI",
      exact: true,
    }),
  ).toBeVisible();
  expect(aiCalls).toBe(0);
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  expect(aiCalls).toBe(0);
  await page.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await page.getByRole("button", { name: "Gửi cho AI", exact: true }).click();
  await expect(page.locator(".answer-text")).toContainText("Mock provider");
  expect(aiCalls).toBe(1);
  await page.locator(".source-link").first().click();
  await expect(page.getByRole("region", { name: /Nội dung/ })).toBeVisible();
});
