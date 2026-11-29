// The README quotes numbers from public/data/summary.json; keep them in sync.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('README numbers match the data', { skip: !fs.existsSync('public/data/summary.json') }, () => {
  const s = JSON.parse(fs.readFileSync('public/data/summary.json', 'utf8'));
  const readme = fs.readFileSync('README.md', 'utf8');
  const n = s.national, b = s.blankOnly;
  assert.equal(n.entities, 9306);
  const sub = s.blankSubmitted;
  assert.equal(sub.entities, 1677);
  assert.equal((sub.population / 1e6).toFixed(1), '10.7');
  assert.equal(Math.round(sub.blankZero / 1e6), 6);
  assert.equal(Math.round(sub.blankDecree / 1e6), 18);
  assert.equal(Math.round(sub.blank / 1e6), 36);
  assert.equal(s.blankFireOnly, 752);
  assert.equal(s.m3Basis.population, 1006);
  assert.equal(Math.round(n.fee / 1e6), 207);
  assert.equal(b.entities, 2863);
  assert.equal(Math.round(n.floor / 1e6), 81);
  assert.equal(Math.round(n.losses / 1e6), 74);
  for (const t of ['1,677', '2,863', '9,306', '10.7 million', '€6m', '€18m', '€36m', '752', '€207m', '€81m', '€74m', '1,006']) assert.ok(readme.includes(t), t);
  const html = fs.readFileSync('public/index.html', 'utf8');
  for (const t of ['1,677', '€6m to €36m', '€18m', '1,006', '1,298', '1,451']) assert.ok(html.includes(t), t);
});
