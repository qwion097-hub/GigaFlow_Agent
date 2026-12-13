export const packs = {
  seller: { title: "Селлер", focus: "Разбирай маржу, отзывы покупателей и улучшения карточек товаров." },
  student: { title: "Учёба", focus: "Помогай с планом учёбы, объясняй темы и предлагай вопросы для повторения." },
  fitness: { title: "Фитнес", focus: "Помогай планировать тренировки и разбирать записи. Для оценок питания уточняй продукты и порции." },
  founder: { title: "Основатель", focus: "Учитывай бюджет, сроки, риски, проекты и договорённости команды." },
};

export type PackName = keyof typeof packs;
export function isPack(value: string): value is PackName {
  return Object.hasOwn(packs, value);
}
