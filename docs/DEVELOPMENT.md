# Разработка

## Быстрый старт

```powershell
npm ci --include=dev
npm run check
npm run build
npm run start
```

## Рабочий цикл

1. Изменяйте страницы в корне `index.html` и папке `pages/`.
2. Общую шапку, подвал, модальные окна и подключения скриптов меняйте в `src/partials/`.
3. Стили Tailwind utility-классов добавляйте в HTML, тему — в `tailwind.config.js`, а директивы сборки — в `src/css/tailwind.css`.
4. Используйте Tailwind utility-классы для обычной разметки, сеток, типографики, карточек, форм, цветов и адаптивности. Переиспользуемые простые компоненты оформляйте в `@layer components` файла `src/css/tailwind.css`. В `src/css/site.css` оставляйте только действительно сложные эффекты и состояния: фон hero, состояния модальных окон, движение toast-уведомлений и reduced-motion.
5. Клиентские сценарии размещайте в `src/js/features/`, работу с Firestore — в `src/js/services/`.
6. Запустите `npm run check` и `npm run build`.

## Как устроен build

`scripts/build.mjs` очищает `dist/`, копирует публичные ресурсы и клиентские скрипты, затем собирает каждую страницу с общими HTML-фрагментами из `src/partials/`. Команда `npm run build:css` запускает Tailwind CSS 3.4.19 CLI с JavaScript-конфигурацией и создаёт `dist/assets/css/tailwind.css`.

## Правила для новых страниц

- Добавляйте HTML-файл в `pages/`.
- Используйте `lang="ru"`, корректный `<title>`, description, один `<main>` и понятные заголовки.
- Вставляйте все пять комментариев: `SITE_HEAD`, `SITE_HEADER`, `SITE_FOOTER`, `SITE_MODALS`, `SITE_SCRIPTS`.
- Добавляйте маршрут в навигацию в `src/partials/header.html` и `footer.html`, если он должен быть доступен из меню.
- Sitemap автоматически включает все HTML-файлы из `pages/`; отдельно править список маршрутов не нужно.
- Укажите `data-page` на `<body>` и соответствующее значение `data-nav` для активного пункта меню.

Проверка уязвимостей зависимостей:

```powershell
npm run audit
```
