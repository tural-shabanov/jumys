// Единая точка правды о том, настроен ли Supabase.
// Нет ключей → приложение работает в демо-режиме (локальные данные).

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || ""
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ""

/** true, если заданы оба ключа Supabase. */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
