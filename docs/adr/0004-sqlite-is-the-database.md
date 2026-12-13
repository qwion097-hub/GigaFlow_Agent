# ADR 0004: SQLite is the database

## Context
State spans notes, quotas, telemetry and reminders for a single-instance bot.

## Decision
All state lives in one SQLite file (`data/gigaflow.db`) through the built-in `node:sqlite`. Migrations are idempotent `CREATE TABLE IF NOT EXISTS` + guarded `ALTER TABLE`.

## Consequences
Backups are trivial; transactions cover multi-statement operations; scaling beyond one instance is explicitly out of scope.
