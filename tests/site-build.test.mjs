import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const EXPECTED_PAGES = ['about.html', 'contacts.html', 'delivery.html', 'menu.html', 'reviews.html'];

async function exists(file) {
  try { await access(file); return true; }
  catch { return false; }
}

test('собраны главная и пять внутренних страниц', async () => {
  assert.equal(await exists(path.join(DIST, 'index.html')), true, 'dist/index.html отсутствует');
  const pageFiles = (await readdir(path.join(DIST, 'pages'))).filter((name) => name.endsWith('.html')).sort();
  for (const page of EXPECTED_PAGES) assert.ok(pageFiles.includes(page), `Не собрана страница ${page}`);
});

test('общие элементы встроены во все страницы', async () => {
  const files = [path.join(DIST, 'index.html'), ...EXPECTED_PAGES.map((name) => path.join(DIST, 'pages', name))];
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /class="site-header"/, `${path.relative(DIST, file)}: нет шапки`);
    assert.match(html, /class="site-footer"/, `${path.relative(DIST, file)}: нет подвала`);
    assert.match(html, /id="authModal"/, `${path.relative(DIST, file)}: нет окна авторизации`);
    assert.doesNotMatch(html, /<!-- SITE_(?:HEAD|HEADER|FOOTER|MODALS|SCRIPTS) -->/, `${path.relative(DIST, file)}: остались маркеры сборки`);
  }
});

test('локальные ресурсы, необходимые для работы страниц, собраны', async () => {
  const required = [
    'assets/css/site.css', 'assets/css/tailwind.css', 'assets/js/app.js',
    'assets/js/core/state.js', 'assets/js/core/firebase-config.js',
    'assets/js/features/catalog.js', 'assets/js/features/cart.js',
    'assets/js/features/auth.js', 'assets/js/features/checkout.js',
    'assets/js/features/reviews.js', 'assets/js/services/db-service.js', 'favicon.svg'
  ];
  for (const relative of required) {
    const file = path.join(DIST, relative);
    assert.equal(await exists(file), true, `Не собран ресурс ${relative}`);
    assert.ok((await stat(file)).size > 0, `Ресурс ${relative} пуст`);
  }
});

test('sitemap и robots.txt созданы с одним адресом сайта', async () => {
  const sitemap = await readFile(path.join(DIST, 'sitemap.xml'), 'utf8');
  const robots = await readFile(path.join(DIST, 'robots.txt'), 'utf8');
  assert.match(sitemap, /<urlset/);
  assert.match(sitemap, /\/pages\/menu\.html/);
  assert.match(sitemap, /\/pages\/reviews\.html/);
  const sitemapUrl = robots.match(/^Sitemap:\s*(\S+)$/m)?.[1];
  assert.ok(sitemapUrl, 'robots.txt должен содержать абсолютный Sitemap URL');
  assert.ok(sitemap.includes(sitemapUrl.replace(/\/sitemap\.xml$/, '')), 'Sitemap и robots.txt должны ссылаться на один домен');
});

test('каждая страница имеет собственную метаинформацию и корректные ссылки', async () => {
  const files = [path.join(DIST, 'index.html'), ...EXPECTED_PAGES.map((name) => path.join(DIST, 'pages', name))];
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /<title>[^<]+<\/title>/i, `${path.relative(DIST, file)}: отсутствует title`);
    assert.match(html, /<meta name="description" content="[^"]+"/i, `${path.relative(DIST, file)}: отсутствует description`);
    assert.match(html, /<h1\b/i, `${path.relative(DIST, file)}: отсутствует h1`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${path.relative(DIST, file)}: повторяются id`);
    const links = [...html.matchAll(/href="\/(pages\/[a-z0-9-]+\.html)"/gi)].map((match) => match[1]);
    for (const link of links) {
      await access(path.join(DIST, link));
    }
  }
});
