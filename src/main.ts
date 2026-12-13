import { Bot, InputFile, InlineKeyboard, type Context } from "grammy";
import { mkdirSync } from "node:fs";
import { demo, store } from "./store.ts";
import { chat, extract, modelAttempt, picture, recognize, speechConfigured, synthesize, tokenUsage } from "./sber.ts";
import { isPrivateTelegramChat } from "./telegram-private-chat.ts";
import { speaker } from "./speaker.ts";
import { registerRecap } from "./recap.ts";
import { decisionPdf } from "./decision-pdf.ts";
import { auditDocument, auditEdits, AuditInputError, auditStore, type AuditFormat } from "./audit.ts";
import { clipText, ClipInputError, readPublicArticle } from "./clip.ts";
import { registerHabits } from "./habits.ts";
import { miniApp } from "./miniapp.ts";
import { isPack, packs } from "./packs.ts";
import { shareCard } from "./share-card.ts";
import { costSummary } from "./economics.ts";
import { telemetry } from "./telemetry.ts";

mkdirSync("data", { recursive: true });
const db = store("data/gigaflow.db");
const metrics = telemetry("data/gigaflow.db");
const documents = auditStore();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw Error("Заполните TELEGRAM_BOT_TOKEN в .env");
export const bot = new Bot(token);
const admins = process.env.ADMIN_IDS?.split(",") ?? [];
const miniAppUrl = process.env.MINI_APP_URL;
const miniAppKeyboard = miniAppUrl?.startsWith("https://")
  ? new InlineKeyboard().webApp("Mini App", miniAppUrl)
  : undefined;
