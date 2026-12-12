import test from "node:test";
import assert from "node:assert/strict";
import { store } from "../src/store.ts";

test("Изоляция, квота, повторное подтверждение и очистка демо", () => {
  const db = store(":memory:");
  db.profile(1, true);
  assert.match(db.memory(1), /Антон/);
  db.draft(1, "a", { tasks: [], expenses: [{ name: "Такси", rub: 550 }] });
  assert.equal(db.confirm(2, "a", true), false);
  assert.equal(db.confirm(1, "a", true), true);
  assert.equal(db.confirm(1, "a", true), false);
  db.profile(1, false);
  assert.equal(db.memory(1), "Такси — 550 ₽");
  assert.equal(db.memory(2), "");
  for (let i = 0; i < 40; i++) assert.ok(db.quota(1));
  assert.equal(db.quota(1), false);
  assert.ok(db.quota(2));
});

test("API с имитацией OAuth, голоса, исправления JSON и генерации", async (t) => {
  process.env.GIGACHAT_AUTH_KEY = "test";
  process.env.SALUTE_AUTH_KEY = "test";
  const api = await import("../src/sber.ts");
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("oauth"))
      return Response.json({
        access_token: "test",
        expires_at: Date.now() + 999999,
      });
    if (url.includes("recognize")) return Response.json({ result: ["созвон"] });
    if (url.includes("completions")) {
      const content =
        JSON.parse(String(init.body)).function_call === "auto"
          ? '<img src="abc"/>'
          : attempts++
            ? '{"tasks":["созвон"],"expenses":[]}'
            : "error";
      return Response.json({ choices: [{ message: { content } }] });
    }
    return new Response("binary");
  });
  const text = await api.recognize(new Uint8Array(1));
  assert.deepEqual((await api.extract(text)).tasks, ["созвон"]);
  assert.equal(attempts, 2);
  assert.equal((await api.picture("луна")).length, 6);
  assert.equal((await api.synthesize(text)).length, 6);
});
