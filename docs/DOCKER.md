# Docker

Проект собирается в два этапа:

1. `node:26.13.1-alpine` устанавливает зависимости и генерирует статические HTML/CSS/JS файлы в `dist/`.
2. `nginx:alpine` получает только содержимое `dist/` и обслуживает сайт на 80 порту контейнера.

## Команды

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f web
docker compose down
```

Локальный адрес: `http://localhost:8081`.

Для production задайте адрес сайта до сборки образа, чтобы sitemap содержал правильный домен:

```powershell
$env:SITE_URL = "https://ваш-домен.ru"
docker compose up --build -d
```

Проверка health endpoint: `http://localhost:8081/health`.

При изменении файлов проекта пересоберите образ командой `docker compose up --build -d`.
