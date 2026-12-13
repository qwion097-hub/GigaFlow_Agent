import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { splitCard } from "./card-text.ts";
import type { Actions } from "./sber.ts";
import { estimateCost } from "./economics.ts";

export const demo = splitCard(
  `---
type: demo
---
Дизайнер Антон пришлёт два макета к пятнице. Бюджет 18 000 ₽.
Профиль демо: основатель студии, готовит запуск нового продукта.

Контакты: Антон — дизайн, Лена — маркетинг, Артём — разработка, Ира — финансы,
Ольга — поставки, Кирилл — партнёрства, Марина — исследования, Дима — поддержка.

Проекты: лендинг, пилот в Telegram, интервью с клиентами, финансовый отчёт.
Решения за две недели: оставить один оффер, начать с пяти клиентов, перенести
интервью на среду, снизить рекламный бюджет до 12 000 ₽, собирать обратную связь
после первого запуска, выпускать отчёт каждую пятницу.

Конфликты: Антон обещал макеты к пятнице, а Лена ждёт их в четверг для запуска.
Ольга подтвердила поставку на понедельник, а Артём заложил её на пятницу.

Расходы за неделю (₽): кофе 350, такси 1200, домен 890, хостинг 1500,
печать 420, доставка 600, реклама 2400, связь 500, подписка 990,
проезд 150, встреча 780, канцелярия 320, опрос 1100, стоковые фото 650, прототип 1800.`,
).body;

