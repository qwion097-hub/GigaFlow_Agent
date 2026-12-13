# ADR 0006: Model fallback drops one tier

## Context
GigaChat tiers differ in price and load; 429/5xx and timeouts happen.

## Decision
A failed chat request retries once on the tier below (Max -> Pro -> base). At tier 0 the error surfaces with a human message. Every attempt is recorded for tracing.

## Consequences
Availability improves without user action; quality degradation is currently silent (tracked in tech debt).
