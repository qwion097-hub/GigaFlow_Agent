function isCardNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  const sum = Array.from(digits).reverse().reduce((total, digit, index) => {
    const number = Number(digit);
    const doubled = index % 2 ? number * 2 : number;
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum > 0 && sum % 10 === 0;
}

export function maskSensitiveText(text: string) {
  return text
    .replace(/\b(?:sk-[\w-]{16,}|aisk_[\w-]{20,}|gh[pousr]_[\w]{20,}|\d{7,12}:[\w-]{30,})(?![\w-])/g, "[API_KEY]")
    .replace(/\b(?:\d[ -]?){12,18}\d\b/g, value => isCardNumber(value) ? "[CARD]" : value)
    .replace(/\b\d{3}-\d{3}-\d{3}[ -]\d{2}\b/g, "[SNILS]")
    .replace(/(снилс\s*[:№]?\s*)\b\d{11}\b/giu, "$1[SNILS]")
    .replace(/(паспорт(?:а)?\s*[:№]?\s*)\b(?:\d{2}[ -]?\d{2}[ -]?\d{6})\b/giu, "$1[PASSPORT]")
    .replace(/\b\d{2} \d{2} \d{6}\b/g, "[PASSPORT]");
}
