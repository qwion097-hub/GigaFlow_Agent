# ADR 0007: Demo first, on fictional data

## Context
Demos for a Sber-ecosystem contest must run without real personal data, ideally without keys at all.

## Decision
A fictional profile (the Anton team, 15 expenses, 13,650 RUB) ships in the bot. Without API keys it answers locally and labels itself local demo; with keys the same profile exercises real integrations. Demo data is always labelled as fictional.

## Consequences
Reviews and smoke checks need no keys; the boundary between demo and real memory is explicit.
