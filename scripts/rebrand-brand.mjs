// One-shot brand generator: GigaFlow mark (SVG) + PNG renders (favicons, OG-картинки)
// чистым Node — без внешних зависимостей. PNG пишется вручную (zlib + chunks).
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

// --- Палитра Disrupt/GigaFlow ----------------------------------------------------------------
const GREEN = [33, 160, 56]; // #21A038 — зелёный Сбера
const CYAN = [33, 212, 253]; // #21D4FD — GigaChat
const VIOLET = [106, 92, 255]; // #6A5CFF
const DARK = [10, 13, 18]; // #0A0D12
const LIGHT = [238, 241, 244];

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
];
// Градиент знака: зелёный → циан → фиолет (позиция 0..1).
function grad(t) {
  return t < 0.55 ? mix(GREEN, CYAN, t / 0.55) : mix(CYAN, VIOLET, (t - 0.55) / 0.45);
}

// --- Знак: две «ленты потока» ----------------------------------------------------------------
// Каноническая геометрия знака во viewBox 0 0 96 96: длинная лента (градиент) и
// короткая (зелёная) поверх, обе — повёрнутые скруглённые полосы.
function markSvg({ mono = null } = {}) {
  const band1 = mono
    ? `<path d="M14 76 L38 20 h16 L30 76 Z" fill="${mono}"/>`
    : `<path d="M14 76 L38 20 h16 L30 76 Z" fill="url(#g)"/>`;
  const band2 = `<path d="M52 76 L70 34 h16 L68 76 Z" fill="${mono ?? "#21A038"}"/>`;
  const dot = `<circle cx="78" cy="24" r="6" fill="${mono ?? "#21D4FD"}"/>`;
  const defs = mono
    ? ""
    : `<defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0">
         <stop offset="0" stop-color="#21A038"/><stop offset="0.55" stop-color="#21D4FD"/>
         <stop offset="1" stop-color="#6A5CFF"/></linearGradient></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${defs}${band1}${band2}${dot}</svg>`;
}

function logoSvg({ onDark }) {
  const textFill = onDark ? "#EEF1F4" : "#101418";
  const mark = markSvg({ mono: null }).replace(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">',
    '<g transform="translate(0,2) scale(0.96)">',
  ).replace("</svg>", "</g>");
  // Вордмарк — пути не конвертируем: логотип-картинка = знак; текст живёт в HTML рядом.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${mark}</svg>`;
}

