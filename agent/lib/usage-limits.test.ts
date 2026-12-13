import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  checkUserLimits,
  countUserMessage,
  messageLimit,
  tokenLimit,
  tokensToday,
} from "./usage-limits.ts";
import { appendUsage } from "./usage.ts";

// Дневные лимиты клуба: владелец свободен, счётчики обнуляются в новый день,
// сообщения считаются в data-dir теста, токены — из usage.jsonl того же data-dir.

function withEnv(values: Record<string, string | undefined>, run: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(values)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe("limits defaults", () => {
  test("мягкий дефолт клуба: 100 сообщ / 150k токенов", () => {
    withEnv({ USER_DAILY_MESSAGE_LIMIT: undefined, USER_DAILY_TOKEN_LIMIT: undefined }, () => {
      assert.equal(messageLimit(), 100);
      assert.equal(tokenLimit(), 150_000);
    });
  });

  test("0 выключает лимит, мусор — дефолт", () => {
    withEnv({ USER_DAILY_MESSAGE_LIMIT: "0" }, () => {
      assert.equal(messageLimit(), 0);
    });
    withEnv({ USER_DAILY_MESSAGE_LIMIT: "abc" }, () => {
      assert.equal(messageLimit(), 100);
    });
  });
});

describe("checkUserLimits", () => {
  // Счётчики пишутся в data/ — в тестах это tmp-каталог через ASSISTANT_DATA_DIR.
  const tmpData = async (): Promise<string> => {
    const fs = await import("node:fs");
    const os = await import("node:os");
    const path = await import("node:path");
    return fs.mkdtempSync(path.join(os.tmpdir(), "iva-limits-data-"));
  };

  test("владелец проходит при исчерпанных счётчиках", async () => {
    const data = await tmpData();
    withEnv(
      {
        TELEGRAM_ALLOWED_USER_IDS: "111, 222",
        USER_DAILY_MESSAGE_LIMIT: "1",
        ASSISTANT_DATA_DIR: data,
      },
      () => {
        assert.equal(checkUserLimits("111").ok, true); // 111 — владелец
        const verdict = checkUserLimits("222");
        assert.equal(verdict.ok, true); // ещё 0 из 1
      },
    );
  });

  test("лимит сообщений срабатывает ровно на N-м+1", async () => {
    const data = await tmpData();
    withEnv(
      {
        TELEGRAM_ALLOWED_USER_IDS: "111, 222",
        USER_DAILY_MESSAGE_LIMIT: "2",
        USER_DAILY_TOKEN_LIMIT: "0",
        ASSISTANT_DATA_DIR: data,
      },
      () => {
        countUserMessage("222");
        countUserMessage("222");
        const verdict = checkUserLimits("222");
        assert.equal(verdict.ok, false);
        if (!verdict.ok) assert.equal(verdict.reason, "messages");
      },
    );
  });

  test("клуб выключен (TELEGRAM_SHARED_VAULT=1) — всё проходит", async () => {
    const data = await tmpData();
    withEnv(
      {
        TELEGRAM_ALLOWED_USER_IDS: "111, 222",
        USER_DAILY_MESSAGE_LIMIT: "1",
        TELEGRAM_SHARED_VAULT: "1",
        ASSISTANT_DATA_DIR: data,
      },
      () => {
        countUserMessage("222");
        countUserMessage("222");
        assert.equal(checkUserLimits("222").ok, true);
      },
    );
  });
});

describe("tokensToday", () => {
  test("считает только строки пользователя за сегодня", async () => {
    const fs = await import("node:fs");
    const os = await import("node:os");
    const path = await import("node:path");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "iva-limits-"));
    const stamp = { in: 10, out: 5, cacheRead: 0, cacheWrite: 0 };
    appendUsage(
      {
        ts: new Date().toISOString(),
        source: "telegram",
        provider: "gigachat",
        model: "GigaChat-2-Pro",
        sessionId: "s1",
        turnId: "t1",
        step: 0,
        user: "222",
        ...stamp,
        total: 15,
      },
      dir,
    );
    appendUsage(
      {
        ts: new Date().toISOString(),
        source: "telegram",
        provider: "gigachat",
        model: "GigaChat-2-Pro",
        sessionId: "s2",
        turnId: "t2",
        step: 0,
        user: "333",
        ...stamp,
        total: 999,
      },
      dir,
    );
    assert.equal(tokensToday("222", dir), 15);
    assert.equal(tokensToday("333", dir), 999);
    assert.equal(tokensToday("444", dir), 0);
  });
});
