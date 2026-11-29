// Builds public/data/entities.json (one row per drinking-water management
// entity in metropolitan France) from data/entities_2024.json and data/rates.json.
// Run: node scripts/build-data.mjs
import fs from 'node:fs';
import { levers } from '../src/levers.js';

const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
const rates = JSON.parse(fs.readFileSync('data/rates.json', 'utf8'));
const OVERSEAS = new Set(['Réunion', 'Guyane', 'Martinique', 'Guadeloupe', 'Mayotte']);
const M3_PER_PERSON = 54; // fallback only: ~148 L per person per day, see sources

const INPUT_KEYS = ['produced', 'imported', 'exported', 'domestic', 'nonDomestic', 'fire', 'lengthKm', 'customers', 'inhabitants', 'renewed5y', 'planA', 'planB', 'materialsPct', 'agePct', 'gis246', 'programme'];

function billedVolume(r) {
  if (r.domestic != null && r.nonDomestic != null) return { m3: r.domestic + r.nonDomestic, basis: '2024' };
  const p = r.prev;
  if (p && p.domestic != null && p.nonDomestic != null) return { m3: p.domestic + p.nonDomestic, basis: '2023' };
  if (r.population) return { m3: r.population * M3_PER_PERSON, basis: 'population' };
  return { m3: 0, basis: 'none' };
}

function checks(r) {
  const f = [];
  const ent = (r.produced ?? 0) + (r.imported ?? 0) - (r.exported ?? 0);
  const cnt = (r.domestic ?? 0) + (r.nonDomestic ?? 0) + (r.fire ?? 0);
  if (r.domestic != null && r.produced != null && ent > 0 && cnt > ent) f.push('Counted volume is higher than the volume entering the network');
  if (r.lengthKm === 0) f.push('Network length is 0 km');
  if (r.customers === 0 && r.domestic > 0) f.push('0 customers but domestic volume reported');
  if (r.lengthKm > 0 && cnt / (r.lengthKm * 365) > 25) f.push('Consumption per km above the cap of 25 m³/km/day; check the length');
  if (r.status !== 'Publié non vérifié' && r.status !== 'Confirmé / publié') f.push(`SISPEA status: ${r.status}`);
  return f;
}

const out = [];
for (const r of rows) {
  if (!r.distribution || OVERSEAS.has(r.agency)) continue;
  const l = levers(r);
  const v = billedVolume(r);
  const corse = r.dept === '2A' || r.dept === '2B' || r.dept === '02A' || r.dept === '02B';
  const rate = rates.agencies[corse ? 'Corse' : r.agency] ?? null;
  out.push({
    id: r.id, payer: r.payer, payerId: r.payerId, entity: r.entity, dept: r.dept, agency: r.agency,
    operator: r.operator, operatorName: r.operatorName, contractEnd: r.contractEnd, population: r.population,
    status: r.status, m3: Math.round(v.m3), m3Basis: v.basis,
    coef: l.coefStrict, coefFixed: l.coefFixed, basis: l.basis, blanks: l.blanks.join(' '), blank: l.blank, asset: l.asset, losses: l.losses, via: l.via,
    items: l.items.map((i) => i.key).join(' '), lossCut: l.lossCut ? l.lossCut.m3 : null,
    rate2026: rate?.['2026'] ?? null, rate2027: rate?.['2027'] ?? null,
    flags: checks(r),
    in: INPUT_KEYS.map((k) => r[k] ?? null),
  });
}
fs.mkdirSync('public/data', { recursive: true });
const cols = Object.keys(out[0]);
fs.writeFileSync('public/data/entities.json', JSON.stringify({ inputKeys: INPUT_KEYS, rates, cols, rows: out.map((o) => cols.map((c) => o[c])) }));
console.log(out.length, 'rows,', (fs.statSync('public/data/entities.json').size / 1e6).toFixed(1), 'MB');
