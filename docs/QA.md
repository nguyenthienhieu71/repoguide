# Validation record — RepoGuide 1.0

Local validation on 2026-12-16. No remote repository or deployment was created.

| Check | Result |
| --- | --- |
| TypeScript frontend/backend + production frontend build | Passed |
| Oxlint | Passed with no warnings |
| Unit / API tests | 25 passed |
| Chromium browser tests | 8 passed |
| Automated WCAG A/AA checks | No violations on tested overview, source, import-map and question screens |
| Visual review | Desktop 1512 × 1000 and mobile 390 × 844 |
| Runtime review | No page errors; no horizontal page overflow on reviewed mobile source/question flows |
| AI provider integration | Contract and UI consent tested with mocks; no live API key/request used |

## Unit/API coverage

Indexing and import links; fingerprints; actual line/excerpt references; no-evidence results; file scopes; traversal/absolute paths; wrapper stripping; secret filtering/redaction; duplicate files; binary/large files; count and text-size limits; valid/malformed/unsafe ZIPs; citation validation; health response without key exposure; source search; explicit deletion; question validation; missing sessions; AI unavailable errors; AI consent; hallucinated citations; no AI call without evidence; workspace access protection; cross-origin rejection; inactivity/capacity expiry.

## Browser coverage

1. Sample entry points, source files, symbols and import navigation.
2. Source search, real references and highlighted source lines.
3. Explorer filtering, scoped search and honest no-result behavior.
4. ZIP error handling, successful import and excluded-secret reporting.
5. Session restoration, report download and explicit source deletion.
6. Mobile navigation, questions, cited source inspection and page width.
7. Escape closing a dialog and automated accessibility scans on main screens.
8. A labeled mock-provider test verifies preview, cancellation, explicit consent and citation navigation. It does not demonstrate real model quality.

## Reproduce

```bash
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
```

A temporary separately installed Chromium 158 binary was used in the restricted build environment via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. It is not included or required as a package dependency. CI/contributors normally use Playwright's browser installation.

Production smoke testing serves the built frontend and API from the same Node server. Dockerfile is supplied but no Docker image build or cloud deployment is claimed. Tests establish contracts and user flows, not a security certification, cross-browser guarantee or AI-answer benchmark. No physical phone or screen-reader audit was performed.
