// Deepgram: транскрипция голоса/видео (nova-3, language=multi). Пара с vision.ts —
// вторая половина «понять присланный файл», которую канал приносит в inbound-пайплайн.
// Тело запроса — сырые байты, ответ → results.channels[0].alternatives[0].transcript.

// Имена и термины владельца (DEEPGRAM_KEYTERMS, через запятую) уходят в запрос параметром
// keyterm, по одному на слово: так nova-3 пишет их одинаково, а не «OJ» в одном голосовом и
// «О, Джей» в другом (Keyterm Prompting). Лимит у Deepgram — 500 токенов на все keyterm
// запроса вместе, сверх него отказ «Keyterm limit exceeded» получает весь запрос, и голосовое
// остаётся без расшифровки. Как Deepgram считает токены, документация не пишет; при любом
// разбиении, где токен занимает хотя бы байт, 500 байт UTF-8 — не больше 500 токенов, поэтому
// слова идут в запрос, пока их вместе не больше 500 байт. Число слов отдельно: Deepgram
// советует держать 20–50 самых важных.
export const KEYTERMS_LIMIT = 50;
export const KEYTERMS_BYTES = 500;

/**
 * Слова из значения DEEPGRAM_KEYTERMS: разделитель — запятая (и перевод строки, если список
 * вставили столбиком), края обрезаны, повторы выброшены, порядок владельца сохранён. Кусок
 * без единой буквы и цифры («-», «--», «...») — не имя: Deepgram нечего по нему писать, а «-»
 * на экране «Голос» значит «очистить». Этим же разбором экран нормализует ввод перед записью
 * в .env.
 */
export function parseKeyterms(raw: string | undefined): string[] {
  const terms = new Set<string>();
  for (const part of (raw ?? "").split(/[,\n]/u)) {
    const term = part.trim();
    if (/[\p{L}\p{N}]/u.test(term)) terms.add(term);
  }
  return [...terms];
}

/**
 * Слова, которые уходят в запрос: первые по порядку владельца, пока их не больше
 * KEYTERMS_LIMIT и вместе не больше KEYTERMS_BYTES байт UTF-8. Первое не поместившееся слово
 * обрывает список: короткие после него не подбираются, порядок остаётся порядком важности.
 */
export function keytermsForRequest(terms: string[]): string[] {
  const kept: string[] = [];
  let bytes = 0;
  for (const term of terms) {
    bytes += Buffer.byteLength(term, "utf8");
    if (kept.length === KEYTERMS_LIMIT || bytes > KEYTERMS_BYTES) break;
    kept.push(term);
  }
  return kept;
}

// Хвост запроса с keyterm собирается через URLSearchParams (не конкатенацией строк),
// так что значения владельца безопасно кодируются на границе.
function keytermsForRequest_(raw: string | undefined): string[] {
  const terms = parseKeyterms(raw);
  const kept = keytermsForRequest(terms);
  if (kept.length < terms.length)
    // Только счёт: сами слова — имена людей владельца, им в журнале не место.
    console.warn(
      `[transcribe] DEEPGRAM_KEYTERMS: в запрос идут ${kept.length} из ${terms.length} ` +
        `(не больше ${KEYTERMS_LIMIT} слов и ${KEYTERMS_BYTES} байт)`,
    );
  return kept;
}

const TRANSCRIBE_TIMEOUT_MS = 120_000;

// Язык едет в URL запроса: значение DEEPGRAM_LANGUAGE проверяем форматом (multi или
// ISO-код вида ru, en-US), всё остальное — фолбэк multi, а не сырая строка в адресе.
function safeDeepgramLanguage(raw: string | undefined): string {
  const value = (raw ?? "multi").trim();
  return /^(multi|[a-z]{2,3}(-[A-Za-z0-9]{2,8})?)$/i.test(value)
    ? value
    : "multi";
}

/**
 * Кто расшифровывает голос: TRANSCRIBE_PROVIDER (auto | deepgram | gigachat | off).
 * auto — Deepgram по ключу, без ключа — GigaChat (если модель вообще GigaChat и ключ есть),
 * иначе прежнее поведение Deepgram (упадёт с внятной ошибкой без ключа).
 */
export async function transcribe(audio: ArrayBuffer): Promise<string> {
  const mode = (process.env.TRANSCRIBE_PROVIDER ?? "auto")
    .trim()
    .toLowerCase();
  if (mode === "off")
    throw new Error("Транскрипция выключена (TRANSCRIBE_PROVIDER=off)");
  if (mode === "gigachat") return transcribeViaGigachat(audio);
  if (mode === "deepgram") return transcribeDeepgram(audio);
  // auto: Deepgram по ключу; без ключа — GigaChat того же провайдера модели.
  if ((process.env.DEEPGRAM_API_KEY ?? "").trim())
    return transcribeDeepgram(audio);
  if (
    (process.env.MODEL_PROVIDER ?? "gigachat") === "gigachat" &&
    (process.env.GIGACHAT_API_KEY ?? "").trim()
  )
    return transcribeViaGigachat(audio);
  return transcribeDeepgram(audio);
}

/** Расшифровка моделью GigaChat: аудио → /files → chat с attachments. */
async function transcribeViaGigachat(audio: ArrayBuffer): Promise<string> {
  const { transcribeGigachat } = await import("./lib/gigachat.ts");
  const { resolveModelProvider } = await import("./lib/model-provider.ts");
  const textModel = resolveModelProvider().model;
  const result = await transcribeGigachat(audio);
  // Транскрипция тратит токены того же клубного ключа мимо шага хода — пишем строку
  // в usage.jsonl швом vision-строк: сбой учёта транскрипцию не отнимает.
  const { recordVisionUsage } = await import("./lib/usage-tap.ts");
  recordVisionUsage(
    `${textModel}#transcribe`,
    result.tokens === null
      ? null
      : {
          in: result.tokens.in,
          out: result.tokens.out,
          cacheRead: 0,
          cacheWrite: 0,
        },
  );
  return result.text;
}

async function transcribeDeepgram(audio: ArrayBuffer): Promise<string> {
  // Адрес собирается через URL + URLSearchParams: значения владельца кодируются на
  // границе, сырые строки в URL не конкатенируются.
  const url = new URL("https://api.deepgram.com/v1/listen");
  url.searchParams.set("model", "nova-3");
  url.searchParams.set(
    "language",
    safeDeepgramLanguage(process.env.DEEPGRAM_LANGUAGE),
  );
  url.searchParams.set("punctuate", "true");
  url.searchParams.set("smart_format", "true");
  for (const term of keytermsForRequest_(process.env.DEEPGRAM_KEYTERMS))
    url.searchParams.append("keyterm", term);
  const signal = AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal,
      method: "POST",
      headers: {
        Authorization: `Token ${process.env.DEEPGRAM_API_KEY ?? ""}`,
        "Content-Type": "application/octet-stream",
      },
      body: audio,
    });
    if (!res.ok) throw new Error(`Deepgram HTTP ${res.status}`);
    const json = (await res.json()) as {
      results?: {
        channels?: Array<{ alternatives?: Array<{ transcript?: string }> }>;
      };
    };
    return json.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "";
  } catch (error) {
    if (signal.aborted)
      throw new Error(
        `Deepgram не ответил за ${TRANSCRIBE_TIMEOUT_MS / 1000} с`,
        { cause: error },
      );
    throw error;
  }
}
