# Практическое занятие №18 — локальная production-репетиция деплоя «Едоварни»

> **Режим работы:** только локальный компьютер. Порты опубликованы на `127.0.0.1`, а не на сетевые интерфейсы компьютера. Публичная публикация проекта не выполняется.

## 1. Архитектура

```text
Браузер пользователя
       |
       | https://edavarnya.localhost (TLS, host 127.0.0.1:443)
       v
┌─────────────────────────────────────────────┐
│ Docker Compose                              │
│                                             │
│  web: nginx-unprivileged                    │
│  внутри контейнера: 8080 (HTTP), 8443 (TLS) │
│       |                                     │
│       +--> /usr/share/nginx/html (dist/)    │
│       |       HTML / CSS / JS / sitemap     │
│       |                                     │
│       +--> /health (healthcheck, noindex)   │
└─────────────────────────────────────────────┘
       |
       +---- браузерный Firebase SDK ----------> Firebase Auth / Firestore
              (облачные сервисы; не контейнеры этого Compose-файла)
```

В проекте нет отдельного API-сервера и локальной базы данных. Страницы, CSS и JavaScript раздаются Nginx; Firebase Authentication и Firestore используются браузерным приложением напрямую. Поэтому Compose содержит один контейнер `web`. Не следует добавлять фиктивные `backend` или `db` сервисы только ради совпадения с примером методички.

## 2. Сервисы

| Сервис | Технология | Внутренние порты | Назначение |
|---|---|---:|---|
| `web` | `nginx-unprivileged` | 8080 HTTP, 8443 HTTPS | Отдаёт production-файлы из `dist/`, перенаправляет HTTP на HTTPS |
| Firebase Auth | Внешний облачный сервис | Внешние HTTPS endpoints | Авторизация пользователей; не управляется Docker Compose |
| Firebase Firestore | Внешняя облачная база данных | Внешние HTTPS endpoints | Хранение меню, заказов, отзывов и пользовательских данных |

## 3. Переменные окружения и секреты

| Имя | Назначение | Этап |
|---|---|---|
| `SITE_URL` | Базовый URL для `canonical`, Open Graph и `sitemap.xml` | Сборка |
| `tls_cert` | Локальный TLS-сертификат mkcert | Запуск контейнера, Docker secret |
| `tls_key` | Закрытый ключ локального сертификата | Запуск контейнера, Docker secret |

Файл `.env.example` содержит только шаблон `SITE_URL`. Скопируйте его в `.env`. Реальный `.env`, сертификат и закрытый ключ не коммитятся и не копируются в build context Docker. Firebase Web API key в браузерной конфигурации не является service-account секретом; защищать данные необходимо правилами Firestore и Firebase Authentication. Не помещайте service-account JSON или приватные ключи в `src/`.

## 4. Подготовка Windows

Откройте PowerShell в корне `edavarnya-project`.

1. Установите mkcert:

   ```powershell
   winget install -e --id FiloSottile.mkcert
   ```

   Перезапустите терминал после установки.

2. Установите локальный корневой сертификат (при запросе Windows подтвердите действие):

   ```powershell
   mkcert -install
   ```

3. Создайте сертификат именно для локального домена проекта:

   ```powershell
   .\scripts\setup-local-certs.ps1
   ```

   Если PowerShell запрещает запуск локального скрипта, используйте:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-local-certs.ps1
   ```

4. Создайте локальный `.env`:

   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

5. В Firebase Console добавьте `edavarnya.localhost` в Authentication → Settings → Authorized domains, иначе вход может завершаться `auth/unauthorized-domain`.

Домен `.localhost` предназначен для локального использования и не требует публичной DNS-записи. Корневой сертификат mkcert доверенный только на компьютере, где он установлен.

## 5. Production-сборка и запуск

Перед Docker можно отдельно проверить npm-проект:

```powershell
npm ci --include=dev
npm run validate
```

Если ранее запускалась другая конфигурация Compose из этой папки, сначала остановите старый стек:

```powershell
docker compose down
```

Запуск production-контейнера:

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f web
```

Проверьте ответы сервера из PowerShell:

```powershell
curl.exe -I http://edavarnya.localhost
curl.exe -I https://edavarnya.localhost
curl.exe -I https://edavarnya.localhost/health
```

Ожидается перенаправление HTTP на HTTPS (`301`), успешный ответ HTTPS и `X-Robots-Tag: noindex, nofollow` у `/health`. Затем откройте в браузере:

- `https://edavarnya.localhost` — основной защищённый адрес;
- `http://edavarnya.localhost` — должен перенаправить на HTTPS;
- `https://edavarnya.localhost/robots.txt`;
- `https://edavarnya.localhost/sitemap.xml`;
- `https://edavarnya.localhost/health` — служебный healthcheck, не предназначен для индексации.

