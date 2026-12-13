const telegram = window.Telegram?.WebApp;
const signedData = telegram?.initData;
const preview = !signedData;
telegram?.ready();
telegram?.expand();

const demo = {
  tasks: [{ id: "1", text: "Согласовать макеты с Антоном", done: false },
    { id: "2", text: "Уточнить дату пилота", done: true }],
  memory: "Антон пришлёт два макета к пятнице.\n\nРешение: начать пилот с пяти клиентов.",
  notes: [
    { id: "demo-project", category: "project", content: "Запуск пилота\nПроверить спрос на пяти клиентах. Ответственный: [[Антон]]." },
    { id: "demo-person", category: "person", content: "Антон\nГотовит два макета к пятнице." },
  ],
  cards: [],
  expenseTotal: 1550, expenses: [{ text: "Кофе", rub: 350 }, { text: "Такси", rub: 1200 }],
  requests: 3, tokens: ["GigaChat-2: 410 вход / 95 выход"],
  cost: { cost: 0.032825, maxCost: 0.32825, savings: 0.295425, savingsPercent: 90, pricedTokens: 505, unpricedTokens: 0 },
  strategy: "smart",
  settings: { morning: false, evening: false, finance: true },
  energy: [],
  trend: Array.from({ length: 30 }, (_, index) => ({
    day: new Date(Date.now() - (29 - index) * 86400000).toISOString().slice(0, 10),
    rub: index === 25 ? 350 : index === 28 ? 1200 : 0,
  })),
};
const labels = { today: "Сегодня", memory: "Память", money: "Финансы", agent: "Агент и экономика" };
const currency = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" });
const tokenCurrency = new Intl.NumberFormat("ru-RU", {
  style: "currency", currency: "RUB", minimumFractionDigits: 2, maximumFractionDigits: 6,
});
const el = (id) => document.getElementById(id);
let state;
let tab = "today";
let period = 7;
let cardType = "all";
const types = { note: "Заметки", project: "Проекты", person: "Люди", decision: "Решения", article: "Статьи" };
const titleOf = (card) => card.content.split("\n")[0].replace(/^(Карточка|Решение):\s*/, "").trim();
const titleKey = (text) => text.normalize("NFC").trim().toLocaleLowerCase("ru");
function connectCards(cards) {
  const index = new Map();
  for (const card of cards) {
    const key = titleKey(titleOf(card));
    index.set(key, index.has(key) ? null : card);
  }
  const links = new Map();
  for (const card of cards) {
    const matches = [...card.content.matchAll(/\[\[([^\[\]\n]+)\]\]/g)];
    for (const [, reference] of matches) {
      const target = index.get(titleKey(reference));
      if (target && target !== card) {
        const key = card.id + ":" + target.id;
        links.set(key, { from: card, to: target });
      }
    }
  }
  return [...links.values()];
}
function typeOf(card) {
  if (card.id.startsWith("clip-")) return "article";
  if (card.id.startsWith("deep-")) return "decision";
  return card.category || card.id.match(/^app-note-(project|person|decision|article)-/)?.[1] || "note";
}

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

