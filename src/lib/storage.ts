// Безопасные обёртки над localStorage (для демо-режима).

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* переполнение/недоступность — игнорируем */
  }
}

/** Стабильный идентификатор анонимного пользователя в демо-режиме. */
export function getOrCreateDemoUserId(): string {
  const KEY = "koloda:demo-user-id"
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = "u_" + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)
    localStorage.setItem(KEY, id)
  }
  return id
}
