// Реальная реализация репозитория поверх Supabase (анонимный вход, БД, Realtime).
// Активируется, когда заданы ключи в .env (см. repo.ts / env.ts).

import type { DeckInput, Repository } from "@/data/repo"
import type { Answer, Deck, DeckListKind, DeckStats, ReportInput } from "@/lib/types"
import { getSupabase } from "@/lib/supabase"
import { generateCode, normalizeCode } from "@/lib/code"

/** Очистка строки поиска от символов, ломающих фильтр PostgREST .or(). */
function sanitizeSearch(s: string): string {
  return s.replace(/[,().*%]/g, " ").trim()
}

export class SupabaseRepository implements Repository {
  private userId = ""

  async init(): Promise<void> {
    const sb = getSupabase()
    const { data } = await sb.auth.getSession()
    if (data.session) {
      this.userId = data.session.user.id
      return
    }
    const { data: signed, error } = await sb.auth.signInAnonymously()
    if (error) throw error
    this.userId = signed.user?.id ?? ""
  }

  getUserId(): string {
    return this.userId
  }

  // Преобразование строки БД (с вложенными cards/result_types/deck_stats) в Deck.
  private rowToDeck(d: Record<string, any>): Deck {
    const cards = (d.cards ?? [])
      .slice()
      .sort((a: any, b: any) => a.position - b.position)
      .map((c: any) => ({
        id: c.id,
        text: c.text,
        image: c.image_url ?? undefined,
        tone: c.tone,
        resultTypeId: c.result_type_id ?? undefined,
      }))
    const resultTypes = (d.result_types ?? [])
      .slice()
      .sort((a: any, b: any) => a.position - b.position)
      .map((t: any) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        image: t.image_url ?? undefined,
        tone: t.tone ?? undefined,
      }))
    const ds = Array.isArray(d.deck_stats) ? d.deck_stats[0] : d.deck_stats
    return {
      id: d.id,
      code: d.code,
      title: d.title,
      description: d.description ?? "",
      cover: d.cover_url ?? undefined,
      coverTone: d.cover_tone,
      resultKind: d.result_kind,
      authorId: d.author_id,
      authorName: d.author_id === this.userId ? "Вы" : "аноним",
      isPublic: d.status === "published",
      createdAt: d.created_at,
      cards,
      resultTypes: resultTypes.length ? resultTypes : undefined,
      playsCount: ds?.play_count ?? 0,
    }
  }

  async listDecks(kind: DeckListKind, search?: string): Promise<Deck[]> {
    const sb = getSupabase()
    let query = sb
      .from("decks")
      .select(
        "id,code,title,description,cover_url,cover_tone,result_kind,status,author_id,created_at,deck_stats(play_count)",
      )

    if (kind === "mine") query = query.eq("author_id", this.userId)
    else query = query.eq("status", "published")

    const s = search ? sanitizeSearch(search) : ""
    if (s) query = query.or(`title.ilike.%${s}%,description.ilike.%${s}%`)

    query = query.order("created_at", { ascending: false })

    const { data, error } = await query
    if (error) throw error
    const decks = (data ?? []).map((d) => this.rowToDeck(d as Record<string, any>))
    if (kind === "popular") decks.sort((a, b) => (b.playsCount ?? 0) - (a.playsCount ?? 0))
    return decks
  }

  async getDeckByCode(code: string): Promise<Deck | null> {
    const sb = getSupabase()
    const { data, error } = await sb
      .from("decks")
      .select("*, cards(*), result_types(*), deck_stats(play_count)")
      .eq("code", normalizeCode(code))
      .maybeSingle()
    if (error) throw error
    return data ? this.rowToDeck(data as Record<string, any>) : null
  }

  async getDeckById(id: string): Promise<Deck | null> {
    const sb = getSupabase()
    const { data, error } = await sb
      .from("decks")
      .select("*, cards(*), result_types(*), deck_stats(play_count)")
      .eq("id", id)
      .maybeSingle()
    if (error) throw error
    return data ? this.rowToDeck(data as Record<string, any>) : null
  }

  async createDeck(input: DeckInput): Promise<Deck> {
    const sb = getSupabase()

    // 1) Вставляем колоду как черновик, генерируя уникальный код с ретраями.
    let deckId = ""
    for (let attempt = 0; attempt < 7; attempt++) {
      const code = generateCode()
      const { data, error } = await sb
        .from("decks")
        .insert({
          code,
          title: input.title,
          description: input.description,
          cover_url: input.cover ?? null,
          cover_tone: input.coverTone,
          result_kind: input.resultKind,
          status: "draft",
        })
        .select("id")
        .single()
      if (!error && data) {
        deckId = data.id
        break
      }
      // 23505 = unique_violation (код занят) → пробуем другой код.
      if (error && error.code !== "23505") throw error
    }
    if (!deckId) throw new Error("Не удалось создать колоду (код)")

    // 2) Типы результатов (по одному — чтобы получить сопоставление id).
    const rtMap = new Map<string, string>() // draftId → dbId
    if (input.resultKind === "personality" && input.resultTypes) {
      for (let i = 0; i < input.resultTypes.length; i++) {
        const r = input.resultTypes[i]
        const { data, error } = await sb
          .from("result_types")
          .insert({
            deck_id: deckId,
            position: i,
            title: r.title,
            description: r.description,
            image_url: r.image ?? null,
            tone: r.tone ?? null,
          })
          .select("id")
          .single()
        if (error) throw error
        rtMap.set(r.id, data.id)
      }
    }

    // 3) Карточки (одним запросом).
    const cardRows = input.cards.map((c, i) => ({
      deck_id: deckId,
      position: i,
      text: c.text,
      image_url: c.image ?? null,
      tone: c.tone,
      result_type_id: c.resultTypeId ? rtMap.get(c.resultTypeId) ?? null : null,
    }))
    const { error: cardsErr } = await sb.from("cards").insert(cardRows)
    if (cardsErr) throw cardsErr

    // 4) Публикуем.
    const { error: pubErr } = await sb.from("decks").update({ status: "published" }).eq("id", deckId)
    if (pubErr) throw pubErr

    const deck = await this.getDeckById(deckId)
    if (!deck) throw new Error("Колода создана, но не читается")
    return deck
  }

  async updateDeck(id: string, input: DeckInput): Promise<Deck> {
    const sb = getSupabase()
    const { error: upErr } = await sb
      .from("decks")
      .update({
        title: input.title,
        description: input.description,
        cover_url: input.cover ?? null,
        cover_tone: input.coverTone,
        result_kind: input.resultKind,
      })
      .eq("id", id)
    if (upErr) throw upErr

    // Пересоздаём типы и карточки (простой и предсказуемый путь).
    await sb.from("result_types").delete().eq("deck_id", id)
    await sb.from("cards").delete().eq("deck_id", id)

    const rtMap = new Map<string, string>()
    if (input.resultKind === "personality" && input.resultTypes) {
      for (let i = 0; i < input.resultTypes.length; i++) {
        const r = input.resultTypes[i]
        const { data, error } = await sb
          .from("result_types")
          .insert({
            deck_id: id,
            position: i,
            title: r.title,
            description: r.description,
            image_url: r.image ?? null,
            tone: r.tone ?? null,
          })
          .select("id")
          .single()
        if (error) throw error
        rtMap.set(r.id, data.id)
      }
    }

    const cardRows = input.cards.map((c, i) => ({
      deck_id: id,
      position: i,
      text: c.text,
      image_url: c.image ?? null,
      tone: c.tone,
      result_type_id: c.resultTypeId ? rtMap.get(c.resultTypeId) ?? null : null,
    }))
    const { error: cardsErr } = await sb.from("cards").insert(cardRows)
    if (cardsErr) throw cardsErr

    const deck = await this.getDeckById(id)
    if (!deck) throw new Error("Колода обновлена, но не читается")
    return deck
  }

  async deleteDeck(id: string): Promise<void> {
    const sb = getSupabase()
    const { error } = await sb.from("decks").delete().eq("id", id)
    if (error) throw error
  }

  async savePlay(deckId: string, answers: Answer[]): Promise<void> {
    const sb = getSupabase()
    // Перезаписываем ответы (unique(card_id,user_id)).
    const rows = answers.map((a) => ({
      deck_id: deckId,
      card_id: a.cardId,
      user_id: this.userId,
      value: a.value,
    }))
    if (rows.length) {
      const { error } = await sb.from("answers").upsert(rows, { onConflict: "card_id,user_id" })
      if (error) throw error
    }
    // Отмечаем прохождение (unique(deck_id,user_id) — повтор не увеличивает счётчик).
    const { error: playErr } = await sb
      .from("plays")
      .upsert({ deck_id: deckId, user_id: this.userId, result: {} }, { onConflict: "deck_id,user_id" })
    if (playErr) throw playErr
  }

  async getMyAnswers(deckId: string): Promise<Answer[] | null> {
    const sb = getSupabase()
    const { data, error } = await sb
      .from("answers")
      .select("card_id,value")
      .eq("deck_id", deckId)
      .eq("user_id", this.userId)
    if (error) throw error
    if (!data || data.length === 0) return null
    return data.map((r) => ({ cardId: r.card_id as string, value: r.value as boolean }))
  }

  async getDeckStats(deckId: string): Promise<DeckStats> {
    const sb = getSupabase()
    const [{ data: cardRows }, { data: deckRow }] = await Promise.all([
      sb.from("card_stats").select("card_id,yes_count,no_count").eq("deck_id", deckId),
      sb.from("deck_stats").select("play_count,completed_count").eq("deck_id", deckId).maybeSingle(),
    ])
    return {
      deckId,
      playCount: deckRow?.play_count ?? 0,
      completedCount: deckRow?.completed_count ?? 0,
      cards: (cardRows ?? []).map((c) => ({
        cardId: c.card_id as string,
        yes: c.yes_count as number,
        no: c.no_count as number,
      })),
    }
  }

  subscribeStats(deckId: string, cb: (s: DeckStats) => void): () => void {
    const sb = getSupabase()
    const refresh = () => {
      this.getDeckStats(deckId).then(cb).catch(() => {})
    }
    const channel = sb
      .channel(`stats:${deckId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "card_stats", filter: `deck_id=eq.${deckId}` },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "deck_stats", filter: `deck_id=eq.${deckId}` },
        refresh,
      )
      .subscribe()
    return () => {
      sb.removeChannel(channel)
    }
  }

  async report(input: ReportInput): Promise<void> {
    const sb = getSupabase()
    const { error } = await sb
      .from("reports")
      .insert({ deck_id: input.deckId, reason: input.reason, reporter_id: this.userId })
    if (error) throw error
  }
}
