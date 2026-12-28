import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"
import { hapticTap } from "@/lib/haptics"

// ─────────────────────────────────────────────────────────────────────────────
// Универсальный свайп-стек. Содержимое карточки задаёт экран через renderCard —
// так один и тот же движок (жесты, физика, штампы, подсветка, HUD) переиспользуется
// под любую идею. Свайп вправо = «Да», влево = «Нет».
// ─────────────────────────────────────────────────────────────────────────────

export interface SwipeItem {
  id: string
}

export interface KineticSwipeDeckProps<T extends SwipeItem> {
  cards: T[]
  /** Разметка содержимого карточки. */
  renderCard: (card: T) => ReactNode
  /** HUD сверху. */
  topSlot?: ReactNode
  /** Оверлей результата после свайпа (снизу). */
  feedback?: ReactNode
  /** Подпись правого штампа. */
  stampYes?: string
  /** Подпись левого штампа. */
  stampNo?: string
  /** value=true — свайп вправо, false — влево. */
  onAnswer: (cardId: string, value: boolean) => void
  /** Тап по верхней карточке (без свайпа). */
  onTap?: (cardId: string) => void
  /** Карточки кончились. */
  onComplete?: () => void
  /** Сюда стопка кладёт функцию, которой можно смахнуть верхнюю карточку кнопкой. */
  swipeRef?: MutableRefObject<((dir: "left" | "right") => void) | null>
}

const THRESHOLD = 92
const THROW_MS = 340
const VISIBLE = 3

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

const reduceMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function KineticSwipeDeck<T extends SwipeItem>({
  cards,
  renderCard,
  topSlot,
  feedback,
  stampYes = "ДА",
  stampNo = "НЕТ",
  onAnswer,
  onTap,
  onComplete,
  swipeRef,
}: KineticSwipeDeckProps<T>) {
  const [index, setIndex] = useState(0)
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [leaving, setLeaving] = useState<null | "left" | "right">(null)
  const [flying, setFlying] = useState(false)
  const start = useRef({ x: 0, y: 0 })
  const moved = useRef(false)
  const total = cards.length

  useEffect(() => {
    if (total > 0 && index >= total) onComplete?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, total])

  const busy = leaving !== null
  const done = index >= total

  const commit = (dir: "left" | "right") => {
    if (busy || done) return
    const card = cards[index]
    if (!card) return
    setDragging(false)
    setLeaving(dir)
    setFlying(false)
    hapticTap()
    onAnswer(card.id, dir === "right")
    requestAnimationFrame(() => requestAnimationFrame(() => setFlying(true)))
    window.setTimeout(() => {
      setLeaving(null)
      setFlying(false)
      setDrag({ x: 0, y: 0 })
      setDragging(false)
      setIndex((i) => i + 1)
    }, THROW_MS + 60)
  }

  // Смахивание кнопкой: сразу показываем штамп и отправляем карточку той же анимацией.
  useEffect(() => {
    if (!swipeRef) return
    swipeRef.current = (dir) => {
      if (busy || done) return
      setDrag({ x: dir === "right" ? THRESHOLD : -THRESHOLD, y: 0 })
      commit(dir)
    }
  })

  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (busy || done) return
    event.currentTarget.setPointerCapture(event.pointerId)
    start.current = { x: event.clientX, y: event.clientY }
    moved.current = false
    setDragging(true)
    setDrag({ x: 0, y: 0 })
  }

  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging || busy) return
    const x = event.clientX - start.current.x
    const y = event.clientY - start.current.y
    if (Math.abs(x) + Math.abs(y) > 8) moved.current = true
    setDrag({ x, y })
  }

  const pointerUp = () => {
    if (!dragging || busy) return
    if (Math.abs(drag.x) > THRESHOLD) {
      commit(drag.x > 0 ? "right" : "left")
    } else {
      setDragging(false)
      setDrag({ x: 0, y: 0 })
      // Тап без движения — открыть подробности.
      if (!moved.current) {
        const card = cards[index]
        if (card) onTap?.(card.id)
      }
    }
  }

  const yesOpacity = clamp01(drag.x / THRESHOLD)
  const noOpacity = clamp01(-drag.x / THRESHOLD)
  const GLOW_START = 0.55
  const glowRamp = (offset: number) =>
    clamp01((offset / THRESHOLD - GLOW_START) / (1 - GLOW_START))
  const yesGlow = glowRamp(drag.x)
  const noGlow = glowRamp(-drag.x)

  const visible = cards.slice(index, index + VISIBLE)

  return (
    <div className="ks-stage" aria-label="Свайп-лента">
      <div className="ks-glow no" style={{ opacity: noGlow }} />
      <div className="ks-glow yes" style={{ opacity: yesGlow }} />

      {topSlot != null && <div className="ks-top">{topSlot}</div>}
      {feedback != null && <div className="ks-feedback">{feedback}</div>}

      <div className="ks-deck">
        {visible.length === 0 ? (
          <div className="ks-empty">…</div>
        ) : (
          [...visible].reverse().map((card, reverseIndex) => {
            const depth = visible.length - 1 - reverseIndex
            const isTop = depth === 0

            let transform: string | undefined
            let transition: string | undefined
            let opacity: number | undefined
            if (isTop) {
              if (leaving) {
                const dir = leaving === "right" ? 1 : -1
                transition = reduceMotion
                  ? "transform .01ms, opacity .01ms"
                  : "transform .34s cubic-bezier(.35,.66,.4,1), opacity .34s ease-in"
                if (flying || reduceMotion) {
                  transform = `translate3d(${dir * 130}%, 60px, 0) rotate(${dir * 18}deg)`
                  opacity = 0
                } else {
                  transform = `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.05}deg)`
                }
              } else {
                transform = `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.05}deg)`
                transition = dragging ? "none" : undefined
              }
            } else {
              const tilt = depth === 1 ? 2 : -2.4
              transform = `translateY(${depth * 12}px) scale(${1 - depth * 0.05}) rotate(${tilt}deg)`
            }

            const style = {
              zIndex: visible.length - depth,
              transform,
              transition,
              opacity,
              pointerEvents: isTop && !busy ? "auto" : "none",
            } as CSSProperties

            return (
              <div
                key={card.id}
                className={`ks-card ${isTop ? "top" : ""}`}
                style={style}
                onPointerDown={isTop ? pointerDown : undefined}
                onPointerMove={isTop ? pointerMove : undefined}
                onPointerUp={isTop ? pointerUp : undefined}
                onPointerCancel={isTop ? pointerUp : undefined}
              >
                {renderCard(card)}

                {isTop && (
                  <>
                    <span className="ks-stamp yes" style={{ opacity: yesOpacity }}>
                      {stampYes}
                    </span>
                    <span className="ks-stamp no" style={{ opacity: noOpacity }}>
                      {stampNo}
                    </span>
                  </>
                )}
              </div>
            )
          })
        )}
      </div>

      <style>{STYLES}</style>
    </div>
  )
}

