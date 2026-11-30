import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JS_ROOTS = ['src/js', 'scripts', 'server'].map((relative) => path.join(ROOT, relative));
const REQUIRED_PAGES = ['about.html', 'contacts.html', 'delivery.html', 'menu.html', 'reviews.html'];
const REQUIRED_FILES = [
  'tailwind.config.js', 'package.json', 'package-lock.json', '.nvmrc', 'src/css/tailwind.css', 'src/css/site.css', 'docs/ARCHITECTURE.md', 'public/favicon.svg', 'public/404.html',
  'src/partials/head.html', 'src/partials/header.html', 'src/partials/footer.html',
  'src/partials/modals.html', 'src/partials/scripts.html',
  'src/js/core/state.js', 'src/js/core/firebase-config.js', 'src/js/core/ui.js',
  'src/js/features/auth.js', 'src/js/features/cart.js', 'src/js/features/catalog.js',
  'src/js/features/checkout.js', 'src/js/features/reviews.js',
  'src/js/services/db-service.js', 'scripts/build.mjs', 'scripts/dev.mjs',
  'scripts/clean.mjs', 'server/server.mjs', 'Dockerfile', 'compose.yaml'
];
const errors = [];

async function walk(directory) {
  const out = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) out.push(...await walk(fullPath));
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) out.push(fullPath);
  }
  return out;
}

async function exists(relative) {
  try { await access(path.join(ROOT, relative)); return true; }
  catch { return false; }
}

const jsFiles = (await Promise.all(JS_ROOTS.map(walk))).flat();
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`${path.relative(ROOT, file)}: ${result.stderr || result.stdout}`);
}

const pageDirEntries = await readdir(path.join(ROOT, 'pages'), { withFileTypes: true });
const pageFiles = pageDirEntries.filter((entry) => entry.isFile() && entry.name.endsWith('.html')).map((entry) => entry.name).sort();
for (const name of REQUIRED_PAGES) {
  if (!pageFiles.includes(name)) errors.push(`В pages/ отсутствует обязательная страница ${name}.`);
}
if (pageFiles.length < 5) errors.push(`В pages/ должно быть не менее 5 HTML-страниц, найдено ${pageFiles.length}.`);
if (await exists('pages/index.html')) errors.push('Главная страница должна находиться в корне проекта, а не дублироваться в pages/index.html.');

const htmlFiles = ['index.html', ...pageFiles.map((name) => `pages/${name}`)];
const pageIds = new Set();
const pageRoutes = new Set(pageFiles.map((name) => `/pages/${name}`));
for (const relative of htmlFiles) {
  const html = await readFile(path.join(ROOT, relative), 'utf8');
  const pageId = html.match(/<body[^>]*data-page="([a-z-]+)"/i)?.[1];
  if (!pageId) errors.push(`${relative}: отсутствует data-page у body.`);
  else if (pageIds.has(pageId)) errors.push(`${relative}: повторяется data-page="${pageId}".`);
  else pageIds.add(pageId);

  if (!/<html\s+lang="ru"/i.test(html)) errors.push(`${relative}: укажите lang="ru".`);
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push(`${relative}: отсутствует уникальный title.`);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) errors.push(`${relative}: отсутствует meta description.`);
  if (!/<main[\s>]/i.test(html)) errors.push(`${relative}: отсутствует основной блок main.`);

  for (const marker of ['SITE_HEAD', 'SITE_HEADER', 'SITE_FOOTER', 'SITE_MODALS', 'SITE_SCRIPTS']) {
    const exact = `<!-- ${marker} -->`;
    if (html.split(exact).length - 1 !== 1) errors.push(`${relative}: маркер ${marker} должен встречаться ровно один раз.`);
  }

  for (const [, target] of html.matchAll(/href="(\/pages\/[^"?#]+)"/g)) {
    if (!pageRoutes.has(target)) errors.push(`${relative}: ссылка ведёт на отсутствующую страницу ${target}.`);
  }
}

for (const relative of REQUIRED_FILES) {
  if (!(await exists(relative))) errors.push(`Не найден обязательный файл: ${relative}`);
}

