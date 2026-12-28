// Демо-реализация репозитория: работает без бэкенда, хранит созданные колоды,
// ответы и прохождения в localStorage. Статистика = базовые (демо) числа +
// локальные ответы. Realtime эмулируется простыми подписками.

import type { DeckInput, Repository } from "@/data/repo"
import type { Answer, Deck, DeckListKind, DeckStats, ReportInput } from "@/lib/types"
import { DEMO_BASE_STATS, DEMO_DECKS } from "@/data/demoDecks"
import { generateCode } from "@/lib/code"
import { getOrCreateDemoUserId, readJSON, writeJSON } from "@/lib/storage"

const K_DECKS = "koloda:decks"
const K_ANSWERS = "koloda:answers"
const K_PLAYS = "koloda:plays"
const K_REPORTS = "koloda:reports"

const answerKey = (deckId: string, userId: string) => `${deckId}::${userId}`
const ci = (s: string) => s.trim().toLowerCase()

export class DemoRepository implements Repository {
  private userId = getOrCreateDemoUserId()
  private listeners = new Map<string, Set<(s: DeckStats) => void>>()

  async init(): Promise<void> {
    /* демо не требует инициализации */
  }

  getUserId(): string {
    return this.userId
  }

  private userDecks(): Deck[] {
    return readJSON<Deck[]>(K_DECKS, [])
  }

  private allDecks(): Deck[] {
    return [...this.userDecks(), ...DEMO_DECKS]
  }

