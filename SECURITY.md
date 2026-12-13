# Security policy

## Supported
The `main` branch only.

## Gates in place
- PII masking (Luhn cards, SNILS, passports, API keys) before cloud requests.
- SSRF guard on link digests: https only, public unicast DNS check, pinned dispatcher, 1 MB cap.
- Mini App: Telegram initData HMAC-SHA256 with `timingSafeEqual`, one-hour window, duplicate-param rejection, CSP, 10 KB bodies.
- Quotas: 40 requests/user/day (atomic UPSERT); file caps 10 MB audit, 1 min / 2 MB voice.
- Receipt photos are deleted from GigaChat right after parsing.
- The Salute skill binds to 127.0.0.1 behind a secret path; keep the path out of access logs.

## Known gaps
- No dedicated prompt-injection sanitizer yet (see docs/tech-debt.md).
- Model fallback is silent about quality degradation.

## Reporting
Open a restricted GitHub security advisory, or email the owner listed in the repo profile. Do not open public issues for exploitable findings.
