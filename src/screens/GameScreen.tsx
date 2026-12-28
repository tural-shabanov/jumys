import { useEffect, useMemo, useRef, useState } from "react"
import { KineticSwipeDeck } from "@/components/ui/draggable-photo-stack"
import ListingDetail from "@/components/ListingDetail"
import { makeJobBatch } from "@/data/jobs"
import type { Listing } from "@/data/listing"
import { useCategory, type Category } from "@/lib/category"
import { applyTo } from "@/lib/favorites"
import { formatNumber } from "@/lib/format"

const FEEDS: Record<Category, () => Listing[]> = {
  it: () => makeJobBatch("it"),
  office: () => makeJobBatch("office"),
  service: () => makeJobBatch("service"),
}

// Лента вакансий выбранного направления (из сайдбара).
// Свайп вправо = «отклик» (вакансия уходит в Избранное), влево = «мимо».
export default function GameScreen() {
  const { category } = useCategory()

  // Базовая пачка пересобирается при смене направления; extra — догенерация.
  const base = useMemo(() => FEEDS[category](), [category])
  const [extra, setExtra] = useState<Listing[]>([])
  const answeredRef = useRef(0)

  useEffect(() => {
    setExtra([])
    answeredRef.current = 0
  }, [category])

  const cards = useMemo(() => [...base, ...extra], [base, extra])

  const [selected, setSelected] = useState<Listing | null>(null)
  const swipeRef = useRef<((dir: "left" | "right") => void) | null>(null)

  const onAnswer = (id: string, value: boolean) => {
    answeredRef.current += 1
    // Свайп вправо — сохраняем вакансию в Избранное.
    if (value) {
      const card = cards.find((c) => c.id === id)
      if (card) applyTo(card)
    }
    if (cards.length - answeredRef.current < 8) {
      setExtra((e) => [...e, ...FEEDS[category]()])
    }
  }

  return (
    <>
      <KineticSwipeDeck
        key={category}
        cards={cards}
        renderCard={renderListing}
        stampYes="ОТКЛИК"
        stampNo="МИМО"
        onAnswer={onAnswer}
        onTap={(id) => setSelected(cards.find((c) => c.id === id) ?? null)}
        onComplete={() => setExtra((e) => [...e, ...FEEDS[category]()])}
        swipeRef={swipeRef}
      />
      <ListingDetail
        item={selected}
        onClose={() => setSelected(null)}
        onApply={() => {
          setSelected(null)
          swipeRef.current?.("right")
        }}
      />
    </>
  )
}

function renderListing(item: Listing) {
  return (
    <>
      <div className="relative flex-1 overflow-hidden rounded-[9px] bg-line">
        <img
          src={item.image}
          alt=""
          draggable={false}
          decoding="async"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
        {item.badge && (
          <div className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#171714]">
            {item.badge}
          </div>
        )}
        <div className="absolute bottom-2.5 left-3.5 text-[18px] font-bold text-white drop-shadow-sm">
          {item.priceText ?? `${formatNumber(item.price)} ₸`}
        </div>
      </div>
      <div className="px-1.5 pt-2.5">
        <h3 className="truncate text-[15px] font-semibold leading-tight text-[#171714]">{item.title}</h3>
        <p className="mt-0.5 truncate text-xs text-[#6f6a62]">{item.subtitle}</p>
      </div>
    </>
  )
}
