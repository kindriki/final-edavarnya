# Едоварня — многостраничный сайт доставки русской кухни

Учебный веб-проект без React на **HTML5, CSS3, JavaScript, Tailwind CSS 3.4.19, Node.js и Firebase**. У сайта отдельные HTML-страницы, единые переиспользуемые фрагменты интерфейса и модульная клиентская логика. Docker собирает статический сайт и отдаёт его через Nginx.

## Что реализовано

- Главная страница и пять внутренних страниц: меню, доставка и оплата, о заведении, отзывы и контакты.
- Каталог Firestore: категории, поиск, сортировка, избранное и добавление товаров в корзину.
- Корзина с сохранением в `localStorage`, промокодами, минимальной суммой и расчётом доставки.
- Регистрация, вход и восстановление доступа через Firebase Authentication.
- Просмотр и публикация отзывов через Firestore.
- Оформление заказа с повторной проверкой цен и доступности товаров в Firestore-транзакции.
- Tailwind CSS 3.4.19 с реальным JavaScript-конфигом `tailwind.config.js`.
- Локальный Node.js static server, многоэтапная Docker-сборка и Nginx.
- Автоматические проверки структуры, синтаксиса JavaScript и результата сборки.

## Страницы сайта

| Страница | Файл | Назначение |
|---|---|---|
| Главная | `index.html` | О проекте, преимущества, популярные блюда |
| Меню | `pages/menu.html` | Каталог, фильтры, поиск, сортировка и избранное |
| Доставка | `pages/delivery.html` | Стоимость, сроки и порядок оформления заказа |
| О нас | `pages/about.html` | Концепция и принципы заведения |
| Отзывы | `pages/reviews.html` | Отзывы гостей и форма публикации |
| Контакты | `pages/contacts.html` | Адрес, телефон и режим работы |

Общая шапка, подвал, модальные окна, подключения стилей и скриптов находятся в `src/partials/`. При сборке эти фрагменты вставляются во все шесть страниц, чтобы навигация и общие элементы не расходились.

## Требования

- Node.js 26.13.1 LTS и npm 11.20.0 (версии закреплены в `.nvmrc` и `package.json`).
- Для Docker-запуска — Docker Desktop или Docker Engine с Docker Compose.

## Быстрый запуск на Windows PowerShell

Открой терминал в корневой папке `edavarnya-project`:

```powershell
npm ci --include=dev
npm run check
npm run build
npm test
npm run start
```

Статический preview-сервер будет доступен на `http://localhost:8081`. Это только быстрый локальный просмотр уже собранного `dist/`; для практических работ №18 и №19 используйте production-деплой через Docker по адресу `https://edavarnya.localhost`.

Для режима разработки используйте `npm run dev`. Команда собирает страницы и стили, а затем запускает локальный сервер. После изменения исходников выполните `npm run build` повторно. Lighthouse-аудит по методичке на dev-сервере не проводите.

## Полная инструкция по запуску Windows

Подробный порядок установки Node.js, npm, зависимостей, mkcert, Firebase Authorized domains и Docker описан в [`docs/SETUP-WINDOWS.md`](docs/SETUP-WINDOWS.md). Общая последовательность выполнения практик — в [`docs/PRACTICALS-GUIDE.md`](docs/PRACTICALS-GUIDE.md).

## Команды проекта

| Команда | Что делает |
|---|---|
| `npm run check` | Проверяет структуру, наличие страниц и синтаксис JS |
| `npm run build` | Создаёт production-сборку в `dist/` и компилирует Tailwind |
| `npm test` | Проверяет собранные страницы, общие блоки, ресурсы и SEO-файлы |
| `npm run dev` | Собирает проект и запускает локальный сервер |
| `npm run start` | Запускает сервер для уже собранного `dist/` |
| `npm run clean` | Удаляет папку `dist/` |
| `npm run validate` | Последовательно выполняет check, build, test и аудит зависимостей |

## Структура каталогов

```text
edavarnya-project/
├── .github/workflows/        # CI: автоматические проверки в GitHub Actions
├── deploy/nginx/             # конфигурация Nginx для production
├── deploy_result/            # скриншоты и подтверждения запуска/развёртывания
├── docs/                     # техническая документация
├── pages/                    # пять самостоятельных внутренних HTML-страниц
├── public/                   # публичные файлы (favicon, robots, 404)
├── scripts/                  # сборка, очистка и проверки
├── server/                   # локальный Node.js static server
├── src/
│   ├── css/                  # вход Tailwind и собственные стили
│   ├── js/
│   │   ├── core/             # состояние, Firebase-конфигурация, UI
│   │   ├── features/         # каталог, корзина, auth, checkout, отзывы
│   │   └── services/         # изолированный слой работы с Firestore
│   └── partials/             # общая шапка, подвал, модальные окна, head/scripts
├── tests/                    # автоматические тесты production-сборки
├── index.html                # главная страница
├── tailwind.config.js        # JavaScript-конфигурация Tailwind 3
├── Dockerfile                # многоэтапная сборка и runtime
├── compose.yaml              # запуск Docker Compose
└── package.json              # npm-команды и зависимости
```

