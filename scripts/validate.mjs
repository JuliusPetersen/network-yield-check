// Back-test: coefficients that councils published in their 2026 fee
// deliberations against the coefficient this model computes from SISPEA 2024.
import fs from 'node:fs';
import { levers, fixedData, toInput } from '../src/levers.js';
import { entityCoefficient, globalCoefficient } from '../src/coefficient.js';

const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8')).filter((r) => r.distribution);
const CASES = JSON.parse(fs.readFileSync('data/validation_cases.json', 'utf8'));

export function payerCoefficients(match) {
  const ents = rows.filter((r) => match.test(r.payer));
  const fixed = [], strict = [], complete = [];
  for (const r of ents) {
    const f = fixedData(r);
    if (!f.row) { strict.push({ entering: (r.prev?.produced ?? 0) + (r.prev?.imported ?? 0) - (r.prev?.exported ?? 0), coefficient: 1 }); continue; }
    const c = entityCoefficient(toInput(f.row));
    fixed.push({ entering: c.entering, coefficient: c.coefficient });
    strict.push({ entering: c.entering, coefficient: f.blanks.length ? 1 : c.coefficient });
    if (!f.blanks.length) complete.push({ entering: c.entering, coefficient: c.coefficient });
  }
  return { entities: ents.length, withBlanks: ents.length - complete.length, fixed: globalCoefficient(fixed), strict: globalCoefficient(strict), completeOnly: globalCoefficient(complete) };
}

const out = [];
for (const k of CASES) {
  const p = payerCoefficients(new RegExp(k.match, 'i'));
  out.push({ ...k, ...p, diffFixed: p.fixed == null ? null : +(p.fixed - k.published).toFixed(3) });
}
console.table(out.map(({ name, published, entities, withBlanks, fixed, completeOnly, strict, diffFixed }) => ({ name, published, entities, withBlanks, fixed, completeOnly, strict, diffFixed })));
fs.writeFileSync('public/data/validation.json', JSON.stringify(out, null, 1));
