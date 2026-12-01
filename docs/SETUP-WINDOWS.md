# Подробный запуск «Едоварни» на Windows 10/11

Инструкция рассчитана на PowerShell, VS Code, Node.js 26.13.1, npm 11.20.0 и Docker Desktop с Docker Compose.

## 1. Распакуйте Workspace

1. Распакуйте `edavarnya-final-workspace.zip` в удобную папку, например `D:\EDUCATION\edavarnya-final-workspace`.
2. Внутри найдите `edavarnya.code-workspace`.
3. Откройте этот файл через Visual Studio Code. В Explorer появятся два репозитория.
4. Для npm, Docker и проекта используйте терминал, открытый именно в каталоге `edavarnya-project`.

Пример перехода:

```powershell
cd "D:\EDUCATION\edavarnya-final-workspace\edavarnya-project"
```

Проверьте текущий каталог:

```powershell
Get-Location
Test-Path .\package.json
Test-Path .\package-lock.json
```

Обе проверки `Test-Path` должны вернуть `True`.

## 2. Проверьте Node.js и npm

```powershell
node --version
npm --version
```

Ожидаемые версии — Node.js `v26.13.1` и npm `11.20.0` или новее в рамках указанного требования. Версия Node закреплена в `.nvmrc`, требования к движку — в `package.json`.

Если версии отличаются, установите Node.js 26.13.1 LTS, полностью закройте и снова откройте PowerShell и VS Code, затем повторите проверку. Не редактируйте `.nvmrc` или `engines`, чтобы обойти несовпадение версий.

## 3. Установите npm-зависимости

Находясь в `edavarnya-project`, выполните:

```powershell
npm ci --include=dev
```

`--include=dev` явно включает Tailwind CSS, который нужен для сборки. Команда устанавливает версии из `package-lock.json` и не должна заменяться на `npm install` при обычной установке.

Если увидите ошибку об отсутствии `package-lock.json`, почти всегда команда запущена не из `edavarnya-project`. Перейдите в папку, где одновременно лежат `package.json` и `package-lock.json`.

Если npm сообщает об уязвимостях:

```powershell
npm audit
```

Сначала прочитайте список пакетов. Для совместимого обновления используйте:

```powershell
npm audit fix
npm audit
```

Не используйте `npm audit fix --force` без проверки изменений совместимости.

## 4. Проверьте проект до Docker

```powershell
npm run validate
```

Команда последовательно:

1. проверяет структуру, наличие пяти внутренних страниц и синтаксис JavaScript;
2. собирает главную и пять внутренних страниц;
3. запускает Tailwind CLI и создаёт минифицированный CSS;
4. запускает автоматические тесты;
5. выполняет `npm audit`.

Tailwind CLI вызывается напрямую через Node.js из `node_modules/tailwindcss/lib/cli.js`. Это сделано специально: на Windows npm иногда не создаёт `node_modules/.bin/tailwindcss.cmd`, хотя сам пакет установлен.

Предупреждение Browserslist о старой базе `caniuse-lite` не означает ошибку сборки. При наличии доступа к npm registry обновите базу:

```powershell
npx update-browserslist-db@latest
npm run validate
```

После обновления `package-lock.json` сохраните его в Git.

## 5. Быстрый просмотр без Docker

Для обычной разработки:

```powershell
npm run dev
```

Обычно локальный сервер открывается на `http://localhost:8081`.

Это режим разработки/локального просмотра, а не целевой HTTPS-деплой. Для практического занятия №18 и замеров Lighthouse используйте разделы ниже и Docker production-версию.

Остановите локальный сервер сочетанием `Ctrl+C`.

## 6. Установите Docker Desktop

1. Установите Docker Desktop для Windows, если он ещё не установлен.
2. Запустите Docker Desktop и дождитесь статуса Engine running.
3. В PowerShell проверьте:

```powershell
docker --version
docker compose version
docker info
```

Если `docker info` завершается ошибкой подключения к daemon, сначала запустите Docker Desktop. Не переходите к сборке, пока движок не запущен.

## 7. Создайте локальный HTTPS-сертификат

Проект использует `https://edavarnya.localhost`. Домен `.localhost` предназначен для локального компьютера; публичная DNS-запись не требуется.

Установите mkcert:

```powershell
winget install -e --id FiloSottile.mkcert
```

После установки полностью перезапустите PowerShell и проверьте:

```powershell
mkcert -version
```

Установите локальный корневой сертификат mkcert в доверенное хранилище Windows:

```powershell
mkcert -install
```

Теперь вернитесь в корень `edavarnya-project` и создайте сертификат:

```powershell
.\scripts\setup-local-certs.ps1
```

Если PowerShell блокирует запуск локального скрипта, выполните:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup-local-certs.ps1
```

Должны появиться два файла:

```text
deploy/certs/edavarnya.localhost.pem
deploy/certs/edavarnya.localhost-key.pem
```

Это локальные сертификат и закрытый ключ. Папка сертификатов исключена из Git и Docker build context. Не перемещайте ключ в `src/`, `public/` или `docs/` и не отправляйте его в GitHub.

## 8. Создайте локальный .env

В корне `edavarnya-project` выполните:

```powershell
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
```

В текущем проекте `.env` содержит `SITE_URL=https://edavarnya.localhost`. Это адрес сборки, а не секрет. Сам файл `.env` не коммитится.

