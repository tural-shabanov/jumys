// Простой фильтр запрещённых слов для модерации при создании колоды.
// Это НЕ полноценная модерация — базовый барьер от явного мата/оскорблений.
// На сервере (Supabase) стоит продублировать проверку.

// Корни слов (совпадение по подстроке после нормализации).
const BANNED_ROOTS = [
  "хуй",
  "хуе",
  "хуя",
  "пизд",
  "бляд",
  "ебал",
  "ебан",
  "ебуч",
  "выеб",
  "заеб",
  "уеб",
  "гандон",
  "мраз",
  "долбоеб",
  "пидор",
  "пидар",
  "гнида",
  "ублюд",
  "чмо",
]

// Приведение к нормальному виду: нижний регистр, латинские двойники → кириллица,
// схлопывание повторов и пробелов между буквами (о-б-х-о-д фильтра).
function normalize(text: string): string {
  const map: Record<string, string> = {
    a: "а", e: "е", o: "о", p: "р", c: "с", y: "у", x: "х", k: "к", m: "м",
    t: "т", h: "н", b: "в",
  }
  return text
    .toLowerCase()
    .replace(/[a-z]/g, (ch) => map[ch] ?? ch)
    .replace(/[^a-zа-яё]/g, "") // убрать всё, кроме букв (пробелы/точки-обходы)
    .replace(/(.)\1{2,}/g, "$1$1") // схлопнуть длинные повторы
}

/** true, если в тексте есть запрещённое слово. */
export function hasProfanity(text: string): boolean {
  const n = normalize(text)
  return BANNED_ROOTS.some((root) => n.includes(root))
}

/**
 * Проверяет набор полей и возвращает список подписей полей с нарушениями.
 * @param fields пары [подпись, текст]
 */
export function findProfanity(fields: Array<[string, string]>): string[] {
  const bad: string[] = []
  for (const [label, text] of fields) {
    if (text && hasProfanity(text)) bad.push(label)
  }
  return bad
}
