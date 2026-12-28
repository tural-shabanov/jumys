// Демо-контент: 5 готовых колод по 10 карточек. Используется, когда Supabase
// не настроен (демо-режим). Те же 5 колод дублируются в supabase/seed.sql.

import type { Card, Deck, ResultType } from "@/lib/types"
import cover1 from "@/assets/demo-01.svg"
import cover2 from "@/assets/demo-02.svg"
import cover3 from "@/assets/demo-03.svg"
import cover4 from "@/assets/demo-04.svg"
import cover5 from "@/assets/demo-05.svg"

/** Компактное описание карточки в сиде: текст, цвет, доля «Да» (0..1), тип. */
type CardSeed = {
  text: string
  tone: string
  /** Базовая доля ответов «Да» среди «уже прошедших» — для демо-статистики. */
  yes: number
  /** Для personality: в пользу какого результата идёт «Да». */
  resultTypeId?: string
}

type DeckSeed = {
  code: string
  title: string
  description: string
  cover: string
  coverTone: string
  resultKind: Deck["resultKind"]
  createdAt: string
  /** Сколько людей «уже прошли» — база для процентов и статистики. */
  plays: number
  resultTypes?: ResultType[]
  cards: CardSeed[]
}

// Палитры фонов карточек (в стиле исходного компонента).
const T = {
  sand: "#dedbd7",
  gold: "#f2c966",
  violet: "#8f799d",
  steel: "#aeb8ce",
  cream: "#e7dca5",
  clay: "#e0a58f",
  sage: "#9bbf9e",
  sky: "#a7c4d6",
  rose: "#e0a5b5",
  mint: "#a5d6c4",
}

