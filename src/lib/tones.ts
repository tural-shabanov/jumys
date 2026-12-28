// Палитра пастельных фонов для карточек, обложек и результатов.
export const TONES: string[] = [
  "#dedbd7",
  "#f2c966",
  "#8f799d",
  "#aeb8ce",
  "#e7dca5",
  "#e0a58f",
  "#9bbf9e",
  "#a7c4d6",
  "#e0a5b5",
  "#a5d6c4",
  "#6b6fae",
  "#e07a5f",
]

/** Тон по индексу (циклично) — для дефолтов новых карточек. */
export function toneByIndex(i: number): string {
  return TONES[i % TONES.length]
}
