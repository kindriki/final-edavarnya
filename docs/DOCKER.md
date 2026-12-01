# Docker — локальный production-деплой

Проект является статическим многостраничным сайтом. Сборка выполняется в build-stage на Node.js 26.13.1; итоговый каталог `dist/` передаётся непривилегированному Nginx. Firebase Auth и Firestore остаются внешними облачными сервисами, отдельный backend/database контейнер в проекте отсутствует.

## Подготовка HTTPS

```powershell
winget install -e --id FiloSottile.mkcert
# Перезапустите PowerShell
mkcert -install
.\scripts\setup-local-certs.ps1
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Добавьте `edavarnya.localhost` в Firebase Authentication → Authorized domains.

Перед запуском проверьте, что сертификат и закрытый ключ созданы скриптом `scripts/setup-local-certs.ps1`, а `edavarnya.localhost` добавлен в Firebase Authentication → Authorized domains.

## Команды

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f web
docker compose down
```

Локальный адрес: `https://edavarnya.localhost`. HTTP на 80 порту перенаправляется на HTTPS. Порты проброшены только на `127.0.0.1`, поэтому проект не доступен другим компьютерам локальной сети.

`SITE_URL` берётся из `.env` и подставляется на этапе сборки в canonical, Open Graph и sitemap. Для локальной работы используйте `https://edavarnya.localhost`; перед реальным публичным запуском потребуется указать настоящий домен и пересобрать сайт.

Служебная проверка: `https://edavarnya.localhost/health`. Она не должна индексироваться. Проверить ответ можно также на внутреннем HTTP порту контейнера `8080` через healthcheck.

Сертификат и ключ находятся в `deploy/certs/`, исключены из Git и Docker build context и подключаются при запуске через Compose secrets. Не коммитьте файлы `.pem` и `.key`.
