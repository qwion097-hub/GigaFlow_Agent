import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveVaultDir } from "@iva/vault-dir";
import { defineTool } from "eve/tools";
import { z } from "zod";
import {
  gigachatConfig,
  gigachatEndpoint,
  gigachatAccessToken,
  gigachatFileContent,
} from "../lib/gigachat.ts";

// Генерация картинки встроенной функцией text2image GigaChat (docs «Создание изображений»).
// Тело — НАТИВНЫЙ диалект: верхнеуровневый function_call:"auto" без массива functions —
// ровно та форма, которую docs требуют для встроенных функций. Ответ несёт картинку
// <img src="<uuid>"> прямо в content; байты дочитываем GET /files/{id}/content и кладём
// в vault/attachments — отправка в чат штатным send_file.

const GIGA_IMAGE_TIMEOUT_MS = 180_000;
// text2image — встроенная функция: без "auto" она не вызывается вовсе (docs).
const PROMPT_LIMIT = 4000;

type GigaImageAnswer = {
  readonly ok: true;
  readonly path: string;
  readonly bytes: number;
  readonly note: string;
};
type GigaImageFailure = { readonly ok: false; readonly error: string };

export default defineTool({
  description:
    "Сгенерировать картинку по текстовому описанию (модели GigaChat, встроенная text2image). " +
    "Вернёт путь в vault/attachments — отправь файл пользователю вызовом send_file с подписью.",
  inputSchema: z.object({
    prompt: z
      .string()
      .min(1)
      .max(PROMPT_LIMIT)
      .describe(
        "Описание изображения на русском: что нарисовать, стиль, детали. Чем конкретнее, тем лучше.",
      ),
  }),
  async execute({ prompt }): Promise<GigaImageAnswer | GigaImageFailure> {
    // Тул имеет смысл только на провайдере GigaChat: у других провайдеров своего
    // генератора картинок нет, а чужой ключ мы не тратим.
    if ((process.env.MODEL_PROVIDER ?? "gigachat") !== "gigachat")
      return {
        ok: false,
        error:
          "Генерация картинок доступна только на MODEL_PROVIDER=gigachat.",
      };
    const config = gigachatConfig();
    if (config.apiKey.length === 0)
      return { ok: false, error: "GIGACHAT_API_KEY не задан — картинку не сгенерировать." };

    let response: Response;
    try {
      const token = await gigachatAccessToken(config);
      response = await fetch(
        gigachatEndpoint(config.baseURL, "/chat/completions").href,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: (process.env.GIGACHAT_MODEL ?? "").trim() || "GigaChat-2-Pro",
            function_call: "auto",
            messages: [{ role: "user", content: prompt }],
            stream: false,
          }),
          signal: AbortSignal.timeout(GIGA_IMAGE_TIMEOUT_MS),
        },
      );
    } catch (error) {
      return { ok: false, error: `GigaChat недоступен: ${String(error)}` };
    }
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 200);
      return {
        ok: false,
        error: `GigaChat отказал (HTTP ${response.status}): ${detail}`,
      };
    }
    const json = (await response.json().catch(() => null)) as {
      choices?: Array<{
        message?: { content?: string };
        finish_reason?: string;
      }>;
    } | null;
    const choice = json?.choices?.[0];
    const content = choice?.message?.content ?? "";
    if (choice?.finish_reason === "blacklist")
      return {
        ok: false,
        error:
          "GigaChat отклонил тему запроса (blacklist): сформулируй описание иначе.",
      };
    const match = content.match(/<img\s+src="([0-9a-f-]{36})"/iu);
    const fileId = match?.[1] ?? "";
    if (fileId.length === 0)
      return {
        ok: false,
        error:
          "Модель ответила без картинки. Переформулируй запрос как описание изображения.",
      };
    const bytes = await gigachatFileContent(fileId, config);
    if (!bytes || bytes.byteLength === 0)
      return { ok: false, error: "Файл картинки не скачался — попробуй ещё раз." };

    const vault = resolveVaultDir(process.cwd());
    const date = new Date().toISOString().slice(0, 10);
    const dir = join(vault, "attachments", date);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, `giga-${Date.now()}.png`);
    writeFileSync(path, Buffer.from(bytes));
    const note = content
      .replace(/<img\s+src="[0-9a-f-]{36}"[^>]*>/giu, "")
      .trim();
    return {
      ok: true,
      path,
      bytes: bytes.byteLength,
      note: note.length > 0 ? note.slice(0, 500) : "Картинка готова.",
    };
  },
});
