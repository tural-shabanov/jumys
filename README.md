# Жумыс

Поиск работы одним свайпом. Вакансии листаются карточками: вправо «отклик», влево «мимо», нажатие открывает подробности.

<p>
  <img src="docs/lenta.jpg" width="250" alt="Лента вакансий">
  <img src="docs/vakansiya.jpg" width="250" alt="Подробности вакансии">
  <img src="docs/izbrannoe.jpg" width="250" alt="Избранное">
</p>

## Что умеет

- Показывает 36 вакансий в трёх направлениях: IT, офис и сервис. Лента не заканчивается.
- Открывает подробности: зарплата в тенге, формат, занятость, опыт, график, город и описание.
- Сохраняет вакансии в «Избранное» после отклика или нажатия на сердечко. Список остаётся после перезапуска.
- Работает в браузере и на телефонах с Android.

Это демо-версия. Компании вымышленные, данные хранятся на устройстве, работодателям отклики не отправляются.

## Как запустить

Нужен [Node.js](https://nodejs.org) версии 20 или новее.

```bash
npm install
npm run dev
```

Откройте http://localhost:5173. Удобнее смотреть в ширине телефона.

## Как собрать для Android

Нужны JDK 21 и Android SDK 36. Пути к ним укажите в переменных `JAVA_HOME` и `ANDROID_HOME`.

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

Готовый файл: `android/app/build/outputs/apk/debug/app-debug.apk`.

## Что где лежит

| Файл | Что в нём |
| --- | --- |
| `src/components/ui/draggable-photo-stack.tsx` | Стопка карточек: жесты, анимация, штампы |
| `src/components/ListingDetail.tsx` | Окно с подробностями вакансии |
| `src/screens/` | Экраны ленты и избранного |
| `src/data/jobs.ts` | Вакансии |
| `src/lib/favorites.ts` | Избранное и отклики |
| `android/` | Проект для Android |

Сделано на React, TypeScript, Vite, Tailwind CSS и Capacitor.
