import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { store } from "./store.ts";
import { z } from "zod";

const entry = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("task"), text: z.string().trim().min(1).max(160).regex(/^[^\r\n]+$/) }),
  z.object({ kind: z.literal("note"), text: z.string().trim().min(1).max(3000),
    category: z.enum(["note", "project", "person", "decision", "article"]).optional() }),
  z.object({ kind: z.literal("expense"), text: z.string().trim().min(1).max(160).regex(/^[^\r\n]+$/),
    rub: z.number().min(0.01).max(1e9) }),
]);
const noteEdit = z.object({ text: z.string().trim().min(1).max(3000) });
const strategy = z.object({ strategy: z.enum(["economy", "smart", "max"]) });
const moduleSetting = z.object({ name: z.enum(["morning", "evening", "finance"]), enabled: z.boolean() });

export function telegramUser(initData: string, token: string, now = Date.now()) {
  if (!initData || initData.length > 8192) return undefined;
  const params = new URLSearchParams(initData);
  const entries = [...params.entries()];
  if (new Set(entries.map(([name]) => name)).size !== entries.length) return undefined;
  const hash = params.get("hash") ?? "";
  if (!/^[a-f0-9]{64}$/.test(hash)) return undefined;
  const check = entries.filter(([name]) => name !== "hash")
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([name, value]) => name + "=" + value).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, "hex"))) return undefined;
  const authDate = Number(params.get("auth_date"));
  const age = Math.floor(now / 1000) - authDate;
  if (!Number.isSafeInteger(authDate) || age < -60 || age > 3600) return undefined;
  try {
    const user = JSON.parse(params.get("user") ?? "");
    return Number.isSafeInteger(user.id) && user.id > 0 ? user.id as number : undefined;
  } catch {
    return undefined;
  }
}

export function miniApp(token: string, data: ReturnType<typeof store>) {
  const assets = new Map([
    ["/", ["index.html", "text/html; charset=utf-8"]],
    ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
    ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ]);
  return createServer(async (req, res) => {
    const send = (status: number, value: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(value));
    };
    try {
      const path = (req.url ?? "").split("?")[0];
      const asset = assets.get(path);
      if (req.method === "GET" && asset) {
        const [file, type] = asset;
        const bytes = await readFile(new URL("../webapp/" + file, import.meta.url));
        res.writeHead(200, {
          "Content-Type": type,
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'self'; script-src 'self' https://telegram.org; object-src 'none'; base-uri 'none'",
        });
        return res.end(bytes);
      }
      if (!path.startsWith("/api/")) return send(404, { error: "Страница не найдена" });
      const owner = telegramUser(String(req.headers.authorization ?? "").replace(/^tma /, ""), token);
      if (!owner) return send(401, { error: "Откройте приложение из Telegram заново." });
      const readBody = async () => {
        let body = "";
        for await (const chunk of req.setEncoding("utf8")) {
          body += chunk;
          if (body.length > 10_000) return undefined;
        }
        try { return JSON.parse(body); } catch { return undefined; }
      };
      if (path === "/api/state" && req.method === "GET") {
        return send(200, {
          tasks: data.tasks(owner), memory: data.memory(owner, false), notes: data.editableNotes(owner),
          cards: data.savedCards(owner),
          expenses: data.expenseEntries(owner), expenseTotal: data.expenseTotal(owner),
          trend: data.expenseTrend(owner), strategy: data.strategy(owner),
          settings: data.settings(owner), energy: data.energy(owner),
          requests: data.usage(owner), tokens: data.todayTokens(owner),
          cost: data.todayCost(owner),
        });
      }
      if (path === "/api/settings" && req.method === "PUT") {
        const parsed = moduleSetting.safeParse(await readBody());
        if (!parsed.success) return send(400, { error: "Не удалось сохранить настройку." });
        data.setModule(owner, parsed.data.name, parsed.data.enabled);
        return send(200, { ok: true });
      }
      if (path === "/api/export" && req.method === "GET") {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        const snapshot = data.personalData(owner);
        zip.file("README.md", "# GigaFlow\n\nЛичные записи и настройки на момент выгрузки.\n");
        zip.file("data.json", JSON.stringify(snapshot, null, 2));
        for (const [index, note] of (snapshot.notes ?? []).filter(note => note.saved === 1).entries()) {
          zip.file("Записи/Запись-" + String(index + 1).padStart(3, "0") + ".md", String(note.content));
        }
        const bytes = await zip.generateAsync({ type: "nodebuffer" });
        res.writeHead(200, { "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="gigaflow-vault.zip"', "Cache-Control": "no-store" });
        return res.end(bytes);
      }
      if (path === "/api/data" && req.method === "DELETE") {
        const input = z.object({ confirm: z.literal("DELETE") }).safeParse(await readBody());
        if (!input.success) return send(400, { error: "Подтвердите удаление личных данных." });
        data.deletePersonalData(owner);
        return send(200, { ok: true });
      }
      if (path === "/api/strategy" && req.method === "PUT") {
        const parsed = strategy.safeParse(await readBody());
        if (!parsed.success) return send(400, { error: "Выберите стратегию из списка." });
        data.setStrategy(owner, parsed.data.strategy);
        return send(200, { ok: true });
      }
      if (path === "/api/entries" && req.method === "POST") {
        const parsed = entry.safeParse(await readBody());
        if (!parsed.success) return send(400, { error: "Проверьте текст и сумму." });
        const item = parsed.data;
        if (item.kind === "expense" && !data.settings(owner).finance)
          return send(409, { error: "Включите финтрекер во вкладке «Агент»." });
        const id = data.addMiniAppEntry(owner, item.kind, item.text, item.kind === "expense" ? item.rub : 0,
          item.kind === "note" ? item.category : undefined);
        return send(201, { id });
      }
      const note = path.match(/^\/api\/notes\/(app-note-(?:(?:project|person|decision|article)-)?[a-f0-9-]{36})$/);
      if (note && req.method === "PATCH") {
        const parsed = noteEdit.safeParse(await readBody());
        if (!parsed.success) return send(400, { error: "Введите текст заметки." });
        if (!data.editMiniAppNote(owner, note[1], parsed.data.text)) return send(404, { error: "Заметка не найдена." });
        return send(200, { ok: true });
      }
      const match = path.match(/^\/api\/tasks\/([a-f0-9]{24})\/(done|open)$/);
      if (match && req.method === "POST") {
        const updated = data.setTaskDone(owner, match[1], match[2] === "done");
        return send(updated ? 200 : 404, updated ? { ok: true } : { error: "Задача не найдена" });
      }
      return send(404, { error: "Действие не найдено" });
    } catch {
      return send(500, { error: "Приложение временно недоступно." });
    }
  });
}