// --- Пиксельный рендер: PNG без зависимостей --------------------------------------------------
function png(width, height, pixel) {
  const raw = Buffer.alloc(height * (1 + width * 3));
  let off = 0;
  for (let y = 0; y < height; y++) {
    raw[off++] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      raw[off++] = r;
      raw[off++] = g;
      raw[off++] = b;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crcTable = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
    const crc = (() => {
      let c = 0xffffffff;
      for (const byte of body) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    })();
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc);
    return Buffer.concat([len, body, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

// Знак в пикселях: две повёрнутые скруглённые полосы + точка. Расстояния считаем
// в системе координат 96×96 и сэмплируем с антиалиасингом 2×2.
function drawMark(size, { bg = null, mono = null } = {}) {
  const k = 96 / size;
  const sample = (px, py) => {
    // Координата и параметр градиента вдоль ленты.
    const inBand = (x, y, x0, y0, x1, y1, w) => {
      // Полоса = «капсула» между двумя параллельными отрезками: берём расстояние до
      // центральной линии с полутолщиной w/2 и скруглением на концах.
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const cx = x0 + t * dx;
      const cy = y0 + t * dy;
      const dist = Math.hypot(x - cx, y - cy);
      return { inside: dist <= w / 2, t };
    };
    const b1 = inBand(px * k, py * k, 22, 72, 42, 26, 15);
    const b2 = inBand(px * k, py * k, 60, 72, 74, 40, 15);
    const dot = Math.hypot(px * k - 76, py * k - 26) <= 7;
    if (b1.inside) return grad(b1.t);
    if (b2.inside) return mono ?? GREEN;
    if (dot) return mono ?? CYAN;
    return bg;
  };
  return png(size, size, (x, y) => {
    let acc = [0, 0, 0];
    let n = 0;
    for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const c = sample(x + ox, y + oy);
      const rgb = c ?? DARK;
      acc = [acc[0] + rgb[0], acc[1] + rgb[1], acc[2] + rgb[2]];
      n++;
    }
    return [Math.round(acc[0] / n), Math.round(acc[1] / n), Math.round(acc[2] / n)];
  });
}

// 5×7 пиксельный шрифт для OG-картинки (только нужные буквы).
const FONT = {
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  А: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function drawText(text, scale, color) {
  const width = text.length * 6 * scale - scale;
  const height = 7 * scale;
  const cells = new Set();
  [...text].forEach((ch, i) => {
    const glyph = FONT[ch] ?? FONT[ch.toUpperCase()] ?? FONT[" "];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (glyph[row][col] === "1")
          for (let sy = 0; sy < scale; sy++)
            for (let sx = 0; sx < scale; sx++)
              cells.add(`${i * 6 * scale + col * scale + sx},${row * scale + sy}`);
  });
  return { width, height, has: (x, y) => cells.has(`${x},${y}`), color };
}

function ogImage(file, { title, subtitle, onDark = true }) {
  const W = 1280;
  const H = 640;
  const bg = onDark ? DARK : LIGHT;
  const titleDraw = drawText(title, 12, onDark ? LIGHT : DARK);
  const subDraw = drawText(subtitle, 4, onDark ? [160, 170, 180] : [90, 100, 110]);
  const img = png(W, H, (x, y) => {
    // Фоновая сетка — терминальный мотив Disrupt.
    if (x % 64 === 0 || y % 64 === 0) {
      const base = bg;
      const c = mix(base, onDark ? [255, 255, 255] : [0, 0, 0], 0.05);
      return c;
    }
    // Знак слева.
    const markX = 90;
    const markY = (H - 240) / 2;
    if (x >= markX && x < markX + 240 && y >= markY && y < markY + 240) {
      const px = (x - markX) / 2.5;
      const py = (y - markY) / 2.5;
      const inBand = (bx0, by0, bx1, by1, w) => {
        const dx = bx1 - bx0;
        const dy = by1 - by0;
        const len2 = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((px - bx0) * dx + (py - by0) * dy) / len2));
        const dist = Math.hypot(px - (bx0 + t * dx), py - (by0 + t * dy));
        return { inside: dist <= w / 2, t };
      };
      const b1 = inBand(22, 72, 42, 26, 15);
      const b2 = inBand(60, 72, 74, 40, 15);
      const dot = Math.hypot(px - 76, py - 26) <= 7;
      if (b1.inside) return grad(b1.t);
      if (b2.inside) return GREEN;
      if (dot) return CYAN;
    }
    // Заголовок и подпись.
    const tx = 380;
    const ty = (H - titleDraw.height) / 2 - 30;
    if (x >= tx && x < tx + titleDraw.width && y >= ty && y < ty + titleDraw.height) {
      // Цвет заголовка — градиент по x.
      const gx = (x - tx) / titleDraw.width;
      if (titleDraw.has(x - tx, y - ty)) return grad(gx);
    }
    const sx = 384;
    const sy = ty + titleDraw.height + 36;
    if (x >= sx && x < sx + subDraw.width && y >= sy && y < sy + subDraw.height) {
      if (subDraw.has(x - sx, y - sy)) return subDraw.color;
    }
    // Нижняя градиентная полоса.
    if (y > H - 14) return grad(x / W);
    return bg;
  });
  writeFileSync(file, img);
  console.log("og:", file);
}

// --- Выпуск -----------------------------------------------------------------------------------
mkdirSync("docs/brand", { recursive: true });
writeFileSync("docs/brand/mark.svg", markSvg({}));
writeFileSync("docs/brand/mark-mono-black.svg", markSvg({ mono: "#000000" }));
writeFileSync("docs/brand/mark-mono-white.svg", markSvg({ mono: "#FFFFFF" }));
writeFileSync("docs/brand/logo-dark.svg", logoSvg({ onDark: true }));
writeFileSync("docs/brand/logo-light.svg", logoSvg({ onDark: false }));
writeFileSync("docs/brand/logo-mono-black.svg", markSvg({ mono: "#000000" }));
writeFileSync("docs/brand/logo-mono-white.svg", markSvg({ mono: "#FFFFFF" }));
console.log("svg: mark + logo variants");

writeFileSync("docs/mark.svg", markSvg({}));
writeFileSync("docs/favicon.svg", markSvg({}));
writeFileSync("docs/favicon-32.png", drawMark(32));
writeFileSync("docs/favicon-192.png", drawMark(192));
writeFileSync("docs/favicon-512.png", drawMark(512));
writeFileSync("docs/apple-touch-icon.png", drawMark(180, { bg: [255, 255, 255] }));
console.log("png: favicons");

ogImage("docs/brand/og-dark.png", {
  title: "GIGAFLOW",
  subtitle: "PERSONAL AI ASSISTANT ON GIGACHAT",
});
ogImage("docs/brand/og-light.png", {
  title: "GIGAFLOW",
  subtitle: "PERSONAL AI ASSISTANT ON GIGACHAT",
  onDark: false,
});
ogImage("docs/brand/og-dark-ru.png", {
  title: "GIGAFLOW",
  subtitle: "PERSONAL AI ASSISTANT NA GIGACHAT",
});
ogImage("docs/brand/og-light-ru.png", {
  title: "GIGAFLOW",
  subtitle: "PERSONAL AI ASSISTANT NA GIGACHAT",
  onDark: false,
});
console.log("brand pass complete");
