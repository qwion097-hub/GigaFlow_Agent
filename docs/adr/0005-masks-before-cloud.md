# ADR 0005: Mask before the cloud

## Context
Prompts contain whatever the user types or photographs; cloud APIs see all of it.

## Decision
PII masking (Luhn-checked cards, SNILS, passports, API keys) runs on the prompt before any GigaChat request. Digest fetching resolves DNS up front, requires public unicast addresses and pins the connection to the checked IP.

## Consequences
Cloud services see redacted text by default; masking rules must be maintained as formats evolve.
