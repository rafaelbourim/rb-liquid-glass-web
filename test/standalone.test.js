import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

import { standaloneHtml } from '../scripts/standalone.js';

test('builds a self-contained demo without swapping script order', async () => {
  const html = await standaloneHtml();
  assert.match(html, /<title>RB Liquid Glass<\/title>/);
  assert.match(html, /type="range"/);
  assert.match(html, /data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(html, /(?:src|href)="assets\//);
  assert.equal((html.match(/<script>/g) ?? []).length, 2);
  assert.ok(html.indexOf('window.createRbOptics=') < html.indexOf('window.createRbOptics?.('));
});

test('includes the approved optical source unchanged', async () => {
  const html = await standaloneHtml();
  const renderer = await readFile(new URL('../assets/analytic.js', import.meta.url), 'utf8');
  assert.ok(html.includes(renderer));
});
