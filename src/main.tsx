import React from "react"
import ReactDOM from "react-dom/client"
import { HashRouter } from "react-router-dom"

// Самохостинг шрифтов (важно для html-to-image при шаринге — Google Fonts
// плохо инлайнятся из-за CORS). Семейства "Geist Variable" / "Geist Mono
// Variable" используются и в CSS исходного компонента карточек.
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"

import "./index.css"
import App from "./App"

// HashRouter — надёжен внутри Capacitor-вебвью (нет зависимости от серверного
// роутинга), а ссылки-приглашения вида .../#/d/КОД работают и в вебе.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)
