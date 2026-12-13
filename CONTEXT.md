# Context

GigaFlow is a personal Telegram assistant wired to the Sber ecosystem: GigaChat 2 (three tiers with fallback), SaluteSpeech and AI Studio for voice, Kandinsky for images, a Salute smart-speaker skill, and a Mini App for tasks, memory, finances and token accounting.

It started as an adaptation exercise based on [iva-agent](https://github.com/smixs/iva-agent) (MIT): the card-parsing and private-chat modules are used verbatim; the Sber integrations, Mini App, document audit and digests are original. The roadmap to reference-architecture parity is tracked openly in `docs/tech-debt.md`.

Stack: Node 24, TypeScript without a build step, grammy, zod, `node:sqlite`, resvg, pdfkit. One instance, long polling, systemd on a plain VPS. Demo data is fictional and labelled as such.

Key entry points:
- `src/main.ts` — bot wiring, commands, callbacks, scheduler.
- `src/sber.ts` — OAuth + GigaChat/SaluteSpeech/AI Studio clients.
- `src/store.ts` — SQLite schema and all queries.
- `src/miniapp.ts` — Mini App HTTP server with initData validation.
- `site/` — this website's generator (EN/RU).
