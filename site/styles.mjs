// GigaFlow design system — one shared stylesheet, inlined into every page.
// Light paper base, deep green ink, single green accent, dark service bands.
export const css = /* css */ `
:root{
  /* neutrals (70–90%) */
  --bg:#F4F6EF; --surface:#FBFCF8; --surface-2:#ECF0E4;
  --fg:#10231C; --muted:#54655C; --border:rgba(16,35,28,.16);
  /* dark band */
  --dark:#0C1512; --dark-2:#122019; --dark-fg:#E9F1EB; --dark-muted:#9CB2A5; --dark-border:rgba(255,255,255,.11);
  /* accent (5–10%) — green family only */
  --accent:#00805C; --accent-strong:#0A6B4F; --accent-bright:#00C26E; --lime:#C9F894;
  /* semantic */
  --success:#178A4C; --warn:#9A6A08; --danger:#A63A2E;
  /* type */
  --font-display:Georgia,"Times New Roman",serif;
  --font-body:-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  --font-mono:ui-monospace,"Cascadia Code",Consolas,"Courier New",monospace;
  --mark-core:#F4F6EF;
}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{animation:none!important;transition:none!important}}
body{margin:0;background:var(--bg);color:var(--fg);font:400 16px/1.6 var(--font-body)}
img,svg{max-width:100%;height:auto;display:block}
a{color:inherit;text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:2px}
::selection{background:var(--lime);color:var(--fg)}
.wrap{max-width:1080px;margin:0 auto;padding:0 clamp(16px,4vw,32px)}
.narrow{max-width:72ch}
/* ---------- header ---------- */
.top{background:var(--bg);border-bottom:1px solid var(--border);position:sticky;top:0;z-index:9}
.top-in{display:flex;align-items:center;gap:20px;min-height:58px}
.brand{display:flex;align-items:center;gap:10px;font:700 19px/1 var(--font-display);letter-spacing:-.01em;color:var(--fg)}
.brand svg{width:26px;height:26px;color:var(--accent)}
.brand:hover{text-decoration:none}
.nav{display:flex;align-items:center;gap:4px;margin-left:8px;flex-wrap:wrap}
.nav a{display:inline-flex;align-items:center;min-height:32px;padding:4px 10px;border-radius:8px;font-weight:600;font-size:14px;color:var(--muted)}
.nav a[aria-current="page"]{color:var(--fg);background:var(--surface-2)}
.nav a:hover{color:var(--fg);text-decoration:none;background:var(--surface-2)}
.top-end{margin-left:auto;display:flex;align-items:center;gap:10px}
.lang{display:flex;border:1px solid var(--border);border-radius:9px;overflow:hidden}
.lang a{min-height:30px;padding:3px 10px;font:600 13px/1.5 var(--font-mono);letter-spacing:.06em;color:var(--muted)}
.lang a[aria-current="true"]{background:var(--fg);color:var(--bg)}
.gh{font:600 13px/1.5 var(--font-mono);letter-spacing:.02em;color:var(--muted);min-height:30px;display:inline-flex;align-items:center}
.cta{display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:6px 16px;border-radius:10px;background:var(--accent);color:#fff;font-weight:700;font-size:14px;letter-spacing:.02em}
.cta:hover{background:var(--accent-strong);text-decoration:none}
.cta svg{width:16px;height:16px}
/* ---------- hero ---------- */
.hero{background:var(--dark);color:var(--dark-fg)}
.hero-in{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:clamp(24px,5vw,64px);align-items:center;padding-block:clamp(40px,7vw,84px)}
.eyebrow{font:600 12px/1 var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--accent-bright)}
.hero h1{font:700 clamp(34px,5vw,58px)/1.08 var(--font-display);letter-spacing:-.02em;margin:14px 0 16px;color:#F2F7F1}
.hero .lead{color:var(--dark-muted);font-size:clamp(16px,1.6vw,18px);max-width:56ch;margin:0 0 24px}
.hero .cta-row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.cta.ghost{background:transparent;border:1px solid var(--dark-border);color:var(--dark-fg)}
.cta.ghost:hover{border-color:var(--dark-muted)}
.hero figure{margin:0;color:var(--dark-fg)}
.hero figcaption,.figcap{font:400 14px/1.5 var(--font-mono);letter-spacing:.02em;color:var(--dark-muted);margin-top:10px}
.page.dark{background:var(--dark);color:var(--dark-fg)}
/* ---------- sections ---------- */
section.band{padding:clamp(40px,6vw,72px) 0;border-top:1px solid var(--border)}
section.band.dark{background:var(--dark);color:var(--dark-fg);border-top:none}
section.band.soft{background:var(--surface)}
h1.page-title{font:700 clamp(30px,4vw,44px)/1.12 var(--font-display);letter-spacing:-.02em;margin:10px 0 12px}
.page-head{padding-block:clamp(32px,5vw,56px) clamp(8px,1vw,12px)}
.kicker{font:600 12px/1 var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
h2{font:700 clamp(23px,2.6vw,30px)/1.2 var(--font-display);letter-spacing:-.01em;margin:0 0 14px}
h3{font:600 19px/1.3 var(--font-display);letter-spacing:-.005em;margin:26px 0 10px}
p{margin:0 0 14px;max-width:65ch}
.lead-p{font-size:18px;color:var(--muted);max-width:62ch}
.doc p,.doc li{max-width:70ch}
/* ---------- cards ---------- */
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:20px 0}
.card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:18px 18px 16px;display:flex;flex-direction:column;gap:8px}
.card h3{margin:0;font-size:17px;line-height:1.4}
.card p{margin:0;font-size:14.5px;color:var(--muted)}
.card a.more{margin-top:auto;display:inline-block;padding:8px 0;min-height:24px;font:600 13px/1.4 var(--font-mono);letter-spacing:.02em;color:var(--accent)}
.card.dark{background:var(--dark-2);border-color:var(--dark-border);color:var(--dark-fg)}
.card.dark p{color:var(--dark-muted)}
/* ---------- chat demo ---------- */
.chat{max-width:520px;margin:0;display:grid;gap:10px}
.bubble{max-width:85%;padding:12px 16px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-line}
.bubble.user{background:var(--lime);color:var(--fg);border-bottom-right-radius:4px;justify-self:end}
.bubble.bot{background:var(--dark-2);color:var(--dark-fg);border-bottom-left-radius:4px;justify-self:start}
.bubble.bot .svc{display:block;margin-top:8px;font:400 12px/1 var(--font-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--dark-muted)}
.demo-nav{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.demo-nav button{border:1px solid var(--dark-border);background:transparent;color:var(--dark-muted);font:600 13px/1 var(--font-mono);letter-spacing:.02em;padding:9px 13px;border-radius:18px;cursor:pointer;min-height:34px}
.demo-nav button[aria-pressed="true"]{background:var(--accent-bright);border-color:var(--accent-bright);color:#06130D}
/* ---------- lists / tables / code ---------- */
ul.ticks{list-style:none;padding:0;margin:16px 0;display:grid;gap:10px}
ul.ticks li{display:grid;grid-template-columns:18px 1fr;gap:12px;align-items:start;max-width:70ch}
ul.ticks li::before{content:"";width:18px;height:18px;margin-top:3px;background:var(--accent);border-radius:50%;
  -webkit-mask:center/contain no-repeat url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="black" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  mask:center/contain no-repeat url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="black" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');}
table{border-collapse:collapse;width:100%;margin:18px 0;font-size:14.5px}
th{text-align:left;font:600 12px/1.4 var(--font-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
th,td{padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:top}
td code, p code, li code{font:400 .92em var(--font-mono);background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:1px 6px;white-space:nowrap}
pre{background:var(--dark);color:var(--dark-fg);border-radius:12px;padding:18px 20px;overflow:auto;font:400 13.5px/1.6 var(--font-mono);margin:18px 0;max-width:100%}
pre code{background:none;border:none;padding:0;color:inherit;white-space:pre}
pre .c{color:var(--dark-muted)} pre .g{color:var(--accent-bright)} pre .y{color:var(--lime)}
blockquote{margin:18px 0;padding:4px 0 4px 18px;border-left:2px solid var(--accent);font-style:italic;color:var(--muted);max-width:62ch}
.note{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;margin:18px 0;font-size:14.5px;max-width:70ch}
.note b{font-weight:600}
/* ---------- docs layout ---------- */
.docs-grid{display:grid;grid-template-columns:230px minmax(0,1fr);gap:clamp(24px,4vw,56px);padding-block:32px 64px}
.side{border-right:1px solid var(--border);padding-right:18px;font-size:14px}
.side .grp{font:600 11px/1 var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:20px 0 8px}
.side .grp:first-child{margin-top:0}
.side a{display:block;padding:5px 8px;border-radius:7px;color:var(--muted);min-height:24px}
.side a:hover{color:var(--fg);background:var(--surface-2);text-decoration:none}
.side a[aria-current="page"]{color:var(--accent-strong);background:var(--surface-2);font-weight:600}
figure.fig{margin:22px 0;color:var(--fg)}
figure.fig figcaption{font:400 14px/1.5 var(--font-mono);letter-spacing:.02em;color:var(--muted);margin-top:10px}
.crumbs{font:400 12.5px/1.5 var(--font-mono);letter-spacing:.02em;color:var(--muted);margin-bottom:6px}
.crumbs a{color:var(--muted)} .crumbs a:hover{color:var(--fg)}
.pager{display:flex;justify-content:space-between;gap:12px;margin-top:36px;border-top:1px solid var(--border);padding-top:18px}
.pager a{font:600 13px/1.4 var(--font-mono);letter-spacing:.02em;color:var(--accent)}
/* ---------- footer ---------- */
footer.site{background:var(--dark);color:var(--dark-fg);margin-top:0}
.foot-in{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:clamp(20px,4vw,48px);padding-block:clamp(36px,5vw,56px) 28px}
.foot-in h3{font:600 12px/1 var(--font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--dark-muted);margin:0 0 14px}
.foot-in a{display:block;padding:4px 0;color:var(--dark-muted);min-height:24px}
.foot-in a:hover{color:var(--dark-fg);text-decoration:none}
.foot-brand p{color:var(--dark-muted);font-size:14px;max-width:34ch;margin:10px 0 0}
.foot-brand .brand{color:var(--dark-fg)}
.foot-brand .brand svg{color:var(--accent-bright)}
.fine{border-top:1px solid var(--dark-border);padding-block:18px 26px;display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;font:400 14px/1.6 var(--font-mono);letter-spacing:.02em;color:var(--dark-muted)}
/* ---------- toc strip ---------- */
.toc{display:flex;gap:6px;flex-wrap:wrap;margin:22px 0 6px}
.toc a{min-height:32px;display:inline-flex;align-items:center;padding:5px 12px;border:1px solid var(--border);border-radius:18px;font:600 13px/1 var(--font-mono);letter-spacing:.02em;color:var(--muted);background:var(--surface)}
.toc a:hover{color:var(--fg);border-color:var(--muted);text-decoration:none}
/* ---------- responsive ---------- */
@media (max-width:900px){
  .hero-in{grid-template-columns:1fr}
  .docs-grid{grid-template-columns:1fr}
  .side{border-right:none;border-bottom:1px solid var(--border);padding:0 0 16px;display:flex;flex-wrap:wrap;gap:2px 6px}
  .side .grp{width:100%;margin-top:10px}
  .side a{padding:4px 8px}
  .foot-in{grid-template-columns:1fr 1fr}
}
@media (max-width:720px){
  .top-in{flex-wrap:wrap;row-gap:6px;padding-block:8px}
  .gh{display:none}
  .cta{padding:6px 12px;font-size:13px;min-height:34px}
  .brand{font-size:17px}
  .lang a{padding:3px 8px}
}
@media (max-width:600px){
  .nav{display:none}
  .foot-in{grid-template-columns:1fr}
  .bubble{max-width:94%}
}
`;
