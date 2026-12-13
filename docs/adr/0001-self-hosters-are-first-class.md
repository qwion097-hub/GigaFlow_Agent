# ADR 0001: Self-hosters are first class

## Context
GigaFlow holds personal notes, expenses and documents. Users choose where it runs.

## Decision
The bot is designed to run on the operator's own VPS: one process, SQLite on disk, no managed services. Cloud components are only the Sber APIs the user explicitly configures with their own keys.

## Consequences
No vendor lock-in for storage; backups are a file copy; the operator is responsible for the VPS.
