import { chat, extract } from "../src/sber.ts";
import { demo } from "../src/store.ts";
import { maskSensitiveText } from "../src/privacy.ts";
import { clipText } from "../src/clip.ts";

if (!process.env.GIGACHAT_AUTH_KEY) throw Error("GIGACHAT_AUTH_KEY отсутствует в окружении");

const cases = [
  {
    name: "Договорённость",
    run: async () => {
      const answer = await chat(demo + "\nЧто Антон обещал и к какому сроку?");
      return /макет/i.test(answer) && /пятниц/i.test(answer);
    },
  },
  {
    name: "Расход из текста",
    run: async () => {
      const { expenses } = await extract("На такси потратили 350 рублей 50 копеек.");
      return expenses.length === 1 && expenses[0].rub === 350.5;
    },
  },
  {
    name: "Задача из текста",
    run: async () => {
      const { tasks } = await extract("Позвонить Ольге в пятницу.");
      return tasks.some(task => /Ольг/i.test(task) && /пятниц/i.test(task));
    },
  },
  {
    name: "Разбор конфликта сроков",
    run: async () => {
      const answer = await chat(demo + "\nОбъясни конфликт сроков между Антоном и Леной.", 2);
      return /четверг/i.test(answer) && /пятниц/i.test(answer);
    },
  },
];

const facts = [
  ["Бюджет на дизайн", "Какой бюджет заложен на дизайн? Назови сумму.", /18[\s\u00a0]?000/],
  ["Ответственный за маркетинг", "Кто отвечает за маркетинг? Назови имя.", /Лен/i],
  ["Ответственный за финансы", "Кто отвечает за финансы? Назови имя.", /Ир/i],
  ["Срок поставки Ольги", "На какой день Ольга подтвердила поставку?", /понедельник/i],
  ["Сумма домена", "Сколько стоил домен? Назови сумму.", /890/],
  ["Клиенты пилота", "Сколько клиентов решили взять для начала?", /пят|\b5\b/i],
] as const;
for (const [name, question, expected] of facts) {
  cases.push({ name, run: async () => expected.test(await chat(demo + "\n" + question)) });
}
cases.push(
  {
    name: "Две траты из текста",
    run: async () => {
      const { expenses } = await extract("На кофе потратил 200 рублей, на такси 300 рублей.");
      return expenses.length === 2 && expenses.map(item => item.rub).sort().join() === "200,300";
    },
  },
  {
    name: "Обещание в переписке",
    run: async () => {
      const { tasks } = await extract("Антон: Пришлю два макета к пятнице.", undefined, true);
      return tasks.some(task => /макет/i.test(task) && /пятниц/i.test(task));
    },
  },
  {
    name: "Клиппер",
    run: async () => {
      const result = await clipText("Студия готовит пилот. Пять клиентов получили приглашения. Два попросили экспорт. В пятницу пройдут интервью. Отчёт готовит Антон.", demo);
      return result.points.length === 5 && /пилот/i.test(result.points.join(" "));
    },
  },
  {
    name: "Маскирование карты",
    run: async () => maskSensitiveText("Тестовая карта 4111 1111 1111 1111") === "Тестовая карта [CARD]",
  },
  {
    name: "Маскирование паспорта и СНИЛС",
    run: async () => maskSensitiveText("паспорт 1234567890, СНИЛС 123-456-789 00") === "паспорт [PASSPORT], СНИЛС [SNILS]",
  },
);

const results = [];
for (const scenario of cases) {
  const started = performance.now();
  let outcome = "FAIL";
  try {
    if (await scenario.run()) outcome = "PASS";
  } catch (error) {
    outcome = error instanceof Error ? "ERROR " + error.name : "ERROR";
  }
  results.push({ Сценарий: scenario.name, Результат: outcome, мс: Math.round(performance.now() - started) });
}
console.table(results);
const passed = results.filter(result => result.Результат === "PASS").length;
console.log(`Прошли ${passed} из ${results.length}`);
console.log("Среднее время сценария: " + Math.round(results.reduce((sum, item) => sum + item.мс, 0) / results.length) + " мс.");
if (passed !== results.length) process.exitCode = 1;
