# Contributing

## Ground rules
- One module, one export, no singletons. State lives in SQLite or a closure.
- TypeScript runs on Node 24 directly — no build step, no transpiler config.
- Every user-facing failure message is a human sentence in Russian.
- PII masking and the SSRF gate are not optional; new inputs go through a gate.
- SQL is written as literals; table names are never interpolated from variables.

## Workflow
1. Branch from `main`.
2. `npm ci && npm run typecheck && npm test` must pass.
3. Add or extend a smoke test in `test/`.
4. Update the docs page for anything user-visible (`site/content/`).
5. New architectural decision -> new `docs/adr/000N-*.md`.

## Commits
Imperative mood, one concern per commit. Security-relevant changes reference the finding (Mimosa scan id or CWE).
