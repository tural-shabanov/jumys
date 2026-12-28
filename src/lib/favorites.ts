import { useSyncExternalStore } from "react"
import type { Listing } from "@/data/listing"

// Избранные вакансии («Мэтчи»). Хранятся локально в браузере (localStorage),
// без бэкенда. Свайп вправо или ♥ в карточке добавляет сюда.

export type FavItem = Listing & {
  savedAt: number
  /** Был отклик (свайп вправо или кнопка), а не просто ♥. */
  applied?: boolean
}

const KEY = "jumys.favorites.v1"

/** Устойчивая «подпись» объявления (для дедупликации и toggle). */
const sig = (l: { title: string; subtitle: string; price: number }) =>
  `${l.title}|${l.subtitle}|${l.price}`

function load(): FavItem[] {
  try {
    const raw = localStorage.getItem(KEY)
    const data = raw ? JSON.parse(raw) : []
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

let cache: FavItem[] = load()
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* приватный режим / переполнение - просто игнорируем */
  }
}

function emit() {
  listeners.forEach((l) => l())
}

// Синхронизация между вкладками.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = load()
      emit()
    }
  })
}

export function getFavorites(): FavItem[] {
  return cache
}

export function isFavorite(l: { title: string; subtitle: string; price: number }): boolean {
  const s = sig(l)
  return cache.some((f) => sig(f) === s)
}

export function addFavorite(l: Listing) {
  if (isFavorite(l)) return
  cache = [{ ...l, savedAt: Date.now() }, ...cache]
  persist()
  emit()
}

/** Отклик: вакансия попадает в Избранное с отметкой, что отклик был. */
export function applyTo(l: Listing) {
  const s = sig(l)
  const saved = cache.find((f) => sig(f) === s)
  if (saved?.applied) return
  cache = saved
    ? cache.map((f) => (f === saved ? { ...f, applied: true } : f))
    : [{ ...l, savedAt: Date.now(), applied: true }, ...cache]
  persist()
  emit()
}

export function removeFavorite(l: { title: string; subtitle: string; price: number }) {
  const s = sig(l)
  const next = cache.filter((f) => sig(f) !== s)
  if (next.length === cache.length) return
  cache = next
  persist()
  emit()
}

export function toggleFavorite(l: Listing): boolean {
  if (isFavorite(l)) {
    removeFavorite(l)
    return false
  }
  addFavorite(l)
  return true
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/** Список избранного, реактивно. */
export function useFavorites(): FavItem[] {
  return useSyncExternalStore(subscribe, getFavorites, getFavorites)
}

/** Количество избранного (для бейджа в шапке). */
export function useFavoriteCount(): number {
  return useSyncExternalStore(
    subscribe,
    () => cache.length,
    () => 0,
  )
}

/** Был ли отклик на вакансию, реактивно. */
export function useIsApplied(l: Listing | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (l ? cache.some((f) => f.applied && sig(f) === sig(l)) : false),
    () => false,
  )
}

/** Находится ли объявление в избранном, реактивно. */
export function useIsFavorite(l: Listing | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (l ? isFavorite(l) : false),
    () => false,
  )
}