Остановка:

```powershell
docker compose down
```

Повторная сборка после изменений:

```powershell
docker compose up --build -d
```

Порты 80 и 443 на хосте должны быть свободны. Проверить занятость можно командами:

```powershell
Get-NetTCPConnection -LocalPort 80,443 -State Listen -ErrorAction SilentlyContinue
```

## 6. CI и CD

`.github/workflows/ci.yml` выполняется при `push`, `pull_request` и вручную через `workflow_dispatch`. Он устанавливает зависимости из lock-файла, запускает `npm run validate` и собирает production Docker image.

Дополнительно создан `.github/workflows/publish-ghcr.yml`. Он запускается вручную из вкладки GitHub Actions и публикует образ в GitHub Container Registry (`ghcr.io`). Публикация образа — дополнительный шаг; локальная репетиция деплоя работает и без него. В GitHub Actions используются `GITHUB_TOKEN` и права `packages: write`, отдельный персональный токен не нужен.

## 7. Что проверить и какие скриншоты приложить

Сохраняйте подтверждения в `deploy/screenshots/`:

| Имя файла | Что должно быть видно |
|---|---|
| `01-docker-compose-ps.png` | `docker compose ps`, контейнер `edavarnya-web` в состоянии `Up` / `healthy` |
| `02-https-browser.png` | `https://edavarnya.localhost`, страница и защищённое соединение в адресной строке |
| `03-http-redirect.png` | Перенаправление HTTP на HTTPS или адрес HTTPS после перехода |
| `04-network.png` | Запросы к страницам/ассетам и обращения браузера к Firebase в Network |
| `05-docker-desktop.png` | Контейнер и опубликованные только на `127.0.0.1` порты `80` и `443` |
| `06-github-actions.png` | Успешный CI workflow; для дополнительного задания — успешный `publish-ghcr` |

**Адаптация пункта про API из методички:** у «Едоварни» нет собственного маршрута `/api/`, поскольку приложение использует Firebase напрямую из браузера. Поэтому в `04-network.png` покажите загрузку `/pages/menu.html`, `/assets/js/...`, `/assets/css/...` и сетевые обращения к Firebase. Заголовок `X-Robots-Tag: noindex, nofollow` установлен на служебном `/health`; его можно проверить отдельно во вкладке Network. Не выдавайте Firebase endpoint за локальный API Nginx.

## 8. Ошибки, обнаруженные при подготовке, и решения

| Ситуация | Причина | Решение |
|---|---|---|
| `npm ci` сообщает об отсутствии lock-файла | Команда запущена не из корня `edavarnya-project` | Перейти в папку проекта, где лежат `package.json` и `package-lock.json` |
| `tailwindcss` не является командой Windows | npm не создал `node_modules/.bin/tailwindcss.cmd`, хотя CLI установлен | В `package.json` команда запускает CLI через `node ./node_modules/tailwindcss/lib/cli.js` |
| npm audit показывал две уязвимости | Уязвимые транзитивные версии `postcss-selector-parser` и `source-map-js` | Выполнен `npm audit fix`; локальный `npm audit` пользователя показал 0 уязвимостей |
| Browserslist предупреждает об устаревшей базе | Устарела база `caniuse-lite` | Обновить командой `npx update-browserslist-db@latest` |
| Firebase Auth может отклонить домен | `edavarnya.localhost` отсутствует в Authorized domains | Добавить локальный домен в Firebase Console |
| Docker не может занять 80/443 | Порт занят другой локальной службой | Остановить конфликтующую службу и повторить запуск |

## 9. Что потребуется для настоящей публикации

Для публичного запуска потребуется сервер/хостинг, зарегистрированный домен, публичный DNS, действующий TLS-сертификат от доверенного центра сертификации, безопасное хранилище секретов, мониторинг и резервное копирование. Потребуется заменить `SITE_URL`, настроить DNS и firewall, убрать ограничение публикации на loopback, проверить Firebase Security Rules и отдельно оценить законные требования к обработке персональных данных. Учебная конфигурация намеренно не открывает проект в локальную сеть или Интернет.

## 10. Чек-лист перед сдачей

- [ ] `docker compose ps` показывает healthy-контейнер.
- [ ] HTTPS открывается без предупреждения сертификата на компьютере с установленным mkcert root CA.
- [ ] HTTP перенаправляет на HTTPS.
- [ ] Меню загружается из Firestore, изображения отображаются.
- [ ] Регистрация/вход работают после добавления Authorized domain.
- [ ] `robots.txt`, `sitemap.xml` и `/health` доступны.
- [ ] Скриншоты сохранены в `deploy/screenshots/`.
- [ ] `git status` не показывает `.env`, сертификаты или закрытый ключ.
