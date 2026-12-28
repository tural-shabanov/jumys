// Генерация короткого кода колоды из 6 символов.
// Алфавит без неоднозначных знаков (нет 0/O/1/I/L), чтобы код было легко
// продиктовать и ввести.

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789" // 31 символ

export const CODE_LENGTH = 6

/** Случайный код фиксированной длины. */
export function generateCode(length = CODE_LENGTH): string {
  let out = ""
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return out
}

/** Нормализация введённого пользователем кода: верхний регистр, только
 *  символы алфавита, максимум CODE_LENGTH знаков. */
export function normalizeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .split("")
    .filter((ch) => ALPHABET.includes(ch))
    .join("")
    .slice(0, CODE_LENGTH)
}

/** Проверка формата кода. */
export function isValidCode(code: string): boolean {
  return new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`).test(code)
}
