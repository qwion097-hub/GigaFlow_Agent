// One-shot rebrand helper: docs/ static site Iva → Giga/GigaFlow (Disrupt-style).
// Kept for provenance; delete after the rebrand lands.
import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";

const PAGES = "https://timurthenix-glitch.github.io/GigaFlow_Agent";
const REPO = "https://github.com/timurthenix-glitch/GigaFlow_Agent";
const RAW = "https://raw.githubusercontent.com/timurthenix-glitch/GigaFlow_Agent/main";

// 1) Удаляем чужие верификации и CNAME — наш домен не iva-agent.com.
for (const f of [
  "docs/CNAME",
  "docs/googlef78eca5b20431859.html",
  "docs/yandex_a68136518ad24ff6.html",
  "docs/3cfd570a209fd1ae39214ddb6a472bfb.txt",
])
  if (existsSync(f)) {
    unlinkSync(f);
    console.log("removed:", f);
  }

const pairs = (file) => [
  // Ссылки и адреса
  [new RegExp("https?://iva-agent\\.com/?", "gu"), `${PAGES}/`],
  [/https:\/\/raw\.githubusercontent\.com\/smixs\/iva-agent/gu, RAW],
  [/https:\/\/github\.com\/smixs\/iva-agent/gu, REPO],
  [/https:\/\/github\.com\/smixs/gu, "https://github.com/timurthenix-glitch"],
  [/iva-agent\.com/gu, "timurthenix-glitch.github.io/GigaFlow_Agent"],
  [/smixs\/iva-plugins/gu, "timurthenix-glitch/gigaplugins"],
  // Аналитика: GA завязан на чужой домен, Cloudflare beacon — чужой токен.
  [/ {2}<script defer src="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js"[^<]*<\/script>\n/gu, ""],
  [/ {2}<link rel="stylesheet" href="\/analytics\.css[^>]*>\n/gu, ""],
  [/ {2}<script defer src="\/analytics\.js[^>]*>\n/gu, ""],
];

// 2) HTML-страницы: ссылки, метатеги, копирайт.
for (const file of [
  "docs/index.html",
  "docs/404.html",
  "docs/about/index.html",
  "docs/privacy/index.html",
  "docs/ru/index.html",
  "docs/ru/about/index.html",
  "docs/ru/privacy/index.html",
]) {
  if (!existsSync(file)) continue;
  let src = readFileSync(file, "utf8");
  for (const [re, to] of pairs(file)) src = src.replace(re, to);
  // Имя продукта: Iva → Giga, Ива → Гига (в copy и мета).
  src = src
    .replace(/Iva — the best personal AI assistant/gu, "Giga — personal AI assistant on GigaChat")
    .replace(/Iva: your personal AI assistant/gu, "Giga: your personal AI assistant on GigaChat")
    .replace(/Что умеет Ива/gu, "Что умеет Гига")
    .replace(/Что спрашивают у Ивы/gu, "Что спрашивают у Гиги")
    .replace(/\bIva\b/gu, "Giga")
    .replace(/Ивы/gu, "Гиги")
    .replace(/Иве/gu, "Гиге")
    .replace(/Иву/gu, "Гигу")
    .replace(/Ива/gu, "Гига")
    .replace(/"name": "Giga"/gu, '"name": "Giga"');
  // Canonical/OG на Pages.
  src = src
    .replace(/https:\/\/timurthenix-glitch\.github\.io\/GigaFlow_Agent\/ru\//gu, `${PAGES}/ru/`);
  // Дисклеймер портфолио в футер (если есть <footer>).
  const disclaimer =
    '<p class="portfolio-note">Учебный проект для портфолио. Не аффилирован со Сбером; GigaChat — товарный знак ПАО Сбербанк.</p>';
  if (src.includes("</footer>") && !src.includes("portfolio-note"))
    src = src.replace("</footer>", `  ${disclaimer}\n  </footer>`);
  writeFileSync(file, src);
  console.log("rebranded:", file);
}

// 3) Мелкая статика.
const simpleFiles = {
  "docs/robots.txt": [
    [/iva-agent\.com/gu, "timurthenix-glitch.github.io/GigaFlow_Agent"],
  ],
  "docs/sitemap.xml": [
    [/https:\/\/iva-agent\.com/gu, PAGES],
  ],
  "docs/site.webmanifest": [
    [/"name": "Iva"/gu, '"name": "Giga"'],
    [/"short_name": "Iva"/gu, '"short_name": "Giga"'],
  ],
  "docs/llms.txt": [
    [/https:\/\/iva-agent\.com/gu, PAGES],
    [/https:\/\/raw\.githubusercontent\.com\/smixs\/iva-agent/gu, RAW],
    [/https:\/\/github\.com\/smixs\/iva-agent/gu, REPO],
    [/\bIva\b/gu, "Giga"],
  ],
  "docs/install.txt": [
    [/https:\/\/iva-agent\.com/gu, PAGES],
    [/https:\/\/raw\.githubusercontent\.com\/smixs\/iva-agent/gu, RAW],
    [/https:\/\/github\.com\/smixs\/iva-agent/gu, REPO],
    [/\bIva\b/gu, "Giga"],
  ],
  "docs/brand.md": [
    [/IVA brand/gu, "GIGA brand"],
    [/\bIva\b/gu, "Giga"],
  ],
};
for (const [file, rules] of Object.entries(simpleFiles)) {
  if (!existsSync(file)) continue;
  let src = readFileSync(file, "utf8");
  for (const [re, to] of rules) src = src.replace(re, to);
  writeFileSync(file, src);
  console.log("rebranded:", file);
}

// 4) README: шапка и ссылки на наш репо (детальный copy — руками).
for (const file of ["README.md", "README.ru.md"]) {
  if (!existsSync(file)) continue;
  let src = readFileSync(file, "utf8");
  src = src
    .replace(/https:\/\/raw\.githubusercontent\.com\/smixs\/iva-agent/gu, RAW)
    .replace(/https:\/\/github\.com\/smixs\/iva-agent/gu, REPO)
    .replace(/https:\/\/iva-agent\.com/gu, PAGES)
    .replace(/https:\/\/img\.shields\.io\/github\/v\/release\/smixs\/iva-agent/gu, "https://img.shields.io/github/v/release/timurthenix-glitch/GigaFlow_Agent");
  writeFileSync(file, src);
  console.log("rebranded:", file);
}

console.log("site rebrand pass complete");
