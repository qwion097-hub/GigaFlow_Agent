// GigaFlow site generator — zero-dependency static build (EN/RU), URL map mirrors iva-agent.com.
// Usage: node site/build.mjs  → writes site/dist/**
import { css } from "./styles.mjs";
import { en } from "./content/en.mjs";
import { ru } from "./content/ru.mjs";
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
const BOT = "https://t.me/" + (process.env.BOT_USERNAME?.replace(/^@/, "") || "djsdfleslvdvldfbot") + "?start=demo";
const REPO = "https://github.com/timurthenix-glitch/GigaFlow_Agent";

// 1:1 page map with iva-agent.com
const DOC_SLUGS = ["adr","brand","cli","configuration","deploy","eve","extending","faq","goals","helpers",
  "install","memory","menu","philosophy","plugins","providers","reminders","schedules","security",
  "tasks","tech-debt","trace","troubleshooting","use-cases","userbot"];
const PLUGIN_SLUGS = ["trace","hello","yandex-taxi","voice-reply","alice-webhook","runet","digest-bookmarks"];

function pageMap() {
  const map = [];
  for (const [tag, mod] of [["en", en], ["ru", ru]]) {
    const base = tag === "ru" ? "ru/" : "";
    map.push([mod.pages.index, base, mod]);
    map.push([mod.pages.about, base + "about/", mod]);
    map.push([mod.pages.privacy, base + "privacy/", mod]);
    map.push([mod.pages.plugins, base + "plugins/", mod]);
    for (const slug of DOC_SLUGS) {
      const page = mod.pages["docs/" + slug];
      if (page) map.push([page, base + "docs/" + slug + "/", mod]);
    }
    for (const slug of PLUGIN_SLUGS) {
      const page = mod.pages["plugins/" + slug];
      if (page) map.push([page, base + "plugins/" + slug + "/", mod]);
    }
  }
  return map;
}

const svgCache = new Map();
function inlineSvg(name) {
  if (!svgCache.has(name)) {
    const file = join(here, "assets", name + ".svg");
    svgCache.set(name, existsSync(file) ? readFileSync(file, "utf8").replace(/<\?xml[^>]*\?>\s*/i, "") : "");
  }
  return svgCache.get(name);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&quot;").replace(/"/g, "&quot;");

function renderBlocks(blocks) {
  let out = "";
  for (const b of blocks ?? []) {
    switch (b.kind) {
      case "lead": out += `<p class="lead-p">${b.html}</p>`; break;
      case "p": out += `<p>${b.html}</p>`; break;
      case "h2": out += `<h2${b.id ? ` id="${b.id}"` : ""}>${b.html}</h2>`; break;
      case "toc": out += `<nav class="toc" aria-label="${esc(b.label)}">${b.items.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}</nav>`; break;
      case "darkband": out += `<section class="band dark"><div class="wrap">${renderBlocks(b.blocks)}</div></section>`; break;
      case "h3": out += `<h3>${b.html}</h3>`; break;
      case "list": out += `<ul class="ticks">${b.items.map(i => `<li><div>${i}</div></li>`).join("")}</ul>`; break;
      case "code": out += `<pre><code>${esc(b.text)}</code></pre>`; break;
      case "table": out += `<table><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${
        b.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`; break;
      case "cards": out += `<div class="cards">${b.items.map(c =>
        `<div class="card"><h3>${c.title}</h3><p>${c.text}</p>${c.href ? `<a class="more" href="${c.href}">${c.more ?? "Read"} →</a>` : ""}</div>`).join("")}</div>`; break;
      case "figure": out += `<figure class="fig">${inlineSvg(b.svg)}<figcaption>${b.caption}</figcaption></figure>`; break;
      case "note": out += `<div class="note">${b.html}</div>`; break;
      case "pager": out += pagerHtml(b, (p) => p); break;
      case "quote": out += `<blockquote>${b.html}${b.cite ? `<cite style="display:block;font-style:normal;font:400 12px/1.6 var(--font-mono);letter-spacing:.02em;margin-top:8px">— ${b.cite}</cite>` : ""}</blockquote>`; break;
      case "demo": {
        const d = b;
        out += `<div class="demo-nav" role="tablist" aria-label="${esc(d.label)}">${d.tabs.map((t, i) =>
          `<button role="tab" aria-pressed="${i === 0}" data-demo="${t.id}">${t.label}</button>`).join("")}</div>
<div class="chat" aria-live="polite" id="demo-chat"></div>
<script>
(function(){
  var tabs=${JSON.stringify(d.tabs)};
  function show(id){
    var t=tabs.find(function(x){return x.id===id});
    var chat=document.getElementById("demo-chat");
    chat.innerHTML="";
    var q=document.createElement("div");q.className="bubble user";q.textContent=t.q;chat.appendChild(q);
    var a=document.createElement("div");a.className="bubble bot";a.textContent=t.a;
    var s=document.createElement("span");s.className="svc";s.textContent=t.svc;a.appendChild(s);chat.appendChild(a);
    document.querySelectorAll("[data-demo]").forEach(function(btn){btn.setAttribute("aria-pressed",String(btn.dataset.demo===id))});
  }
  document.querySelectorAll("[data-demo]").forEach(function(btn){
    btn.addEventListener("click",function(){show(btn.dataset.demo)});
    if(btn.getAttribute("aria-pressed")==="true")show(btn.dataset.demo);
  });
})();
</script>`;
        break;
      }
      default: if (b.kind) console.warn("unknown block kind:", b.kind);
    }
  }
  return out;
}

