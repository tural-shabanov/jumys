import { useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { CATEGORIES, useCategory } from "@/lib/category"
import { useFavoriteCount } from "@/lib/favorites"
import Sidebar from "@/components/Sidebar"
import Profile from "@/components/Profile"

// Оболочка: тёмная шапка с бургером (слева — сайдбар с направлениями),
// сердечком (избранное + счётчик) и аватаром (профиль — только фронтенд).
export default function AppLayout() {
  const { category } = useCategory()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const favCount = useFavoriteCount()

  const onFavorites = location.pathname.startsWith("/favorites")
  const currentLabel = CATEGORIES.find((c) => c.key === category)?.label ?? ""
  const title = onFavorites ? "Избранное" : currentLabel

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[480px] flex-col bg-panel">
      <header className="app-glass-dark pt-safe sticky top-0 z-30">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Меню"
              onClick={() => setMenuOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg text-white transition-transform active:scale-95"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </button>
            <span className="text-[16px] font-semibold text-white">{title}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Избранное"
              onClick={() => navigate("/favorites")}
              className={`relative grid h-9 w-9 place-items-center rounded-lg transition-transform active:scale-95 ${
                onFavorites ? "text-[#e11d48]" : "text-white"
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill={onFavorites ? "#e11d48" : "none"} aria-hidden>
                <path
                  d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              {favCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold leading-none text-white">
                  {favCount > 99 ? "99+" : favCount}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label="Профиль"
              onClick={() => setProfileOpen(true)}
              className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15 shadow-sm transition-transform active:scale-95"
            >
              <span
                className="absolute inset-0"
                style={{ background: "linear-gradient(135deg,#b9a7f2,#8b83ff)" }}
              />
              <svg
                className="absolute inset-0 h-full w-full text-white/90"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <circle cx="12" cy="9" r="3.4" />
                <path d="M12 13.4c-3.7 0-6.6 2.4-6.6 5.7V21h13.2v-1.9c0-3.3-2.9-5.7-6.6-5.7Z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>

      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <Profile open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  )
}
