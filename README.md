# RepoGuide

**A clearer way into an unfamiliar codebase.** Import a source ZIP, inspect its structure and relative imports, search code, and ask an optional AI assistant for explanations with source references.

React + TypeScript frontend · Node.js/Express backend · OpenAI Responses API integration · Vietnamese interface.

## Run on Windows

Use Node.js 24 LTS. Extract the archive into `D:\repoguide`, with `package.json` directly inside it:

```powershell
cd D:\repoguide
npm ci
npm run dev
```

Open **http://localhost:5175**. One command starts both servers: Vite on 5175 and the API on 3001. Port 5175 is intentional so GameForge can keep using 5173. If 5175 or 3001 is already occupied, stop the previous RepoGuide process before starting again.

Click **Khám phá repo mẫu** to explore Atlas Tasks without an API key. RepoGuide does not execute the demo's or uploaded repository's source code.

See [START_HERE_VI.md](START_HERE_VI.md) for step-by-step use.

## Features

- Import a ZIP entirely in memory; reject unsafe paths, encrypted archives, unsupported-only archives, duplicates and resource-limit violations.
- Browse a searchable folder tree, read source with line numbers and basic syntax colors, jump to heuristic symbols.
- Inspect language/format counts, npm manifest scripts and dependencies, suggested entry files and relative JS/TS import links.
- Search 60-line source windows with lexical scoring, limited Vietnamese query expansion and an optional file scope. References open the actual file and highlight their line range.
- Optional AI answers: preview the exact retrieved excerpts and confirm before sending them. Validate returned source IDs against the context supplied to the model.
- Export an analysis report or question history as Markdown.
- Restore a repository session after browser reload while the backend still holds it. Explicitly delete it when finished.
- Responsive layout, keyboard controls and automated accessibility checks for the primary screens.

## Enable real AI (optional)

