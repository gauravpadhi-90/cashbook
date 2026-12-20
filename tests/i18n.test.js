import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { words, SCREEN_KEYS } from '../src/lib/i18n.js';

test('the Sheet, Beams, Challan and Designs screens speak Hindi and Odia; English stays as written', () => {
  assert.deepEqual(SCREEN_KEYS.hi, SCREEN_KEYS.or);
  const en = words('en');
  const hi = words('hi');
  const or = words('or');
  assert.equal(en('Challan {no} saved.', { no: 'TC-1' }), 'Challan TC-1 saved.');
  assert.equal(hi('Challan {no} saved.', { no: 'TC-1' }), 'चालान TC-1 सेव हो गया।');
  assert.equal(or('Pessing saved: {loom}, {beams}.', { loom: 'M3', beams: 'Gada beam' }), 'ପେସିଂ ସେଭ୍ ହେଲା: M3, Gada beam।');
  assert.equal(hi('hubBeams'), 'बीम पेसिंग, बेरान और बीम रिपोर्ट'); // the old keyed words still work
  // Every phrase the four screens put through the phone's language has its Hindi and Odia.
  const used = new Set();
  for (const f of ['Challans', 'Beams', 'Sheet', 'Designs', 'DesignChange', 'More']) {
    const src = readFileSync(new URL('../src/salary/' + f + '.jsx', import.meta.url), 'utf8');
    for (const m of src.matchAll(/\b(?:tr|t)\(\s*'((?:\\'|[^'])+)'/g)) used.add(m[1].replace(/\\'/g, "'"));
    for (const m of src.matchAll(/\b(?:tr|t)\(\s*"((?:\\"|[^"])+)"/g)) used.add(m[1]);
  }
  assert.ok(used.size > 200, 'found ' + used.size);
  const missing = [...used].filter((k) => hi(k) === k || or(k) === k);
  assert.deepEqual(missing, []);
});
