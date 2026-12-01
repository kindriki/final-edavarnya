import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (typeof process.loadEnvFile === 'function') {
  try { process.loadEnvFile(path.join(ROOT, '.env')); }
  catch (error) { if (error?.code !== 'ENOENT') throw error; }
}
const DIST = path.join(ROOT, 'dist');
const SITE_URL = new URL(process.env.SITE_URL || 'https://edavarnya.localhost').toString().replace(/\/$/, '');
const pages = ['index.html', 'pages/about.html', 'pages/contacts.html', 'pages/delivery.html', 'pages/menu.html', 'pages/reviews.html'];
const read = (file) => readFile(path.join(DIST, file), 'utf8');

test('собраны главная и пять самостоятельных внутренних страниц', async () => {
  for (const page of pages) await access(path.join(DIST, page));
});

test('общие элементы встроены во все страницы без оставшихся маркеров', async () => {
  for (const page of pages) {
    const html = await read(page);
    assert.doesNotMatch(html, /<!-- SITE_(?:HEAD|HEADER|FOOTER|MODALS|SCRIPTS) -->/);
    assert.match(html, /<header[\s>]/i);
    assert.match(html, /<footer[\s>]/i);
  }
});

test('локальные ресурсы и Tailwind CSS собраны', async () => {
  await access(path.join(DIST, 'assets/css/tailwind.css'));
  await access(path.join(DIST, 'assets/css/site.css'));
  await access(path.join(DIST, 'assets/js/app.js'));
  const html = await read('index.html');
  assert.match(html, /href="\/assets\/css\/tailwind\.css"/);
  assert.match(html, /src="\/assets\/js\/app\.js"/);
});

test('каждая страница имеет метаинформацию, canonical, Open Graph и корректную иерархию заголовков', async () => {
  const canonicalUrls = new Set();
  for (const page of pages) {
    const html = await read(page);
    assert.match(html, /<html\s+lang="ru"/i);
    assert.match(html, /<title>[^<]+<\/title>/i);
    assert.match(html, /<meta\s+name="description"\s+content="[^"]+"/i);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}/`), `${page} should use the configured SITE_URL`);
    assert.match(html, /<meta\s+property="og:title"/i);
    assert.match(html, /<meta\s+property="og:image"/i);
    const h1Count = (html.match(/<h1(?:\s|>)/gi) || []).length;
    assert.equal(h1Count, 1, `${page} should have exactly one h1`);
    const levels = [...html.matchAll(/<h([1-6])(?:\s|>)/gi)].map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i += 1) {
      assert.ok(levels[i] <= levels[i - 1] + 1, `${page} has heading skip h${levels[i - 1]} → h${levels[i]}`);
    }
    const url = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    assert.ok(url);
    assert.ok(!canonicalUrls.has(url), `Duplicate canonical URL: ${url}`);
    canonicalUrls.add(url);
  }
});

test('sitemap contains six public pages and robots points to sitemap and excludes health', async () => {
  const sitemap = await read('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(urls.length, 6);
  assert.ok(urls.includes(`${SITE_URL}/`));
  assert.ok(urls.includes(`${SITE_URL}/pages/menu.html`));
  const robots = await read('robots.txt');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\//);
  assert.match(robots, /Disallow:\s*\/health/);
  assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
  const notFound = await read('404.html');
  assert.match(notFound, /<meta\s+name="robots"\s+content="noindex(?:,\s*follow)?"/i);
});


test('убраны сторонние AOS и Google Fonts запросы из критического пути', async () => {
  const home = await read('index.html');
  assert.doesNotMatch(home, /unpkg\.com\/aos|fonts\.googleapis\.com/i);
  const scripts = await readFile(path.join(ROOT, 'src/partials/scripts.html'), 'utf8');
  const head = await readFile(path.join(ROOT, 'src/partials/head.html'), 'utf8');
  assert.doesNotMatch(scripts + head, /aos@|fonts\.googleapis\.com/i);
});
test('модальные окна поддерживают клавиатурное управление и возврат фокуса', async () => {
  const modals = await readFile(path.join(ROOT, 'src/partials/modals.html'), 'utf8');
  const ui = await readFile(path.join(ROOT, 'src/js/core/ui.js'), 'utf8');
  const dialogs = [...modals.matchAll(/role="dialog"[^>]*>/g)].map((match) => match[0]);
  assert.equal(dialogs.length, 3, 'ожидаются диалоги авторизации, корзины и оформления заказа');
  for (const dialog of dialogs) assert.match(dialog, /tabindex="-1"/);
  assert.match(ui, /event\.key === 'Escape'/);
  assert.match(ui, /event\.key !== 'Tab'/);
  assert.match(ui, /returnTarget\.focus/);
});

