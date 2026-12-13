// GigaFlow site v2: authored landing in 21st.dev spirit (clean dark cards, thin borders,
// inline SVG diagrams — zero upstream raster assets). Generates docs/index.html EN + RU
// from one template. Run: node scripts/site-v2.mjs
import { writeFileSync, unlinkSync, existsSync, mkdirSync } from "node:fs";

const PAGES = "https://timurthenix-glitch.github.io/GigaFlow_Agent";
const REPO = "https://github.com/timurthenix-glitch/GigaFlow_Agent";
const RAW = "https://raw.githubusercontent.com/timurthenix-glitch/GigaFlow_Agent/main";
const MARK = `<svg class="mark" viewBox="0 0 96 96" width="26" height="26" aria-hidden="true"><defs><linearGradient id="gm" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#21A038"/><stop offset=".55" stop-color="#21D4FD"/><stop offset="1" stop-color="#6A5CFF"/></linearGradient></defs><path d="M22 72 L42 26 h15 L37 72 Z" fill="url(#gm)"/><path d="M60 72 L74 40 h15 L75 72 Z" fill="#21A038"/><circle cx="76" cy="26" r="7" fill="#21D4FD"/></svg>`;

const css = `:root{
  color-scheme:dark;
  --bg:#09090b;--card:#101013;--card2:#141418;
  --border:rgba(255,255,255,.08);--border2:rgba(255,255,255,.14);
  --text:#ececee;--muted:#9d9da8;--faint:#63636e;
  --green:#21a038;--cyan:#21d4fd;--violet:#6a5cff;
  --grad:linear-gradient(90deg,#21a038,#21d4fd 55%,#6a5cff);
  --mono:ui-monospace,Menlo,Consolas,monospace;
}
*{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--text);font:400 18px/1.6 "Geologica",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:1160px;margin:0 auto;padding:0 28px}
.mono{font-family:var(--mono)}
/* nav */
.nav{position:sticky;top:0;z-index:50;background:rgba(9,9,11,.82);backdrop-filter:blur(12px);border-bottom:1px solid var(--border)}
.nav-in{display:flex;align-items:center;gap:28px;height:64px}
.brand{display:flex;align-items:center;gap:10px;font-family:var(--mono);font-weight:700;letter-spacing:.06em;font-size:16px}
.brand .mark{display:block}
.nav-links{display:flex;align-items:center;gap:24px;margin-left:auto;font-size:15px;color:var(--muted)}
.nav-links a:hover{color:var(--text)}
.nav-gh{border:1px solid var(--border2);border-radius:9px;padding:8px 14px;font-size:14px;color:var(--text)}
.lang{font-size:14px;color:var(--muted)}
.lang:hover{color:var(--text)}
/* hero */
.hero{position:relative;overflow:hidden;border-bottom:1px solid var(--border)}
.hero::before{content:"";position:absolute;inset:-40% -20% auto;height:600px;background:
 radial-gradient(680px 300px at 70% 0%,rgba(106,92,255,.13),transparent 65%),
 radial-gradient(600px 280px at 25% 10%,rgba(33,160,56,.10),transparent 60%);pointer-events:none}
.hero-in{position:relative;padding:112px 28px 96px;display:grid;gap:24px}
h1{font-size:clamp(36px,4.6vw,52px);line-height:1.12;font-weight:600;letter-spacing:-.02em;max-width:980px}
h1 em{font-style:normal;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--muted);max-width:700px;font-size:19px}
.cta{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px}
.btn{border-radius:11px;padding:13px 22px;font-size:15.5px;font-weight:500;cursor:pointer;border:1px solid var(--border2);color:var(--text);background:var(--card)}
.btn:hover{border-color:var(--border2);background:var(--card2)}
.btn.primary{border-color:transparent;background:linear-gradient(var(--card2),var(--card2)) padding-box,var(--grad) border-box}
/* terminal */
.term{margin-top:40px;max-width:860px;border:1px solid var(--border);border-radius:13px;background:var(--card);overflow:hidden}
.term-bar{display:flex;align-items:center;gap:7px;padding:12px 16px;border-bottom:1px solid var(--border)}
.term-bar i{width:10px;height:10px;border-radius:50%;background:var(--border2)}
.term-bar span{margin-left:auto;font-family:var(--mono);font-size:12px;color:var(--faint)}
.term pre{padding:18px 20px;font-family:var(--mono);font-size:13.5px;color:#c9d1d9;white-space:pre;overflow-x:auto}
.term .p{color:var(--green)}
.copy{margin-left:10px;border:1px solid var(--border2);background:none;color:var(--muted);border-radius:7px;padding:4px 10px;font-family:var(--mono);font-size:12px;cursor:pointer}
.copy:hover{color:var(--text)}
/* sections */
section{padding:100px 0;border-bottom:1px solid var(--border)}
.k{font-family:var(--mono);font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:var(--faint);margin-bottom:16px}
.k b{color:var(--green);font-weight:400}
h2{font-size:clamp(27px,3.6vw,40px);font-weight:600;letter-spacing:-.015em;margin-bottom:14px}
.lead{color:var(--muted);max-width:740px;margin-bottom:46px;font-size:18.5px}
/* cards */
.grid{display:grid;gap:18px}
.g3{grid-template-columns:repeat(3,1fr)}
.g2{grid-template-columns:repeat(2,1fr)}
@media(max-width:900px){.g3,.g2{grid-template-columns:1fr}.nav-links a:not(.keep){display:none}}
.card{border:1px solid var(--border);border-radius:14px;background:var(--card);padding:28px}
.card h3{font-size:17.5px;font-weight:600;margin:14px 0 10px}
.card p{font-size:15.5px;color:var(--muted)}
.card .ic{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;border:1px solid var(--border);background:var(--card2)}
.card .ic svg{width:19px;height:19px;stroke:var(--cyan);fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
/* memory rows */
.rows{border:1px solid var(--border);border-radius:14px;overflow:hidden}
.row{display:grid;grid-template-columns:200px 1fr;gap:24px;padding:22px 28px;border-bottom:1px solid var(--border);background:var(--card)}
.row:last-child{border-bottom:0}
.row b{font-family:var(--mono);font-size:13px;letter-spacing:.14em;color:var(--text);padding-top:4px}
.row p{font-size:16px;color:var(--muted)}
.row code{font-family:var(--mono);font-size:13px;color:var(--faint)}
@media(max-width:760px){.row{grid-template-columns:1fr;gap:8px}}
/* diagram */
.diagram{border:1px solid var(--border);border-radius:16px;background:radial-gradient(120% 140% at 62% 0%,#14141b,#0b0b0f 70%);padding:34px 20px 24px}
.diagram svg{width:100%;height:auto;display:block}
.flow .dash-slow{animation:dashmove 2.6s linear infinite}
.flow .pulse{animation:pulse 2.2s ease-out infinite}
.flow .halo{animation:halo 3.6s ease-in-out infinite}
@keyframes dashmove{to{stroke-dashoffset:-26}}
@keyframes pulse{0%,100%{opacity:.5}50%{opacity:0} }
@keyframes halo{0%,100%{opacity:.35}50%{opacity:.65}}
@media(prefers-reduced-motion:reduce){.flow .dash-slow,.flow .pulse,.flow .halo{animation:none}.flow .pkt{display:none}}
.cap{display:flex;justify-content:space-between;margin-top:14px;font-family:var(--mono);font-size:12.5px;letter-spacing:.12em;color:var(--faint)}
/* table */
.tbl{width:100%;border-collapse:collapse;border:1px solid var(--border);border-radius:14px;overflow:hidden;font-size:15.5px}
.tbl th{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--faint);text-align:left;padding:14px 22px;background:var(--card2);border-bottom:1px solid var(--border);font-weight:400}
.tbl td{padding:15px 22px;border-bottom:1px solid var(--border);color:var(--muted)}
.tbl tr:last-child td{border-bottom:0}
.tbl td:first-child{color:var(--text);font-family:var(--mono);font-size:14px}
.tbl .ok{color:var(--green)}
/* steps */
.steps{counter-reset:s;display:grid;gap:14px;max-width:720px}
.steps li{list-style:none;border:1px solid var(--border);border-radius:14px;background:var(--card);padding:19px 24px;font-size:16.5px;color:var(--muted);display:flex;gap:16px}
.steps li::before{counter-increment:s;content:counter(s,decimal-leading-zero);font-family:var(--mono);color:var(--green);font-size:14px;padding-top:3px}
.code-inline{font-family:var(--mono);font-size:13.5px;color:#c9d1d9;background:var(--card2);border:1px solid var(--border);border-radius:8px;padding:3px 9px}
.note{margin-top:28px;border:1px solid var(--border);border-radius:14px;background:var(--card);padding:18px 22px;font-size:15px;color:var(--muted)}
.note b{color:var(--text)}
/* footer */
footer{padding:64px 0 72px;color:var(--faint);font-size:14.5px}
.f-in{display:flex;gap:32px;flex-wrap:wrap;align-items:center}
.f-in .brand{font-size:14px}
.f-note{margin-top:20px;font-family:var(--mono);font-size:12.5px;line-height:1.7}
.f-note a{color:var(--muted)}
`;