async function api(path, method = "GET", body) {
  const headers = { Authorization: "tma " + signedData };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

function section(title) {
  const card = node("section", "", "card");
  card.append(node("h2", title));
  el("content").append(card);
  return card;
}

function entryForm(kind, note) {
  const form = node("form", "", "entry-form");
  const labels = { task: "Новая задача", note: "Заметка", expense: "Назначение расхода" };
  const label = node("label", labels[kind]);
  const field = node(kind === "note" ? "textarea" : "input");
  field.required = true;
  field.maxLength = kind === "note" ? 3000 : 160;
  if (note) field.value = note.content;
  label.append(field);
  form.append(label);
  let category;
  if (kind === "note" && !note) {
    const categoryLabel = node("label", "Тип записи");
    category = node("select");
    for (const [value, name] of Object.entries(types)) {
      const option = node("option", name);
      option.value = value;
      category.append(option);
    }
    categoryLabel.append(category);
    form.append(categoryLabel);
  }
  let amount;
  if (kind === "expense") {
    const amountLabel = node("label", "Сумма, ₽");
    amount = node("input");
    amount.type = "number";
    amount.step = "0.01";
    amount.min = "0.01";
    amount.max = "1000000000";
    amount.required = true;
    amountLabel.append(amount);
    form.append(amountLabel);
  }
  const submit = node("button", note ? "Сохранить изменения" : "Добавить");
  submit.type = "submit";
  const error = node("p", "", "form-error");
  error.setAttribute("role", "alert");
  form.append(submit, error);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text) {
      error.textContent = "Введите текст.";
      return;
    }
    submit.disabled = true;
    error.textContent = "";
    try {
      if (!preview) {
        if (note) await api("/api/notes/" + note.id, "PATCH", { text });
        else await api("/api/entries", "POST", { kind, text, rub: amount ? Number(amount.value) : undefined, category: category?.value });
        state = await api("/api/state");
      } else if (note) {
        note.content = text;
      } else if (kind === "task") {
        state.tasks.unshift({ id: String(Date.now()), text, done: false });
      } else if (kind === "note") {
        state.notes.unshift({ id: String(Date.now()), content: text, category: category.value });
      } else {
        const rub = Number(amount.value);
        state.expenses.unshift({ text, rub });
        state.expenseTotal += rub;
        state.trend.at(-1).rub += rub;
      }
      render();
    } catch (failure) {
      error.textContent = failure.message;
    } finally {
      submit.disabled = false;
    }
  });
  return form;
}

