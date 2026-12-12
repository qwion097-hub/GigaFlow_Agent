import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const name = process.env.BOT_USERNAME?.replace(/^@/, "");
let page = readFileSync("landing/index.html", "utf8");
if (name) {
  if (!/^[a-zA-Z0-9_]{5,32}$/.test(name)) throw Error("BOT_USERNAME");
  page = page.replace(
    'href="#examples">Посмотреть примеры ↓',
    'href="https://t.me/' + name + '?start=demo">Открыть в Telegram ↗',
  );
}
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", page);
