// Общий вид карточки для любой категории (авто, квартиры, телефоны).
export interface Listing {
  id: string
  image: string
  /** Число для сортировки/фильтра (цена или зарплата «от»), в тенге. */
  price: number
  /** Готовый текст цены/зарплаты для показа (напр. «350 000 - 600 000 ₸»). */
  priceText?: string
  /** Мелкая подпись под ценой в подробном окне (напр. «в месяц»). */
  priceNote?: string
  /** Заголовок (должность / модель). */
  title: string
  /** Подзаголовок (компания и город, характеристики). */
  subtitle: string
  /** Небольшой чип в углу фото. */
  badge?: string
  /** Характеристики для подробного окна. */
  details?: { label: string; value: string }[]
  /** Текст объявления для подробного окна. */
  description?: string
}

/** Ссылка на фото Unsplash по id. */
export const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=600&q=68&auto=format&fit=crop`

export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