const STYLES = `
.ks-stage{--card:#f5f1e8;--ink:#171714;--muted:#8a857c;--line:rgba(255,255,255,.14);--panel:#0f0f12;position:relative;width:100%;flex:1 1 auto;height:100%;min-height:520px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;isolation:isolate;background:linear-gradient(90deg,transparent calc(50% - 1px),rgba(255,255,255,.07) calc(50% - 1px),rgba(255,255,255,.07) calc(50% + 1px),transparent calc(50% + 1px)),var(--panel)}
.ks-stage:before{content:"";position:absolute;inset:0;background:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:46px 46px,46px 46px;opacity:.35;pointer-events:none}
.ks-glow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .14s ease}
.ks-glow.yes{background:linear-gradient(90deg,transparent 40%,rgba(22,163,74,.42) 100%)}
.ks-glow.no{background:linear-gradient(90deg,rgba(225,29,72,.42) 0%,transparent 60%)}
.ks-top{position:absolute;top:14px;left:0;right:0;z-index:20;display:flex;justify-content:center;pointer-events:none}
.ks-feedback{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);z-index:25;pointer-events:none;width:max-content;max-width:88%}
.ks-deck{position:relative;width:min(330px,82vw);height:min(468px,60vh);min-height:380px;perspective:1100px}
.ks-empty{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:22px}
.ks-card{position:absolute;inset:0;display:flex;flex-direction:column;padding:11px;border:1px solid rgba(30,29,26,.14);border-radius:14px;background:var(--card);color:#171714;box-shadow:0 18px 44px rgba(29,26,19,.14),0 2px 8px rgba(29,26,19,.08);transform-origin:50% 90%;transition:transform .46s cubic-bezier(.2,.85,.25,1),box-shadow .25s;will-change:transform;touch-action:none;user-select:none;-webkit-user-select:none}
.ks-card.top{cursor:grab}
.ks-card.top:active{cursor:grabbing;box-shadow:0 24px 70px rgba(29,26,19,.2)}
.ks-stamp{position:absolute;top:22px;z-index:5;padding:5px 14px;border:3px solid;border-radius:9px;font:800 24px "Geist Variable",system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;pointer-events:none}
.ks-stamp.yes{right:22px;color:#16a34a;border-color:#16a34a;transform:rotate(-13deg)}
.ks-stamp.no{left:22px;color:#e11d48;border-color:#e11d48;transform:rotate(13deg)}
@media(prefers-reduced-motion:reduce){.ks-card{transition-duration:.01ms}}
`
