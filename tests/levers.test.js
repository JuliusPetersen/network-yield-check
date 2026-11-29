import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { levers, toInput, REQUIRED } from '../src/levers.js';
import { entityCoefficient } from '../src/coefficient.js';

const base = {
  produced: 2_500_000, imported: 0, exported: 10_000, domestic: 2_000_000, nonDomestic: 0, fire: 0,
  lengthKm: 500, customers: 20_000, inhabitants: 30_000, renewed5y: 0,
  planA: 0, planB: 0, materialsPct: 50, agePct: 10, gis246: 0, programme: 0,
};
const sumOk = (l) => Math.abs(l.blank + l.nodata + l.asset + l.losses - (l.coefStrict - 0.2)) < 1e-3;

test('complete data: no blank lever, levers add up to coefficient − 0.2', () => {
  const l = levers(base);
  assert.equal(l.basis, 'complete');
  assert.equal(l.blank, 0);
  assert.ok(sumOk(l));
  assert.ok(Math.abs(l.coefStrict - 0.58) < 0.006); // agencies' example 2
});

test('one blank field means coefficient 1 until it is entered', () => {
  const l = levers({ ...base, fire: null });
  assert.equal(l.coefStrict, 1);
  assert.equal(l.basis, 'safe');
  assert.ok(Math.abs(l.coefFixed - levers(base).coefStrict) < 1e-9);
  assert.ok(sumOk(l));
});

test('a blank non-domestic volume: any true value is at least as good as 0', () => {
  const l = levers({ ...base, nonDomestic: null });
  for (const v of [0, 1000, 100_000, 400_000]) {
    const c = levers({ ...base, nonDomestic: v }).coefStrict;
    assert.ok(c <= l.coefFixed + 1e-9, `value ${v} gave ${c}`);
  }
});

test('a blank produced volume is filled from 2023 and marked as an estimate', () => {
  const l = levers({ ...base, produced: null, prev: { produced: 2_400_000 } });
  assert.equal(l.basis, 'last-year');
  const u = levers({ ...base, produced: null, prev: null });
  assert.equal(u.basis, 'unknown');
  assert.equal(u.coefStrict, 1);
  assert.equal(u.nodata, 0.8);
  assert.equal(u.blank, 0);
});

test('the suggested loss cut earns the full 0.55 performance score', () => {
  const l = levers(base);
  const cut = l.lossCut.m3;
  const after = entityCoefficient(toInput({ ...base, produced: base.produced - cut }));
  assert.ok(after.performance.score >= 0.5499, String(after.performance.score));
  const before = entityCoefficient(toInput({ ...base, produced: base.produced - cut + 5000 }));
  assert.ok(before.performance.score < 0.55);
});

test('the 16 required fields match the agencies list', () => assert.equal(REQUIRED.length, 16));

test('identity holds on every real SISPEA 2024 entity', { skip: !fs.existsSync('data/entities_2024.json') }, () => {
  const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
  for (const r of rows) assert.ok(sumOk(levers(r)), r.id);
});

test('a fire-only blank under each reading: 0 extra, the performance part, the maximum', () => {
  const ok = levers(base).coefStrict;
  const l = levers({ ...base, fire: null });
  assert.equal(l.coefZero, ok);
  assert.ok(Math.abs(l.coefDecree - (1 - 0.01)) < 1e-9); // only the asset score 0.01 stays
  assert.equal(l.coefStrict, 1);
});

test('a blank plan costs 0.05 under blank-as-0 and the decree', () => {
  const full = { ...base, planA: 1, planB: 1 };
  const l = levers({ ...full, planA: null });
  assert.ok(Math.abs(l.coefZero - levers(full).coefStrict - 0.05) < 1e-9);
  assert.ok(Math.abs(l.coefDecree - levers(full).coefStrict - 0.05) < 1e-9);
});

test('a blank customer count only removes the ILVNC route', () => {
  const l = levers({ ...base, customers: null });
  assert.ok(Math.abs(l.coefDecree - (1 - 0.36 - 0.01)) < 0.006); // yield route 0.36 remains
});

test('readings are ordered: fixed <= blank-as-0 <= decree <= OFB', { skip: !fs.existsSync('data/entities_2024.json') }, () => {
  const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
  for (const r of rows) {
    const l = levers(r);
    assert.ok(l.coefZero <= l.coefDecree + 1e-9 && l.coefDecree <= l.coefStrict + 1e-9, r.id);
    if (l.coefFixed != null && l.basis !== 'last-year') assert.ok(l.coefFixed <= l.coefZero + 1e-9, r.id);
  }
});
