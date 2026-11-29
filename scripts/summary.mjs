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
    fee: eur('coef'), floor: sum(w, (x) => x.m3 * x[rateKey] * 0.2), blank: eur('blank'), blankDecree: eur('blankDecree'), blankZero: eur('blankZero'), nodata: eur('nodata'), asset: eur('asset'), losses: eur('losses'),
    atMax: a.filter((x) => x.coef >= 0.9999).length, atFloor: a.filter((x) => x.coef <= 0.2001).length,
  };
}
const by = (k) => Object.fromEntries([...new Set(rows.map((x) => x[k]))].map((v) => [v, block(rows.filter((x) => x[k] === v))]));
const s = { national: block(rows), byOperator: by('operator'), byAgency: by('agency') };
const count = (key) => { const m = {}; for (const x of rows) for (const t of (x[key] || '').split(' ').filter(Boolean)) m[t] = (m[t] || 0) + 1; return m; };
s.items = count('items'); s.blankFields = count('blanks');
s.basis = rows.reduce((m, x) => (m[x.basis] = (m[x.basis] || 0) + 1, m), {});
s.blankOnly = { ...block(rows.filter((x) => x.blanks)), y2027: block(rows.filter((x) => x.blanks), 'rate2027') };
s.national2027 = block(rows, 'rate2027');
const itemCount = s.items;
s.flags = rows.filter((x) => x.flags.length).length;
const withBlank = rows.filter((x) => x.blanks);
const submitted = (x) => x.status === 'Publié non vérifié' || x.status === 'Confirmé / publié' || x.status === 'En attente de vérification';
s.blankByStatus = withBlank.reduce((m, x) => (m[x.status] = (m[x.status] || 0) + 1, m), {});
s.blankSubmitted = block(withBlank.filter(submitted));
s.blankFireOnly = withBlank.filter((x) => x.blanks === 'fire').length;
s.m3Basis = rows.reduce((m, x) => (m[x.m3Basis] = (m[x.m3Basis] || 0) + 1, m), {});
s.typical = d.typical;
fs.writeFileSync('public/data/summary.json', JSON.stringify(s, null, 1));
const f = (n) => Math.round(n).toLocaleString('en-GB');
const n = s.national;
console.log('national', n.entities, 'entities', f(n.m3), 'm3; fee', f(n.fee), 'floor', f(n.floor), 'blank', f(n.blank), 'asset', f(n.asset), 'losses', f(n.losses), 'coefW', n.coefWeighted.toFixed(3), 'atMax', n.atMax, 'atFloor', n.atFloor);
for (const [k, b] of Object.entries(s.byOperator).sort((a, b) => b[1].m3 - a[1].m3)) console.log(k.padEnd(16), b.entities, 'coefW', b.coefWeighted.toFixed(3), 'blank', f(b.blank), 'asset', f(b.asset), 'losses', f(b.losses), 'withRate', b.withRate);
console.log(itemCount, s.blankFields, s.basis, 'flagged', s.flags);
const b=s.blankOnly; console.log('entities with a blank', b.entities, 'pop', f(b.population), 'm3', f(b.m3), 'blank eur 2026', f(b.blank), '2027', f(b.y2027.blank)); console.log('decree-reading blank eur', f(n.blankDecree), 'status', JSON.stringify(s.blankByStatus), 'submitted with blanks', s.blankSubmitted.entities, 'pop', f(s.blankSubmitted.population), 'eur', f(s.blankSubmitted.blank), 'decree', f(s.blankSubmitted.blankDecree), 'zero', f(s.blankSubmitted.blankZero), 'fire only', s.blankFireOnly, 'm3Basis', JSON.stringify(s.m3Basis));
console.log('national 2027 fee', f(s.national2027.fee), 'blank', f(s.national2027.blank));
