import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PAGES } from '../pages.content.js';
import { page } from '../pages.js';

const index = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');

test('every page is complete and linked', () => {
  for (const p of PAGES) {
    const html = page(index, p);
    assert.ok(index.includes(`href="${p.slug}/"`), `${p.slug} is not linked on the start page`);
    assert.ok(html.includes(`rel="canonical" href="https://lxap-dev.github.io/dropkit/${p.slug}/"`));
    assert.ok(html.includes(`<h1>${p.h1}</h1>`) && html.includes('aria-current="page"'));
    assert.doesNotMatch(html, /(src|href)="(?!\.\.\/|https:)/);
    assert.ok(p.description.length <= 160, `${p.slug}: ${p.description.length} characters`);
  }
});
