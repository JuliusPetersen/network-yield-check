// The README quotes numbers from public/data/summary.json; keep them in sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('README numbers match the data', { skip: !fs.existsSync('public/data/summary.json') }, () => {
  const s = JSON.parse(fs.readFileSync('public/data/summary.json', 'utf8'));
  const readme = fs.readFileSync('README.md', 'utf8');
  const n = s.national, b = s.blankOnly;
  assert.equal(n.entities, 9306);
  assert.equal(b.entities, 2863);
  assert.equal(s.basis.safe, 1190);
  assert.equal((b.population / 1e6).toFixed(1), '11.5');
  assert.equal(Math.round(n.fee / 1e6), 206);
  assert.equal(Math.round((n.blank + n.nodata) / 1e6), 42);
  assert.equal(Math.round(n.blank / 1e6), 29);
  assert.equal(Math.round(n.nodata / 1e6), 13);
  for (const t of ['2,863', '9,306', '11.5 million', '€42m', '€206m', '€29m', '€13m', '1,190']) assert.ok(readme.includes(t), t);
});