function navAria(urlPath, href) {
  const clean = "/" + urlPath;
  if (href === "/docs/" && clean.startsWith("/docs/")) return ' aria-current="page"';
  if (href === "/plugins/" && clean.startsWith("/plugins/")) return ' aria-current="page"';
  if (href === "/about/" && clean.startsWith("/about/")) return ' aria-current="page"';
  if (href === "/" && (clean === "/" || clean === "")) return ' aria-current="page"';
  return "";
}

function sidebar(mod, group, urlPath) {
  const prefix = mod.meta.dir ? "/" + mod.meta.dir : "";
  const current = prefix + "/" + urlPath;
  let out = "";
  for (const g of mod.side[group]) {
    out += `<div class="grp">${g.label}</div>`;
    for (const item of g.items) {
      const href = prefix + item.href;
      out += `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${item.label}</a>`;
    }
  }
  return out;
}

function relink(html, depth) {
  // rewrite root-absolute internal links to depth-relative; leave external and anchor links alone
  return html.replace(/href="(\/[^"]*)"/g, (m, p) => {
    if (p.startsWith("//")) return m;
    if (p === "/") return `href="${depth || "index.html"}"`;
    return `href="${depth}${p.slice(1)}"`;
  });
}

function layout(mod, page, urlPath) {
  const dir = mod.meta.dir; // "" | "ru"
  const cleanPath = urlPath.replace(/^ru\//, ""); // EN twin of the current page
  const R = (p) => (dir ? "/" + dir : "") + p;
  const depth = urlPath === "" ? "" : "../".repeat(urlPath.split("/").filter(Boolean).length);
  const up = (p) => depth + p.replace(/^\/+/, "");
  // language twins, relative so they work on project Pages and from file://
  const twinDepth = dir ? "../".repeat(Math.max(0, urlPath.split("/").filter(Boolean).length - 1)) : depth;
  const enHref = (dir ? twinDepth : depth) + (cleanPath === "" ? "index.html" : cleanPath + "index.html");
  const ruHref = (dir ? depth : "../".repeat(urlPath.split("/").filter(Boolean).length)) + "ru/" + cleanPath + "index.html";
  const nav = mod.nav;
  const crumb = page.crumb ? `<nav class="crumbs" aria-label="${esc(mod.a11y.crumbs)}"><a href="${R(page.crumb[0])}">${page.crumb[1]}</a> / ${page.crumb[2]}</nav>` : "";
  const isDocs = urlPath.includes("/docs/");
  const isPlugins = urlPath.includes("/plugins/");
  const head = page.head ?? { kicker: page.kicker, title: page.h1, lead: page.lead };
  const mainInner = (isDocs || isPlugins)
    ? `<div class="wrap docs-grid"><aside class="side" aria-label="${esc(mod.a11y.side)}">${sidebar(mod, isDocs ? "docs" : "plugins", urlPath)}</aside><article class="doc">${crumb}${
        head?.title ? `<p class="kicker">${head.kicker}</p><h1 class="page-title">${head.title}</h1><p class="lead-p">${head.lead}</p>` : ""
      }${renderBlocks(page.blocks)}${page.pager ? pagerHtml(page.pager, R) : ""}</article></div>`
    : `<div>${page.hero ? heroHtml(page.hero, mod) : ""}<div class="wrap">${
        head?.title && !page.hero ? `<div class="page-head"><p class="kicker">${head.kicker}</p><h1 class="page-title">${head.title}</h1><p class="lead-p">${head.lead}</p></div>` : ""
      }${renderBlocks(page.blocks)}</div></div>`;
  return `<!doctype html>
<html lang="${mod.meta.lang}" data-zcode-design>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(page.title)} · GigaFlow</title>
<meta name="description" content="${esc(page.desc)}">
<meta property="og:title" content="${esc(page.title)} · GigaFlow">
<meta property="og:description" content="${esc(page.desc)}">
<meta property="og:type" content="website">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230C1512'/%3E%3Cpath d='M10 20 C 24 20, 28 27, 54 27' stroke='%2300C26E' stroke-width='4.5' stroke-linecap='round' opacity='.6'/%3E%3Cpath d='M10 32 C 24 32, 26 32, 54 32' stroke='%23E9F1EB' stroke-width='4.5' stroke-linecap='round'/%3E%3Cpath d='M10 44 C 24 44, 28 37, 54 37' stroke='%2300C26E' stroke-width='4.5' stroke-linecap='round' opacity='.6'/%3E%3Ccircle cx='32' cy='32' r='7.5' fill='%2300C26E'/%3E%3Ccircle cx='32' cy='32' r='3' fill='%230C1512'/%3E%3C/svg%3E">
<link rel="alternate" hreflang="en" href="${SITE_BASE}${cleanPath}index.html">
<link rel="alternate" hreflang="ru" href="${SITE_BASE}ru/${cleanPath}index.html">
<style>${css}</style>
</head>
<body>
<header class="top"><div class="wrap top-in">
  <a class="brand" href="${R("/")}"><svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M4 16 C 20 16, 26 26, 60 26" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M4 32 C 20 32, 24 32, 60 32" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M4 48 C 20 48, 26 38, 60 38" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".55"/><circle cx="32" cy="32" r="9" fill="currentColor"/><circle cx="32" cy="32" r="3.5" fill="var(--mark-core)"/></svg><span>GigaFlow</span></a>
  <nav class="nav" aria-label="${esc(mod.a11y.nav)}">
    <a href="${R("/docs/")}"${navAria(urlPath, "/docs/")}>${nav.docs}</a>
    <a href="${R("/plugins/")}"${navAria(urlPath, "/plugins/")}>${nav.plugins}</a>
    <a href="${R("/about/")}"${navAria(urlPath, "/about/")}>${nav.about}</a>
    <a href="${R("/docs/brand/")}"${navAria(urlPath, "/docs/brand/")}>${nav.brand}</a>
  </nav>
  <div class="top-end">
    <div class="lang"><a href="${enHref}"${dir ? "" : ' aria-current="true"'}>EN</a><a href="${ruHref}"${dir ? ' aria-current="true"' : ""}>RU</a></div>
    <a class="gh" href="${REPO}" rel="noopener" target="_blank">GitHub ↗</a>
    <a class="cta" href="${BOT}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 4 3 11.5l5.6 1.9L10.5 20l3.2-4.6L19 17 21 4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${nav.cta}</a>
  </div>
</div></header>
<main>
${mainInner}
</main>
<footer class="site"><div class="wrap foot-in">
  <div class="foot-brand"><span class="brand"><svg viewBox="0 0 64 64" fill="none" aria-hidden="true" width="24" height="24"><path d="M4 16 C 20 16, 26 26, 60 26" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M4 32 C 20 32, 24 32, 60 32" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M4 48 C 20 48, 26 38, 60 38" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".55"/><circle cx="32" cy="32" r="9" fill="currentColor"/><circle cx="32" cy="32" r="3.5" fill="var(--dark)"/></svg><span>GigaFlow</span></span>
    <p>${mod.footer.tagline}</p></div>
  ${mod.footer.columns.map(col => `<div><h3>${col.title}</h3>${col.links.map(l => `<a href="${l.href.startsWith("/") ? R(l.href) : l.href}"${l.ext ? ' rel="noopener" target="_blank"' : ""}>${l.label}</a>`).join("")}</div>`).join("")}
</div><div class="wrap fine"><span>${mod.footer.fine}</span><span>© 2026 GigaFlow · MIT · based on iva-agent modules</span></div></footer>
</body>
</html>`;
}

function heroHtml(hero, mod) {
  const R = (p) => (mod.meta.dir ? "/" + mod.meta.dir : "") + p;
  return `<div class="hero"><div class="wrap hero-in">
  <div>
    <p class="eyebrow">${hero.eyebrow}</p>
    <h1>${hero.h1}</h1>
    <p class="lead">${hero.lead}</p>
    <div class="cta-row">
      <a class="cta" href="${hero.bot ?? BOT}">${hero.cta}</a>
      <a class="cta ghost" href="${R(hero.secondaryHref ?? "/docs/install/")}">${hero.secondary}</a>
    </div>
  </div>
  <figure>${inlineSvg(hero.figure)}<figcaption>${hero.caption}</figcaption></figure>
</div></div>`;
}

function pagerHtml(pager, R) {
  return `<div class="pager"><a href="${R(pager.prevHref)}">← ${pager.prev}</a><a href="${R(pager.nextHref)}">${pager.next} →</a></div>`;
}

const SITE_URL = "https://timurthenix-glitch.github.io/GigaFlow_Agent/";
const SITE_BASE = SITE_URL; // absolute base for hreflang/og only
mkdirSync(dist, { recursive: true });
let count = 0;
for (const [page, urlPath, mod] of pageMap()) {
  const file = join(dist, urlPath, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  const depth = urlPath === "" ? "" : "../".repeat(urlPath.split("/").filter(Boolean).length);
  writeFileSync(file, relink(layout(mod, page, urlPath), depth));
  count++;
}
cpSync(join(here, "assets"), join(dist, "assets"), { recursive: true });
const llms = ["# GigaFlow", "", "Sber-ecosystem personal assistant in Telegram: GigaChat, SaluteSpeech, Kandinsky, Mini App.", "",
  "## Pages", ...pageMap().map(([p, u]) => `- ${SITE_URL}${u} : ${p.title}`)].join("\n");
writeFileSync(join(dist, "llms.txt"), llms);
console.log("built pages:", count, "→", dist);
