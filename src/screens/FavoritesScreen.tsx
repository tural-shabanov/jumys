import { useState } from "react"
import { useNavigate } from "react-router-dom"
import ListingDetail from "@/components/ListingDetail"
import type { Listing } from "@/data/listing"
import { formatNumber, plural } from "@/lib/format"
import { removeFavorite, useFavorites } from "@/lib/favorites"

// Экран «Избранное / Мэтчи»: вакансии, которые свайпнули вправо или отметили ♥.
export default function FavoritesScreen() {
  const items = useFavorites()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Listing | null>(null)

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-surface">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden className="text-muted">
            <path
              d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2 className="mt-4 text-base font-semibold text-ink">Пока пусто</h2>
        <p className="mt-1.5 max-w-[260px] text-sm text-muted">
          Свайпайте вправо или жмите ♥ на вакансии - и она появится здесь.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mt-6 rounded-2xl bg-no px-6 py-3 text-[15px] font-semibold text-white transition-transform active:scale-[.98]"
        >
          К ленте
        </button>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      <p className="mb-3 px-1 text-sm text-muted">
        {formatNumber(items.length)} {plural(items.length, ["вакансия", "вакансии", "вакансий"])} в избранном
      </p>
      <ul className="space-y-2.5 pb-6">
        {items.map((it) => (
          <li
            key={`${it.id}-${it.savedAt}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5"
          >
            <button
              type="button"
              onClick={() => setSelected(it)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <img
                src={it.image}
                alt=""
                decoding="async"
                loading="lazy"
                className="h-16 w-16 shrink-0 rounded-xl bg-line object-cover"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-semibold leading-tight text-ink">{it.title}</h3>
                <p className="mt-0.5 truncate text-xs text-muted">{it.subtitle}</p>
                <p className="mt-1 text-sm font-bold text-ink">
                  {it.priceText ?? `${formatNumber(it.price)} ₸`}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => removeFavorite(it)}
              aria-label="Убрать из избранного"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-no transition-transform active:scale-90"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path
                  d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <ListingDetail item={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
