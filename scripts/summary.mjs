// National and per-operator totals used in the page text. Writes public/data/summary.json.
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('public/data/entities.json', 'utf8'));
const rows = d.rows.map((r) => Object.fromEntries(d.cols.map((c, i) => [c, r[i]])));
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
function block(a, rateKey = 'rate2026') {
  const w = a.filter((x) => x[rateKey] != null);
  const eur = (k) => sum(w, (x) => x.m3 * x[rateKey] * x[k]);
  return {
    entities: a.length, withRate: w.length, m3: sum(a, (x) => x.m3), population: sum(a, (x) => x.population || 0),
    coefWeighted: sum(a, (x) => x.m3 * x.coef) / sum(a, (x) => x.m3),
    fee: eur('coef'), floor: sum(w, (x) => x.m3 * x[rateKey] * 0.2), blank: eur('blank'), asset: eur('asset'), losses: eur('losses'),
    atMax: a.filter((x) => x.coef >= 0.9999).length, atFloor: a.filter((x) => x.coef <= 0.2001).length,
  };
}
const by = (k) => Object.fromEntries([...new Set(rows.map((x) => x[k]))].map((v) => [v, block(rows.filter((x) => x[k] === v))]));
const s = { national: block(rows), byOperator: by('operator'), byAgency: by('agency') };
// asset items
const itemCount = {};
for (const x of rows) for (const t of (x.items || '').split(' ').filter(Boolean)) { const k = t.replace('?', '') + (t.endsWith('?') ? ' blank' : ' not met'); itemCount[k] = (itemCount[k] || 0) + 1; }
s.items = itemCount;
s.flags = rows.filter((x) => x.flags.length).length;
fs.writeFileSync('public/data/summary.json', JSON.stringify(s, null, 1));
const f = (n) => Math.round(n).toLocaleString('en-GB');
const n = s.national;
console.log('national', n.entities, 'entities', f(n.m3), 'm3; fee', f(n.fee), 'floor', f(n.floor), 'blank', f(n.blank), 'asset', f(n.asset), 'losses', f(n.losses), 'coefW', n.coefWeighted.toFixed(3), 'atMax', n.atMax, 'atFloor', n.atFloor);
for (const [k, b] of Object.entries(s.byOperator).sort((a, b) => b[1].m3 - a[1].m3)) console.log(k.padEnd(16), b.entities, 'coefW', b.coefWeighted.toFixed(3), 'blank', f(b.blank), 'asset', f(b.asset), 'losses', f(b.losses), 'withRate', b.withRate);
console.log(itemCount, 'flagged', s.flags);
