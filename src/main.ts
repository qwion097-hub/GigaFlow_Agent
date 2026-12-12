import { Bot, InputFile, InlineKeyboard } from "grammy";
import { mkdirSync } from "node:fs";
import { store } from "./store.ts";
import { chat, extract, picture, recognize, synthesize } from "./sber.ts";
import { isPrivateTelegramChat } from "./telegram-private-chat.ts";
import { speaker } from "./speaker.ts";

mkdirSync("data", { recursive: true });
const db = store("data/gigaflow.db");
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw Error("Заполните TELEGRAM_BOT_TOKEN в .env");
const bot = new Bot(token);
const admins = process.env.ADMIN_IDS?.split(",") ?? [];
bot.use(async (ctx, next) => {
  if (isPrivateTelegramChat(ctx.chat)) await next();
});
bot.on("callback_query:data", async (ctx) => {
  await ctx.answerCallbackQuery();
  const [action, id] = ctx.callbackQuery.data.split(":");
  if (action === "listen") {
    if (!db.quota(ctx.from.id) && !admins.includes(String(ctx.from.id)))
      return ctx.reply("Лимит на сегодня исчерпан.");
    const text = ctx.callbackQuery.message?.text;
    if (text)
      await ctx.replyWithVoice(
        new InputFile(await synthesize(text), "answer.ogg"),
      );
    return;
  }
  if (action === "save" || action === "cancel") {
    const changed = db.confirm(ctx.from.id, id, action === "save");
    await ctx.editMessageReplyMarkup().catch(() => {});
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
  if (local && text === "/start")
    return ctx.reply("GigaFlow · локальное демо\n/demo — пример профиля\n/task Позвонить Антону — добавить задачу\n/memory — мои записи");
  if (text.startsWith("/start"))
    return ctx.reply(
      "GigaFlow · тестовая версия\n/demo — вымышленный профиль. /memory — записи. Отправьте голосовое до минуты, фото чека или /task с задачей. Для обработки используем сервисы Сбера. Используйте тестовые данные.",
    );
  if (text === "/demo" || text === "/clear") {
    db.profile(user, text === "/demo");
    if (local && text === "/demo")
      return ctx.reply("GigaFlow · локальное демо с вымышленными данными. Сервисы Сбера пока отключены.\nСпросите «Что обещал Антон?» или «Сколько я потратил?»\n/task Позвонить Антону — добавить задачу\n/memory — посмотреть записи\n/clear — скрыть демо");
    return ctx.reply(
      text === "/demo"
        ? "Демо включено. Спросите «Что обещал Антон?» или «Сколько я потратил?»\n/deep Стоит ли нанимать дизайнера?\n/draw Северное сияние\n/clear — скрыть демо"
        : "Демо скрыто",
    );
  }
  const memory = db.memory(user);
  if (text === "/memory")
    return ctx.reply(memory.slice(0, 4000) || "Пока пусто. Попробуйте /demo");
  if (!admins.includes(String(user)) && !db.quota(user))
    return ctx.reply("40 запросов за день. Попробуйте завтра.");
  if (local && !text.startsWith("/task ")) {
    if (memory.startsWith("Дизайнер Антон")) {
      if (/антон|дизайнер/i.test(text)) return ctx.reply("Антон пришлёт два макета к пятнице. Бюджет 18 000 ₽.");
      if (/трат|расход/i.test(text)) return ctx.reply("В демо за неделю 1 550 ₽. Кофе 350 ₽ и такси 1 200 ₽.");
    }
    return ctx.reply("Пока доступно локальное демо. Попробуйте /demo, /task или /memory.");
  }
  if (text.startsWith("/draw "))
    return ctx.replyWithPhoto(
      new InputFile(await picture(text.slice(6)), "art.png"),
    );
  const media = msg.voice ?? msg.photo?.at(-1);
  if (media || text.startsWith("/task ")) {
    let input = text.slice(6);
    let photo;
    if (media) {
      if (
        msg.voice &&
        (msg.voice.duration > 60 || (media.file_size ?? 0) > 2000000)
      )
        return ctx.reply("Пришлите запись до минуты и 2 МБ.");
      const file = await ctx.api.getFile(media.file_id);
      const res = await fetch(
        "https://api.telegram.org/file/bot" + token + "/" + file.file_path,
        { signal: AbortSignal.timeout(20000) },
      );
      if (!res.ok) throw Error("File");
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (msg.voice) input = await recognize(bytes);
      else photo = bytes;
    }
    const id = user + "-" + msg.message_id;
    const content = db.draft(user, id, local ? { tasks: [input.slice(0, 160)], expenses: [] } : await extract(input, photo));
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
  const deep = text.startsWith("/deep");
  const prompt =
    (deep ? "Разбери аргументы за и против, риски и дай рекомендацию. " : "") +
    "Данные памяти: " +
    memory +
    "\nВопрос: " +
    text;
  const answer = await chat(prompt, deep ? 2 : memory ? 1 : 0);
  await ctx.reply(answer.slice(0, 3900), {
    reply_markup: new InlineKeyboard().text("Озвучить", "listen"),
  });
});
bot.catch(async ({ ctx }) => {
  await ctx
    .reply(
      "Сервис временно недоступен. Повторите запрос или проверьте /memory.",
    )
    .catch(() => {});
});
if (process.env.SPEAKER_SECRET) speaker(process.env.SPEAKER_SECRET);
await bot.start({ onStart: () => console.log("Polling started") });