1. Create a local `.env` by copying `.env.example`.
2. Set `OPENAI_API_KEY` to a key from your OpenAI API account.
3. Set `OPENAI_MODEL` to a text model available to your account that supports the Responses API and Structured Outputs. No model is chosen automatically. Refer to the [model catalog](https://developers.openai.com/api/docs/models) for current availability.
4. Restart the backend (`Ctrl + C`, then `npm run dev`). Open **Kết nối & quyền riêng tư** to check configuration.
5. Choose **Hỏi AI**, ask a question, review the retrieved excerpts and click **Gửi cho AI**.

API usage is billed separately from ChatGPT. Set an appropriate API project budget and use source search when generation is unnecessary. Never send your API key in chat, commit `.env`, or use a `VITE_` variable for it. Only the backend reads the key.

Integration follows the official [quickstart](https://developers.openai.com/api/docs/quickstart) and [Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs). No live provider request was made during delivery: provider behavior is tested with controlled mocks, while local indexing/search/browser flows are exercised for real. Account/model availability, billing and generated answer quality require validation with your own configuration.

## Search versus AI

| Mode    | What happens                                                                                  | External provider |
| ------- | --------------------------------------------------------------------------------------------- | ----------------- |
| Tra cứu | Tokenize question, rank source windows, display matching excerpts                             | None              |
| Hỏi AI  | Retrieve the same windows, show a preview, require consent, ask a configured model to explain | OpenAI            |

This is retrieval-augmented generation with **lexical retrieval**, not an embedding/vector search engine. Search results are never disguised as generated AI answers. Each question is independent; chat history is not sent as conversation context. A question with no retrieved evidence is not sent to the provider. Provider errors produce an error message, not a fabricated fallback answer.

AI responses may still be semantically wrong. Source-ID validation prevents references to files outside the supplied evidence; it does not prove every claim is supported. Uploaded comments, source and questions are treated as untrusted data. The model has no tools and cannot execute code.

## Limits and privacy

| Resource                                  | Limit                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------- |
| Compressed ZIP                            | 5 MB                                                                  |
| Total declared uncompressed archive bytes | 30 MB                                                                 |
| ZIP entries                               | 5,000                                                                 |
| Included text                             | 2 MB total; 128 KB/file; 300 files                                    |
| Active repository sessions                | 8 per process; oldest idle session may be evicted                     |
| Inactivity expiry                         | 30 minutes; cleanup occurs on subsequent API access                   |
| Question                                  | 2–1,000 characters                                                    |
| Retrieval                                 | Up to 6 windows, 60 lines each, 12-line overlap                       |
| AI context                                | At most 24,000 characters of excerpt text plus question/metadata      |
| AI output                                 | 1,800 output tokens; 30-second provider timeout; no automatic retries |
| Request throttling                        | 200 API requests / 15 minutes / IP; 30 questions / 15 minutes / IP    |
| AI concurrency                            | One per repo, two globally                                            |

Dependency/build folders, common secret filenames and lockfiles are excluded. Common token strings and quoted secret values are redacted before indexing. These are **best-effort filters**, not a secret scanner guarantee. Do not upload or send code you are not authorized to share. Do not rely on redaction to protect arbitrary secrets.

Source lives in the backend process's RAM; ZIPs are not extracted to the filesystem. The browser receives indexed source for viewing. Repo IDs and optional workspace access tokens are stored in sessionStorage; question history is component memory and resets after reload/switching repos. No database, multi-user accounts, encryption-at-rest or durable session storage is implemented. Provider data handling is governed separately by your API account and provider policies; `store:false` is set on generation requests and is not a claim of zero retention by the provider.

## Architecture

| Module                            | Responsibility                                                       |
| --------------------------------- | -------------------------------------------------------------------- |
| `server/archive.ts`               | Lazy ZIP reader, path/type checks and decompression bounds           |
| `server/core.ts`                  | Normalization, redaction, heuristic analysis, chunking and retrieval |
| `server/ai.ts`                    | Structured provider request and citation validation                  |
| `server/app.ts`                   | Validated API, in-memory sessions, access checks and rate limits     |
| `server/index.ts`                 | Environment configuration and dev/production server entry            |
| `shared/types.ts`                 | Typed frontend/backend contracts                                     |
| `src/components/Explorer.tsx`     | Searchable, collapsible file tree                                    |
| `src/components/SourceViewer.tsx` | Source lines, highlights, symbols and import navigation              |
| `src/components/Chat.tsx`         | Questions, context preview, explicit consent and source cards        |
| `src/components/Overview.tsx`     | Repository overview and import relationship list                     |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for tradeoffs and [docs/LEARNING.md](docs/LEARNING.md) for a learning plan.

## Validate

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

Unit/API tests use Supertest; ZIP fixtures are generated in memory. Browser tests cover real local analysis/search and a separately labeled mock-provider UI consent test. GitHub Actions runs the checks on push and pull request. See [docs/QA.md](docs/QA.md).

## Production and deployment

```bash
npm ci
npm run build
npm start
```

Open http://localhost:3001: Express serves both the built frontend and API. `tsx` is required at runtime for the TypeScript backend and is installed with the standard `npm ci`; do not omit development dependencies with this packaging.

This app **cannot run entirely on GitHub Pages** because it requires a Node.js backend. Use a host that runs a long-lived Node.js process. Before binding to a public interface, set `HOST=0.0.0.0` and a strong `REPOGUIDE_ACCESS_TOKEN` of at least 24 characters; startup refuses a public binding without one. The UI asks for that workspace token. It is one shared workspace secret, not multi-user authorization. Use HTTPS at the hosting layer. API rate limits and session state are process-local; multiple replicas need shared state and appropriate proxy/IP configuration. No live deployment has been performed.

For a public portfolio, present the demo with controlled access. Add user accounts, isolated per-user storage, auditing and cost controls before accepting arbitrary public visitors. The included Dockerfile builds and serves the same app, requiring environment configuration for access.

## Make it your portfolio

Create a separate GitHub repo named `repoguide`. Run the application, understand the retrieval and validation logic, and implement a feature yourself before presenting it in an interview. Explain the AI-assisted scaffolding honestly. Suggested extensions: AST-based analysis, alias resolution, evaluated semantic retrieval and an authenticated public demo. Do not claim these are already implemented.

No distribution license has been selected. Choose one before labeling the repository open source.