const icon = (d) => `<span class="ic"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`;

const I = {
  memory: icon("M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5M5 8v8m14-8v8"),
  voice: icon("M12 3v10m0 0a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v4a3 3 0 0 0 3 3Zm6-3a9 9 0 0 1-18 0m9 9v3"),
  club: icon("M17 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m16-1v-1a4 4 0 0 0-2-3.46M15 4a4 4 0 0 1 0 8m2 8h4v-1a4 4 0 0 0-2-3.46"),
  image: icon("M4 5h16v14H4zM4 15l4-4 4 4m2-2 3-3 3 3M9 9.5a1 1 0 1 0 0-.01"),
  bolt: icon("M13 2 4 14h6l-1 8 9-12h-6l1-8Z"),
  shield: icon("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Zm-3 9 2.2 2.2L15.5 10"),
};

function diagram(lang) {
  const ru = lang === "ru";
  const s = ru
    ? {
        vps: "ТВОЙ VPS · 127.0.0.1",
        users: "УЧАСТНИКИ КЛУБА", each: "свой лимит и память",
        tg: "TELEGRAM", agent: "GIGAFLOW AGENT", vault: "VAULT",
        cap1: "ОДИН VPS, БЕЗ ДОМЕНА И ВЕБХУКОВ", cap2: "ОБНОВЛЕНИЕ — ОДНА КОМАНДА",
        api: "GIGACHAT API", apiSub: "OAuth · токен 30 мин",
        models: ["2-Pro", "2-Max", "3-Lightning", "3-Ultra"],
        chips: ["allowlist", "лимиты", "очередь"], agentSub: "инструменты · память · cron",
        tgSub: "голос · текст · фото", poll: "long-poll",
        l1: "сообщение", l2: "запрос к GigaChat", l3: "ответ · карточки",
        night: "ночной rollup", tree: ["CORE.md", "PERSONA.md", "daily/", "cards/"],
        legend: "потоки",
      }
    : {
        vps: "YOUR VPS · 127.0.0.1",
        users: "CLUB MEMBERS", each: "own limits and memory",
        tg: "TELEGRAM", agent: "GIGAFLOW AGENT", vault: "VAULT",
        cap1: "ONE VPS, NO DOMAIN, NO WEBHOOKS", cap2: "UPDATE IS ONE COMMAND",
        api: "GIGACHAT API", apiSub: "OAuth · 30 min token",
        models: ["2-Pro", "2-Max", "3-Lightning", "3-Ultra"],
        chips: ["allowlist", "limits", "queue"], agentSub: "tools · memory · cron",
        tgSub: "voice · text · photo", poll: "long-poll",
        l1: "message", l2: "GigaChat request", l3: "reply · cards",
        night: "nightly rollup", tree: ["CORE.md", "PERSONA.md", "daily/", "cards/"],
        legend: "flows",
      };
  const mono = 'font-family="ui-monospace,Menlo,monospace"';
  const G = "#21a038", C = "#21d4fd", V = "#6a5cff", W = "#5a5a66";
  const tw = (t, fs = 10) => t.length * fs * 0.585;
  const node = (x, y, w, h, stroke = "rgba(255,255,255,.14)", sw = 1.2) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="13" fill="url(#ng)" stroke="${stroke}" stroke-width="${sw}" filter="url(#sh)"/>
    <rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${(h - 2) / 2}" rx="12" fill="url(#hl)"/>`;
  const arrow = (id, color) =>
    `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="${color}"/></marker>`;
  const wire = (d, color, dur, begin) =>
    `<path d="${d}" stroke="${color}" stroke-width="5" opacity=".14" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="${color}" stroke-width="1.6" fill="none" stroke-linecap="round" marker-end="url(#ah-${color.slice(1)})"/>
    <circle class="pkt" r="3.2" fill="${color}" filter="url(#pg)"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${d}"/></circle>`;
  const user = (x, y, ini, color) => `
    <circle cx="${x}" cy="${y}" r="23" fill="url(#ng)" stroke="rgba(255,255,255,.14)" filter="url(#sh)"/>
    <circle cx="${x}" cy="${y}" r="23" fill="none" stroke="${color}" stroke-width="1.2" opacity=".55"/>
    <text x="${x}" y="${y + 5}" fill="${color}" text-anchor="middle" font-size="13" ${mono}>${ini}</text>`;
  const chip = (x, y, label, fs = 11) => {
    const w = tw(label, fs) + 16;
    return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="8" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.12)"/>
    <text x="${x + w / 2}" y="${y + 17}" fill="#9d9da8" text-anchor="middle" font-size="${fs}" ${mono}>${label}</text>`;
  };
  const mchip = (x, label) => {
    const w = tw(label, 10.5) + 16;
    return `<rect x="${x}" y="72" width="${w}" height="24" rx="8" fill="rgba(33,212,253,.1)" stroke="rgba(33,212,253,.4)"/>
    <text x="${x + w / 2}" y="88" fill="${C}" text-anchor="middle" font-size="10.5" ${mono}>${label}</text>`;
  };
  const rowX = (labels, center, gap, fs = 11) => {
    let x = center - (labels.reduce((a, c) => a + tw(c, fs) + 16, 0) + (labels.length - 1) * gap) / 2;
    return labels.map((c) => { const el = [c, x]; x += tw(c, fs) + 16 + gap; return el; });
  };
  const legItem = (x, c, label) => `
    <path d="M${x} 388 H ${x + 30}" stroke="${c}" stroke-width="5" opacity=".16" stroke-linecap="round"/>
    <path d="M${x} 388 H ${x + 30}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
    <text x="${x + 40}" y="392" fill="#9d9da8" font-size="12" ${mono}>${label}</text>`;
  const tree = s.tree
    .map((f, i) => `<text x="772" y="${212 + i * 22}" font-size="12" ${mono}><tspan fill="${W}">${i === s.tree.length - 1 ? "└── " : "├── "}</tspan><tspan fill="#b9b9c2">${f}</tspan></text>`)
    .join("");
  return `<div class="diagram flow"><svg viewBox="0 0 960 404" role="img">
  <defs>
    <linearGradient id="ng" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#17171e"/><stop offset="1" stop-color="#0d0d11"/>
    </linearGradient>
    <linearGradient id="hl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgba(255,255,255,.06)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </linearGradient>
    <linearGradient id="gg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="rgba(33,160,56,.9)"/><stop offset="1" stop-color="rgba(106,92,255,.9)"/>
    </linearGradient>
    <radialGradient id="vg" cx=".5" cy=".28" r=".9">
      <stop offset="0" stop-color="rgba(106,92,255,.09)"/><stop offset=".55" stop-color="rgba(33,212,253,.035)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="1.2" cy="1.2" r="1.1" fill="rgba(255,255,255,.05)"/>
    </pattern>
    <filter id="sh" x="-30%" y="-30%" width="160%" height="180%">
      <feDropShadow dx="0" dy="5" stdDeviation="9" flood-color="#000" flood-opacity=".55"/>
    </filter>
    <filter id="pg" x="-150%" y="-150%" width="400%" height="400%">
      <feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="halo" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="7"/>
    </filter>
    ${arrow("ah-21a038", G)}${arrow("ah-21d4fd", C)}${arrow("ah-6a5cff", V)}${arrow("ah-4b4b55", "#8a8a95")}
  </defs>

  <rect x="0" y="0" width="960" height="404" fill="url(#vg)"/>
  <rect x="14" y="10" width="932" height="384" rx="14" fill="url(#dots)"/>

  <rect x="420" y="112" width="520" height="260" rx="18" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.16)" stroke-dasharray="6 7"/>
  <rect x="764" y="104" width="168" height="15" fill="#101013"/>
  <text x="926" y="115" fill="${W}" text-anchor="end" font-size="10.5" letter-spacing="1.5" ${mono}>${s.vps}</text>

  <g>
    ${user(74, 200, "A", C)}${user(106, 176, "M", G)}${user(138, 200, "K", V)}${user(106, 244, "D", "#ececee")}
    <circle cx="106" cy="212" r="62" fill="none" stroke="rgba(255,255,255,.06)"/>
    <text x="106" y="302" fill="#ececee" text-anchor="middle" font-size="13" letter-spacing="2.5" ${mono}>${s.users}</text>
    <text x="106" y="322" fill="${W}" text-anchor="middle" font-size="11.5" ${mono}>${s.each}</text>
  </g>

  ${node(196, 162, 186, 118)}
  <text x="289" y="202" fill="#ececee" text-anchor="middle" font-size="15" letter-spacing="2.5" ${mono}>${s.tg}</text>
  <text x="289" y="224" fill="#8a8a95" text-anchor="middle" font-size="11.5" ${mono}>${s.poll}</text>
  <text x="289" y="248" fill="${W}" text-anchor="middle" font-size="11.5" ${mono}>${s.tgSub}</text>

  ${node(442, 12, 260, 98, "rgba(33,212,253,.45)")}
  <text x="572" y="42" fill="#ececee" text-anchor="middle" font-size="15" letter-spacing="2.5" ${mono}>${s.api}</text>
  <text x="572" y="61" fill="${W}" text-anchor="middle" font-size="11.5" ${mono}>${s.apiSub}</text>
  ${rowX(s.models, 572, 6, 10.5).map(([c, x]) => mchip(x, c)).join("")}

  <rect class="halo" x="440" y="150" width="264" height="142" rx="16" fill="none" stroke="url(#gg)" stroke-width="3" filter="url(#halo)" opacity=".5"/>
  <rect x="436" y="146" width="272" height="150" rx="14" fill="url(#ng)" stroke="url(#gg)" stroke-width="1.6" filter="url(#sh)"/>
  <rect x="437" y="147" width="270" height="75" rx="13" fill="url(#hl)"/>
  <circle cx="458" cy="181" r="4" fill="${G}"/>
  <circle class="pulse" cx="458" cy="181" r="4" fill="${G}" opacity=".5"/>
  <text x="580" y="187" fill="#ececee" text-anchor="middle" font-size="16" letter-spacing="2.5" ${mono}>${s.agent}</text>
  ${rowX(s.chips, 572, 8).map(([c, x]) => chip(x, 204, c)).join("")}
  <text x="572" y="268" fill="${W}" text-anchor="middle" font-size="12" ${mono}>${s.agentSub}</text>

  ${node(756, 136, 176, 170, "rgba(33,160,56,.5)")}
  <text x="844" y="164" fill="#ececee" text-anchor="middle" font-size="15" letter-spacing="2.5" ${mono}>${s.vault}</text>
  <text x="772" y="188" fill="${C}" font-size="12" ${mono}>users/&lt;id&gt;/</text>
  ${tree}

  ${node(756, 322, 176, 44)}
  <text x="772" y="349" font-size="12" ${mono}><tspan fill="#ececee">04:00</tspan><tspan fill="${W}"> · ${s.night}</tspan></text>
  <path class="dash-slow" d="M844 306 V 318" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 6" fill="none" marker-end="url(#ah-4b4b55)"/>
  <path class="dash-slow" d="M756 344 C 712 344, 688 326, 676 300" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 6" fill="none" marker-end="url(#ah-4b4b55)"/>

  ${wire("M162 202 C 176 198, 184 196, 192 194", G, 2.4, 0)}
  ${wire("M196 252 C 180 258, 168 260, 148 258", V, 2.4, 1.2)}
  ${wire("M382 196 C 404 192, 416 190, 432 188", G, 2, 0)}
  ${wire("M436 254 C 416 258, 404 260, 386 258", V, 2, 1)}
  ${wire("M540 110 V 142", C, 1.7, 0)}
  ${wire("M604 142 V 114", C, 1.7, 0.85)}
  ${wire("M708 221 H 752", V, 1.5, 0)}

  <text x="40" y="392" fill="${W}" font-size="12" letter-spacing="2.5" ${mono}><tspan fill="${G}">// </tspan>${s.legend}</text>
  ${legItem(150, G, s.l1)}
  ${legItem(400, C, s.l2)}
  ${legItem(680, V, s.l3)}
</svg></div>
<div class="cap"><span>${s.cap1}</span><span>${s.cap2}</span></div>`;
}function page(lang) {
  const ru = lang === "ru";
  // EN живёт в /en/, RU в /ru/; корень — языковой гейт. Ассеты у обеих на уровень выше.
  const A = "../";
  const other = ru ? "../en/" : "../ru/";
  const t = ru ? {
    nav: ["Возможности", "Память", "Клуб", "Установка"],
    badge: "портфолио-проект · работает на GigaChat",
    h1: 'Личный ИИ-ассистент в Telegram,<br>на моделях <em>GigaChat</em>',
    sub: "Голосовые, фото и пересланные посты становятся markdown-карточками в твоём Obsidian-хранилище. Клуб на один общий ключ: у каждого своя память и дневные лимиты. Всё — на своём VPS.",
    cta1: "Установить за 5 минут", cta2: "Код на GitHub",
    k_feat: "возможности", h_feat: "Всё, что умеет Гига",
    lead_feat: "Полный набор апстрима плюс клубный режим и глубокая интеграция GigaChat — перевод форматов живёт в одном модуле, агент разницы не замечает.",
    cards: [
      [I.memory, "Память-хранилище", "Каждый день — дословный лог; ночью сворачивается в карточки. Открывается в Obsidian."],
      [I.voice, "Голос и фото", "Голосовые расшифровывает сама модель GigaChat (audio-attachments), фото — тем же ключом, без Deepgram."],
      [I.club, "Клуб на один ключ", "Один бот на компанию: у каждого своя память users/<id>, лимиты 100 сообщ / 150k токенов в день."],
      [I.image, "Генерация картинок", "Встроенная text2image: попроси «нарисуй» — вернётся PNG прямо в чат."],
      [I.bolt, "Инструменты и напоминания", "Задачи, cron-напоминания, поиск по памяти, веб-поиск — всё из чата."],
      [I.shield, "Всё на своём сервере", "Long-poll без домена и вебхуков; ключи и память не покидают твой VPS."],
    ],
    k_mem: "память", h_mem: "Дерево памяти",
    lead_mem: "День → неделя → месяц → год: сырой лог каждую ночь сворачивается в карточки и короткий CORE, который ездит в каждом промпте.",
    rows: [
      ["LEAVES", "Дословный транскрипт дня, включая ответы Гиги. Ничего не пересказывается на входе.", "daily/YYYY-MM-DD.md"],
      ["BRANCHES", "Выжимки складываются вверх каждую ночь в 04:00: день → неделя → месяц → год. Меняющиеся факты переписываются, а не копятся.", "summaries/ · weekly/ · monthly/ · yearly/"],
      ["TRUNK", "Сжатый профиль до 3600 знаков в каждом промпте + типизированные карточки: контакты, проекты, решения, идеи.", "CORE.md · cards/"],
      ["SEARCH", "BM25 на встроенном SQLite плюс переранжирование по графу связей; один ключ включает векторный гибрид.", "memory_search"],
    ],
    k_how: "как это работает", h_how: "Никаких доменов и посредников",
    lead_how: "Мост long-poll'ит Telegram, поэтому хватит любого дешёвого VPS. Приходящее складывается в память и расписание — всё на твоей машине.",
    k_club: "клубный режим", h_club: "Один бот — на всю команду",
    lead_club: "Физлицам GigaChat выдаёт один поток генерации: очередь встроена в провайдер, а каждый пользователь клуба живёт в своём пространстве.",
    club: [
      ["Своя память", "vault/users/<id>: личный CORE, дневники и карточки. Чужие диалоги не видны."],
      ["Дневные лимиты", "100 сообщений и 150k токенов на человека в сутки; владелец — без лимитов. Цифры меняются в .env."],
      ["Shell только владельцу", "Bash-инструмент на реальной ФС — по умолчанию разрешён лишь первому ID из allowlist."],
    ],
    k_giga: "модели", h_giga: "Каталог GigaChat",
    lead_giga: "Живой список тянется с API; переключение — кнопкой /model в Telegram. Freemium физлиц: 365 млн токенов на 12 месяцев.",
    th: ["Модель", "Характер", "Контекст", "Вход"],
    models: [
      ["GigaChat-3-Lightning", "быстрая, повседневная", "128k", "текст"],
      ["GigaChat-2-Pro", "инструкции, код — дефолт", "128k", "текст · фото · аудио"],
      ["GigaChat-2-Max", "сложные творческие задачи", "128k", "текст · фото · аудио"],
      ["GigaChat-3-Ultra", "freemium-флагман", "128k", "текст"],
    ],
    k_install: "установка", h_install: "Подъём за пять минут",
    steps: [
      "Получи ключ в <a class='code-inline' href='#'>Studio → Настройки API → Получить ключ</a> и токен бота у @BotFather.",
      "На чистом Ubuntu-VPS выполни команду справа — инсталлер поставит Node 24, сертификат НУЦ Минцифры и systemd-юниты.",
      "Напиши боту в Telegram: он подхватит твой ID, сеет личную память — и Гига отвечает.",
    ],
    env: "…в .env останется: MODEL_PROVIDER=gigachat · GIGACHAT_API_KEY · лимиты клуба · NODE_EXTRA_CA_CERTS",
    k_sec: "безопасность", h_sec: "Fail-closed с обеих сторон",
    sec_p: "Незнакомый Telegram-ID дропается до любого вызова модели. Исходящие проходят сканер секретов. Телеметрия апстрима выключена по умолчанию.",
    f_note: "Учебный проект для портфолио. Не аффилирован со Сбером; GigaChat — товарный знак ПАО Сбербанк. Апстрим: <a href='https://github.com/smixs/iva-agent'>iva-agent</a> (MIT), фреймворк eve.",
  } : {
    nav: ["Features", "Memory", "Club", "Install"],
    badge: "portfolio project · runs on GigaChat",
    h1: 'A personal AI assistant in Telegram,<br>on <em>GigaChat</em> models',
    sub: "Voice notes, photos and forwarded posts become markdown cards in your own Obsidian vault. One shared key serves the whole club: each member gets private memory and daily limits. Everything on your VPS.",
    cta1: "Install in 5 minutes", cta2: "Source on GitHub",
    k_feat: "features", h_feat: "What Giga does",
    lead_feat: "The full upstream toolkit plus club mode and a deep GigaChat integration — the wire-format translation lives in one module; the agent never notices.",
    cards: [
      [I.memory, "Vault memory", "Each day lands as a word-for-word log; nights fold it into cards. Opens in Obsidian."],
      [I.voice, "Voice and photos", "GigaChat itself transcribes voice notes (audio attachments); photos use the same key — no Deepgram bill."],
      [I.club, "Club on one key", "One bot for the whole crew: private vaults users/<id>, limits of 100 messages / 150k tokens a day."],
      [I.image, "Image generation", "Built-in text2image: ask it to draw — a PNG lands right in the chat."],
      [I.bolt, "Tools and reminders", "Tasks, cron reminders, memory search, web search — all from the chat."],
      [I.shield, "Self-hosted", "Long-poll, no domain, no webhooks; keys and memory never leave your VPS."],
    ],
    k_mem: "memory", h_mem: "The memory tree",
    lead_mem: "Day → week → month → year: the raw log is folded nightly into cards and a short CORE that rides in every prompt.",
    rows: [
      ["LEAVES", "The word-for-word transcript of each day, Giga's replies included. Nothing is paraphrased on arrival.", "daily/YYYY-MM-DD.md"],
      ["BRANCHES", "Summaries fold upward every night at 04:00: day → week → month → year. Facts that change get rewritten, not piled up.", "summaries/ · weekly/ · monthly/ · yearly/"],
      ["TRUNK", "A distilled profile under 3,600 characters that rides in every prompt, plus typed cards: contacts, projects, decisions, ideas.", "CORE.md · cards/"],
      ["SEARCH", "BM25 on Node's built-in SQLite plus a link-graph rerank; one key turns on the vector hybrid.", "memory_search"],
    ],
    k_how: "how it works", h_how: "No domain, no middleman",
    lead_how: "The bridge long-polls Telegram, so any cheap VPS is enough. Incoming becomes memory and schedule — everything on your box.",
    k_club: "club mode", h_club: "One bot for the whole crew",
    lead_club: "Individual GigaChat accounts get a single generation stream: the queue lives inside the provider, and every club member stays in their own space.",
    club: [
      ["Private memory", "vault/users/<id>: personal CORE, dailies and cards. Other members' dialogs are invisible."],
      ["Daily limits", "100 messages and 150k tokens per person per day; the owner is unlimited. Numbers live in .env."],
      ["Shell for the owner", "The bash tool runs on the real filesystem — by default only the first allowlist ID may call it."],
    ],
    k_giga: "models", h_giga: "The GigaChat catalog",
    lead_giga: "The live list is fetched from the API; switching is one /model button in Telegram. Freemium for individuals: 365M tokens for 12 months.",
    th: ["Model", "Character", "Context", "Input"],
    models: [
      ["GigaChat-3-Lightning", "fast, everyday", "128k", "text"],
      ["GigaChat-2-Pro", "instructions, code — default", "128k", "text · photo · audio"],
      ["GigaChat-2-Max", "hard creative tasks", "128k", "text · photo · audio"],
      ["GigaChat-3-Ultra", "freemium flagship", "128k", "text"],
    ],
    k_install: "install", h_install: "Up in five minutes",
    steps: [
      "Get the key in <a class='code-inline' href='#'>Studio → API settings → Get key</a> and a bot token from @BotFather.",
      "On a fresh Ubuntu VPS run the command on the right — the installer brings Node 24, the Russian trusted root CA and systemd units.",
      "Message the bot on Telegram: it picks up your ID, seeds your private memory — and Giga answers.",
    ],
    env: "…left in .env: MODEL_PROVIDER=gigachat · GIGACHAT_API_KEY · club limits · NODE_EXTRA_CA_CERTS",
    k_sec: "security", h_sec: "Fail-closed on both sides",
    sec_p: "An unknown Telegram ID is dropped before any model call. Outbound traffic passes a secret scanner. Upstream telemetry is off by default.",
    f_note: "Portfolio learning project. Not affiliated with Sber; GigaChat is a trademark of Sberbank PJSC. Upstream: <a href='https://github.com/smixs/iva-agent'>iva-agent</a> (MIT), eve framework.",
  };

  const curl = `curl -fsSL ${RAW}/install.sh | bash`;
  const navLinks = t.nav
    .map((n, i) => `<a href="#${["features", "memory", "club", "install"][i]}">${n}</a>`)
    .join("");
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${ru ? "Гига (GigaFlow) — личный ИИ-ассистент в Telegram на GigaChat" : "Giga (GigaFlow) — personal AI assistant in Telegram on GigaChat"}</title>
<meta name="description" content="${t.sub}">
<meta property="og:title" content="GigaFlow">
<meta property="og:description" content="${t.sub}">
<meta property="og:image" content="${PAGES}/brand/og-dark.png">
<link rel="icon" type="image/svg+xml" href="${A}favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="${A}favicon-32.png">
<link rel="apple-touch-icon" href="${A}apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geologica:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
<header class="nav"><div class="wrap nav-in">
  <a class="brand" href="#">${MARK}<span>GIGAFLOW</span></a>
  <nav class="nav-links">${navLinks}<a class="lang keep" href="${other}" onclick="try{localStorage.setItem('gf-lang','${ru ? "en" : "ru"}')}catch(e){}">${ru ? "EN" : "RU"}</a><a class="nav-gh keep" href="${REPO}" target="_blank" rel="noopener">GitHub</a></nav>
</div></header>

<main>
<section class="hero" style="border-bottom:1px solid var(--border)"><div class="wrap hero-in">
  <h1>${t.h1}</h1>
  <p class="sub">${t.sub}</p>
  <div class="cta"><a class="btn primary" href="#install">${t.cta1}</a><a class="btn" href="${REPO}" target="_blank" rel="noopener">${t.cta2}</a></div>
  <div class="term"><div class="term-bar"><i></i><i></i><i></i><span>bash</span><button class="copy" data-copy="${curl}">copy</button></div><pre><span class="p">$</span> ${curl}</pre></div>
</div></section>

<section id="features"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_feat}</div><h2>${t.h_feat}</h2><p class="lead">${t.lead_feat}</p>
  <div class="grid g3">${t.cards.map(([ic, h, p]) => `<div class="card">${ic}<h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
</div></section>

<section id="memory"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_mem}</div><h2>${t.h_mem}</h2><p class="lead">${t.lead_mem}</p>
  <div class="rows">${t.rows.map(([b, p, c]) => `<div class="row"><b>${b}</b><div><p>${p}</p><code>${c}</code></div></div>`).join("")}</div>
</div></section>

<section id="how"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_how}</div><h2>${t.h_how}</h2><p class="lead">${t.lead_how}</p>
  ${diagram(lang)}
</div></section>

<section id="club"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_club}</div><h2>${t.h_club}</h2><p class="lead">${t.lead_club}</p>
  <div class="grid g3">${t.club.map(([h, p]) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
</div></section>

<section id="models"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_giga}</div><h2>${t.h_giga}</h2><p class="lead">${t.lead_giga}</p>
  <table class="tbl"><thead><tr>${t.th.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
  <tbody>${t.models.map((m) => `<tr>${m.map((c, i) => `<td${i === 0 ? "" : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
</div></section>

<section id="install"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_install}</div><h2>${t.h_install}</h2><p class="lead"></p>
  <ol class="steps">${t.steps.map((s) => `<li><span>${s}</span></li>`).join("")}</ol>
  <div class="note mono">${t.env}</div>
</div></section>

<section id="security"><div class="wrap">
  <div class="k"><b>//</b> ${t.k_sec}</div><h2>${t.h_sec}</h2><p class="lead" style="margin-bottom:0">${t.sec_p}</p>
</div></section>
</main>

<footer><div class="wrap">
  <div class="f-in"><a class="brand" href="#">${MARK}<span>GIGAFLOW</span></a><a href="${REPO}" target="_blank" rel="noopener">GitHub</a><a href="#install">${t.k_install}</a><a class="lang" href="${other}" onclick="try{localStorage.setItem('gf-lang','${ru ? "en" : "ru"}')}catch(e){}">${ru ? "EN" : "RU"}</a></div>
  <p class="f-note">${t.f_note}</p>
</div></footer>
<script>document.querySelectorAll(".copy").forEach(b=>b.addEventListener("click",()=>{navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.textContent="copied";setTimeout(()=>b.textContent="copy",1500)})}));</script>
</body>
</html>`;
}

mkdirSync("docs/en", { recursive: true });
writeFileSync("docs/en/index.html", page("en"));
writeFileSync("docs/ru/index.html", page("ru"));

// Корень — языковой гейт: сохранённый выбор сильнее, иначе по языку браузера
// (ru* → русская версия). Без JS — EN по умолчанию. Никакой геометрии на сервере:
// Pages статический.
writeFileSync(
  "docs/index.html",
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>GigaFlow</title>
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<script>
(function () {
  var saved = null;
  try { saved = localStorage.getItem("gf-lang"); } catch (e) {}
  var nav = (navigator.language || "").toLowerCase();
  var ru = saved ? saved === "ru" : nav.indexOf("ru") === 0 || nav.indexOf("be") === 0 || nav.indexOf("uk") === 0;
  location.replace(ru ? "ru/" : "en/");
})();
</script>
<noscript><meta http-equiv="refresh" content="0;url=en/"></noscript>
</head>
<body style="background:#09090b;color:#9d9da8;font:14px/1.6 ui-monospace,Menlo,monospace;display:grid;place-items:center;min-height:100vh">
<p>EN: <a style="color:#ececee" href="en/">english</a> · RU: <a style="color:#ececee" href="ru/">русский</a></p>
</body>
</html>
`,
);
// Прежняя EN-страница в корне больше не нужна — переехала в /en/.
if (existsSync("docs/en")) try { unlinkSync("docs/en/.gitkeep"); } catch {}
console.log("site v2 written: docs/index.html (gate), docs/en/index.html, docs/ru/index.html");
// Оставшиеся апстримовые webp больше нигде не используются сайтом — сносим.
for (const f of [
  "docs/iva-hero.webp", "docs/iva-memory-tree.webp", "docs/iva-flow.webp",
  "docs/iva-use-cases.webp", "docs/iva-menu.webp", "docs/iva-userbot.webp",
  "docs/iva-security-gate.webp", "docs/iva-og.jpg",
  "assets/iva-flow.webp", "assets/iva-memory-tree.webp", "assets/iva-security-gate.webp",
  "assets/iva-use-cases.webp", "assets/iva-userbot.webp",
])
  if (existsSync(f)) {
    unlinkSync(f);
    console.log("removed:", f);
  }
console.log("site v2 written: docs/index.html, docs/ru/index.html");
