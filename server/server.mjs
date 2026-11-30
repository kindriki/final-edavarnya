import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const NOT_FOUND_PAGE = path.join(DIST, '404.html');
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 8081);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function send(response, status, body, contentType = 'text/plain; charset=utf-8', method = 'GET') {
  response.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': status === 200 ? 'no-cache' : 'no-store'
  });
  response.end(method === 'HEAD' ? undefined : body);
}

const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname);
  } catch {
    send(response, 400, 'Bad request', undefined, request.method);
    return;
  }

  if (pathname === '/health') {
    send(response, 200, 'ok\n', 'text/plain; charset=utf-8', request.method);
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  const filePath = path.resolve(DIST, `.${pathname}`);
  if (!filePath.startsWith(`${DIST}${path.sep}`)) {
    send(response, 403, 'Forbidden', undefined, request.method);
    return;
  }

  try {
    const info = await stat(filePath);
    const target = info.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    const body = await readFile(target);
    const extension = path.extname(target).toLowerCase();
    const contentType = MIME_TYPES[extension] || 'application/octet-stream';
    const immutableAsset = /\.(?:css|js|svg|png|jpe?g|webp|woff2)$/.test(target);
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': immutableAsset ? 'public, max-age=3600' : 'no-cache'
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
      console.error('[server] Ошибка чтения файла:', error);
    }
    try {
      const page = await readFile(NOT_FOUND_PAGE, 'utf8');
      send(response, 404, page, 'text/html; charset=utf-8', request.method);
    } catch {
      send(response, 404, 'Not found', 'text/plain; charset=utf-8', request.method);
    }
  }
});

server.on('error', (error) => {
  console.error(`[server] Не удалось запустить сервер: ${error.message}`);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Едоварня: http://localhost:${PORT}`);
  console.log(`Каталог production-сборки: ${DIST}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
