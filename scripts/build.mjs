import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PAGES = path.join(ROOT, 'pages');
const PARTIALS = path.join(ROOT, 'src', 'partials');
const REQUIRED_PAGE_COUNT = 5;
const DEFAULT_SITE_URL = 'https://edavarnya.localhost';
const OG_IMAGE = 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=75';

// Node 26 can load local environment values without an additional dotenv dependency.
// A missing .env is normal in CI; Docker passes SITE_URL as a build argument.
if (typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(path.join(ROOT, '.env'));
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
}

async function readPartial(name) {
  return readFile(path.join(PARTIALS, name), 'utf8');
}

function injectPartial(html, marker, replacement, sourceFile) {
  const occurrences = html.split(marker).length - 1;
  if (occurrences !== 1) {
    throw new Error(`${path.relative(ROOT, sourceFile)}: ожидался ровно один маркер ${marker}, найдено ${occurrences}`);
  }
  return html.replace(marker, replacement.trim());
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function normalizeSiteUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Некорректный SITE_URL: ${rawUrl}`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('SITE_URL должен начинаться с http:// или https://');
  }
  return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}`;
}

function injectSeoMetadata(html, canonicalUrl, sourceFile) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["'][^>]*>/i)?.[1]?.trim();
  if (!title || !description) {
    throw new Error(`${path.relative(ROOT, sourceFile)}: для SEO нужны title и meta description.`);
  }

  // Remove stale generated tags first, so repeated builds never duplicate metadata.
  html = html
    .replace(/\s*<link\s+rel=["']canonical["'][^>]*>/gi, '')
    .replace(/\s*<meta\s+property=["']og:[^"']+["'][^>]*>/gi, '')
    .replace(/\s*<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi, '');

  const titleText = title.replace(/<[^>]+>/g, '');
  const metadata = [
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Едоварня">',
    '<meta property="og:locale" content="ru_RU">',
    `<meta property="og:title" content="${escapeHtml(titleText)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
    `<meta property="og:image" content="${escapeHtml(OG_IMAGE)}">`,
    '<meta property="og:image:alt" content="Блюда русской кухни — Едоварня">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeHtml(titleText)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`
  ].join('\n  ');

  if (!/<\/head>/i.test(html)) {
    throw new Error(`${path.relative(ROOT, sourceFile)}: отсутствует закрывающий тег </head>.`);
  }
  return html.replace(/<\/head>/i, `  ${metadata}\n</head>`);
}

async function renderPage(sourceFile, outputFile, partials, canonicalUrl) {
  let html = await readFile(sourceFile, 'utf8');
  const replacements = [
    ['<!-- SITE_HEAD -->', partials.head],
    ['<!-- SITE_HEADER -->', partials.header],
    ['<!-- SITE_FOOTER -->', partials.footer],
    ['<!-- SITE_MODALS -->', partials.modals],
    ['<!-- SITE_SCRIPTS -->', partials.scripts]
  ];

  for (const [marker, replacement] of replacements) {
    html = injectPartial(html, marker, replacement, sourceFile);
  }

  if (/<!-- SITE_(?:HEAD|HEADER|FOOTER|MODALS|SCRIPTS) -->/.test(html)) {
    throw new Error(`${path.relative(ROOT, sourceFile)}: после сборки остались незаменённые маркеры`);
  }

  html = injectSeoMetadata(html, canonicalUrl, sourceFile);
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, html, 'utf8');
}

function escapeXml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

async function createSeoFiles(pageFiles, siteUrl) {
  const routes = ['/', ...pageFiles.map((name) => `/pages/${name}`)];
  const urls = routes.map((route) => `  <url><loc>${escapeXml(`${siteUrl}${route}`)}</loc></url>`).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /health\nSitemap: ${siteUrl}/sitemap.xml\n`;
  await Promise.all([
    writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8'),
    writeFile(path.join(DIST, 'robots.txt'), robots, 'utf8')
  ]);
}

const siteUrl = normalizeSiteUrl(process.env.SITE_URL || DEFAULT_SITE_URL);
const pageFiles = (await readdir(PAGES, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();

if (pageFiles.length < REQUIRED_PAGE_COUNT) {
  throw new Error(`В pages/ должно быть не менее ${REQUIRED_PAGE_COUNT} HTML-страниц; найдено ${pageFiles.length}`);
}

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(path.join(ROOT, 'public'), DIST, { recursive: true });
await mkdir(path.join(DIST, 'assets', 'css'), { recursive: true });
await mkdir(path.join(DIST, 'assets', 'js'), { recursive: true });
await cp(path.join(ROOT, 'src', 'js'), path.join(DIST, 'assets', 'js'), { recursive: true });
await cp(path.join(ROOT, 'src', 'css', 'site.css'), path.join(DIST, 'assets', 'css', 'site.css'));

const partials = Object.fromEntries(await Promise.all([
  'head.html', 'header.html', 'footer.html', 'modals.html', 'scripts.html'
].map(async (name) => [name.replace('.html', ''), await readPartial(name)])));

await renderPage(path.join(ROOT, 'index.html'), path.join(DIST, 'index.html'), partials, `${siteUrl}/`);
for (const name of pageFiles) {
  await renderPage(path.join(PAGES, name), path.join(DIST, 'pages', name), partials, `${siteUrl}/pages/${name}`);
}

await createSeoFiles(pageFiles, siteUrl);
console.log(`Собрана главная страница и ${pageFiles.length} внутренних страниц для ${siteUrl} в dist/`);
