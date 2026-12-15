# Architecture and evaluation boundaries

RepoGuide is a single-workspace source explorer with optional retrieval-augmented AI generation. It reads text and never compiles, installs dependencies from, or executes uploaded repositories.

## Processing boundaries

| Stage     | Input                       | Output                                                   | Boundary                                                                  |
| --------- | --------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| Upload    | Multipart ZIP               | Memory buffer                                            | 5 MB compressed                                                           |
| Read      | ZIP entries                 | Supported UTF-8-like text                                | Lazy reading, path validation, entry/size limits; no disk extraction      |
| Normalize | Paths and text              | Redacted source records                                  | One common wrapper stripped; duplicates rejected; excluded paths reported |
| Analyze   | Source records              | Entries, symbols, languages, manifests, relative imports | Heuristics; not a compiler or language server                             |
| Retrieve  | Question and optional scope | Up to six ranked windows                                 | Lexical scoring, simple query expansion; not embeddings                   |
| Preview   | Retrieved context           | User-visible evidence                                    | No external AI request at this stage                                      |
| Generate  | Confirmed question/context  | Structured answer/source IDs                             | Backend-only key, timeout, token cap, no tools, store:false               |
| Validate  | Provider output + evidence  | Answer with known source references                      | Reject unknown IDs; uncertainty allowed; semantic correctness not proven  |

## Retrieval details

Files are split into 60-line windows with a stride of 48. Query terms, path terms and content terms contribute deterministic weights. A small Vietnamese-to-English query expansion maps common intents to terms such as main, test and auth. The algorithm is intentionally inspectable and tested. It is not BM25, semantic search or a probability-based confidence score. Empty matches do not imply a feature is absent from the entire repository.

The top windows are capped to six; source excerpts are additionally bounded to 24,000 characters before both preview and generation. References retain actual normalized file paths and line ranges. Very long lines can be truncated in the excerpt; the source viewer still shows the full indexed file.

## Static analysis limits

Entry points are filename heuristics. Symbols use regular expressions and can miss or misclassify constructs. Import links support relative JavaScript/TypeScript paths with a small extension/index resolution list. Aliases, framework module resolution, variable dynamic imports, re-exports and non-JS language module graphs are not fully resolved. This view is not a call graph or runtime architecture diagram.

Dependencies/scripts are read from package.json; other manifests are viewable text but their dependency formats are not parsed. A malformed manifest remains available for inspection rather than being executed or silently trusted.

## State and lifecycle

The backend owns an in-memory Map of sessions. IDs are random UUIDs. Sessions expire after inactivity and are pruned on API access; the oldest non-busy session can be evicted when capacity is reached. No background persistence exists. The browser keeps only the current repo ID/access token in sessionStorage, source data in React state and question history in a Chat component. Switching repo remounts that component and clears questions.

Rate limits and busy locks are process-local. A single shared workspace secret can protect a publicly bound instance, but this is not a multi-tenant authorization system. A production multi-user version needs per-user session ownership, a persistent store, shared rate limits, reverse-proxy configuration, encrypted secrets and provider-cost accounting.

## Privacy and prompt injection

Uploaded source is untrusted text, including comments or README instructions. The model is told to use only the supplied evidence, treat embedded instructions as data, and avoid repository-wide claims from partial context. It has no execution or network tools. These choices limit the available actions but do not eliminate incorrect or manipulated natural-language answers.

Secret-file filtering/redaction is best effort. Users must inspect previewed excerpts before authorizing an external provider request. Source-ID validation verifies reference identity, not entailment. `store:false` is not a zero-retention guarantee.

## Next evaluation work

Build a labeled question set across JS/TS, Java, C# and Python. Measure retrieval recall@6, source-reference precision and answer faithfulness separately. Add AST/alias support or embeddings only after comparison against this baseline. Current tests establish behavior/contracts, not benchmark-level answer quality.
