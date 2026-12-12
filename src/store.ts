import { DatabaseSync } from "node:sqlite";
import { splitCard } from "./card-text.ts";
import type { Actions } from "./sber.ts";

export const demo = splitCard(
  "---\ntype: demo\n---\nДизайнер Антон пришлёт два макета к пятнице. Бюджет 18 000 ₽. За неделю потрачено 350 ₽ на кофе и 1200 ₽ на такси.",
).body;

export function store(path: string) {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, owner INTEGER, content TEXT, saved INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS usage(owner INTEGER PRIMARY KEY, day TEXT, count INTEGER);
 CREATE TABLE IF NOT EXISTS profiles(owner INTEGER PRIMARY KEY, demo INTEGER)`);
  return {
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
    memory(owner: number) {
      const active = db
        .prepare("SELECT demo FROM profiles WHERE owner=?")
        .get(owner)?.demo;
      const rows = db
        .prepare(
          "SELECT content FROM notes WHERE owner=? AND saved=1 ORDER BY rowid DESC LIMIT 20",
        )
        .all(owner);
      return [active ? demo : "", ...rows.map((row) => row.content)]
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
          "INSERT OR IGNORE INTO notes(id,owner,content) VALUES(?,?,?)",
        ).run(id, owner, content);
      return content;
    },
    confirm(owner: number, id: string, save: boolean) {
      const sql = save ? "UPDATE notes SET saved=1" : "DELETE FROM notes";
      return !!db
        .prepare(sql + " WHERE owner=? AND id=? AND saved=0")
        .run(owner, id).changes;
    },
  };
}
