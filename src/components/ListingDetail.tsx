import type { Listing } from "@/data/listing"
import { formatNumber } from "@/lib/format"
import { applyTo, toggleFavorite, useIsApplied, useIsFavorite } from "@/lib/favorites"

// Подробное окно вакансии (шторка снизу). Открывается по тапу на карточку.
export default function ListingDetail({
  item,
  onClose,
  onApply,
}: {
  item: Listing | null
  onClose: () => void
  /** Что сделать после отклика (в ленте карточка улетает вправо). */
  onApply?: () => void
}) {
  const fav = useIsFavorite(item)
  const applied = useIsApplied(item)
  if (!item) return null

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55"
      onClick={onClose}
    >
      <div
        className="sheet-up flex max-h-[90svh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0">
          <img src={item.image} alt="" decoding="async" className="h-64 w-full object-cover" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition-transform active:scale-95"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
          {item.badge && (
            <span className="absolute left-4 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#171714]">
              {item.badge}
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleFavorite(item)}
            aria-label={fav ? "Убрать из избранного" : "В избранное"}
            aria-pressed={fav}
            className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition-transform active:scale-90"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill={fav ? "#e11d48" : "none"} aria-hidden>
              <path
                d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"
                stroke={fav ? "#e11d48" : "currentColor"}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 pb-8">
          <div className="text-[24px] font-extrabold leading-none tracking-tight">
            {item.priceText ?? `${formatNumber(item.price)} ₸`}
          </div>
          {item.priceNote && <p className="mt-1 text-xs text-muted">{item.priceNote}</p>}
          <h2 className="mt-2.5 text-lg font-semibold leading-tight">{item.title}</h2>
          <p className="mt-0.5 text-sm text-muted">{item.subtitle}</p>

          {item.details && item.details.length > 0 && (
            <dl className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {item.details.map((d) => (
                <div key={d.label} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <dt className="text-muted">{d.label}</dt>
                  <dd className="font-medium">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {item.description && (
            <div className="mt-5">
              <h3 className="mb-1.5 text-sm font-semibold">Описание</h3>
              <p className="text-sm leading-relaxed text-muted">{item.description}</p>
            </div>
          )}

          <button
            type="button"
            disabled={applied}
            onClick={() => {
              applyTo(item)
              onApply?.()
            }}
            className={`mt-6 w-full rounded-2xl py-3.5 text-[15px] font-semibold ${
              applied
                ? "bg-surface text-muted"
                : "bg-no text-white shadow-sm transition-transform active:scale-[.98]"
            }`}
          >
            {applied ? "Вы откликнулись" : "Откликнуться"}
          </button>
        </div>
      </div>
    </div>
  )
}
