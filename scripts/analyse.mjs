// Compute the 2026 coefficient for every entity from SISPEA 2024 data,
// then the same with blank 2024 fields filled from the entity's own 2023 entry.
import fs from 'node:fs';
import { entityCoefficient } from '../src/coefficient.js';

const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
const FIELDS = ['inhabitants','customers','produced','imported','exported','domestic','nonDomestic','fire','lengthKm','renewed5y','planA','planB','materialsPct','agePct','gis246','programme'];

export function toInput(r, gis = 'gis246') {
  const renewalRate = r.renewed5y != null && r.lengthKm > 0 ? (100 * r.renewed5y) / 5 / r.lengthKm : null;
  return {
    produced: r.produced, imported: r.imported, exported: r.exported,
    domestic: r.domestic, nonDomestic: r.nonDomestic, fire: r.fire,
    lengthKm: r.lengthKm, customers: r.customers, inhabitants: r.inhabitants,
    plan: r.planA === 1 && r.planB === 1, materialsPct: r.materialsPct, agePct: r.agePct,
    leakGis: r[gis] === 1, programme: r.programme === 1, renewalRate,
  };
}
export function fillFromPrev(r) {
  if (!r.prev) return { row: r, filled: [] };
  const out = { ...r }, filled = [];
  for (const f of FIELDS) if (r[f] == null && r.prev[f] != null) { out[f] = r.prev[f]; filled.push(f); }
  return { row: out, filled };
}

const res = rows.filter((r) => r.distribution && !['Réunion','Guyane','Martinique','Guadeloupe','Mayotte'].includes(r.agency)).map((r) => {
  const a = entityCoefficient(toInput(r));
  const { row, filled } = fillFromPrev(r);
  const b = entityCoefficient(toInput(row));
  const missing = FIELDS.filter((f) => r[f] == null);
  return { r, a, b, filled, missing };
});
const n = res.length;
const pct = (x) => (100 * x / n).toFixed(1) + '%';
console.log('entities (metropolitan, distribution):', n);
console.log('status:', Object.entries(res.reduce((m, x) => (m[x.r.status] = (m[x.r.status] || 0) + 1, m), {})));
console.log('all 16 fields missing:', pct(res.filter((x) => x.missing.length === FIELDS.length).length));
console.log('some fields missing:', pct(res.filter((x) => x.missing.length > 0 && x.missing.length < FIELDS.length).length));
console.log('coefficient = 1:', pct(res.filter((x) => x.a.coefficient >= 0.9999).length));
console.log('improves when filled from 2023:', pct(res.filter((x) => x.b.coefficient < x.a.coefficient - 1e-9).length));
const vol = (x) => (x.r.domestic ?? x.r.prev?.domestic ?? 0) + (x.r.nonDomestic ?? x.r.prev?.nonDomestic ?? 0);
const totVol = res.reduce((s, x) => s + vol(x), 0);
const wA = res.reduce((s, x) => s + vol(x) * x.a.coefficient, 0) / totVol;
const wB = res.reduce((s, x) => s + vol(x) * x.b.coefficient, 0) / totVol;
console.log('volume-weighted coefficient as reported', wA.toFixed(3), 'filled', wB.toFixed(3), 'billed proxy m3', (totVol/1e9).toFixed(2),'bn');
const hist = {}; for (const x of res) { const k = (Math.floor(x.a.coefficient * 10) / 10).toFixed(1); hist[k] = (hist[k] || 0) + 1; } console.log('hist', hist);
// flags
const over100 = res.filter((x) => x.a.counted != null && x.a.entering > 0 && x.a.counted > x.a.entering);
console.log('counted > entering (yield > 100%):', over100.length);
console.log('by operator:');
const g = {};
for (const x of res) { const k = x.r.operator; g[k] ??= { n: 0, vol: 0, a: 0, b: 0, one: 0 }; const v = vol(x); g[k].n++; g[k].vol += v; g[k].a += v * x.a.coefficient; g[k].b += v * x.b.coefficient; if (x.a.coefficient >= 0.9999) g[k].one++; }
for (const [k, s] of Object.entries(g).sort((p, q) => q[1].vol - p[1].vol)) console.log(k.padEnd(16), s.n, (s.vol/1e6).toFixed(0)+'Mm3', 'A', (s.a/s.vol).toFixed(3), 'B', (s.b/s.vol).toFixed(3), 'coef=1:', s.one);
