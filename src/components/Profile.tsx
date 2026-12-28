import { useNavigate } from "react-router-dom"

// Профиль (правая шторка). Только фронтенд: пункты статичные,
// кроме «Избранное» — оно открывает экран мэтчей.
export default function Profile({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  if (!open) return null

  const items: { label: string; onClick?: () => void }[] = [
    { label: "Мои отклики" },
    { label: "Избранное", onClick: () => navigate("/favorites") },
    { label: "Сообщения" },
    { label: "Настройки" },
    { label: "Помощь" },
  ]

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/55" />
      <aside
        className="drawer-right absolute right-0 top-0 flex h-full w-[82%] max-w-[300px] flex-col bg-[#141417] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-safe flex h-16 shrink-0 items-center justify-end px-4">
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

        <div className="flex flex-col items-center px-5 pb-5">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-white/15">
            <span className="absolute inset-0" style={{ background: "linear-gradient(135deg,#b9a7f2,#8b83ff)" }} />
            <svg className="absolute inset-0 h-full w-full text-white/90" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <circle cx="12" cy="9" r="3.4" />
              <path d="M12 13.4c-3.7 0-6.6 2.4-6.6 5.7V21h13.2v-1.9c0-3.3-2.9-5.7-6.6-5.7Z" />
            </svg>
          </div>
          <div className="mt-3 text-lg font-semibold text-white">Гость</div>
          <div className="text-sm text-white/45">+7 777 000 00 00</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={
                item.onClick
                  ? () => {
                      onClose()
                      item.onClick?.()
                    }
                  : undefined
              }
              className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-[15px] font-medium text-white/80 transition-colors hover:bg-white/5"
            >
              {item.label}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="text-white/35">
                <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </nav>

        <div className="pb-safe p-4">
          <button
            type="button"
            className="w-full rounded-2xl border border-white/15 py-3 text-[15px] font-semibold text-white/80 transition-colors hover:bg-white/5"
          >
            Войти
          </button>
        </div>
      </aside>
    </div>
  )
}
