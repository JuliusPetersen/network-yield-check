import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { levers, toInput } from '../src/levers.js';
import { entityCoefficient } from '../src/coefficient.js';

const base = {
  produced: 2_500_000, imported: 0, exported: 10_000, domestic: 2_000_000, nonDomestic: 0, fire: 0,
  lengthKm: 500, customers: 20_000, inhabitants: 30_000, renewed5y: 0,
  planA: 0, planB: 0, materialsPct: 50, agePct: 10, gis246: 0, programme: 0,
};

test('levers add up to coefficient minus the 0.2 floor', () => {
  const l = levers(base);
  assert.ok(Math.abs(l.blank + l.asset + l.losses - (l.coefficient - 0.2)) < 1e-3);
  assert.equal(l.blank, 0);
});

test('blank volumes put the whole performance gap in "blank"', () => {
  const l = levers({ ...base, domestic: null });
  assert.ok(Math.abs(l.blank - 0.55) < 1e-9);
  assert.equal(l.losses, 0);
});

test('blank asset field counts as blank, zero counts as asset gap', () => {
  const a = levers({ ...base, programme: null });
  const b = levers({ ...base, programme: 0 });
  assert.equal(a.items.find((i) => i.key === 'programme').blank, true);
  assert.equal(b.items.find((i) => i.key === 'programme').blank, false);
});

test('the suggested loss cut earns the full 0.55 performance score', () => {
  const l = levers(base);
  const cut = l.lossCut.m3;
  const after = entityCoefficient(toInput({ ...base, produced: base.produced - cut }));
  assert.ok(after.performance.score >= 0.5499, String(after.performance.score));
  const before = entityCoefficient(toInput({ ...base, produced: base.produced - cut + 5000 }));
  assert.ok(before.performance.score < 0.55);
});

test('identity holds on every real SISPEA 2024 entity', { skip: !fs.existsSync('data/entities_2024.json') }, () => {
  const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
  for (const r of rows) {
    const l = levers(r);
    assert.ok(Math.abs(l.blank + l.asset + l.losses - (l.coefficient - 0.2)) < 2e-3, r.id);
  }
});

test('a blank non-domestic volume: entering 0 is a safe lower bound', () => {
  const r = { ...base, nonDomestic: null };
  const l = levers(r);
  assert.ok(l.coefIfZero < l.coefficient);
  for (const v of [0, 1000, 100_000, 400_000]) {
    const c = levers({ ...base, nonDomestic: v }).coefficient;
    assert.ok(c <= l.coefIfZero + 1e-9, `value ${v} gave ${c}`);
  }
});

test('a blank imported volume is not treated as safe', () => {
  const l = levers({ ...base, imported: null });
  assert.equal(l.coefIfZero, l.coefficient);
});
