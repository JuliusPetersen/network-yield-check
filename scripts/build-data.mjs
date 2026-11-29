// Builds public/data/entities.json (one row per drinking-water management
// entity in metropolitan France) from data/entities_2024.json and data/rates.json.
// Run: node scripts/build-data.mjs
import fs from 'node:fs';
import { levers, fixedData } from '../src/levers.js';

const rows = JSON.parse(fs.readFileSync('data/entities_2024.json', 'utf8'));
const rates = JSON.parse(fs.readFileSync('data/rates.json', 'utf8'));
const OVERSEAS = new Set(['Réunion', 'Guyane', 'Martinique', 'Guadeloupe', 'Mayotte']);
const M3_PER_PERSON = 54; // fallback only: ~148 L per person per day, see sources

const INPUT_KEYS = ['produced', 'imported', 'exported', 'domestic', 'nonDomestic', 'fire', 'lengthKm', 'customers', 'inhabitants', 'renewed5y', 'planA', 'planB', 'materialsPct', 'agePct', 'gis246', 'programme'];

const plausible = (m3, pop) => !(pop > 1000 && m3 / pop > 200);
function billedVolume(r) {
  // A blank non-domestic volume counts as 0 here: the domestic volume alone is still the best figure.
  if (r.domestic != null && plausible(r.domestic + (r.nonDomestic ?? 0), r.population)) return { m3: r.domestic + (r.nonDomestic ?? 0), basis: '2024' };
  const p = r.prev;
  if (p && p.domestic != null && p.nonDomestic != null && plausible(p.domestic + p.nonDomestic, r.population)) return { m3: p.domestic + p.nonDomestic, basis: '2023' };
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
  const vol = (r.domestic ?? 0) + (r.nonDomestic ?? 0);
  if (!plausible(vol, r.population)) f.push(`Counted volume of ${Math.round(vol / r.population)} m³ per inhabitant is implausible; the page uses population × 54 m³ instead`);
  if (r.status !== 'Publié non vérifié' && r.status !== 'Confirmé / publié') f.push(`SISPEA status: ${r.status}`);
  return f;
}

const metro = rows.filter((r) => r.distribution && !OVERSEAS.has(r.agency));
// Central estimate for services with no usable data: the volume-weighted
// coefficient of services whose data is complete.
let wsum = 0, csum = 0;
for (const r of metro) { const l = levers(r); if (l.basis !== 'complete') continue; const v = billedVolume(r).m3; wsum += v; csum += v * l.coefFixed; }
const TYPICAL = Math.round((csum / wsum) * 1e4) / 1e4;

const out = [];
for (const r of metro) {
  const l = levers(r);
  const fixedOrTypical = l.coefFixed ?? TYPICAL;
  if (l.coefFixed == null) { l.blank = Math.round((1 - TYPICAL) * 1e4) / 1e4; l.nodata = Math.round((TYPICAL - 0.2) * 1e4) / 1e4; }
  const gap = (c) => Math.max(0, Math.round((c - fixedOrTypical) * 1e4) / 1e4);
  const blankDecree = gap(l.coefDecree), blankZero = gap(l.coefZero);
  const v = billedVolume(r);
  const corse = r.dept === '2A' || r.dept === '2B' || r.dept === '02A' || r.dept === '02B';
  const rate = rates.agencies[corse ? 'Corse' : r.agency] ?? null;
  out.push({
    id: r.id, payer: r.payer, payerId: r.payerId, entity: r.entity, dept: r.dept, agency: r.agency,
    operator: r.operator, operatorName: r.operatorName, contractEnd: r.mode === 'Délégation' ? r.contractEnd : null, population: r.population,
    status: r.status, m3: Math.round(v.m3), m3Basis: v.basis,
    coef: l.coefStrict, coefDecree: l.coefDecree, coefZero: l.coefZero, coefFixed: l.coefFixed, blankDecree, blankZero, basis: l.basis, blanks: l.blanks.join(' '), blank: l.blank, nodata: l.nodata, asset: l.asset, losses: l.losses, via: l.via,
    items: l.items.map((i) => i.key).join(' '), lossCut: l.lossCut ? l.lossCut.m3 : null,
    rate2026: rate?.['2026'] ?? null, rate2027: rate?.['2027'] ?? null,
    flags: checks(r),
    in: (() => { const f = fixedData(r).row; return f ? INPUT_KEYS.map((k) => f[k] ?? null) : null; })(),
  });
}
fs.mkdirSync('public/data', { recursive: true });
fs.mkdirSync('public/js', { recursive: true });
for (const f of ['coefficient.js', 'levers.js']) fs.copyFileSync(`src/${f}`, `public/js/${f}`);
const cols = Object.keys(out[0]);
fs.writeFileSync('public/data/entities.json', JSON.stringify({ inputKeys: INPUT_KEYS, rates, typical: TYPICAL, cols, rows: out.map((o) => cols.map((c) => o[c])) }));
console.log('typical coefficient', TYPICAL, out.length, 'rows,', (fs.statSync('public/data/entities.json').size / 1e6).toFixed(1), 'MB');
