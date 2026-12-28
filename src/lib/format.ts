// Небольшие помощники форматирования для русского интерфейса.

/** Число с разделителями тысяч: 1240 → "1 240". */
export function formatNumber(n: number): string {
  return n.toLocaleString("ru-RU")
}

/** Русская форма множественного числа. forms = [одна, две, пять]. */
export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const n1 = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (n1 > 1 && n1 < 5) return forms[1]
  if (n1 === 1) return forms[0]
  return forms[2]
}

/** «1 240 прохождений». */
export function playsLabel(n: number): string {
  return `${formatNumber(n)} ${plural(n, ["прохождение", "прохождения", "прохождений"])}`
}
