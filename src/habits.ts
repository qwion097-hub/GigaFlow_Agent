import { DatabaseSync } from "node:sqlite";
import { InlineKeyboard, type Bot } from "grammy";

type Send = Bot["api"]["sendMessage"];
const zone = "Asia/Yekaterinburg";
const local = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function registerHabits(bot: Bot, path: string, memory: (owner: number) => string) {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS habits(owner INTEGER PRIMARY KEY, morning INTEGER NOT NULL DEFAULT 0, evening INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS habit_deliveries(owner INTEGER, day TEXT, slot TEXT, PRIMARY KEY(owner,day,slot));
    CREATE TABLE IF NOT EXISTS habit_energy(owner INTEGER, day TEXT, rating INTEGER, note TEXT DEFAULT '', PRIMARY KEY(owner,day));
  `);
  const keyboard = (day: string) => {
    const buttons = new InlineKeyboard();
    for (let rating = 1; rating <= 5; rating++) buttons.text(String(rating), `energy:${day}:${rating}`);
    return buttons;
  };
  const briefing = (owner: number) => {
    const tasks = memory(owner).split("\n").filter(line => line.startsWith("• ")).slice(0, 7);
    return ["Утренний брифинг", tasks.length ? "Последние сохранённые задачи" : "Сохранённых задач пока нет.", ...tasks].join("\n");
  };
  const personal = bot.chatType("private");
  personal.command(["briefing", "checkin"], async ctx => {
    const command = ctx.message!.text.split(/[ @]/)[0];
    const setting = ctx.match.trim();
    const morning = command === "/briefing";
    if (setting === "on" || setting === "off") {
      const field = morning ? "morning" : "evening";
      db.prepare(`INSERT INTO habits(owner,${field}) VALUES(?,?)
        ON CONFLICT(owner) DO UPDATE SET ${field}=excluded.${field}`).run(ctx.from!.id, Number(setting === "on"));
      return ctx.reply(setting === "off" ? "Рассылка выключена."
        : `Рассылка включена. Каждый день в ${morning ? "09:00" : "21:00"} по Екатеринбургу.`);
    }
    if (setting) return ctx.reply("Используйте команду без аргументов либо добавьте on или off.");
    if (morning) return ctx.reply(briefing(ctx.from!.id));
    return ctx.reply("Какой сегодня уровень энергии?", { reply_markup: keyboard(local.format(new Date()).slice(0, 10)) });
  });
  personal.callbackQuery(/^energy:(\d{4}-\d{2}-\d{2}):([1-5])$/, async ctx => {
    const [, day, rating] = ctx.match;
    if (day !== local.format(new Date()).slice(0, 10)) return ctx.answerCallbackQuery({ text: "Этот чек-ин уже закрыт." });
    db.prepare(`INSERT INTO habit_energy(owner,day,rating) VALUES(?,?,?)
      ON CONFLICT(owner,day) DO UPDATE SET rating=excluded.rating`).run(ctx.from.id, day, Number(rating));
    await ctx.answerCallbackQuery({ text: "Оценка сохранена" });
    return ctx.editMessageText("Энергия: " + rating + " из 5. Добавьте итог дня через /daynote.");
  });
  personal.command("daynote", async ctx => {
    const note = ctx.match.trim();
    if (!note) return ctx.reply("Напишите итог после /daynote.");
    const day = local.format(new Date()).slice(0, 10);
    const result = db.prepare("UPDATE habit_energy SET note=? WHERE owner=? AND day=?")
      .run(note.slice(0, 300), ctx.from!.id, day);
    return ctx.reply(result.changes ? "Итог дня сохранён." : "Сначала поставьте оценку в /checkin.");
  });
  personal.command("week", async ctx => {
    const day = local.format(new Date()).slice(0, 10);
    const rows = db.prepare("SELECT day,rating,note FROM habit_energy WHERE owner=? AND day BETWEEN date(?,'-6 days') AND ? ORDER BY day")
      .all(ctx.from!.id, day, day);
    if (!rows.length) return ctx.reply("За последние семь дней оценок пока нет.");
    const average = rows.reduce((sum, row) => sum + Number(row.rating), 0) / rows.length;
    return ctx.reply(["Энергия за семь дней. Среднее: " + average.toFixed(1) + " из 5.",
      ...rows.map(row => row.day + " — " + row.rating + "/5" + (row.note ? " · " + row.note : "")),
    ].join("\n"));
  });
  return async (send: Send, now = new Date()) => {
    const stamp = local.format(now);
    const day = stamp.slice(0, 10);
    const hour = Number(stamp.slice(11, 13));
    const slot = hour === 9 ? "morning" : hour === 21 ? "evening" : undefined;
    if (!slot) return;
    const users = db.prepare(`SELECT owner FROM habits WHERE ${slot}=1 AND NOT EXISTS (
      SELECT 1 FROM habit_deliveries WHERE habit_deliveries.owner=habits.owner AND day=? AND slot=?
    ) ORDER BY owner LIMIT 50`).all(day, slot);
    const mark = db.prepare("INSERT OR IGNORE INTO habit_deliveries VALUES(?,?,?)");
    for (const { owner } of users) {
      try {
        await send(Number(owner), slot === "morning" ? briefing(Number(owner)) : "Какой сегодня уровень энергии?",
          slot === "evening" ? { reply_markup: keyboard(day) } : undefined);
        mark.run(owner, day, slot);
      } catch {
        console.warn("Не удалось отправить ежедневную сводку");
      }
    }
  };
}