const DECK_SEEDS: DeckSeed[] = [
  {
    code: "K7M2QP",
    title: "Ты сова или жаворонок",
    description: "10 вопросов про сон, утро и ночную продуктивность.",
    cover: cover1,
    coverTone: "#6b6fae",
    resultKind: "comparison",
    createdAt: "2026-08-14T09:00:00.000Z",
    plays: 1240,
    cards: [
      { text: "Ты легко просыпаешься до 7 утра", tone: T.gold, yes: 0.32 },
      { text: "Лучшие идеи приходят к тебе ночью", tone: T.violet, yes: 0.66 },
      { text: "Ставишь будильник один раз — и встаёшь", tone: T.sand, yes: 0.41 },
      { text: "После полуночи ты полон энергии", tone: T.steel, yes: 0.58 },
      { text: "Завтрак — обязательная часть утра", tone: T.cream, yes: 0.54 },
      { text: "Ложиться раньше полуночи — это про тебя", tone: T.sage, yes: 0.38 },
      { text: "Утром ты продуктивнее, чем вечером", tone: T.sky, yes: 0.44 },
      { text: "Часто засиживаешься за делами до 2 ночи", tone: T.violet, yes: 0.63 },
      { text: "Выходные — повод отоспаться до обеда", tone: T.rose, yes: 0.71 },
      { text: "Рассвет видишь чаще с «той» стороны ночи", tone: T.steel, yes: 0.47 },
    ],
  },
  {
    code: "T4W9SD",
    title: "Бытовые споры",
    description: "Вечные вопросы совместного быта. На чьей ты стороне?",
    cover: cover2,
    coverTone: "#e07a5f",
    resultKind: "comparison",
    createdAt: "2026-08-20T12:30:00.000Z",
    plays: 980,
    cards: [
      { text: "Посуду нужно мыть сразу после еды", tone: T.clay, yes: 0.68 },
      { text: "Туалетную бумагу вешают концом наружу", tone: T.sand, yes: 0.72 },
      { text: "Носки можно оставить на полу до утра", tone: T.steel, yes: 0.29 },
      { text: "Обувь снимают сразу у входа", tone: T.sage, yes: 0.83 },
      { text: "Холодильник стоит подписать по полкам", tone: T.sky, yes: 0.24 },
      { text: "Кетчуп хранят в холодильнике", tone: T.rose, yes: 0.61 },
      { text: "Кровать нужно заправлять каждое утро", tone: T.cream, yes: 0.49 },
      { text: "Громкая музыка после 22:00 — в наушниках", tone: T.violet, yes: 0.77 },
      { text: "В комнату можно заходить без стука", tone: T.clay, yes: 0.22 },
      { text: "Общие продукты — норма, делить не нужно", tone: T.mint, yes: 0.43 },
    ],
  },
  {
    code: "G3H8NX",
    title: "Какой ты студент",
    description: "Честно про учёбу, дедлайны и сессии.",
    cover: cover3,
    coverTone: "#3d9970",
    resultKind: "comparison",
    createdAt: "2026-09-01T08:15:00.000Z",
    plays: 1530,
    cards: [
      { text: "Готовишься к экзамену в последнюю ночь", tone: T.sage, yes: 0.64 },
      { text: "Сидишь на первой парте", tone: T.sand, yes: 0.27 },
      { text: "Ведёшь конспект аккуратно и цветными ручками", tone: T.rose, yes: 0.39 },
      { text: "Пропускал пары ради сна", tone: T.steel, yes: 0.7 },
      { text: "Отвечаешь, даже если не уверен", tone: T.gold, yes: 0.42 },
      { text: "Дедлайн — твой лучший источник мотивации", tone: T.clay, yes: 0.75 },
      { text: "Читаешь материал заранее, до лекции", tone: T.sky, yes: 0.21 },
      { text: "Во время сессии пьёшь кофе литрами", tone: T.cream, yes: 0.66 },
      { text: "Домашку делаешь в день выдачи", tone: T.mint, yes: 0.25 },
      { text: "Списывал хотя бы раз", tone: T.violet, yes: 0.81 },
    ],
  },
  {
    code: "V5C2RJ",
    title: "Жизнь в общаге",
    description: "Тест на настоящего обитателя общежития.",
    cover: cover4,
    coverTone: "#8f799d",
    resultKind: "comparison",
    createdAt: "2026-09-10T18:45:00.000Z",
    plays: 760,
    cards: [
      { text: "Готовить в 3 ночи на общей кухне — норма", tone: T.violet, yes: 0.58 },
      { text: "Знаешь соседей с других этажей", tone: T.sky, yes: 0.62 },
      { text: "Одалживал соль или сахар у незнакомцев", tone: T.cream, yes: 0.74 },
      { text: "Стены такие тонкие, что слышно всё", tone: T.steel, yes: 0.88 },
      { text: "Вечеринка может начаться в любой день", tone: T.rose, yes: 0.66 },
      { text: "Твоя кружка вечно куда-то исчезает", tone: T.sand, yes: 0.71 },
      { text: "Душ по расписанию — часть быта", tone: T.mint, yes: 0.35 },
      { text: "Учишься под чужую музыку за стеной", tone: T.clay, yes: 0.69 },
      { text: "Wi-Fi ловит только у окна", tone: T.sage, yes: 0.52 },
      { text: "Общажные друзья — на всю жизнь", tone: T.gold, yes: 0.79 },
    ],
  },
  {
    code: "B6Y4ZK",
    title: "Твой вайб",
    description: "Отвечай честно — узнаешь, какой ты по вайбу.",
    cover: cover5,
    coverTone: "#f2795f",
    resultKind: "personality",
    createdAt: "2026-09-18T14:00:00.000Z",
    plays: 2100,
    resultTypes: [
      {
        id: "vibe-chill",
        title: "Тихий вайб",
        description: "Уют, спокойствие и хороший чай важнее суеты. Ты умеешь замедляться.",
        tone: "#a5d6c4",
      },
      {
        id: "vibe-party",
        title: "Душа компании",
        description: "Люди, движ и спонтанные встречи заряжают тебя энергией.",
        tone: "#f2c966",
      },
      {
        id: "vibe-creative",
        title: "Творец",
        description: "Идеи, проекты и самовыражение — твой способ смотреть на мир.",
        tone: "#e0a5b5",
      },
      {
        id: "vibe-explorer",
        title: "Искатель",
        description: "Новое важнее привычного. Тебя тянет в дорогу и приключения.",
        tone: "#a7c4d6",
      },
    ],
    cards: [
      { text: "Идеальный вечер — плед, чай и сериал", tone: T.mint, yes: 0.55, resultTypeId: "vibe-chill" },
      { text: "Ты душа любой вечеринки", tone: T.gold, yes: 0.4, resultTypeId: "vibe-party" },
      { text: "Часто носишь с собой блокнот или камеру", tone: T.rose, yes: 0.33, resultTypeId: "vibe-creative" },
      { text: "Можешь спонтанно уехать в другой город", tone: T.sky, yes: 0.38, resultTypeId: "vibe-explorer" },
      { text: "Тишина восстанавливает тебя лучше всего", tone: T.sage, yes: 0.6, resultTypeId: "vibe-chill" },
      { text: "Любишь знакомиться с новыми людьми", tone: T.clay, yes: 0.52, resultTypeId: "vibe-party" },
      { text: "У тебя всегда есть творческий проект", tone: T.violet, yes: 0.36, resultTypeId: "vibe-creative" },
      { text: "Новые места важнее привычного комфорта", tone: T.steel, yes: 0.44, resultTypeId: "vibe-explorer" },
      { text: "Выберешь уютное кафе, а не громкий клуб", tone: T.cream, yes: 0.63, resultTypeId: "vibe-chill" },
      { text: "Тебя заряжает импровизация и риск", tone: T.sand, yes: 0.41, resultTypeId: "vibe-explorer" },
    ],
  },
]

/** Готовые демо-колоды (доменный тип Deck). */
export const DEMO_DECKS: Deck[] = DECK_SEEDS.map((seed) => {
  const cards: Card[] = seed.cards.map((c, i) => ({
    id: `${seed.code}-${i + 1}`,
    text: c.text,
    tone: c.tone,
    resultTypeId: c.resultTypeId,
  }))
  return {
    id: `demo-${seed.code}`,
    code: seed.code,
    title: seed.title,
    description: seed.description,
    cover: seed.cover,
    coverTone: seed.coverTone,
    resultKind: seed.resultKind,
    authorId: "demo-author",
    authorName: "Команда «Колода»",
    isPublic: true,
    createdAt: seed.createdAt,
    cards,
    resultTypes: seed.resultTypes,
    playsCount: seed.plays,
  }
})

/**
 * Базовая статистика «уже прошедших» для демо: cardId → { yes, no }.
 * Считается детерминированно из доли «Да» и числа прохождений колоды,
 * чтобы проценты совпадения и графики автора были осмысленными.
 */
export const DEMO_BASE_STATS: Record<string, { yes: number; no: number }> = (() => {
  const map: Record<string, { yes: number; no: number }> = {}
  for (const seed of DECK_SEEDS) {
    seed.cards.forEach((c, i) => {
      const yes = Math.round(seed.plays * c.yes)
      map[`${seed.code}-${i + 1}`] = { yes, no: seed.plays - yes }
    })
  }
  return map
})()
