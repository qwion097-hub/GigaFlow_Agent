type Usage = { model: string; input: number; output: number };
type Rate = { input: number; output: number };

// Rubles per million tokens, based on the published GigaChat 2 package prices.
const referenceRates: Record<string, Rate> = {
  "GigaChat-2": { input: 65, output: 65 },
  "GigaChat-2-Pro": { input: 500, output: 500 },
  "GigaChat-2-Max": { input: 650, output: 650 },
};

export function estimateCost(usage: Usage[]) {
  const max = referenceRates["GigaChat-2-Max"];
  let cost = 0;
  let maxCost = 0;
  let pricedTokens = 0;
  let unpricedTokens = 0;
  for (const { model, input, output } of usage) {
    const rate = Object.hasOwn(referenceRates, model) ? referenceRates[model] : undefined;
    if (!rate) {
      unpricedTokens += input + output;
      continue;
    }
    cost += (input * rate.input + output * rate.output) / 1e6;
    maxCost += (input * max.input + output * max.output) / 1e6;
    pricedTokens += input + output;
  }
  const savings = maxCost - cost;
  return { cost, maxCost, savings, savingsPercent: maxCost > 0 ? 100 * savings / maxCost : 0, pricedTokens, unpricedTokens };
}

const rubles = new Intl.NumberFormat("ru-RU", {
  style: "currency", currency: "RUB", minimumFractionDigits: 2, maximumFractionDigits: 6,
});

export function costSummary(estimate: ReturnType<typeof estimateCost>) {
  if (!estimate.pricedTokens) return "Оценка стоимости: пока нет данных по моделям с известной ценой.";
  return [
    "Оценка по ценам пакетов GigaChat 2",
    "Использованные модели: " + rubles.format(estimate.cost),
    "Те же токены на Max: " + rubles.format(estimate.maxCost),
    "Разница: " + rubles.format(estimate.savings) + " (" + Math.round(estimate.savingsPercent) + "%)",
    estimate.unpricedTokens ? "Токены без цены: " + estimate.unpricedTokens : "",
    "Оценка без учёта бесплатного пакета и мультимедиа. Списание зависит от тарифа.",
  ].filter(Boolean).join("\n");
}
