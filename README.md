# GigaFlow

A personal assistant in Telegram on Node 24 with memory, document audit and a Mini App. Runs on Sber services: GigaChat 2, SaluteSpeech, AI Studio, Kandinsky, and a Salute smart-speaker skill.

Site: https://timurthenix-glitch.github.io/GigaFlow_Agent/ (RU/EN, 72 pages of docs).

(Russian version: [README.ru.md](README.ru.md))

## Run

Run `npm ci`, copy .env.example to .env. Put a BotFather test-bot token in TELEGRAM_BOT_TOKEN and the bot name (without @) in BOT_USERNAME. GIGACHAT_AUTH_KEY and SALUTE_AUTH_KEY are Base64 authorization keys from the Sber developer console. Pick the scope for your tariff. Set NODE_EXTRA_CA_CERTS to an absolute PEM path if your network needs it.

```sh
npm run build   # typecheck + landing build
npm test        # smoke tests on mocked APIs
npm start       # long polling
npm run site    # generate the website into site/dist
```

Without Sber keys the bot runs a local demo on a fictional profile. With keys — the full scenario: /demo, voice notes, receipts, /audit, /clip, /deep, /draw, /app, /usage, /admin.

## Deploy

One VPS: /opt/gigaflow, the gigaflow user, `deploy/gigaflow.service` into /etc/systemd/system, `sudo systemctl enable --now gigaflow`. Long polling — no domain or webhook needed.

## Docs and community

- Docs: the site's Docs section (install, configuration, memory, security).
- Decisions: docs/adr — eight short context/decision/consequences records.
- Tech debt: docs/tech-debt.md — public commitments toward reference-architecture parity.

Card-parsing and private-chat modules are taken from [smixs/iva-agent](https://github.com/smixs/iva-agent) (MIT, see LICENSE). Requests, files and memory context are sent to Sber services — use fictional data.