`dist/` создаётся командой сборки и намеренно не хранится в Git. `package-lock.json` хранит точное дерево зависимостей и входит в Git. Для повторяемой установки используйте `npm ci --include=dev`; перед публикацией запускайте `npm run audit`. Проверка аудита также включена в CI. Docker самостоятельно формирует `dist/` внутри build-stage.

## Tailwind CSS

- Исходный CSS: `src/css/tailwind.css`.
- Конфигурация темы и content paths: `tailwind.config.js`.
- Скомпилированный CSS: `dist/assets/css/tailwind.css`.
- Переиспользуемые Tailwind-компоненты (`.btn-primary`, `.empty-state`): `@layer components` в `src/css/tailwind.css`.
- Собственный `src/css/site.css` оставлен для фонового эффекта hero, состояний модальных окон, анимации уведомлений и поддержки `prefers-reduced-motion`. Обычные сетки, отступы, типографика, карточки, формы и кнопки оформляются utility-классами Tailwind.

Используется Tailwind CSS **3.4.19** — последняя версия ветки 3.x, выбранная ради полноценной поддержки привычного JavaScript-конфига без режима совместимости Tailwind 4. CLI явно получает путь к `tailwind.config.js`, а content paths охватывают главную страницу, все страницы, partials и клиентские модули.

## Docker и локальный HTTPS-деплой

Подробная инструкция и чек-лист практического занятия №18 находятся в [`deploy/README.md`](deploy/README.md). Краткая подготовка на Windows:

```powershell
winget install -e --id FiloSottile.mkcert
# перезапустите PowerShell
mkcert -install
.\scripts\setup-local-certs.ps1
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up --build -d
docker compose ps
```

Локальный адрес: `https://edavarnya.localhost`. HTTP перенаправляется на HTTPS, а опубликованные порты ограничены `127.0.0.1`. Сертификаты не коммитятся. После добавления локального домена в Firebase Authentication → Authorized domains проверьте вход. Остановка: `docker compose down`.

Состав сервисов, локальный TLS, CI и дополнительная публикация в GHCR описаны в `deploy/README.md`.

## Firebase

Публичная конфигурация Firebase находится в `src/js/core/firebase-config.js`. Firebase Web API key предназначен для клиентской инициализации; безопасность данных обеспечивается Firebase Authentication и Firestore Security Rules. **Не помещайте в браузерный проект service-account JSON, приватные ключи или другие секреты.**

Для авторизации включите Email/Password в Firebase Authentication. Структура коллекций, настройки Firestore и необходимые правила описаны в `docs/FIREBASE.md`.

## Отдельный репозиторий учебных работ

Материалы по предмету хранятся отдельно в соседнем репозитории `edavarnya-coursework`. Там предусмотрены каталоги `assignments/`, `materials/`, `reports/`, `results/` и `templates/`. Код сайта и учебные отчёты поэтому можно коммитить и отправлять в разные репозитории GitHub.

## Ограничения учебной версии

- Онлайн-оплата не подключена; предусмотрена оплата при получении.
- Оформление заказа требует авторизации.
- Клиентский Firebase-код не заменяет доверенный backend. Для реального коммерческого запуска проверку заказов и расчётов следует перенести в Cloud Functions или серверный API, а правила Firestore тщательно проверить.
- Адрес, телефон, цены по умолчанию и график работы перенесены из исходного проекта; при изменении исходных данных обновите соответствующие страницы и настройки.

## Страница ошибки

`public/404.html` используется локальным сервером и Nginx для понятной страницы при переходе по несуществующему адресу.

## Проверка зависимостей

Для аудита установленных npm-зависимостей запустите `npm run audit`. Исправление совместимых уязвимых версий выполняется отдельно командой `npm run audit:fix`; после неё проверьте сборку и тесты.


## Практические занятия №70–71, №18 и 79–80

- Общая пошаговая инструкция: [`docs/PRACTICALS-GUIDE.md`](docs/PRACTICALS-GUIDE.md).
- Windows-установка и локальный HTTPS-запуск: [`docs/SETUP-WINDOWS.md`](docs/SETUP-WINDOWS.md).
- Деплой (занятия 76–78): [`deploy/README.md`](deploy/README.md).
- SEO-каркас, метаданные, robots и sitemap: [`docs/seo/README.md`](docs/seo/README.md).
- Полный чек-лист Lighthouse, Core Web Vitals, ручные проверки и таблицы для реальных замеров: [`docs/audit/README.md`](docs/audit/README.md).

Скриншоты и HTML-отчёты нужно добавить после запуска Docker и проверок в Chrome/Edge. В шаблонах не используются вымышленные оценки Lighthouse.
