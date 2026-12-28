import { useState } from "react"
import { Routes, Route } from "react-router-dom"
import AppLayout from "@/components/AppLayout"
import GameScreen from "@/screens/GameScreen"
import FavoritesScreen from "@/screens/FavoritesScreen"
import { CategoryContext, type Category } from "@/lib/category"

// Приложение «Жумыс» — лента вакансий со свайпом + Избранное.
export default function App() {
  const [category, setCategory] = useState<Category>("it")

  return (
    <CategoryContext.Provider value={{ category, setCategory }}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<GameScreen />} />
          <Route path="favorites" element={<FavoritesScreen />} />
          <Route path="*" element={<GameScreen />} />
        </Route>
      </Routes>
    </CategoryContext.Provider>
  )
}
