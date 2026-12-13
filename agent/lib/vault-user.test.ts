import assert from "node:assert/strict";
import test, { describe } from "node:test";
import {
  clubEnabled,
  isOwnerTelegramUser,
  telegramOwnerId,
  telegramTurnVaultDir,
  telegramUserIdOfAuth,
  turnTelegramUserId,
  userVaultDir,
} from "./vault-user.ts";

// Клубная развязка: чей ход, чей vault, кто владелец. Всё на подставном env/ctx —
// process.env тест не трогает, значения передаются параметрами.

describe("telegramUserIdOfAuth", () => {
  test("берёт user_id у telegram-webhook инициатора", () => {
    assert.equal(
      telegramUserIdOfAuth({
        initiator: {
          authenticator: "telegram-webhook",
          attributes: { user_id: "42" },
        },
      }),
      "42",
    );
  });

  test("не-telegram ход (bearer, http) — null", () => {
    assert.equal(
      telegramUserIdOfAuth({
        initiator: { authenticator: "iva-bearer", attributes: { user_id: "42" } },
      }),
      null,
    );
    assert.equal(telegramUserIdOfAuth(undefined), null);
  });
});

describe("turnTelegramUserId", () => {
  test("ctx хода с telegram-инициатором даёт id", () => {
    const ctx = {
      session: {
        auth: {
          initiator: {
            authenticator: "telegram-webhook",
            attributes: { user_id: "777" },
          },
        },
      },
    };
    assert.equal(turnTelegramUserId(ctx), "777");
  });

  test("фоновый ход без auth — null", () => {
    assert.equal(turnTelegramUserId({ session: {} }), null);
    assert.equal(turnTelegramUserId(undefined), null);
  });
});

describe("userVaultDir", () => {
  test("числовой id кладётся в users/", () => {
    assert.equal(
      userVaultDir("C:/iva/vault", "12345").replace(/\\/gu, "/"),
      "C:/iva/vault/users/12345",
    );
  });

  test("чужая строка (path traversal) — корневой vault, не users/", () => {
    assert.equal(userVaultDir("/v", "../../etc"), "/v");
    assert.equal(userVaultDir("/v", ""), "/v");
  });
});

describe("telegramOwnerId", () => {
  test("первый ID allowlist — владелец; TELEGRAM_OWNER_ID сильнее", () => {
    const saved = process.env.TELEGRAM_ALLOWED_USER_IDS;
    const savedExplicit = process.env.TELEGRAM_OWNER_ID;
    try {
      process.env.TELEGRAM_ALLOWED_USER_IDS = "111, 222";
      delete process.env.TELEGRAM_OWNER_ID;
      assert.equal(telegramOwnerId(), "111");
      assert.equal(isOwnerTelegramUser("111"), true);
      assert.equal(isOwnerTelegramUser("222"), false);
      process.env.TELEGRAM_OWNER_ID = "999";
      assert.equal(telegramOwnerId(), "999");
      assert.equal(isOwnerTelegramUser("999"), true);
      process.env.TELEGRAM_ALLOWED_USER_IDS = "";
      assert.equal(telegramOwnerId(), "999");
      delete process.env.TELEGRAM_OWNER_ID;
      assert.equal(telegramOwnerId(), null);
    } finally {
      if (saved === undefined) delete process.env.TELEGRAM_ALLOWED_USER_IDS;
      else process.env.TELEGRAM_ALLOWED_USER_IDS = saved;
      if (savedExplicit === undefined) delete process.env.TELEGRAM_OWNER_ID;
      else process.env.TELEGRAM_OWNER_ID = savedExplicit;
    }
  });
});

describe("clubEnabled / telegramTurnVaultDir", () => {
  test("TELEGRAM_SHARED_VAULT=1 выключает клуб", () => {
    const saved = process.env.TELEGRAM_SHARED_VAULT;
    try {
      delete process.env.TELEGRAM_SHARED_VAULT;
      assert.equal(clubEnabled(), true);
      process.env.TELEGRAM_SHARED_VAULT = "1";
      assert.equal(clubEnabled(), false);
      // Выключенный клуб: telegram-ход пишет в корневой vault, как апстрим.
      assert.equal(
        telegramTurnVaultDir("/v", "123").replace(/\\/gu, "/"),
        "/v",
      );
    } finally {
      if (saved === undefined) delete process.env.TELEGRAM_SHARED_VAULT;
      else process.env.TELEGRAM_SHARED_VAULT = saved;
    }
  });

  test("клуб: telegram-ход — users/<id>, фоновый — корень", () => {
    const saved = process.env.TELEGRAM_SHARED_VAULT;
    try {
      delete process.env.TELEGRAM_SHARED_VAULT;
      assert.equal(
        telegramTurnVaultDir("/v", "123").replace(/\\/gu, "/"),
        "/v/users/123",
      );
      assert.equal(telegramTurnVaultDir("/v", null), "/v");
    } finally {
      if (saved === undefined) delete process.env.TELEGRAM_SHARED_VAULT;
      else process.env.TELEGRAM_SHARED_VAULT = saved;
    }
  });
});
