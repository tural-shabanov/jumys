// Чтение выбранной картинки в data URL с уменьшением размера — чтобы не
// раздувать localStorage (демо) и не тейнтить canvas при шаринге (same-origin).

const MAX_DIM = 900 // максимальная сторона
const QUALITY = 0.82

export async function fileToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error("Не удалось прочитать изображение"))
    el.src = rawUrl
  })

  let { width, height } = img
  if (width > height && width > MAX_DIM) {
    height = Math.round((height * MAX_DIM) / width)
    width = MAX_DIM
  } else if (height > MAX_DIM) {
    width = Math.round((width * MAX_DIM) / height)
    height = MAX_DIM
  }

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return rawUrl
  ctx.drawImage(img, 0, 0, width, height)

  // JPEG компактнее для фото; поддерживается везде.
  return canvas.toDataURL("image/jpeg", QUALITY)
}
