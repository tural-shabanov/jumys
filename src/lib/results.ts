// Чистые функции расчёта результата. Не зависят от источника данных —
// одинаково работают в демо-режиме и с Supabase.

import type { Answer, Deck, DeckStats, ResultType } from "@/lib/types"

/** Сравнение ответа пользователя с толпой по одной карточке. */
export interface CardComparison {
  cardId: string
  myValue: boolean
  /** Доля людей, ответивших так же, как я (0–100). */
  samePercent: number
  /** Всего ответов учтено по карточке. */
  total: number
}

export interface ComparisonResult {
  /** Процент карточек, где мой ответ совпал с большинством (0–100). */
  matchPercent: number
  perCard: CardComparison[]
}

/**
 * Результат типа «Сравнение»: насколько мои ответы совпадают с большинством,
 * и по каждой карточке — сколько людей ответили так же.
 */
export function computeComparison(answers: Answer[], stats: DeckStats): ComparisonResult {
  const byCard = new Map(stats.cards.map((c) => [c.cardId, c]))
  let matches = 0
  let counted = 0
  const perCard: CardComparison[] = []

  for (const a of answers) {
    const s = byCard.get(a.cardId)
    const total = s ? s.yes + s.no : 0
    if (s && total > 0) {
      const majorityIsYes = s.yes >= s.no
      counted++
      if (a.value === majorityIsYes) matches++
    }
    const sameCount = s ? (a.value ? s.yes : s.no) : 0
    perCard.push({
      cardId: a.cardId,
      myValue: a.value,
      samePercent: total > 0 ? Math.round((100 * sameCount) / total) : 0,
      total,
    })
  }

  return {
    matchPercent: counted > 0 ? Math.round((100 * matches) / counted) : 0,
    perCard,
  }
}

/**
 * Результат типа «Тип личности»: каждый ответ «Да» добавляет балл своему типу,
 * «Нет» нейтрален. Побеждает тип с максимальным числом баллов; при равенстве —
 * тот, что раньше в списке результатов колоды.
 */
export function computePersonality(
  answers: Answer[],
  deck: Deck,
): { resultType?: ResultType; scores: Record<string, number> } {
  const scores: Record<string, number> = {}
  for (const t of deck.resultTypes ?? []) scores[t.id] = 0

  const cardById = new Map(deck.cards.map((c) => [c.id, c]))
  for (const a of answers) {
    if (!a.value) continue
    const card = cardById.get(a.cardId)
    if (card?.resultTypeId && card.resultTypeId in scores) {
      scores[card.resultTypeId] += 1
    }
  }

  let best: ResultType | undefined
  let bestScore = -1
  for (const t of deck.resultTypes ?? []) {
    if (scores[t.id] > bestScore) {
      bestScore = scores[t.id]
      best = t
    }
  }

  return { resultType: best, scores }
}