export function store(path: string) {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, owner INTEGER, content TEXT, saved INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS usage(owner INTEGER PRIMARY KEY, day TEXT, count INTEGER);
 CREATE TABLE IF NOT EXISTS founders(owner INTEGER PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS profiles(owner INTEGER PRIMARY KEY, demo INTEGER)`);
  db.exec("CREATE TABLE IF NOT EXISTS completed_tasks(owner INTEGER, task TEXT, PRIMARY KEY(owner, task))");
  db.exec("CREATE TABLE IF NOT EXISTS agent_settings(owner INTEGER PRIMARY KEY, strategy TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS prompt_packs(owner INTEGER PRIMARY KEY, pack TEXT NOT NULL)");
  db.exec("CREATE TABLE IF NOT EXISTS active_days(owner INTEGER, day TEXT, PRIMARY KEY(owner, day))");
  db.exec(`
    CREATE TABLE IF NOT EXISTS module_settings(owner INTEGER PRIMARY KEY, finance INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS habits(owner INTEGER PRIMARY KEY, morning INTEGER NOT NULL DEFAULT 0, evening INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS habit_deliveries(owner INTEGER, day TEXT, slot TEXT, PRIMARY KEY(owner,day,slot));
    CREATE TABLE IF NOT EXISTS habit_energy(owner INTEGER, day TEXT, rating INTEGER, note TEXT DEFAULT '', PRIMARY KEY(owner,day));
  `);
  // SQL-тексты литеральные: имена таблиц не подставляются в шаблоны динамически.
  const personalSql: Record<string, [select: string, remove: string]> = {
    notes: ["SELECT * FROM notes WHERE owner=?", "DELETE FROM notes WHERE owner=?"],
    usage: ["SELECT * FROM usage WHERE owner=?", "DELETE FROM usage WHERE owner=?"],
    founders: ["SELECT * FROM founders WHERE owner=?", "DELETE FROM founders WHERE owner=?"],
    profiles: ["SELECT * FROM profiles WHERE owner=?", "DELETE FROM profiles WHERE owner=?"],
    completed_tasks: ["SELECT * FROM completed_tasks WHERE owner=?", "DELETE FROM completed_tasks WHERE owner=?"],
    agent_settings: ["SELECT * FROM agent_settings WHERE owner=?", "DELETE FROM agent_settings WHERE owner=?"],
    model_usage: ["SELECT * FROM model_usage WHERE owner=?", "DELETE FROM model_usage WHERE owner=?"],
    document_audits: ["SELECT * FROM document_audits WHERE owner=?", "DELETE FROM document_audits WHERE owner=?"],
    document_reminders: ["SELECT * FROM document_reminders WHERE owner=?", "DELETE FROM document_reminders WHERE owner=?"],
    habits: ["SELECT * FROM habits WHERE owner=?", "DELETE FROM habits WHERE owner=?"],
    habit_deliveries: ["SELECT * FROM habit_deliveries WHERE owner=?", "DELETE FROM habit_deliveries WHERE owner=?"],
    habit_energy: ["SELECT * FROM habit_energy WHERE owner=?", "DELETE FROM habit_energy WHERE owner=?"],
    module_settings: ["SELECT * FROM module_settings WHERE owner=?", "DELETE FROM module_settings WHERE owner=?"],
    prompt_packs: ["SELECT * FROM prompt_packs WHERE owner=?", "DELETE FROM prompt_packs WHERE owner=?"],
    active_days: ["SELECT * FROM active_days WHERE owner=?", "DELETE FROM active_days WHERE owner=?"],
    feature_usage: ["SELECT * FROM feature_usage WHERE owner=?", "DELETE FROM feature_usage WHERE owner=?"],
    model_attempts: ["SELECT * FROM model_attempts WHERE owner=?", "DELETE FROM model_attempts WHERE owner=?"],
    response_feedback: ["SELECT * FROM response_feedback WHERE owner=?", "DELETE FROM response_feedback WHERE owner=?"],
  };
  const existingTables = () => Object.keys(personalSql).filter(name =>
    db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(name));
  const modelUsage = (owner?: number) => {
    const filter = owner === undefined ? "" : " AND owner=?";
    const owners = owner === undefined ? [] : [owner];
    return db.prepare(`SELECT model, SUM(input_tokens) AS input, SUM(output_tokens) AS output
      FROM model_usage WHERE day=date('now')${filter} GROUP BY model ORDER BY model
    `).all(...owners).map(row => ({ model: String(row.model), input: Number(row.input), output: Number(row.output) }));
  };
  if (!db.prepare("PRAGMA table_info(notes)").all().some(column => column.name === "saved_on")) {
    db.exec("ALTER TABLE notes ADD COLUMN saved_on TEXT");
  }
  const taskId = (text: string) => createHash("sha256").update(text.toLocaleLowerCase("ru").trim()).digest("hex").slice(0, 24);
  const tasksFor = (owner: number) => {
    const records = db.prepare(`SELECT content FROM notes WHERE owner=? AND saved=1
      AND id NOT LIKE 'app-note-%' AND id NOT LIKE 'app-expense-%'
      AND id NOT LIKE 'deep-%' AND id NOT LIKE 'clip-%' ORDER BY rowid DESC LIMIT 100`).all(owner);
    const done = new Set(db.prepare("SELECT task FROM completed_tasks WHERE owner=?").all(owner).map(row => row.task));
    const tasks = new Map<string, { id: string; text: string; done: boolean }>();
    for (const row of records) {
      for (const line of String(row.content).split("\n")) {
        if (!line.startsWith("• ")) continue;
        const text = line.slice(2);
        const id = taskId(text);
        if (!tasks.has(id)) tasks.set(id, { id, text, done: done.has(id) });
      }
    }
    return [...tasks.values()];
  };
  db.exec(`CREATE TABLE IF NOT EXISTS model_usage (
    owner INTEGER NOT NULL, day TEXT NOT NULL, model TEXT NOT NULL,
    input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL,
    PRIMARY KEY (owner, day, model)
  )`);
  if (!db.prepare("PRAGMA table_info(notes)").all().some(column => column.name === "expense_kopecks")) {
    db.exec("ALTER TABLE notes ADD COLUMN expense_kopecks INTEGER NOT NULL DEFAULT 0");
  }
  return {
    touch(owner: number) {
      db.prepare("INSERT OR IGNORE INTO active_days VALUES(?,date('now'))").run(owner);
    },
    activity() {
      const recent = db.prepare(`SELECT COUNT(DISTINCT CASE WHEN day=date('now') THEN owner END) AS dau,
        COUNT(DISTINCT owner) AS wau FROM active_days WHERE day>=date('now','-6 days')`).get();
      const retention = (days: 1 | 7) => {
        const row = db.prepare(`WITH first_seen AS (SELECT owner, MIN(day) AS first_day FROM active_days GROUP BY owner)
          SELECT COUNT(*) AS cohort, COUNT(active_days.owner) AS returned FROM first_seen
          LEFT JOIN active_days ON active_days.owner=first_seen.owner AND active_days.day=date(first_day,?)
          WHERE first_day<=date('now',?)`).get("+" + days + " days", "-" + days + " days");
        const cohort = Number(row?.cohort ?? 0);
        return cohort ? Math.round(Number(row?.returned ?? 0) * 100 / cohort) + "% (n=" + cohort + ")" : "мало данных";
      };
      return { dau: Number(recent?.dau ?? 0), wau: Number(recent?.wau ?? 0), d1: retention(1), d7: retention(7) };
    },
    pack(owner: number) {
      return String(db.prepare("SELECT pack FROM prompt_packs WHERE owner=?").get(owner)?.pack ?? "");
    },
    setPack(owner: number, pack: string) {
      db.prepare("INSERT OR REPLACE INTO prompt_packs VALUES(?,?)").run(owner, pack);
    },
    clip(owner: number, id: string) {
      const row = db.prepare("SELECT content FROM notes WHERE owner=? AND id=? AND saved=1 AND id LIKE 'clip-%'").get(owner, id);
      return typeof row?.content === "string" ? row.content : undefined;
    },
    settings(owner: number) {
      const habits = db.prepare("SELECT morning,evening FROM habits WHERE owner=?").get(owner);
      const modules = db.prepare("SELECT finance FROM module_settings WHERE owner=?").get(owner);
      return { morning: Boolean(habits?.morning), evening: Boolean(habits?.evening), finance: modules?.finance !== 0 };
    },
    setModule(owner: number, name: "morning" | "evening" | "finance", enabled: boolean) {
      const table = name === "finance" ? "module_settings" : "habits";
      db.prepare(`INSERT INTO ${table}(owner,${name}) VALUES(?,?)
        ON CONFLICT(owner) DO UPDATE SET ${name}=excluded.${name}`).run(owner, Number(enabled));
    },
    energy(owner: number) {
      return db.prepare(`SELECT day,rating FROM habit_energy WHERE owner=? AND day>=date('now','-6 days')
        ORDER BY day`).all(owner);
    },
    personalData(owner: number) {
      return Object.fromEntries(existingTables().map(table =>
        [table, db.prepare(personalSql[table][0]).all(owner)]));
    },
    deletePersonalData(owner: number) {
      if (!Number.isSafeInteger(owner) || owner < 1) return;
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const [table, [, remove]] of Object.entries(personalSql)) {
          if (!existingTables().includes(table)) continue;
          db.prepare(remove).run(owner);
        }
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    strategy(owner: number) {
      const value = db.prepare("SELECT strategy FROM agent_settings WHERE owner=?").get(owner)?.strategy;
      return value === "economy" || value === "max" ? value : "smart";
    },
    setStrategy(owner: number, strategy: "economy" | "smart" | "max") {
      db.prepare("INSERT OR REPLACE INTO agent_settings VALUES(?,?)").run(owner, strategy);
    },
    expenseTrend(owner: number) {
      return db.prepare(`WITH RECURSIVE days(day) AS (
        SELECT date('now','-29 days') UNION ALL SELECT date(day,'+1 day') FROM days WHERE day<date('now')
      ) SELECT day, COALESCE(SUM(expense_kopecks),0) AS total FROM days
        LEFT JOIN notes ON saved_on=day AND owner=? AND saved=1
        GROUP BY day ORDER BY day`).all(owner).map(row => ({ day: row.day, rub: Number(row.total) / 100 }));
    },
    addMiniAppEntry(owner: number, kind: "task" | "note" | "expense", text: string, rub = 0, category = "note") {
      const id = (kind === "note" && category !== "note" ? "app-note-" + category + "-" : "app-" + kind + "-") + randomUUID();
      const amount = Math.round(rub * 100);
      const content = kind === "task" ? "• " + text
        : kind === "expense" ? text + " — " + amount / 100 + " ₽" : text;
      db.prepare("INSERT INTO notes(id,owner,content,saved,expense_kopecks,saved_on) VALUES(?,?,?,1,?,date('now'))")
        .run(id, owner, content, amount);
      return id;
    },
    editableNotes(owner: number) {
      return db.prepare(`SELECT id,content FROM notes WHERE owner=? AND saved=1
        AND id LIKE 'app-note-%' ORDER BY rowid DESC LIMIT 50`).all(owner);
    },
    savedCards(owner: number) {
      return db.prepare(`SELECT id,content FROM notes WHERE owner=? AND saved=1
        AND (id LIKE 'clip-%' OR id LIKE 'deep-%') ORDER BY rowid DESC LIMIT 50`).all(owner);
    },
    editMiniAppNote(owner: number, id: string, text: string) {
      return Boolean(db.prepare(`UPDATE notes SET content=? WHERE owner=? AND id=?
        AND saved=1 AND id LIKE 'app-note-%'`).run(text, owner, id).changes);
    },
    tasks: tasksFor,
    setTaskDone(owner: number, id: string, done: boolean) {
      if (!tasksFor(owner).some(task => task.id === id)) return false;
      db.prepare(done ? "INSERT OR IGNORE INTO completed_tasks VALUES(?,?)"
        : "DELETE FROM completed_tasks WHERE owner=? AND task=?").run(owner, id);
      return true;
    },
    expenseEntries(owner: number) {
      return db.prepare(`SELECT content, expense_kopecks FROM notes
        WHERE owner=? AND saved=1 AND expense_kopecks>0 ORDER BY rowid DESC LIMIT 30`).all(owner)
        .map(row => ({
          text: String(row.content).split("\n").filter(line => !line.startsWith("• ")).join("\n"),
          rub: Number(row.expense_kopecks) / 100,
        }));
    },
    recordTokens(owner: number, model: string, input: number, output: number) {
      db.prepare(`INSERT INTO model_usage VALUES (?, date('now'), ?, ?, ?)
        ON CONFLICT(owner, day, model) DO UPDATE SET
        input_tokens=input_tokens+excluded.input_tokens, output_tokens=output_tokens+excluded.output_tokens
      `).run(owner, model, input, output);
    },
    todayTokens(owner?: number) {
      return modelUsage(owner).map(row => row.model + ": " + row.input + " вход / " + row.output + " выход");
    },
    todayCost(owner?: number) {
      return estimateCost(modelUsage(owner));
    },
    usage(owner: number) {
      const row = db.prepare("SELECT count FROM usage WHERE owner=? AND day=date('now')").get(owner);
      return Number(row?.count ?? 0);
    },
    today() {
      const row = db.prepare(
        "SELECT COUNT(*) AS users, COALESCE(SUM(count), 0) AS requests FROM usage WHERE day=date('now')",
      ).get();
      return { users: Number(row?.users ?? 0), requests: Number(row?.requests ?? 0) };
    },
    quota(owner: number) {
      return !!db
        .prepare(
          `INSERT INTO usage VALUES(?,date('now'),1)
   ON CONFLICT(owner) DO UPDATE SET day=excluded.day,count=CASE WHEN day=excluded.day THEN count+1 ELSE 1 END
   WHERE day<>excluded.day OR count<40 RETURNING count`,
        )
        .get(owner);
    },
    profile(owner: number, on: boolean) {
      db.prepare("INSERT OR REPLACE INTO profiles VALUES(?,?)").run(
        owner,
        Number(on),
      );
    },
    founder(owner: number, active: boolean) {
      db.prepare(active ? "INSERT OR IGNORE INTO founders VALUES (?)" : "DELETE FROM founders WHERE owner=?").run(owner);
    },
    memory(owner: number, includeDemo = true) {
      const active = db
        .prepare("SELECT demo FROM profiles WHERE owner=?")
        .get(owner)?.demo;
      const rows = db
        .prepare(
          "SELECT content FROM notes WHERE owner=? AND saved=1 ORDER BY rowid DESC LIMIT 20",
        )
        .all(owner);
      const founder = db.prepare("SELECT owner FROM founders WHERE owner=?").get(owner);
      const seenTasks = new Set<string>();
      const lines = rows.flatMap(row => String(row.content).split("\n")).filter(line => {
        if (!line.startsWith("• ")) return true;
        const key = line.toLocaleLowerCase("ru").replace(/\s+/g, " ").trim();
        if (seenTasks.has(key)) return false;
        seenTasks.add(key);
        return true;
      });
      return [includeDemo && active ? demo : "", founder ? "Пользователь — основатель бизнеса. Учитывай его роль, бюджет, риски и приоритеты команды." : "", ...lines]
        .filter(Boolean)
        .join("\n");
    },
    draft(owner: number, id: string, actions: Actions) {
      const content = [
        ...actions.tasks.map((task) => "• " + task),
        ...actions.expenses.map((e) => e.name + " — " + e.rub + " ₽"),
      ].join("\n");
      if (content)
        db.prepare(
          "INSERT OR IGNORE INTO notes(id,owner,content,expense_kopecks) VALUES(?,?,?,?)",
        ).run(id, owner, content, actions.expenses.reduce((total, item) => total + Math.round(item.rub * 100), 0));
      return content;
    },
    draftDecision(owner: number, id: string, question: string, answer: string) {
      db.prepare("INSERT OR IGNORE INTO notes(id,owner,content) VALUES(?,?,?)")
        .run(id, owner, "Решение: " + question + "\n" + answer);
    },
    draftClip(owner: number, id: string, content: string) {
      db.prepare("INSERT OR IGNORE INTO notes(id,owner,content) VALUES(?,?,?)").run(id, owner, content);
    },
    decision(owner: number, id: string) {
      if (!id.startsWith("deep-")) return undefined;
      const row = db.prepare("SELECT content FROM notes WHERE owner=? AND id=?").get(owner, id);
      return typeof row?.content === "string" ? row.content : undefined;
    },
    expenseTotal(owner: number) {
      const row = db.prepare(
        "SELECT COALESCE(SUM(expense_kopecks), 0) AS total FROM notes WHERE owner=? AND saved=1",
      ).get(owner);
      return Number(row?.total ?? 0) / 100;
    },
    confirm(owner: number, id: string, save: boolean) {
      const sql = save ? "UPDATE notes SET saved=1,saved_on=date('now')" : "DELETE FROM notes";
      return !!db
        .prepare(sql + " WHERE owner=? AND id=? AND saved=0")
        .run(owner, id).changes;
    },
  };
}
