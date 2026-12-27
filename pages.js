// Makes one page per task from site/index.html. Run by the website workflow: node pages.js
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PAGES } from './pages.content.js';

const site = new URL('./site/', import.meta.url);

/** Every replacement must hit, so that a change in index.html cannot break the pages unnoticed. */
export function page(html, { slug, title, description, h1, lead, body, swap = [] }) {
  const change = (from, to) => { if (html.split(from).length < 2) throw new Error(`${slug}: not in index.html: ${from}`); html = html.replaceAll(from, () => to); };
  const [, oldTitle] = html.match(/<title>(.*?)<\/title>/), [, oldText] = html.match(/name="description" content="(.*?)"/), [, home] = html.match(/rel="canonical" href="(.*?)"/);
  change(oldTitle, title);
  change(oldText, description);
  change(`"${home}"`, `"${home}${slug}/"`);
  change(html.match(/<h1>.*?<\/h1>/)[0], `<h1>${h1}</h1>`);
  change(html.match(/<p class="lead">.*?<\/p>/)[0], `<p class="lead">${lead}</p>`);
  for (const file of ['icon.svg', 'base.css', 'style.css', 'app.js']) change(`"${file}"`, `"../${file}"`);
  change('href="./"', 'href="../"');
  html = html.replace(/href="([a-z0-9-]+\/)"/g, 'href="../$1"').replace(`<a href="../${slug}/">`, `<a href="../${slug}/" aria-current="page">`);
  change('</main>', `<article class="guide">\n${body.trim()}\n</article>\n</main>`);
  for (const [from, to] of swap) change(from, to);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(new URL('index.html', site), 'utf8');
  for (const p of PAGES) {
    mkdirSync(new URL(`${p.slug}/`, site), { recursive: true });
    writeFileSync(new URL(`${p.slug}/index.html`, site), page(html, p));
  }
}
