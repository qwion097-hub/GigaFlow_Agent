import { DatabaseSync } from "node:sqlite";

const names = {
  demo: "Демо", voice: "Распознавание голоса", speech: "Озвучка", photo: "Чеки",
  deep: "Разбор решения", recap: "Сводка группы", group_tasks: "Задачи группы",
  draw: "Изображения", docs: "Аудит документов", clip: "Клиппер",
};
export type Feature = keyof typeof names;

export function telemetry(path: string) {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS feature_usage (
      owner INTEGER, day TEXT, feature TEXT, count INTEGER, PRIMARY KEY(owner,day,feature)
    );
    CREATE TABLE IF NOT EXISTS model_attempts (
      owner INTEGER, day TEXT, model TEXT, ms INTEGER, ok INTEGER
    );
    CREATE INDEX IF NOT EXISTS model_attempts_day ON model_attempts(day);
    CREATE TABLE IF NOT EXISTS response_feedback (
      owner INTEGER, message INTEGER, day TEXT, positive INTEGER, PRIMARY KEY(owner,message)
    );
    DELETE FROM feature_usage WHERE day<date('now','-30 days');
    DELETE FROM model_attempts WHERE day<date('now','-30 days');
    DELETE FROM response_feedback WHERE day<date('now','-30 days');
  `);
  const featureStatement = db.prepare(`INSERT INTO feature_usage VALUES(?,date('now'),?,1)
    ON CONFLICT(owner,day,feature) DO UPDATE SET count=count+1`);
  const attemptStatement = db.prepare("INSERT INTO model_attempts VALUES(?,date('now'),?,?,?)");
  return {
    feature(owner: number, feature: Feature) {
      featureStatement.run(owner, feature);
    },
    attempt(owner: number, model: string, ms: number, ok: boolean) {
      attemptStatement.run(owner, model, Math.max(0, Math.round(ms)), Number(ok));
    },
    feedback(owner: number, message: number, positive: boolean) {
      db.prepare(`INSERT INTO response_feedback VALUES(?,?,date('now'),?)
        ON CONFLICT(owner,message) DO UPDATE SET positive=excluded.positive`
      ).run(owner, message, Number(positive));
    },
    summary() {
      const attempts = db.prepare("SELECT COUNT(*) AS total, SUM(1-ok) AS errors FROM model_attempts WHERE day=date('now')").get();
      const durations = db.prepare("SELECT ms FROM model_attempts WHERE day=date('now') AND ok=1 ORDER BY ms").all();
      const percentile = (fraction: number) => durations.length
        ? Number(durations[Math.ceil(durations.length * fraction) - 1].ms) + " мс" : "—";
      const total = Number(attempts?.total ?? 0);
      const errors = Number(attempts?.errors ?? 0);
      const features = db.prepare(`SELECT feature, SUM(count) AS count FROM feature_usage
        WHERE day=date('now') GROUP BY feature ORDER BY count DESC, feature`).all();
      const votes = db.prepare("SELECT COUNT(*) AS total, SUM(positive) AS positive FROM response_feedback WHERE day=date('now')").get();
      return [
        "Попытки GigaChat: " + total,
        "Ошибки: " + errors + (total ? " (" + (errors * 100 / total).toFixed(1) + "%)" : ""),
        "Время успешных попыток p50 / p95: " + percentile(.5) + " / " + percentile(.95),
        "Оценки ответов: " + Number(votes?.positive ?? 0) + " 👍 / " + (Number(votes?.total ?? 0) - Number(votes?.positive ?? 0)) + " 👎",
        "Использование функций",
        ...(features.length ? features.map(row => (names[row.feature as Feature] ?? row.feature) + ": " + row.count)
          : ["Пока нет данных."]),
      ].join("\n");
    },
  };
}
