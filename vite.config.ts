import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath, URL } from "node:url"

// Vite-конфиг. Главное — алиас "@" → "src", т.к. исходный компонент
// импортируется по пути "@/components/ui/draggable-photo-stack".
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: true, // доступ с телефона в одной сети (npm run dev -- --host)
    port: 5173,
  },
})
