// How results change if the leak GIS item (C4) is read from VP.247 instead of VP.246.
import fs from 'node:fs';
import { levers } from '../src/levers.js';
const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8')).filter((r) => r.distribution);
const ent = JSON.parse(fs.readFileSync('public/data/entities.json', 'utf8'));
const byId = new Map(ent.rows.map((row) => [row[ent.cols.indexOf('id')], Object.fromEntries(ent.cols.map((c, i) => [c, row[i]]))]));
let changed = 0, eurDiff = 0, up = 0, down = 0;
for (const r of rows) {
  const e = byId.get(r.id); if (!e || e.rate2026 == null) continue;
  const a = levers(r), b = levers({ ...r, gis246: r.gis247 });
  if (a.coefFixed == null || b.coefFixed == null) continue;
  const d = b.coefFixed - a.coefFixed;
  if (Math.abs(d) > 1e-9) { changed++; eurDiff += d * e.m3 * e.rate2026; d > 0 ? up++ : down++; }
}
const out = { changed, up, down, eurDiff2026: Math.round(eurDiff) };
console.log(out);
fs.writeFileSync('public/data/gis_sensitivity.json', JSON.stringify(out));