## 9. Разрешите локальный домен в Firebase Authentication

Откройте Firebase Console для проекта `edavarnya-app`:

1. Authentication.
2. Settings.
3. Authorized domains.
4. Добавьте `edavarnya.localhost`.

Без этого Firebase Authentication может возвращать `auth/unauthorized-domain` при регистрации или входе на локальном HTTPS-домене. Firebase Web SDK config в клиентском приложении предназначен для браузера; не добавляйте в проект Firebase service-account JSON или приватные ключи.

## 10. Убедитесь, что порты свободны

Compose публикует только loopback-порты компьютера: `127.0.0.1:80` и `127.0.0.1:443`. Они должны быть свободны.

Проверка:

```powershell
Get-NetTCPConnection -LocalPort 80,443 -State Listen -ErrorAction SilentlyContinue
```

Если вывод показывает процесс, который уже занимает один из портов, выясните, какая программа его использует, и корректно остановите именно эту программу. Не завершайте незнакомые системные процессы.

## 11. Запустите production-деплой

Убедитесь, что Docker Desktop работает, сертификат создан, `.env` существует и Firebase домен добавлен. Затем:

```powershell
docker compose config
docker compose up --build -d
docker compose ps
```

Для просмотра логов:

```powershell
docker compose logs -f web
```

Выйти из просмотра логов можно через `Ctrl+C`; это не останавливает контейнер.

## 12. Проверьте адреса и ответы

Откройте в Chrome или Edge:

- `https://edavarnya.localhost/` — главная;
- `https://edavarnya.localhost/pages/menu.html` — меню;
- `https://edavarnya.localhost/pages/about.html` — о нас;
- `https://edavarnya.localhost/pages/delivery.html` — доставка и оплата;
- `https://edavarnya.localhost/pages/reviews.html` — отзывы;
- `https://edavarnya.localhost/pages/contacts.html` — контакты;
- `https://edavarnya.localhost/robots.txt`;
- `https://edavarnya.localhost/sitemap.xml`;
- `https://edavarnya.localhost/health` — служебная проверка.

Проверка HTTP → HTTPS и заголовков в PowerShell:

```powershell
curl.exe -I http://edavarnya.localhost
curl.exe -I https://edavarnya.localhost
curl.exe -I https://edavarnya.localhost/health
```

Для HTTP ожидается перенаправление на HTTPS. Для `/health` ожидается успешный ответ и `X-Robots-Tag: noindex, nofollow`.

Проверьте вручную меню, изображения, регистрацию/вход, корзину и модальные окна. Если браузер не доверяет сертификату, выполните `mkcert -install`, полностью закройте браузер и откройте его заново.

## 13. Остановка, повторная сборка и удаление

Остановить контейнер:

```powershell
docker compose down
```

Пересобрать после изменений:

```powershell
docker compose up --build -d
```

Если контейнер не запускается, посмотрите:

```powershell
docker compose ps
docker compose logs --tail=200 web
```

Не удаляйте volume или образы без необходимости: для этого статического сервиса отдельный volume с данными приложения не требуется.

## 14. Git: два независимых репозитория

Проект сайта и учебные материалы имеют отдельные `.git`. Все Git-команды выполняйте внутри нужной папки.

Сайт:

```powershell
cd ..\edavarnya-project
git status
git add .
git commit -m "chore: complete project and practical setup"
```

Учебные материалы:

```powershell
cd ..\edavarnya-coursework
git status
git add .
git commit -m "docs: add practical assignment guides"
```

Для публикации на GitHub создайте два отдельных пустых репозитория и в соответствующей папке добавьте собственный адрес `origin`:

```powershell
git remote add origin https://github.com/<YOUR-ACCOUNT>/edavarnya-project.git
git push -u origin main
```

Во втором репозитории используйте его отдельный адрес `edavarnya-coursework`. Не создавайте Git-репозиторий в родительской папке Workspace.

## 15. Типовые ситуации

| Ситуация | Что делать |
|---|---|
| `npm ci` не видит lock-файл | Перейти в `edavarnya-project`, где лежат `package.json` и `package-lock.json` |
| `tailwindcss` не распознаётся как команда | В проекте CLI уже запускается через `node ./node_modules/tailwindcss/lib/cli.js`; выполнить `npm ci --include=dev` и `npm run build:css` |
| `auth/unauthorized-domain` | Добавить `edavarnya.localhost` в Firebase Authentication → Authorized domains |
| Ошибка сертификата | Выполнить `mkcert -install`, проверить файлы `deploy/certs`, перезапустить браузер |
| Порт 80/443 занят | Проверить `Get-NetTCPConnection`; остановить конфликтующий локальный сервис |
| Контейнер unhealthy | Проверить `docker compose logs web`, наличие сертификата и nginx-конфигурацию |
| Lighthouse показывает следы сохранённых данных | Использовать новое окно Инкогнито, без расширений и старой авторизации |

## 16. Что не делать

- Не запускайте `npm ci` из родительского Workspace.
- Не запускайте Lighthouse для итоговой практической работы на `npm run dev`.
- Не публикуйте проект в Интернет — методичка требует локальную репетицию.
- Не коммитьте `.env`, TLS private key или реальные пользовательские данные.
- Не считайте, что `robots.txt` защищает приватные данные или заменяет авторизацию.