const demoQuestions = new Map([
  ["agreement", "Что обещал Антон?"],
  ["expenses", "Разбери расходы за неделю и посчитай итог."],
  ["deep", "Стоит ли нанимать ещё одного дизайнера?"],
]);
class BotStepError extends Error {
  readonly step: string;
  readonly userMessage: string;
  constructor(step: string, userMessage: string, cause: unknown) {
    super(step, { cause });
    this.step = step;
    this.userMessage = userMessage;
  }
}
async function downloadFile(ctx: Context, id: string, limit = 10 * 1024 * 1024) {
  try {
    const file = await ctx.api.getFile(id);
    const path = file.file_path;
    // The path comes from the Bot API response: pin the format so the URL stays inside api.telegram.org.
    if (!path || path.includes("..") || !/^[A-Za-z0-9][\w./-]{0,120}$/.test(path))
      throw Error("Invalid file path");
    const url = new URL("https://api.telegram.org");
    url.pathname = "/file/bot" + token + "/" + path;
    const response = await fetch(url, {
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Object.assign(Error("File download"), { status: response.status });
    if (Number(response.headers.get("content-length")) > limit) throw new AuditInputError("Файл больше допустимого размера.");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > limit) throw new AuditInputError("Файл больше допустимого размера.");
    return bytes;
  } catch (error) {
    if (error instanceof AuditInputError) throw error;
    throw new BotStepError("telegram-download", "Не удалось скачать файл из Telegram. Отправьте его ещё раз.", error);
  }
}
async function deepReview(ctx: Context, owner: number, question: string) {
  metrics.feature(owner, "deep");
  const progress = await ctx.reply("Аналитик изучает контекст…");
  const update = (text: string) =>
    ctx.api.editMessageText(progress.chat.id, progress.message_id, text);
  try {
    const analysis = await chat("Выдели факты и варианты решения.\nКонтекст: " +
      db.memory(owner).slice(0, 10000) + "\nВопрос: " + question, 1);
    await update("Критик проверяет риски…");
    const critique = await chat("Найди слабые места и скрытые затраты.\nВопрос: " +
      question + "\nАнализ: " + analysis, 2);
    await update("Стратег собирает план…");
    const answer = (await chat("Дай рекомендацию, три главных риска и план на семь дней. Обычный текст без Markdown.\nВопрос: " +
      question + "\nАнализ: " + analysis + "\nКритика: " + critique, 2))
      .replace(/\\?\*/g, "").slice(0, 3900);
    const id = "deep-" + owner + "-" + progress.message_id;
    db.draftDecision(owner, id, question, answer);
    await ctx.api.editMessageText(progress.chat.id, progress.message_id, answer, {
      reply_markup: new InlineKeyboard()
        .text("Сохранить решение", "save:" + id)
        .text("Скачать PDF", "pdf:" + id),
    });
  } catch (error) {
    await update("Разбор прервался. Попробуйте снова.").catch(() => {});
    throw error;
  }
}
bot.use(async (ctx, next) => {
  if (!ctx.from) return;
  const owner = ctx.from.id;
  await modelAttempt.run((model, ms, ok) => metrics.attempt(owner, model, ms, ok), () =>
    tokenUsage.run((model, input, output) => db.recordTokens(owner, model, input, output), next));
});
const importGroupTasks = registerRecap(bot, user => admins.includes(String(user)) || db.quota(user), metrics.feature);
bot.use(async (ctx, next) => {
  if (isPrivateTelegramChat(ctx.chat)) await next();
});
bot.use(async (ctx, next) => {
  if (ctx.from && !ctx.from.is_bot) db.touch(ctx.from.id);
  await next();
});
const deliverHabits = registerHabits(bot, "data/gigaflow.db", owner => db.memory(owner, false));
bot.on("callback_query:data", async (ctx) => {
  const [action, id] = ctx.callbackQuery.data.split(":");
  if (action === "rate" && (id === "up" || id === "down") && ctx.callbackQuery.message) {
    metrics.feedback(ctx.from.id, ctx.callbackQuery.message.message_id, id === "up");
    return ctx.answerCallbackQuery({ text: "Оценка сохранена" });
  }
  await ctx.answerCallbackQuery();
  if (action === "share_clip") {
    const clip = db.clip(ctx.from.id, id ?? "");
    if (!clip || !ctx.me.username) return ctx.reply("Карточка недоступна.");
    const [title, ...lines] = clip.split("\n");
    return ctx.replyWithPhoto(new InputFile(shareCard(title.replace(/^Карточка: /, ""), lines, ctx.me.username), "gigaflow-card.png"), {
      caption: "t.me/" + ctx.me.username + "?start=demo",
    });
  }
  if (action === "audit_edits" || action === "audit_dates") {
    const auditId = Number(id);
    if (!Number.isSafeInteger(auditId) || auditId < 1) return ctx.reply("Разбор документа не найден.");
    const result = documents.get(ctx.from.id, auditId);
    if (!result) return ctx.reply("Разбор документа не найден.");
    if (action === "audit_edits") {
      return ctx.replyWithDocument(new InputFile(await auditEdits(result), "document-edits.docx"));
    }
    const count = documents.schedule(ctx.from.id, auditId, result);
    return ctx.reply(count ? "Добавлено напоминаний: " + count + ". Отправка с 09:00 по Екатеринбургу."
      : "Новых будущих дат для напоминаний нет.");
  }
  if (action === "pdf") {
    const text = db.decision(ctx.from.id, id ?? "");
    if (!text) return ctx.reply("Разбор не найден.");
    return ctx.replyWithDocument(new InputFile(await decisionPdf(text), "gigaflow-review.pdf"));
  }
  if (action === "demo") {
    const question = demoQuestions.get(id);
    if (!question) return;
    if (!process.env.GIGACHAT_AUTH_KEY) return ctx.reply("Для этого сценария нужен GigaChat.");
    if (!admins.includes(String(ctx.from.id)) && !db.quota(ctx.from.id))
      return ctx.reply("Лимит на сегодня исчерпан.");
    if (id === "deep") return deepReview(ctx, ctx.from.id, question);
    const answer = await chat(
      "Данные памяти: " + db.memory(ctx.from.id) + "\nВопрос: " + question,
      1,
    );
    return ctx.reply(answer.slice(0, 3900));
  }
  if (action === "listen") {
    if (!speechConfigured) return ctx.reply("Озвучка пока отключена.");
    if (!db.quota(ctx.from.id) && !admins.includes(String(ctx.from.id)))
      return ctx.reply("Лимит на сегодня исчерпан.");
    const text = ctx.callbackQuery.message?.text;
    if (text) {
      metrics.feature(ctx.from.id, "speech");
      const audio = await synthesize(text).catch(error => {
        throw new BotStepError("speech-synthesis", "Не удалось озвучить ответ. Нажмите «Озвучить» ещё раз.", error);
      });
      await ctx.replyWithVoice(new InputFile(audio, "answer.ogg"));
    }
    return;
  }
  if (action === "save" || action === "cancel") {
    const changed = db.confirm(ctx.from.id, id, action === "save");
    let markup: InlineKeyboard | undefined;
    if (action === "save" && db.decision(ctx.from.id, id)) markup = new InlineKeyboard().text("Скачать PDF", "pdf:" + id);
    if (action === "save" && db.clip(ctx.from.id, id)) markup = new InlineKeyboard().text("Поделиться карточкой", "share_clip:" + id);
    await ctx.editMessageReplyMarkup({ reply_markup: markup }).catch(() => {});
    return ctx.reply(
      changed
        ? action === "save"
          ? "Сохранено в /memory"
          : "Отменено"
        : "Уже обработано",
    );
  }
});
bot.on("message", async (ctx) => {
  const user = ctx.from.id;
  const msg = ctx.message;
  const text = msg.text === "/start demo" ? "/demo" : msg.text?.trim() ?? "";
  const local = !process.env.GIGACHAT_AUTH_KEY;
  const isAdmin = admins.includes(String(user));
  if (text === "/id") return ctx.reply("Ваш Telegram ID: " + user);
  if (text === "/packs") {
    const links = new InlineKeyboard();
    Object.entries(packs).forEach(([name, pack], index) => {
      if (index) links.row();
      links.url(pack.title, "https://t.me/" + ctx.me.username + "?start=pack_" + name);
    });
    return ctx.reply("Выберите профиль помощника.", { reply_markup: links });
  }
  const packCommand = text.match(/^\/start pack_(\w+)$/);
  if (packCommand && isPack(packCommand[1])) {
    const name = packCommand[1];
    db.setPack(user, name);
    return ctx.reply("Профиль подключён: " + packs[name].title + ". Напишите, с чем помочь.");
  }
  if (text === "/share_week") {
    if (!ctx.me.username) return ctx.reply("У бота нет имени для ссылки на карточке.");
    const total = db.expenseTrend(user).slice(-7).reduce((sum, day) => sum + day.rub, 0);
    const tasks = db.tasks(user);
    const lines = [
      "Расходы за 7 дней: " + new Intl.NumberFormat("ru-RU").format(total) + " ₽",
      "Отмечено выполненными: " + tasks.filter(task => task.done).length,
      "Открытых задач: " + tasks.filter(task => !task.done).length,
    ];
    return ctx.replyWithPhoto(new InputFile(shareCard("Итоги недели", lines, ctx.me.username), "gigaflow-week.png"), {
      caption: "t.me/" + ctx.me.username + "?start=demo",
    });
  }
  if (text === "/app") {
    if (!miniAppKeyboard) return ctx.reply("Mini App пока доступен только локально. Для Telegram нужен HTTPS-адрес.");
    return ctx.reply("Открыть задачи, память, финансы и расход токенов.", {
      reply_markup: miniAppKeyboard,
    });
  }
  if (text === "/clip")
    return ctx.reply("Пришлите HTTPS-ссылку, перешлите текстовый пост или напишите /clip и вставьте текст.");
  const clipInput = text.startsWith("/clip ") ? text.slice(6).trim()
    : /^https:\/\/\S+$/i.test(text) ? text : msg.forward_origin ? (msg.text ?? msg.caption ?? "").trim() : "";
  if (clipInput) {
    if (!process.env.GIGACHAT_AUTH_KEY) return ctx.reply("Для конспекта нужен GigaChat.");
    if (!isAdmin && !db.quota(user)) return ctx.reply("Лимит на сегодня исчерпан.");
    metrics.feature(user, "clip");
    await ctx.replyWithChatAction("typing");
    try {
      const source = /^https?:\/\/\S+$/i.test(clipInput) ? await readPublicArticle(clipInput) : undefined;
      const result = await clipText(source?.text ?? clipInput, db.memory(user));
      const content = [
        "Карточка: " + result.title,
        ...result.points.map((point, index) => (index + 1) + ". " + point),
        "Связь с проектами: " + result.relevance,
        result.tags.length ? "Теги: " + result.tags.join(", ") : "",
        source ? "Источник: " + source.url : "",
      ].filter(Boolean).join("\n").replace(/\\?\*/g, "").slice(0, 3900);
      const id = "clip-" + user + "-" + msg.message_id;
      db.draftClip(user, id, content);
      return ctx.reply(content, {
        reply_markup: new InlineKeyboard().text("Сохранить карточку", "save:" + id).text("Отменить", "cancel:" + id),
        link_preview_options: { is_disabled: true },
      });
    } catch (error) {
      if (error instanceof ClipInputError) return ctx.reply(error.message);
      throw new BotStepError("clip", "Не удалось сделать конспект. Попробуйте переслать пост или вставить текст после /clip.", error);
    }
  }
  if (text === "/audit") {
    return ctx.reply("Отправьте PDF или DOCX до 10 МБ. Для фотографии документа добавьте подпись /audit. Используйте тестовые документы.");
  }
  const document = msg.document;
  const auditPhoto = msg.caption?.trim() === "/audit" ? msg.photo?.at(-1) : undefined;
  if (document || auditPhoto) {
    const extension = document?.file_name?.split(".").at(-1)?.toLowerCase();
    const format: AuditFormat | undefined = auditPhoto ? "photo"
      : extension === "pdf" || extension === "docx" ? extension : undefined;
    if (!format) return ctx.reply("Для аудита отправьте PDF, DOCX или фото с подписью /audit.");
    const file = document ?? auditPhoto!;
    if ((file.file_size ?? 0) > 10 * 1024 * 1024) return ctx.reply("Файл больше 10 МБ.");
    if (!process.env.GIGACHAT_AUTH_KEY) return ctx.reply("Для аудита нужен GigaChat.");
    if (!isAdmin && !db.quota(user)) return ctx.reply("Лимит на сегодня исчерпан.");
    metrics.feature(user, "docs");
    const bytes = await downloadFile(ctx, file.file_id);
    await ctx.replyWithChatAction("typing");
    try {
      const result = await auditDocument(bytes, format);
      documents.save(user, msg.message_id, result);
      const buttons = new InlineKeyboard().text("Скачать правки DOCX", "audit_edits:" + msg.message_id);
      if (result.dates.length) buttons.text("Поставить напоминания", "audit_dates:" + msg.message_id);
      const risks = result.risks.map(risk => risk.clause + " — " + risk.issue).join("\n");
      return ctx.reply((result.summary.join("\n") + "\n\nКрасные флаги\n" +
        (risks || "По результатам разбора не выявлены.") + "\n\nПредварительный разбор. Сверьте выводы с документом.")
        .replace(/\\?\*/g, "").slice(0, 3990), { reply_markup: buttons });
    } catch (error) {
      if (error instanceof AuditInputError) return ctx.reply(error.message);
      throw new BotStepError("document-audit", "Не удалось разобрать документ. Проверьте, что файл открывается, и попробуйте ещё раз.", error);
    }
  }
  const groupImport = text.match(/^\/start import_task_([\w-]{16})$/);
  if (groupImport) {
    const tasks = await importGroupTasks(ctx.api, groupImport[1], user);
    if (!tasks) return ctx.reply("Ссылка истекла или задачи доступны только участникам группы.");
    const id = "g-" + user + "-" + groupImport[1];
    const content = db.draft(user, id, { tasks, expenses: [] });
    return ctx.reply(content, {
      reply_markup: new InlineKeyboard()
        .text("Сохранить", "save:" + id)
        .text("Отменить", "cancel:" + id),
    });
  }
  if (text === "/expenses") {
    const total = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" })
      .format(db.expenseTotal(user));
    return ctx.reply("Подтверждённые расходы с момента включения учёта: " + total);
  }
  if (text === "/expense")
    return ctx.reply("Укажите сумму и назначение, например /expense такси 350 рублей.");
  if (text === "/usage") {
    const quota = isAdmin
      ? "Ваш аккаунт работает без дневной квоты."
      : "Использовано за сегодня (UTC): " + db.usage(user) + " из 40 запросов.";
    const tokens = db.todayTokens(user);
    return ctx.reply([quota, "Токены GigaChat за сегодня (UTC)", ...(tokens.length ? tokens : ["Данных пока нет."]),
      "", costSummary(db.todayCost(user))].join("\n"));
  }
  if (text === "/admin") {
    if (!isAdmin) return ctx.reply("Команда доступна администратору.");
    const { users, requests } = db.today();
    const activity = db.activity();
    return ctx.reply("Сегодня (UTC)\nПользователи с учтёнными запросами: " + users +
      "\nУчтённые запросы: " + requests +
      "\nАктивные за день / 7 дней: " + activity.dau + " / " + activity.wau +
      "\nВозврат D1: " + activity.d1 + "\nВозврат D7: " + activity.d7 +
      "\nТокены GigaChat\n" + (db.todayTokens().join("\n") || "Данных пока нет.") +
      "\n\n" + metrics.summary() + "\n\n" + costSummary(db.todayCost()));
  }
  if (text === "/founder" || /^(?:запомни[, :]+(?:что )?)?я (?:— |– |- )?основатель(?: бизнеса| компании| проекта)?[.!]?$/iu.test(text)) {
    db.founder(user,true);
    return ctx.reply("Запомнил, что вы основатель. Буду учитывать бюджет, риски и приоритеты команды. Убрать роль — /forget_role.");
  }
  if (text === "/forget_role") {
    db.founder(user,false);
    return ctx.reply("Роль удалена из профиля.");
  }
  if (text.startsWith("/start"))
    return ctx.reply(
      "/demo — профиль.\n/memory — записи. Напишите «Я основатель», чтобы сохранить роль. " +
        (local ? "Добавьте задачу через /task." : "Отправьте фото чека или /task с задачей. Для обработки используем сервисы Сбера. Используйте тестовые данные."),
      { reply_markup: miniAppKeyboard },
    );
  if (text === "/demo" || text === "/clear") {
    db.profile(user, text === "/demo");
    if (text === "/demo") metrics.feature(user, "demo");
    if (local && text === "/demo")
      return ctx.reply("GigaFlow · локальное демо с вымышленными данными. Сервисы Сбера пока отключены.\nСпросите «Что обещал Антон?» или «Сколько я потратил?»\n/task Позвонить Антону — добавить задачу\n/memory — посмотреть записи\n/clear — скрыть демо");
    return ctx.reply(
      text === "/demo"
        ? "Демо включено. Выберите сценарий. /clear — скрыть демо."
        : "Демо скрыто",
      text === "/demo" ? {
        reply_markup: new InlineKeyboard()
          .text("Договорённость", "demo:agreement")
          .text("Расходы", "demo:expenses")
          .row()
          .text("Разбор решения", "demo:deep"),
      } : undefined,
    );
  }
  const memory = db.memory(user);
  if (text === "/profile") return ctx.reply(demo);
  if (text === "/deep") return ctx.reply("Напишите вопрос после /deep.");
  if (text === "/memory")
    return ctx.reply(db.memory(user, false).slice(0, 4000) || "Сохранённых записей пока нет. Пример профиля — /profile.");
  if (!admins.includes(String(user)) && !db.quota(user))
    return ctx.reply("40 запросов за день. Попробуйте завтра.");
  if (local && !text.startsWith("/task ")) {
    if (memory.startsWith("Дизайнер Антон")) {
      if (/антон|дизайнер/i.test(text)) return ctx.reply("Антон пришлёт два макета к пятнице. Бюджет 18 000 ₽.");
      if (/трат|расход/i.test(text)) return ctx.reply("В демо за неделю 13 650 ₽. Все 15 расходов можно посмотреть в /memory.");
    }
    return ctx.reply("Пока доступно локальное демо. Попробуйте /demo, /task или /memory.");
  }
  if (text.startsWith("/draw ")) {
    metrics.feature(user, "draw");
    return ctx.replyWithPhoto(
      new InputFile(await picture(text.slice(6)), "art.png"),
    );
  }
  if (msg.voice && !speechConfigured) return ctx.reply("Распознавание голоса пока отключено. Напишите задачу после /task.");
  const media = msg.voice ?? msg.photo?.at(-1);
  const expense = text.startsWith("/expense ");
  const financeEnabled = db.settings(user).finance;
  if (!financeEnabled && (expense || msg.photo?.length))
    return ctx.reply("Финтрекер отключён в настройках Mini App. Для аудита фото документа добавьте подпись /audit.");
  if (media || expense || text.startsWith("/task ")) {
    if (msg.voice) metrics.feature(user, "voice");
    else if (msg.photo?.length) metrics.feature(user, "photo");
    let input = text.slice(expense ? "/expense ".length : "/task ".length);
    let photo;
    if (media) {
      if (
        msg.voice &&
        (msg.voice.duration > 60 || (media.file_size ?? 0) > 2000000)
      )
        return ctx.reply("Пришлите запись до минуты и 2 МБ.");
      const bytes = await downloadFile(ctx, media.file_id);
      if (msg.voice) input = await recognize(bytes).catch(error => {
        throw new BotStepError("speech-recognition", "Не удалось распознать голосовое. Отправьте короткую запись или напишите задачу через /task.", error);
      });
      else photo = bytes;
    }
    const id = user + "-" + msg.message_id;
    const extracted = local ? { tasks: [input.slice(0, 160)], expenses: [] } : await extract(input, photo).catch(error => {
      throw new BotStepError("gigachat-extract", "Не удалось выделить задачи или расходы через GigaChat. Повторите запрос.", error);
    });
    if (expense) extracted.tasks = [];
    if (!financeEnabled) extracted.expenses = [];
    const content = db.draft(user, id, extracted);
    if (!content)
      return ctx.reply(
        "Не удалось выделить задачи или траты. Уточните формулировку.",
      );
    return ctx.reply(content, {
      reply_markup: new InlineKeyboard()
        .text("Сохранить", "save:" + id)
        .text("Отменить", "cancel:" + id),
    });
  }
  if (!text) return ctx.reply("Пришлите текст, фото чека или голосовое.");
  if (text.startsWith("/deep ")) return deepReview(ctx, user, text.slice(6));
  const pack = db.pack(user);
  const prompt =
    (isPack(pack) ? "Профиль помощника: " + packs[pack].focus + "\n" : "") +
    "Данные памяти: " +
    memory +
    "\nВопрос: " +
    text;
  const strategy = db.strategy(user);
  const answer = await chat(prompt, strategy === "max" ? 2 : strategy === "economy" ? 0 : memory ? 1 : 0);
  const feedback = new InlineKeyboard().text("👍", "rate:up").text("👎", "rate:down");
  if (speechConfigured) feedback.row().text("Озвучить", "listen");
  await ctx.reply(answer.slice(0, 3900), {
    reply_markup: feedback,
  });
});
bot.catch(async ({ ctx, error }) => {
  const failure = error instanceof BotStepError ? error.cause : error;
  const details = failure as { name?: string; status?: number; error_code?: number; cause?: { code?: string } } | undefined;
  console.warn("Bot request failed", {
    update: ctx.update.update_id,
    step: error instanceof BotStepError ? error.step : "handler",
    error: details?.name,
    status: details?.status ?? details?.error_code,
    network: details?.cause?.code,
  });
  await ctx
    .reply(
      error instanceof BotStepError ? error.userMessage : "Сервис временно недоступен. Повторите запрос или проверьте /memory.",
    )
    .catch(() => {});
});
if (import.meta.main) {
  if (process.env.MINI_APP_PORT) miniApp(token, db).listen(Number(process.env.MINI_APP_PORT), "127.0.0.1");
  if (process.env.SPEAKER_SECRET) speaker(process.env.SPEAKER_SECRET);
  let sending = false;
  const deliverReminders = async () => {
    if (sending) return;
    sending = true;
    try {
      await documents.deliver((owner, text) => bot.api.sendMessage(owner, text));
      await deliverHabits((owner, text, options) => bot.api.sendMessage(owner, text, options));
    } finally {
      sending = false;
    }
  };
  await bot.start({ onStart: () => {
    console.log("Polling started");
    const run = () => void deliverReminders().catch(() => console.warn("Ошибка очереди напоминаний"));
    run();
    setInterval(run, 60000).unref();
  } });
}
