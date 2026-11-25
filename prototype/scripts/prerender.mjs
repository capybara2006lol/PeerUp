import { chapters } from '../src/bookCatalog.js';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { createServer } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('dist/client');
// app.html retains the Vite entry template for rerunning this step on the same build.
let shell = await readFile(path.join(root, 'index.html'), 'utf8');
if (!shell.includes('<div id="root"></div>')) {
  shell = (await readFile(path.join(root, 'app.html'), 'utf8')).replace('<meta name="robots" content="noindex,follow">', '');
}
const origin = 'https://peerup.uz';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages = [
  ['/', 'Статистика для студентов', 'Найдите тему, откройте учебник Statistics на нужной странице и задайте вопрос наставнику.'],
  ['/help', 'Помощь и данные аккаунта', 'Вопросы, условия записи на урок, сведения об аккаунте и контакт поддержки PeerUp.'],
  ['/knowledge', 'База знаний', 'Предметы PeerUp и материалы для самостоятельной подготовки.'],
  ['/subjects/statistics', 'Статистика', 'Учебные материалы по предмету Fundamental of Statistics.'],
  ['/subjects/statistics/books', 'Книги по статистике', 'Учебники по предмету и переход к чтению.'],
  ['/books', 'Библиотека PeerUp', 'Опубликованные книги и их описания.'],
  ['/book/statistics', 'Statistics · McClave и Sincich', 'Учебник Statistics, 12-е издание. Чтение и переходы к страницам тем.'],
  ['/topics', 'Темы по статистике', 'Содержание курса по главам, номера страниц учебника и поиск тем.'],
  ...chapters.map(c => ['/chapter/'+c.id, 'Глава '+c.id+'. '+c.title, c.summary]),
  ...chapters.flatMap(c => c.sections.map(s => ['/section/'+s.number, s.number+' · '+s.title, s.summary])),
];
const server = await createServer({ configFile: false, esbuild: {jsx: 'automatic'}, optimizeDeps: {noDiscovery:true}, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
try {
  const { App } = await server.ssrLoadModule('/src/App.jsx');
  const { statisticsBook } = await server.ssrLoadModule('/src/api.js');
  // The build uses only the versioned public course and its public textbook.
  for (const [route, title, description] of pages) {
    const canonical = origin+route;
    const label = escape(title+' — PeerUp');
    const meta = `<title>${label}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${canonical}">
      <meta property="og:type" content="website"><meta property="og:title" content="${label}">
      <meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}">
      <meta property="og:image" content="${origin}/assets/hero-statistics.webp">`;
    const app = renderToString(createElement(App,{initialRoute:route,publicBooks:[statisticsBook]}));
    const html = shell.replace(/<title>.*?<\/title>/,()=>meta).replace('<div id="root"></div>',()=>`<div id="root" data-prerender-route="${escape(route)}">${app}</div>`);
    const dest = path.join(root, route==='/' ? 'index.html' : route+'.html');
    await mkdir(path.dirname(dest), {recursive:true});
    await writeFile(dest, html);
  }
} finally { await server.close(); }
await writeFile(path.join(root, 'app.html'), shell.replace('<title>', '<meta name="robots" content="noindex,follow"><title>'));
await writeFile(path.join(root, '404.html'), '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Страница не найдена — PeerUp</title><main><h1>Страница не найдена</h1><a href="/topics">Все темы</a></main></html>');
await writeFile(path.join(root,'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...pages.map(p=>p[0]),'/mentors'].map(p=>`<url><loc>${origin}${p}</loc></url>`).join('\n')+'</urlset>\n');
await writeFile(path.join(root,'robots.txt'),'User-agent: *\nDisallow: /api/\nDisallow: /qa/\nSitemap: '+origin+'/sitemap.xml\n');
const entry = shell.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)[1];
const style = shell.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/)[1];
await writeFile(path.join(root,'peerup-entry.js'),`import '${entry}';\n`);
await writeFile(path.join(root,'peerup-entry.css'),`@import url('${style}');\n`);
console.log('Rendered', pages.length, 'public pages.');
