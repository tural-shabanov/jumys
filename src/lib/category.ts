import { createContext, useContext } from "react"

// Направления ленты вакансий (выбор в сайдбаре).
export type Category = "it" | "office" | "service"

export const CATEGORIES: { key: Category; label: string }[] = [
  { key: "it", label: "IT" },
  { key: "office", label: "Офис" },
  { key: "service", label: "Сервис" },
]

interface CategoryState {
  category: Category
  setCategory: (c: Category) => void
}

export const CategoryContext = createContext<CategoryState>({
  category: "it",
  setCategory: () => {},
})

export const useCategory = () => useContext(CategoryContext)
