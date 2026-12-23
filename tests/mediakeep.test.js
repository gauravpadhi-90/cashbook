import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepable, fresh, kept, KEEP_DAYS } from '../src/lib/mediaKeep.js';

test('voice notes and photos are kept 7 days; videos and big files are not', async () => {
  assert.equal(KEEP_DAYS, 7);
  assert.ok(keepable({ mime: 'audio/webm', data: 'abc' }));
  assert.ok(!keepable({ mime: 'video/mp4', data: 'abc' }));
  assert.ok(!keepable({ mime: 'image/jpeg', data: 'x'.repeat(4 * 1024 * 1024) }));
  const now = Date.now();
  assert.ok(fresh(now - 6 * 86400000, now));
  assert.ok(!fresh(now - 8 * 86400000, now));
  // Two taps while it is still coming: one download.
  let n = 0;
  const load = () => new Promise((r) => setTimeout(() => r({ mime: 'audio/webm', data: String(++n) }), 10));
  const [a, b] = await Promise.all([kept('k1', load), kept('k1', load)]);
  assert.equal(n, 1);
  assert.equal(a.data, b.data);
});

test('an open breakdown or task keeps its voice note past 7 days (up to 60)', () => {
  const now = Date.now();
  assert.ok(!fresh(now - 10 * 86400000, now, false));
  assert.ok(fresh(now - 10 * 86400000, now, true));
  assert.ok(!fresh(now - 61 * 86400000, now, true));
});

import { scriptNames, setPart, summary } from '../src/lib/readyState.js';
test('Ready light: green only when every part is up to date; new version seen from the page', () => {
  setPart('a', false);
  assert.equal(summary().ready, false);
  setPart('a', true);
  assert.equal(summary().ready, true);
  const page = '<script type="module" crossorigin src="/cashbook/assets/production-AB.js"></script>';
  assert.equal(scriptNames(page), 'production-AB.js');
});
