# ADR 0002: Nothing is remembered without confirmation

## Context
Model extraction is unreliable; silent memory writes would corrupt long-term context.

## Decision
Every extracted task or expense lands as an unsaved draft with Save/Discard buttons. Only an explicit save writes `saved=1`; discard deletes the row.

## Consequences
Users can retry extraction without polluting memory; prompts only ever contain confirmed data.
