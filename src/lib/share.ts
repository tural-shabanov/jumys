// Генерация картинки результата и шаринг. На устройстве (APK) — сохранение PNG
// в кэш + Capacitor Share; в вебе — Web Share API или скачивание.
//
// Учтены подводные камни html-to-image: ждём готовности шрифтов, клэмпим
// pixelRatio, задаём явный фон, делаем двойной прогон (первый кадр иногда
// пустой), картинки — локальные same-origin (без CORS-тейнтинга).

import { toPng } from "html-to-image"
import { Capacitor } from "@capacitor/core"
import { Share } from "@capacitor/share"
import { Directory, Filesystem } from "@capacitor/filesystem"

export interface ShareOptions {
  title: string
  text: string
  fileName?: string
  /** Явный цвет фона для рендера (иначе прозрачный станет чёрным). */
  backgroundColor?: string
}

/** Отрендерить DOM-узел в PNG data URL. */
async function nodeToPng(node: HTMLElement, backgroundColor?: string): Promise<string> {
  // Дождаться шрифтов (иначе текст съедет на фолбэк).
  try {
    await (document as unknown as { fonts?: FontFaceSet }).fonts?.ready
  } catch {
    /* ignore */
  }
  const options = {
    pixelRatio: Math.min(window.devicePixelRatio || 1, 3),
    cacheBust: true,
    backgroundColor,
  }
  // Двойной прогон: первый «прогревает» (шрифты/изображения), второй — итог.
  await toPng(node, options)
  return toPng(node, options)
}

/** Результат попытки поделиться. */
export type ShareResult = "shared" | "downloaded" | "cancelled" | "error"

/**
 * Поделиться картинкой, отрендеренной из DOM-узла.
 * @param node off-screen узел фиксированного размера, стилизованный под сторис
 */
export async function shareNodeAsImage(
  node: HTMLElement,
  opts: ShareOptions,
): Promise<ShareResult> {
  const fileName = opts.fileName ?? "koloda-result.png"
  let dataUrl: string
  try {
    dataUrl = await nodeToPng(node, opts.backgroundColor)
  } catch (e) {
    console.error("Не удалось сгенерировать картинку:", e)
    return "error"
  }

  // Нативная платформа (APK): пишем в кэш и отдаём через Capacitor Share.
  if (Capacitor.isNativePlatform()) {
    try {
      const base64 = dataUrl.split(",")[1]
      await Filesystem.writeFile({ path: fileName, data: base64, directory: Directory.Cache })
      const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache })
      await Share.share({ title: opts.title, text: opts.text, url: uri })
      return "shared"
    } catch (e) {
      console.error("Нативный шаринг не удался:", e)
      return "error"
    }
  }

  // Веб: Web Share API с файлом, иначе — скачивание.
  try {
    const blob = await (await fetch(dataUrl)).blob()
    const file = new File([blob], fileName, { type: "image/png" })
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean
    }
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      await nav.share({ files: [file], title: opts.title, text: opts.text })
      return "shared"
    }
    // Фолбэк — скачать картинку.
    const a = document.createElement("a")
    a.href = dataUrl
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    return "downloaded"
  } catch (e) {
    // AbortError = пользователь отменил шеринг.
    if (e instanceof DOMException && e.name === "AbortError") return "cancelled"
    console.error("Шаринг не удался:", e)
    return "error"
  }
}