  async listDecks(kind: DeckListKind, search?: string): Promise<Deck[]> {
    let decks = this.allDecks()
    const q = search ? ci(search) : ""

    if (kind === "mine") {
      decks = decks.filter((d) => d.authorId === this.userId)
    } else {
      decks = decks.filter((d) => d.isPublic)
    }

    if (q) {
      decks = decks.filter(
        (d) => ci(d.title).includes(q) || ci(d.description).includes(q),
      )
    }

    if (kind === "popular") {
      decks = [...decks].sort((a, b) => (b.playsCount ?? 0) - (a.playsCount ?? 0))
    } else {
      // new и mine — по дате создания, новее выше
      decks = [...decks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }

    return decks
  }

  async getDeckByCode(code: string): Promise<Deck | null> {
    const target = ci(code)
    return this.allDecks().find((d) => ci(d.code) === target) ?? null
  }

  async getDeckById(id: string): Promise<Deck | null> {
    return this.allDecks().find((d) => d.id === id) ?? null
  }

  private uniqueCode(): string {
    const used = new Set(this.allDecks().map((d) => d.code))
    let code = generateCode()
    while (used.has(code)) code = generateCode()
    return code
  }

  async createDeck(input: DeckInput): Promise<Deck> {
    const code = this.uniqueCode()
    const deck: Deck = {
      id: `local-${code}`,
      code,
      title: input.title,
      description: input.description,
      cover: input.cover,
      coverTone: input.coverTone,
      resultKind: input.resultKind,
      authorId: this.userId,
      authorName: "Вы",
      isPublic: input.isPublic ?? true,
      createdAt: new Date().toISOString(),
      cards: input.cards.map((c, i) => ({
        id: `${code}-${i + 1}`,
        text: c.text,
        image: c.image,
        tone: c.tone,
        resultTypeId: c.resultTypeId,
      })),
      resultTypes: input.resultTypes,
      playsCount: 0,
    }
    const decks = this.userDecks()
    decks.unshift(deck)
    writeJSON(K_DECKS, decks)
    return deck
  }

  async updateDeck(id: string, input: DeckInput): Promise<Deck> {
    const decks = this.userDecks()
    const idx = decks.findIndex((d) => d.id === id && d.authorId === this.userId)
    if (idx === -1) throw new Error("Колода не найдена или недоступна для редактирования")
    const prev = decks[idx]
    const updated: Deck = {
      ...prev,
      title: input.title,
      description: input.description,
      cover: input.cover,
      coverTone: input.coverTone,
      resultKind: input.resultKind,
      isPublic: input.isPublic ?? prev.isPublic,
      cards: input.cards.map((c, i) => ({
        id: `${prev.code}-${i + 1}`,
        text: c.text,
        image: c.image,
        tone: c.tone,
        resultTypeId: c.resultTypeId,
      })),
      resultTypes: input.resultTypes,
    }
    decks[idx] = updated
    writeJSON(K_DECKS, decks)
    return updated
  }

  async deleteDeck(id: string): Promise<void> {
    const decks = this.userDecks().filter((d) => d.id !== id)
    writeJSON(K_DECKS, decks)
  }

  async savePlay(deckId: string, answers: Answer[]): Promise<void> {
    const allAnswers = readJSON<Record<string, Answer[]>>(K_ANSWERS, {})
    allAnswers[answerKey(deckId, this.userId)] = answers
    writeJSON(K_ANSWERS, allAnswers)

    const plays = readJSON<Record<string, string>>(K_PLAYS, {})
    plays[answerKey(deckId, this.userId)] = new Date().toISOString()
    writeJSON(K_PLAYS, plays)

    // Обновим счётчик прохождений у пользовательской колоды (для списков).
    const decks = this.userDecks()
    const idx = decks.findIndex((d) => d.id === deckId)
    if (idx !== -1) {
      decks[idx] = { ...decks[idx], playsCount: (decks[idx].playsCount ?? 0) + 1 }
      writeJSON(K_DECKS, decks)
    }

    this.notify(deckId)
  }

  async getMyAnswers(deckId: string): Promise<Answer[] | null> {
    const allAnswers = readJSON<Record<string, Answer[]>>(K_ANSWERS, {})
    return allAnswers[answerKey(deckId, this.userId)] ?? null
  }

  private computeStats(deckId: string): DeckStats {
    const deck = this.allDecks().find((d) => d.id === deckId)
    if (!deck) return { deckId, playCount: 0, completedCount: 0, cards: [] }

    const isDemo = deck.id.startsWith("demo-")
    const basePlays = isDemo ? deck.playsCount ?? 0 : 0

    // Базовые агрегаты по карточкам.
    const yes: Record<string, number> = {}
    const no: Record<string, number> = {}
    for (const c of deck.cards) {
      const base = isDemo ? DEMO_BASE_STATS[c.id] : undefined
      yes[c.id] = base?.yes ?? 0
      no[c.id] = base?.no ?? 0
    }

    // Накладываем локальные ответы (все локальные «прохождения» этой колоды).
    const allAnswers = readJSON<Record<string, Answer[]>>(K_ANSWERS, {})
    const prefix = `${deckId}::`
    for (const [key, list] of Object.entries(allAnswers)) {
      if (!key.startsWith(prefix)) continue
      for (const a of list) {
        if (!(a.cardId in yes)) continue
        if (a.value) yes[a.cardId] += 1
        else no[a.cardId] += 1
      }
    }

    // Прохождения: база + локальные.
    const plays = readJSON<Record<string, string>>(K_PLAYS, {})
    const localPlays = Object.keys(plays).filter((k) => k.startsWith(prefix)).length

    return {
      deckId,
      playCount: basePlays + localPlays,
      completedCount: basePlays + localPlays,
      cards: deck.cards.map((c) => ({ cardId: c.id, yes: yes[c.id], no: no[c.id] })),
    }
  }

  async getDeckStats(deckId: string): Promise<DeckStats> {
    return this.computeStats(deckId)
  }

  subscribeStats(deckId: string, cb: (s: DeckStats) => void): () => void {
    let set = this.listeners.get(deckId)
    if (!set) {
      set = new Set()
      this.listeners.set(deckId, set)
    }
    set.add(cb)

    // Live-обновление между вкладками: событие storage прилетает в ДРУГИХ
    // вкладках при изменении localStorage. Так «реальное время» работает и в
    // демо (в двух окнах: одно проходит колоду — автор видит изменения).
    const onStorage = (e: StorageEvent) => {
      if (e.key === K_ANSWERS || e.key === K_PLAYS) cb(this.computeStats(deckId))
    }
    window.addEventListener("storage", onStorage)

    return () => {
      set?.delete(cb)
      window.removeEventListener("storage", onStorage)
    }
  }

  private notify(deckId: string) {
    const set = this.listeners.get(deckId)
    if (!set || set.size === 0) return
    const stats = this.computeStats(deckId)
    set.forEach((cb) => cb(stats))
  }

  async report(input: ReportInput): Promise<void> {
    const reports = readJSON<Array<ReportInput & { at: string; by: string }>>(K_REPORTS, [])
    reports.push({ ...input, at: new Date().toISOString(), by: this.userId })
    writeJSON(K_REPORTS, reports)
  }
}
