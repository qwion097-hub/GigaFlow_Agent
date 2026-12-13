# ADR 0003: Node 24, no build, no frameworks

## Context
The reference project runs TypeScript directly on Node 24 with zero transpilation.

## Decision
GigaFlow keeps that philosophy: type stripping instead of a build, grammy + zod + `node:sqlite` as the only runtime dependencies, `node --test` for tests.

## Consequences
Fast cold start and trivial deploys; no bundler config to rot; TypeScript version bumps are the only tooling maintenance.
