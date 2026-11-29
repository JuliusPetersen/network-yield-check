// Worked examples from the water agencies' joint fact sheet (Oct 2024),
// "Décryptage redevance pour performance des réseaux d'eau potable".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entityCoefficient, globalCoefficient, fee, knownShareStep, ilvncScore, yieldScore } from '../src/coefficient.js';

const near = (a, b, tol = 0.006) => assert.ok(Math.abs(a - b) <= tol, `${a} not within ${tol} of ${b}`);

// Example 1: 150,000 inhabitants. Entering 10,000,000 m³ "mis en distribution"
// read as produced; 30,000 exported; 9,000,000 counted; 100,000 customers; 1,000 km.
const ex1 = {
  produced: 10_000_000, imported: 0, exported: 30_000, domestic: 9_000_000, nonDomestic: 0,
  lengthKm: 1000, customers: 100_000, inhabitants: 150_000,
  plan: true, materialsPct: 80, agePct: 70, leakGis: true, programme: true, renewalRate: 0.5,
};
// Example 2: 30,000 inhabitants, 500 km, 20,000 customers.
const ex2 = {
  produced: 2_500_000, imported: 0, exported: 10_000, domestic: 2_000_000, nonDomestic: 0,
  lengthKm: 500, customers: 20_000, inhabitants: 30_000,
  plan: false, materialsPct: 50, agePct: 10, leakGis: false, programme: false, renewalRate: 0,
};

test('example 1: performance capped at 0.55, asset 0.20, coefficient 0.25', () => {
  const r = entityCoefficient(ex1);
  assert.equal(r.performance.score, 0.55);
  near(r.performance.ilvnc.score, 0.55); // raw 0.617, capped
  assert.equal(r.asset.score, 0.2);
  near(r.coefficient, 0.25);
});

test('example 2: ILVNC 0.41 beats yield 0.36, coefficient 0.58', () => {
  const r = entityCoefficient(ex2);
  near(r.performance.ilvnc.score, 0.41);
  near(r.performance.yield.score, 0.36);
  assert.equal(r.performance.via, 'ilvnc');
  near(r.asset.score, 0.01);
  near(r.coefficient, 0.58);
});

test('example 3: two entities weighted by entering volume give 0.316', () => {
  const g = globalCoefficient([
    { entering: 10_000_000, coefficient: 0.25 },
    { entering: 2_500_000, coefficient: 0.58 },
  ]);
  near(g, 0.316, 0.0005);
  near(fee({ billedM3: 11_000_000, rate: 0.1, coefficient: g }), 347_600, 1);
});

test('fee examples: 225,000 and 116,000 euros', () => {
  assert.equal(Math.round(fee({ billedM3: 9_000_000, rate: 0.1, coefficient: 0.25 })), 225_000);
  assert.equal(Math.round(fee({ billedM3: 2_000_000, rate: 0.1, coefficient: 0.58 })), 116_000);
});

test('Artois-Picardie webinar: yield score of example 1 is 0.56 before the cap', () => {
  const y = yieldScore({ entering: 9_970_000, counted: 9_000_000, lengthKm: 1000 });
  near(y.weightedYield, 90.27 - 24.66 / 5, 0.01);
});

test('steps of D. 213-48-12-6 at the boundaries', () => {
  assert.deepEqual([100, 95, 94.9, 90, 80, 70, 50, 49.9, 0].map(knownShareStep), [1, 1, 0.8, 0.8, 0.6, 0.4, 0.2, 0, 0]);
});

test('density uses inhabitants / 5 when there are more than 5 inhabitants per customer', () => {
  const i = ilvncScore({ entering: 1000, counted: 900, lengthKm: 1, customers: 10, inhabitants: 100 });
  assert.equal(i.density, 20);
});

test('ILC is capped at 25', () => {
  const y = yieldScore({ entering: 50_000_000, counted: 45_000_000, lengthKm: 100 });
  assert.equal(y.ilc, 25);
});

test('programme only counts without a performance score if renewal >= 1.2 %', () => {
  const bad = { ...ex2, produced: 5_000_000, programme: true, renewalRate: 1.0 };
  assert.equal(entityCoefficient(bad).asset.parts[4], 0);
  assert.equal(entityCoefficient({ ...bad, renewalRate: 1.2 }).asset.parts[4], 1);
});

test('missing data gives no abatement for that part and never crashes', () => {
  const r = entityCoefficient({ produced: null, lengthKm: 0, plan: true });
  assert.equal(r.performance.score, 0);
  assert.equal(r.coefficient, 0.95);
  const empty = entityCoefficient({});
  assert.equal(empty.coefficient, 1);
});

test('coefficient always between 0.2 and 1', () => {
  for (let k = 0; k < 500; k++) {
    const r = entityCoefficient({
      produced: Math.random() * 1e6, imported: Math.random() * 1e5, exported: Math.random() * 1e5,
      domestic: Math.random() * 1e6, nonDomestic: Math.random() * 1e5, lengthKm: Math.random() * 300,
      customers: Math.random() * 1e4, inhabitants: Math.random() * 3e4,
      plan: Math.random() > 0.5, materialsPct: Math.random() * 100, agePct: Math.random() * 100,
      leakGis: Math.random() > 0.5, programme: Math.random() > 0.5, renewalRate: Math.random() * 3,
    });
    assert.ok(r.coefficient >= 0.2 - 1e-9 && r.coefficient <= 1 + 1e-9, String(r.coefficient));
  }
});
