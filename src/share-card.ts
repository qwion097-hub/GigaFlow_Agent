import { Resvg } from "@resvg/resvg-js";
import { existsSync } from "node:fs";
import { maskSensitiveText } from "./privacy.ts";

const xml = (text: string) => text.replace(/[<>&"']/g, char => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
}[char]!));

export function shareCard(title: string, lines: string[], username: string) {
  const font = [
    process.env.PDF_FONT_PATH, "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  ].find((candidate): candidate is string => Boolean(candidate && existsSync(candidate)));
  if (!font) throw Error("Шрифт карточки недоступен");
  const rows = lines.slice(0, 5).flatMap(line => {
    const text = maskSensitiveText(line).slice(0, 130);
    return text.match(/.{1,55}(?:\s|$)|.{1,55}/gu)?.slice(0, 3) ?? [];
  }).slice(0, 11);
  const height = 220 + rows.length * 38;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}">
    <rect width="900" height="${height}" rx="28" fill="#103f33"/>
    <rect x="36" y="36" width="828" height="${height - 72}" rx="20" fill="#f3f8e9"/>
    <text x="72" y="90" fill="#187552" font-family="sans-serif" font-size="24">GigaFlow</text>
    <text x="72" y="140" fill="#123d32" font-family="sans-serif" font-size="32">${xml(maskSensitiveText(title).slice(0, 44))}</text>
    ${rows.map((row, index) => `<text x="72" y="${186 + index * 38}" fill="#173f34" font-family="sans-serif" font-size="23">${xml(row)}</text>`).join("")}
    <text x="72" y="${height - 56}" fill="#187552" font-family="sans-serif" font-size="18">${xml("@" + username + " · t.me/" + username + "?start=demo")}</text>
  </svg>`;
  return new Resvg(svg, { font: { fontFiles: [font] } }).render().asPng();
}
