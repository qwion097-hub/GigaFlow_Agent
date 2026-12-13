// One-shot rebrand helper: Ива → Гига in bot persona strings. Kept in scripts/ for
// provenance; delete after the rebrand lands.
import { readFileSync, writeFileSync } from "node:fs";

const files = [
  "agent/lib/i18n.ts",
  "scripts/lib/quiz.ts",
  "scripts/lib/menu/character.ts",
  "scripts/cli/main.ts",
  "agent/instructions.md",
  "scripts/poller/control.ts",
];

// Точные пары для русских строк с латинским именем (падежи).
const exactPairs = [
  ["Команды Iva:", "Команды Гиги:"],
  ["Привет, я Iva —", "Привет, я Гига —"],
  ["на последнее сообщение Iva.", "на последнее сообщение Гиги."],
  ["перезапустить Iva не удалось", "перезапустить Гигу не удалось"],
  ["Iva повторит его", "Гига повторит его"],
  ["response /new to Iva's latest message", "response /new to Giga's latest message"],
  ["Conversation reset, but Iva couldn't restart", "Conversation reset, but Giga couldn't restart"],
  ["Iva will retry it before accepting queued work", "Giga will retry it before accepting queued work"],
  ["against Iva interrupt the reply", "against Giga interrupt the reply"],
  ["You are **Iva**", "You are **Giga** (Гига)"],
  ["Iva's PERSONA", "Giga's PERSONA"],
  ["PERSONA Ивы", "PERSONA Гиги"],
  ["архетип Ивы", "архетип Гиги"],
  ["Your Iva archetype", "Your Giga archetype"],
  ["Характер Ивы", "Характер Гиги"],
  ["Iva's character", "Giga's character"],
  ["видеть Иву", "видеть Гигу"],
  ["задаёшь Иве", "задаёшь Гиге"],
  ["gives Iva a lasting", "gives Giga a lasting"],
  ["the Iva you want", "the Giga you want"],
  ["Хочу, чтобы Ива поддерживала", "Хочу, чтобы Гига поддерживала"],
  ["Пусть Ива говорит", "Пусть Гига говорит"],
  ["Ива может писать первой", "Гига может писать первой"],
  ["Пусть Ива действует", "Пусть Гига действует"],
  ["button under Iva's message", "button under Giga's message"],
  ["кнопка под сообщением Ивы", "кнопка под сообщением Гиги"],
  ["I'm Iva — your personal assistant", "I'm Giga — your personal assistant"],
  ["Iva commands:", "Giga commands:"],
];

// Оставшиеся свободные вхождения: русские падежи, затем латинское имя по границе слова.
const ruMap = [
  [/Ивы/gu, "Гиги"],
  [/Иве/gu, "Гиге"],
  [/Иву/gu, "Гигу"],
  [/Ива/gu, "Гига"],
];

for (const file of files) {
  let src = readFileSync(file, "utf8");
  for (const [from, to] of exactPairs) src = src.split(from).join(to);
  for (const [re, to] of ruMap) src = src.replace(re, to);
  src = src.replace(/\bIva\b/gu, "Giga");
  writeFileSync(file, src);
  console.log("rebranded:", file);
}
