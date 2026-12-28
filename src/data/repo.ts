// Единый интерфейс доступа к данным. Экраны и хуки используют ТОЛЬКО его и не
// знают, работает ли под капотом Supabase или демо-хранилище (localStorage).

import type {
  Answer,
  Deck,
  DeckListKind,
  DeckStats,
  ReportInput,
  ResultKind,
  ResultType,
} from "@/lib/types"
import { hasSupabase } from "@/lib/env"
import { DemoRepository } from "@/data/demoRepo"
import { SupabaseRepository } from "@/data/supabaseRepo"

/** Данные для создания/редактирования колоды. */
export interface DeckInput {
  title: string
  description: string
  cover?: string
  coverTone: string
  resultKind: ResultKind
  isPublic?: boolean
  cards: Array<{ text: string; image?: string; tone: string; resultTypeId?: string }>
  resultTypes?: ResultType[]
}

export interface Repository {
  /** Инициализация (анонимный вход для Supabase; для демо — no-op). */
  init(): Promise<void>
  /** Текущий id пользователя. */
  getUserId(): string
  /** Списки на главной. search — необязательный фильтр по названию/описанию. */
  listDecks(kind: DeckListKind, search?: string): Promise<Deck[]>
  getDeckByCode(code: string): Promise<Deck | null>
  getDeckById(id: string): Promise<Deck | null>
  createDeck(input: DeckInput): Promise<Deck>
  updateDeck(id: string, input: DeckInput): Promise<Deck>
  deleteDeck(id: string): Promise<void>
  /** Сохранить прохождение (перезаписывает прежние ответы этого пользователя). */
  savePlay(deckId: string, answers: Answer[]): Promise<void>
  /** Ответы текущего пользователя по колоде (для результата/повтора). */
  getMyAnswers(deckId: string): Promise<Answer[] | null>
  /** Сводная статистика колоды. */
  getDeckStats(deckId: string): Promise<DeckStats>
  /** Подписка на изменения статистики (Realtime / эмуляция в демо). */
  subscribeStats(deckId: string, cb: (stats: DeckStats) => void): () => void
  /** Пожаловаться на колоду. */
  report(input: ReportInput): Promise<void>
}

let instance: Repository | null = null

/** Возвращает singleton-репозиторий: Supabase при наличии ключей, иначе демо. */
export function getRepository(): Repository {
  if (instance) return instance
  instance = hasSupabase ? new SupabaseRepository() : new DemoRepository()
  return instance
}

/** Активен ли реальный backend (Supabase). Пока всегда демо. */
export const backendKind: "supabase" | "demo" = hasSupabase ? "supabase" : "demo"
