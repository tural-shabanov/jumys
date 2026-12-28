# Колода

Мобильное приложение (React + TypeScript + Vite + Capacitor): создавай колоды
карточек-вопросов и проходи чужие свайпами — **вправо «Да»**, **влево «Нет»**.
В конце — результат и сравнение с остальными; автор видит статистику в реальном
времени.

## Возможности
- Свайп-прохождение с полароид-карточками, штампами «ДА»/«НЕТ», прогрессом,
  кнопками ✗/✓ и вибрацией (Capacitor Haptics).
- Два типа результата: «Сравнение» (% совпадения с большинством) и «Тип
  личности» (2–4 результата, «Да» голосует за один из них).
- Создание колоды: 3–30 карточек, обложка, порядок перетаскиванием, правила +
  согласие, простой фильтр запрещённых слов.
- Экран результата с картинкой для сторис (html-to-image + Capacitor Share).
- Статистика автора (реальное время), короткий код и ссылка у каждой колоды,
  жалобы, светлая/тёмная тема.

## Демо-режим (по умолчанию, без бэкенда)
Если ключи Supabase не заданы, приложение работает **локально**: 5 готовых
колод, ответы и статистика хранятся в `localStorage`. Достаточно:

```bash
npm install
npm run dev
```

Открой `http://localhost:5173` (для проверки — мобильная ширина ~390px).
Плашка «Демо-режим» в шапке подтверждает, что Supabase не подключён.

## Скрипты
```bash
npm run dev        # дев-сервер Vite
npm run build      # проверка типов + production-сборка в dist/
npm run preview    # предпросмотр собранного
npm run typecheck  # только проверка типов
```

## Подключение Supabase (по желанию)
Приложение само переключается на Supabase, как только заданы оба ключа в `.env`.

1. **Создай проект** на https://supabase.com.
2. **Ключи.** Скопируй `.env.example` → `.env` и заполни (Dashboard → Project
   Settings → API):
   ```
   VITE_SUPABASE_URL=https://<твой-проект>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```
   `.env` в git не попадает (см. `.gitignore`).
3. **Включи анонимный вход.** Dashboard → Authentication → Providers →
   **Anonymous** → Enable. (Приложение авторизует пользователей анонимно.)
4. **Применить схему.** Dashboard → **SQL Editor** → New query → вставь
   целиком файл [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   → **Run**. Создаст таблицы, RLS, триггеры агрегатов, Realtime и бакет Storage.
   *(Через CLI: `supabase db push` — миграция уже лежит в `supabase/migrations/`.)*
5. **Демо-контент (по желанию).** SQL Editor → вставь
   [`supabase/seed.sql`](supabase/seed.sql) → **Run**. Зальёт те же 5 колод.
   Отдельный ключ для этого не нужен — редактор выполняет запрос под service-role.
6. Перезапусти `npm run dev`. Плашка «Демо-режим» исчезнет — данные идут в
   реальную БД (анонимный вход, ответы, Realtime-статистика).

### Заметки по Supabase
- **Приватность статистики:** индивидуальные ответы (`answers`) закрыты RLS —
  их не видит никто, кроме владельца. Автор колоды видит только агрегаты
  (`card_stats`/`deck_stats`), которые пишутся триггерами `SECURITY DEFINER`.
- **Realtime** для `card_stats`/`deck_stats` включается миграцией
  (`alter publication supabase_realtime add table …`).
- **Storage:** миграция создаёт публичный бакет `deck-media`. Сейчас картинки
  колод/результатов хранятся как data-URL прямо в записях (проще, без загрузки
  файлов). Если будешь грузить изображения в Storage и генерить из них картинку
  результата — включи **CORS** на бакете, иначе html-to-image упрётся в
  «tainted canvas».

## Android: сборка APK
Проект `android/` уже сгенерирован и настроен (Capacitor 7): `compileSdk/targetSdk = 36`,
AGP 8.11.1, Gradle 8.14.3, `android/local.properties` с путём к SDK, а в
`android/settings.gradle` подключён плагin foojay — Gradle сам скачивает нужный
JDK для toolchain.

> **Важно:** Capacitor 7 собирается на **JDK 21**. Демон Gradle должен идти именно
> на 21 (иначе `error: invalid source release: 21`). На этой машине подходящий JDK
> уже скачан Gradle: `~/.gradle/jdks/eclipse_adoptium-21-amd64-linux.2`.

Собрать debug-APK:
```bash
export JAVA_HOME=$HOME/.gradle/jdks/eclipse_adoptium-21-amd64-linux.2
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH

npm run build            # веб → dist/
npx cap sync android     # веб-ассеты и плагины → android/
cd android && ./gradlew assembleDebug
```
Готовый файл:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

**Установка на телефон:**
- По USB (включи «Отладка по USB» в настройках разработчика, подтверди доступ):
  ```bash
  adb install -r android/app/build/outputs/apk/debug/app-debug.apk
  ```
  `adb` лежит в `~/Android/Sdk/platform-tools/adb`.
- Или скопируй `app-debug.apk` на телефон (кабель/мессенджер) и открой его
  файловым менеджером — разреши «Установка из неизвестных источников».

**На чистой машине** (нет JDK 21): при первой сборке foojay скачает JDK 21
автоматически в `~/.gradle/jdks/…` — после этого укажи на него `JAVA_HOME` (как
выше) и собери снова. Либо поставь системно: `sudo apt install openjdk-21-jdk`
и направь `JAVA_HOME` на `/usr/lib/jvm/java-21-openjdk-amd64`.

Пересоздать проект `android/` с нуля (если удалил): `npx cap add android`, затем
верни правки из этого репозитория (`variables.gradle` → 36, AGP 8.11.1,
`gradle-wrapper.properties` → 8.14.3, `settings.gradle` → foojay, `local.properties`).

## Структура
```
src/
  components/ui/draggable-photo-stack.tsx  — свайп-стек (Да/Нет, штампы, физика)
  components/                              — DeckCard, ResultShareCard, AppLayout…
  screens/                                 — Home, Deck, Play, Result, CreateDeck, DeckStats
  data/repo.ts                             — общий интерфейс данных (фабрика)
  data/demoRepo.ts / supabaseRepo.ts       — демо и Supabase реализации
  lib/                                     — supabase, haptics, share, results, code, profanity…
  data/demoDecks.ts                        — 5 демо-колод
supabase/migrations/0001_init.sql          — схема + RLS + триггеры + Realtime
supabase/seed.sql                          — 5 демо-колод для Supabase
```
