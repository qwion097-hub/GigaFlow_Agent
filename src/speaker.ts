import { createServer } from "node:http";
import { demo } from "./store.ts";
import { chat } from "./sber.ts";

export function speaker(secret: string) {
  createServer(async (req, res) => {
    if (req.method !== "POST" || req.url !== "/salute/" + secret)
      return res.writeHead(404).end();
    try {
      let body = "";
      for await (const chunk of req.setEncoding("utf8")) {
        body += chunk;
        if (body.length > 64000) return res.writeHead(413).end();
      }
      const { messageId, sessionId, uuid, messageName, payload } =
        JSON.parse(body);
      if (messageName !== "MESSAGE_TO_SKILL") return res.writeHead(204).end();
      const question = payload.message?.original_text;
      const answer = question
        ? await chat(
            "Ответь одной фразой по демо-профилю. " +
              demo +
              " Вопрос: " +
              question,
            0,
          )
        : "Спросите, что обещал Антон.";
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          messageId,
          sessionId,
          uuid,
          messageName: "ANSWER_TO_USER",
          payload: {
            pronounceText: answer,
            items: [{ bubble: { text: answer } }],
            finished: false,
          },
        }),
      );
    } catch {
      res.writeHead(503).end();
    }
  }).listen(Number(process.env.SPEAKER_PORT || 8787), "127.0.0.1");
}
