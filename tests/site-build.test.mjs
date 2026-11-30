import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const EXPECTED_PAGES = ['about.html', 'contacts.html', 'delivery.html', 'menu.html', 'reviews.html'];

async function builtPages() {
  const names = (await readdir(path.join(DIST, 'pages'))).filter((name) => name.endsWith('.html')).sort();
  return ['index.html', ...names.map((name) => `pages/${name}`)];
}

async function exists(file) {
  try { await access(file); return true; }
  catch { return false; }
}

async function readDist(relative) {
  return readFile(path.join(DIST, relative), 'utf8');
}

test('собраны главная и пять самостоятельных внутренних страниц', async () => {
  assert.equal(await exists(path.join(DIST, 'index.html')), true, 'dist/index.html отсутствует');
  const pageFiles = (await readdir(path.join(DIST, 'pages'))).filter((name) => name.endsWith('.html')).sort();
  assert.ok(pageFiles.length >= EXPECTED_PAGES.length, 'В dist/pages должно быть не менее пяти внутренних страниц');
  for (const page of EXPECTED_PAGES) assert.ok(pageFiles.includes(page), `Не собрана страница ${page}`);
});

test('общие элементы встроены во все страницы без оставшихся маркеров', async () => {
  for (const relative of await builtPages()) {
    const html = await readDist(relative);
    assert.match(html, /class="[^"]*\bsite-header\b[^"]*"/, `${relative}: нет шапки`);
    assert.match(html, /class="[^"]*\bsite-footer\b[^"]*"/, `${relative}: нет подвала`);
    assert.match(html, /id="authModal"/, `${relative}: нет окна авторизации`);
    assert.match(html, /id="cartModal"/, `${relative}: нет корзины`);
    assert.doesNotMatch(html, /<!-- SITE_(?:HEAD|HEADER|FOOTER|MODALS|SCRIPTS) -->/, `${relative}: остались маркеры сборки`);
  }
});

test('локальные ресурсы и Tailwind CSS собраны', async () => {
  const required = [
    'assets/css/site.css', 'assets/css/tailwind.css', 'assets/js/app.js',
    'assets/js/core/state.js', 'assets/js/core/firebase-config.js',
    'assets/js/core/ui.js', 'assets/js/features/catalog.js',
    'assets/js/features/cart.js', 'assets/js/features/auth.js',
    'assets/js/features/checkout.js', 'assets/js/features/reviews.js',
    'assets/js/services/db-service.js', 'favicon.svg', '404.html'
  ];
  for (const relative of required) {
    const file = path.join(DIST, relative);
    assert.equal(await exists(file), true, `Не собран ресурс ${relative}`);
    assert.ok((await stat(file)).size > 0, `Ресурс ${relative} пуст`);
  }

  const tailwind = await readDist('assets/css/tailwind.css');
  assert.match(tailwind, /\.mx-auto\s*\{/i, 'Tailwind не сгенерировал utility-классы из HTML');
});

test('каждая страница имеет метаинформацию, заголовок и корректные внутренние ссылки', async () => {
  for (const relative of await builtPages()) {
    const html = await readDist(relative);
    assert.match(html, /<html\s+lang="ru"/i, `${relative}: неверный lang`);
    assert.match(html, /<title>[^<]+<\/title>/i, `${relative}: отсутствует title`);
    assert.match(html, /<meta name="description" content="[^"]+"/i, `${relative}: отсутствует description`);
    assert.match(html, /<h1\b/i, `${relative}: отсутствует h1`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${relative}: повторяются id`);
    const links = [...html.matchAll(/href="\/(pages\/[a-z0-9-]+\.html)"/gi)].map((match) => match[1]);
    for (const link of links) await access(path.join(DIST, link));
  }
});

test('sitemap содержит все страницы, а robots.txt указывает на этот sitemap', async () => {
  const sitemap = await readDist('sitemap.xml');
  const robots = await readDist('robots.txt');
  assert.match(sitemap, /<urlset/);
  for (const relative of await builtPages()) {
    const route = relative === 'index.html' ? '/' : `/${relative}`;
    assert.ok(sitemap.includes(route), `В sitemap отсутствует маршрут ${route}`);
  }
  const sitemapUrl = robots.match(/^Sitemap:\s*(\S+)$/m)?.[1];
  assert.ok(sitemapUrl, 'robots.txt должен содержать абсолютный Sitemap URL');
  assert.ok(sitemap.includes(sitemapUrl.replace(/\/sitemap\.xml$/, '')), 'Sitemap и robots.txt должны ссылаться на один домен');
});
