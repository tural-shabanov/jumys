/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Семантические цвета приложения завязаны на CSS-переменные
      // (см. src/index.css) — они меняются в светлой/тёмной теме.
      colors: {
        bg: "var(--app-bg)",
        stage: "var(--app-stage)",
        panel: "var(--app-panel)",
        surface: "var(--app-surface)",
        ink: "var(--app-ink)",
        muted: "var(--app-muted)",
        line: "var(--app-line)",
        brand: "var(--app-brand)",
        yes: "var(--app-yes)",
        no: "var(--app-no)",
      },
      fontFamily: {
        sans: ['"Geist Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl2: "20px",
      },
    },
  },
  plugins: [],
}