const packageJson = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
if (packageJson.devDependencies?.tailwindcss !== '3.4.19') {
  errors.push('Ожидается Tailwind CSS 3.4.19 с поддержкой tailwind.config.js.');
}
if (packageJson.engines?.node !== '>=26.13.1' || packageJson.engines?.npm !== '>=11.20.0') {
  errors.push('package.json должен требовать Node.js >=26.13.1 и npm >=11.20.0.');
}
if ((await readFile(path.join(ROOT, '.nvmrc'), 'utf8')).trim() !== '26.13.1') {
  errors.push('.nvmrc должен фиксировать Node.js 26.13.1.');
}
const lock = JSON.parse(await readFile(path.join(ROOT, 'package-lock.json'), 'utf8'));
if (lock.lockfileVersion !== 3 || lock.packages?.['']?.devDependencies?.tailwindcss !== '3.4.19'
  || lock.name !== packageJson.name || lock.version !== packageJson.version
  || lock.packages?.['']?.engines?.node !== packageJson.engines?.node
  || lock.packages?.['']?.engines?.npm !== packageJson.engines?.npm) {
  errors.push('package-lock.json должен соответствовать package.json, содержать lockfileVersion 3 и точную версию Tailwind CSS 3.4.19.');
}
if (packageJson.scripts?.audit !== 'npm audit --audit-level=moderate' || !packageJson.scripts?.['audit:fix']) {
  errors.push('В package.json должна быть команда npm audit с порогом moderate и команда npm run audit:fix.');
}
const npmrc = await readFile(path.join(ROOT, '.npmrc'), 'utf8');
if (!/^audit=true$/m.test(npmrc)) errors.push('.npmrc должен включать автоматический аудит зависимостей (audit=true).');
if (!/node-version-file:\s*\.nvmrc/.test(await readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8'))) {
  errors.push('CI должен использовать версию Node.js из .nvmrc.');
}
if (!/FROM node:26\.13\.1-alpine/.test(await readFile(path.join(ROOT, 'Dockerfile'), 'utf8'))) {
  errors.push('Docker build-stage должен использовать Node.js 26.13.1.');
}
const siteCss = await readFile(path.join(ROOT, 'src/css/site.css'), 'utf8');
if (/\.grid\s*\{/.test(siteCss)) errors.push('src/css/site.css не должен переопределять utility-класс Tailwind .grid.');
const styledFiles = [...htmlFiles, 'public/404.html', 'src/partials/head.html', 'src/partials/header.html', 'src/partials/footer.html', 'src/partials/modals.html', ...jsFiles.map((file) => path.relative(ROOT, file))];
for (const relative of styledFiles) {
  const source = await readFile(path.join(ROOT, relative), 'utf8');
  if (/(?:text|bg|border|from|to|via)-\[#[0-9a-f]{3,8}\]/i.test(source)) {
    errors.push(`${relative}: используйте общие цветовые токены вместо произвольных hex-цветов в utility-классах.`);
  }
}
const tailwindInput = await readFile(path.join(ROOT, 'src/css/tailwind.css'), 'utf8');
for (const directive of ['@tailwind base;', '@tailwind components;', '@tailwind utilities;']) {
  if (!tailwindInput.includes(directive)) errors.push(`В src/css/tailwind.css отсутствует директива ${directive}`);
}
const tailwindConfig = await readFile(path.join(ROOT, 'tailwind.config.js'), 'utf8');
for (const sourcePath of ['./index.html', './pages/**/*.html', './public/**/*.html', './src/partials/**/*.html', './src/js/**/*.js']) {
  if (!tailwindConfig.includes(sourcePath)) errors.push(`tailwind.config.js не сканирует ${sourcePath}`);
}
for (const token of ['--color-brand', '--color-cream', '--color-ink', '--color-gold', '--color-line', '--color-success', '--color-danger']) {
  if (!tailwindInput.includes(token) || !tailwindConfig.includes(token)) errors.push(`Цветовой токен ${token} должен иметь единый источник в Tailwind theme.`);
}

if (errors.length) {
  console.error('Проверка проекта не пройдена:');
  errors.forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log(`Проверка пройдена: ${jsFiles.length} JavaScript-файлов, ${pageFiles.length} внутренних страниц и все основные конфигурации на месте.`);
}
