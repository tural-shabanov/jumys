// Доменные типы приложения. Используются и в демо-режиме, и в Supabase-слое.

/** Тип результата колоды. */
export type ResultKind = "comparison" | "personality"

/** Ответ на карточку: true = «Да» (свайп вправо), false = «Нет» (свайп влево). */
export type AnswerValue = boolean

/** Вариант результата для колод типа «Тип личности». */
export interface ResultType {
  id: string
  title: string
  description: string
  /** URL/датаюрл картинки результата (необязательно). */
  image?: string
  /** Цвет-заливка, если картинки нет. */
  tone?: string
}

/** Карточка-вопрос. */
export interface Card {
  id: string
  /** Текст вопроса, до 120 символов. */
  text: string
  /** Необязательная картинка. Нет картинки → показываем tone + текст по центру. */
  image?: string
  /** Цветной фон карточки. */
  tone: string
  /**
   * Для колод «Тип личности»: в пользу какого результата (ResultType.id) идёт
   * ответ «Да». «Нет» — нейтрален. Не используется для «Сравнения».
   */
  resultTypeId?: string
}

/** Колода. */
export interface Deck {
  id: string
  /** Короткий код из 6 символов для отправки/поиска. */
  code: string
  title: string
  description: string
  /** Обложка (URL/датаюрл). Нет обложки → используем coverTone. */
  cover?: string
  coverTone: string
  resultKind: ResultKind
  authorId?: string
  authorName?: string
  /** Виден ли в общих списках (галерее). По коду открывается всегда. */
  isPublic: boolean
  /** ISO-дата создания. */
  createdAt: string
  cards: Card[]
  /** Только для resultKind === "personality" (2–4 варианта). */
  resultTypes?: ResultType[]
  /** Денормализованное число прохождений (для листингов). */
  playsCount?: number
}

/** Ответ пользователя на одну карточку. */
export interface Answer {
  cardId: string
  value: AnswerValue
}

/** Агрегат по карточке (сколько «Да»/«Нет») — для сравнения и статистики. */
export interface CardStat {
  cardId: string
  yes: number
  no: number
}

/** Сводная статистика колоды. */
export interface DeckStats {
  deckId: string
  /** Сколько людей начинали проходить. */
  playCount: number
  /** Сколько людей завершили колоду. */
  completedCount: number
  cards: CardStat[]
}

/** Итог прохождения. */
export interface PlayResult {
  deckId: string
  answers: Answer[]
  /** Для «Сравнения»: процент совпадения с большинством (0–100). */
  matchPercent?: number
  /** Для «Типа личности»: id и объект победившего результата. */
  resultTypeId?: string
  resultType?: ResultType
}

/** Категории списков на главной. */
export type DeckListKind = "popular" | "new" | "mine"

/** Причина жалобы. */
export interface ReportInput {
  deckId: string
  reason: string
}
