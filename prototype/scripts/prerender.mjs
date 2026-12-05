import { publicPages as pages } from '../src/publicPages.js';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { createServer } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { writeExamples } from './examples.mjs';

const root = path.resolve('dist/client');
// app.html retains the Vite entry template for rerunning this step on the same build.
let shell = await readFile(path.join(root, 'index.html'), 'utf8');
if (!shell.includes('<div id="root"></div>')) {
  shell = (await readFile(path.join(root, 'app.html'), 'utf8')).replace('<meta name="robots" content="noindex,follow">', '');
}
const origin = 'https://peerup.uz';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const server = await createServer({ configFile: false, esbuild: {jsx: 'automatic'}, optimizeDeps: {noDiscovery:true}, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
try {
  const { App } = await server.ssrLoadModule('/src/App.jsx');
  const { builtInBooks } = await server.ssrLoadModule('/src/api.js');
  for (const [route, title, description] of pages) {
    const canonical = origin+route;
    const label = escape(title+' — PeerUp');
    const meta = `<title>${label}</title>
      <meta name="description" content="${escape(description)}">
      <link rel="canonical" href="${canonical}">
      <meta property="og:type" content="website"><meta property="og:title" content="${label}">
      <meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}">
      <meta property="og:image" content="${origin}/assets/hero-statistics.webp">`;
    const app = renderToString(createElement(App,{initialRoute:route,publicBooks:builtInBooks}));
    const html = shell.replace(/<title>.*?<\/title>/,()=>meta).replace('<div id="root"></div>',()=>`<div id="root" data-prerender-route="${escape(route)}">${app}</div>`);
    const dest = path.join(root, route==='/' ? 'index.html' : route+'.html');
    await mkdir(path.dirname(dest), {recursive:true});
    await writeFile(dest, html);
  }
} finally { await server.close(); }
await writeFile(path.join(root, 'app.html'), shell.replace('<title>', '<meta name="robots" content="noindex,follow"><title>'));
await writeFile(path.join(root, '404.html'), '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Страница не найдена — PeerUp</title><main><h1>Страница не найдена</h1><a href="/topics">Все темы</a></main></html>');
const examples = await writeExamples(root, origin);
await writeFile(path.join(root,'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...pages.map(p=>p[0]), ...examples, '/mentors'].map(p=>`<url><loc>${origin}${p}</loc></url>`).join('\n')+'</urlset>\n');
await writeFile(path.join(root,'robots.txt'),'User-agent: *\nDisallow: /api/\nDisallow: /qa/\nSitemap: '+origin+'/sitemap.xml\n');
const entry = shell.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)[1];
const style = shell.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/)[1];
await writeFile(path.join(root,'peerup-entry.js'),`import '${entry}';\n`);
await writeFile(path.join(root,'peerup-entry.css'),`@import url('${style}');\n`);
console.log('Rendered', pages.length, 'public pages.');
