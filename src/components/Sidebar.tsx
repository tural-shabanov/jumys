import { useNavigate } from "react-router-dom"
import { CATEGORIES, useCategory, type Category } from "@/lib/category"

// Левый сайдбар: выбор направления (IT / Офис / Сервис). Открывается по бургеру.
export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { category, setCategory } = useCategory()
  const navigate = useNavigate()
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/55" />
      <aside
        className="drawer-left absolute left-0 top-0 flex h-full w-[82%] max-w-[300px] flex-col bg-[#141417] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-safe flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <span className="text-[17px] font-bold text-white">Жумыс</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 transition-colors hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="p-3">
          <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
            Направление
          </p>
          {CATEGORIES.map((c) => {
            const active = category === c.key
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setCategory(c.key)
                  navigate("/")
                  onClose()
                }}
                className={`mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition-colors ${
                  active ? "text-white" : "text-white/65 hover:text-white"
                }`}
                style={active ? { background: "var(--app-no)" } : undefined}
              >
                <CatIcon k={c.key} />
                {c.label}
              </button>
            )
          })}
        </nav>
      </aside>
    </div>
  )
}

function CatIcon({ k }: { k: Category }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none" } as const
  const stroke = {
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  if (k === "it") {
    // Монитор с кодом.
    return (
      <svg {...common} aria-hidden>
        <rect x="3" y="4" width="18" height="13" rx="2" {...stroke} />
        <path d="M9 20h6M12 17v3" {...stroke} />
        <path d="m9.5 9-1.6 1.6L9.5 12M14.5 9l1.6 1.6L14.5 12" {...stroke} />
      </svg>
    )
  }
  if (k === "office") {
    // Портфель.
    return (
      <svg {...common} aria-hidden>
        <rect x="3" y="7.5" width="18" height="12" rx="2" {...stroke} />
        <path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5" {...stroke} />
        <path d="M3 12h18" {...stroke} />
      </svg>
    )
  }
  // Сервис — гаечный ключ.
  return (
    <svg {...common} aria-hidden>
      <path
        d="M14.7 6.3a3.6 3.6 0 0 0-4.9 4.2l-5 5a1.6 1.6 0 0 0 2.3 2.3l5-5a3.6 3.6 0 0 0 4.2-4.9l-2 2-1.6-1.6 2-2Z"
        {...stroke}
      />
    </svg>
  )
}