function render() {
  el("title").textContent = labels[tab];
  el("content").replaceChildren();
  if (!state) return;
  if (tab === "today") {
    section("Создать задачу").append(entryForm("task"));
    const list = section("Задачи");
    if (!state.tasks.length) list.append(node("p", "Добавьте задачу в боте через /task."));
    for (const task of state.tasks) {
      const row = node("label", "", "row task");
      const check = node("input");
      check.type = "checkbox";
      check.checked = task.done;
      check.addEventListener("change", async () => {
        check.disabled = true;
        try {
          if (!preview) await api("/api/tasks/" + task.id + "/" + (check.checked ? "done" : "open"), "POST");
          task.done = check.checked;
        } catch (error) {
          check.checked = task.done;
          el("status").textContent = error.message;
        } finally {
          check.disabled = false;
        }
      });
      row.append(check, node("span", task.text));
      list.append(row);
    }
    const energy = section("Энергия за неделю");
    energy.append(node("p", state.energy.map(day => day.day + " — " + day.rating + " из 5").join("\n")
      || "Добавьте оценку в боте через /checkin."));
  } else if (tab === "memory") {
    section("Создать заметку").append(entryForm("note"));
    const editable = section("Карточки");
    const filters = node("div", "", "period card-filters");
    for (const [value, name] of Object.entries({ all: "Все", ...types })) {
      const filter = node("button", name);
      filter.setAttribute("aria-pressed", String(cardType === value));
      filter.addEventListener("click", () => { cardType = value; render(); });
      filters.append(filter);
    }
    editable.append(filters);
    const allCards = [...state.notes, ...state.cards];
    const cards = allCards.filter(card => cardType === "all" || typeOf(card) === cardType);
    if (!cards.length) editable.append(node("p", "Карточек в этом разделе пока нет."));
    for (const note of cards) {
        const details = node("details", "", "note");
        details.id = "card-" + note.id;
        details.append(node("summary", titleOf(note).slice(0, 100)),
          state.notes.includes(note) ? entryForm("note", note) : node("p", note.content));
        editable.append(details);
    }
    const relations = section("Связи карточек");
    const links = connectCards(allCards);
    if (!links.length) {
      relations.append(node("p", "Чтобы связать две карточки, добавьте в текст [[Название другой карточки]]."));
    }
    for (const { from, to } of links) {
      const row = node("div", "", "relation");
      for (const linked of [from, to]) {
        if (linked === to) {
          const arrow = node("span", "→", "relation-arrow");
          arrow.setAttribute("aria-label", "связано с");
          row.append(arrow);
        }
        const button = node("button", titleOf(linked), "relation-card");
        button.addEventListener("click", () => {
          cardType = "all";
          render();
          const target = el("card-" + linked.id);
          if (target) {
            target.open = true;
            target.querySelector("summary").focus();
            target.scrollIntoView({ block: "nearest" });
          }
        });
        row.append(button);
      }
      relations.append(row);
    }
    const notes = section("Сохранённые записи");
    const search = node("input", "", "search");
    search.type = "search";
    search.placeholder = "Поиск по записям";
    search.setAttribute("aria-label", "Поиск по записям");
    const results = node("p", state.memory || "Записей пока нет.");
    search.addEventListener("input", () => {
      const query = search.value.toLowerCase().trim();
      results.textContent = state.memory.split("\n").filter(line => line.toLowerCase().includes(query)).join("\n") || "Записей не найдено.";
    });
    notes.append(search, results);
  } else if (tab === "money") {
    section("Подтверждённые расходы").append(node("p", currency.format(state.expenseTotal), "metric"));
    const trend = section("Расходы по дням · UTC");
    const toggle = node("div", "", "period");
    for (const days of [7, 30]) {
      const option = node("button", days + " дней");
      option.setAttribute("aria-pressed", String(period === days));
      option.addEventListener("click", () => { period = days; render(); });
      toggle.append(option);
    }
    trend.append(toggle);
    const days = state.trend.slice(-period);
    const ceiling = Math.max(1, ...days.map(day => day.rub));
    const bars = node("div", "", "bars");
    for (const day of days) {
      const bar = node("div", "", "bar");
      const fill = node("div", "", "bar-fill");
      fill.style.height = (day.rub / ceiling * 100) + "%";
      bar.title = day.day + " · " + currency.format(day.rub);
      bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", bar.title);
      bar.append(fill);
      bars.append(bar);
    }
    trend.append(bars, node("div", days[0].day + " — " + days.at(-1).day, "chart-range"),
      node("strong", "За период: " + currency.format(days.reduce((sum, day) => sum + day.rub, 0))));
    section("Записать расход").append(state.settings.finance ? entryForm("expense")
      : node("p", "Финтрекер отключён. Включите его во вкладке «Агент»."));
    const entries = section("Последние операции");
    if (!state.expenses.length) entries.append(node("p", "Добавьте расход через /expense или пришлите чек."));
    for (const expense of state.expenses) {
      const row = node("div", "", "row");
      row.append(node("span", expense.text), node("strong", currency.format(expense.rub)));
      entries.append(row);
    }
  } else {
    const routing = section("Стратегия ответов");
    const label = node("label", "Режим для обычных сообщений боту", "strategy");
    const select = node("select");
    for (const [value, name] of [["economy", "Эконом"], ["smart", "Смарт"], ["max", "Максимум"]]) {
      const option = node("option", name);
      option.value = value;
      select.append(option);
    }
    select.value = state.strategy;
    select.addEventListener("change", async () => {
      select.disabled = true;
      try {
        if (!preview) await api("/api/strategy", "PUT", { strategy: select.value });
        state.strategy = select.value;
      } catch (error) {
        select.value = state.strategy;
        el("status").textContent = error.message;
      } finally {
        select.disabled = false;
      }
    });
    label.append(select);
    routing.append(label);
    const modules = section("Модули");
    for (const [name, title] of [
      ["morning", "Утренний брифинг · 09:00"],
      ["evening", "Вечерний чек-ин · 21:00"],
      ["finance", "Финтрекер"],
    ]) {
      const row = node("label", "", "row task settings-row");
      const check = node("input");
      check.type = "checkbox";
      check.checked = state.settings[name];
      check.addEventListener("change", async () => {
        check.disabled = true;
        try {
          if (!preview) await api("/api/settings", "PUT", { name, enabled: check.checked });
          state.settings[name] = check.checked;
        } catch (error) {
          check.checked = state.settings[name];
          el("status").textContent = error.message;
        } finally {
          check.disabled = false;
        }
      });
      row.append(node("span", title), check);
      modules.append(row);
    }
    modules.append(node("p", "Время рассылок — Екатеринбург. Маскирование чувствительных данных работает для текста."));
    section("Запросы за сегодня · UTC").append(node("p", String(state.requests), "metric"));
    section("Токены по моделям").append(node("p", state.tokens.join("\n") || "Данных пока нет."));
    const cost = section("Оценка стоимости за сегодня");
    if (state.cost.pricedTokens) {
      for (const [label, value] of [
        ["Использованные модели", tokenCurrency.format(state.cost.cost)],
        ["Те же токены на Max", tokenCurrency.format(state.cost.maxCost)],
        ["Разница", tokenCurrency.format(state.cost.savings) + " · " + Math.round(state.cost.savingsPercent) + "%"],
      ]) {
        const row = node("div", "", "row");
        row.append(node("span", label), node("strong", value));
        cost.append(row);
      }
      if (state.cost.unpricedTokens) cost.append(node("p", "Токены без цены: " + state.cost.unpricedTokens));
      cost.append(node("p", "Оценка по ценам пакетов GigaChat 2 без учёта бесплатного пакета и мультимедиа."));
    } else {
      cost.append(node("p", "Пока нет данных по моделям с известной ценой."));
    }
    const data = section("Личные данные");
    if (preview) {
      data.append(node("p", "Экспорт и удаление доступны после входа через Telegram."));
      return;
    }
    const controls = node("div", "", "data-actions");
    const download = node("button", "Скачать архив ZIP");
    download.addEventListener("click", async () => {
      download.disabled = true;
      try {
        const reply = await fetch("/api/export", { headers: { Authorization: "tma " + signedData } });
        if (!reply.ok) throw Error("Не удалось скачать архив.");
        const url = URL.createObjectURL(await reply.blob());
        const link = node("a");
        link.href = url;
        link.download = "gigaflow-vault.zip";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (error) {
        el("status").textContent = error.message;
      } finally {
        download.disabled = false;
      }
    });
    const remove = node("button", "Удалить личные данные", "danger");
    remove.addEventListener("click", () => {
      const dialog = node("dialog");
      const form = node("form", "", "entry-form");
      form.append(node("h2", "Удалить данные?"), node("p", "Личные записи, расходы, настройки, разборы и напоминания будут удалены из базы бота."));
      const cancel = node("button", "Отмена");
      cancel.type = "button";
      cancel.addEventListener("click", () => dialog.close());
      const confirm = node("button", "Удалить", "danger");
      confirm.type = "submit";
      form.append(cancel, confirm);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        confirm.disabled = true;
        try {
          await api("/api/data", "DELETE", { confirm: "DELETE" });
          state = await api("/api/state");
          el("status").textContent = "Личные данные удалены";
          dialog.close();
          render();
        } catch (error) {
          el("status").textContent = error.message;
          confirm.disabled = false;
        }
      });
      dialog.append(form);
      document.body.append(dialog);
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
    });
    controls.append(download, remove);
    data.append(controls);
  }
}

el("date").textContent = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
for (const button of document.querySelectorAll("nav button")) {
  button.addEventListener("click", () => {
    document.querySelector("[aria-current]")?.removeAttribute("aria-current");
    button.setAttribute("aria-current", "page");
    tab = button.dataset.tab;
    render();
  });
}
if (preview) {
  el("status").textContent = "Предпросмотр · вымышленные данные";
  state = demo;
  render();
} else {
  el("status").textContent = "Загружаем данные…";
  api("/api/state").then(data => {
    state = data;
    el("status").textContent = "";
    render();
  }).catch(error => { el("status").textContent = error.message; });
}
