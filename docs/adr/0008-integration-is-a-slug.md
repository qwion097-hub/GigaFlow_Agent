# ADR 0008: An integration is a slug and one module

## Context
Integrations multiply; structure must stay diffable against the reference project.

## Decision
Each integration owns one slug mirroring the reference map (documented on the site), one module, one zod input schema and one human-readable failure path. Secrets never reach logs.

## Consequences
The project diff stays readable; adding an integration is a bounded, reviewable change.
