import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5175",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      args: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote"]
        : [],
    },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node --import tsx server/index.ts",
      url: "http://127.0.0.1:3001/api/health",
      reuseExistingServer: !process.env.CI,
      env: { OPENAI_API_KEY: "", OPENAI_MODEL: "", REPOGUIDE_ACCESS_TOKEN: "" },
    },
    {
      command: "npx vite --host 127.0.0.1 --port 5175 --strictPort",
      url: "http://127.0.0.1:5175",
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
