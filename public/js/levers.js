// What an entity will pay if nothing changes, and what each fix is worth.
//
// Three readings of a blank field, and the page shows all three:
//  - Blank as 0: a blank fire, export, non-domestic or renewal field counts as 0,
//    other blanks zero the part they feed. -> coefZero, the lower bound.
//  - Decree, literally (art. D. 213-48-26): "lorsque les informations nécessaires
//    au calcul d'un indicateur ne sont pas renseignées, la valeur par défaut de
//    cet indicateur est alors appliquée". Any blank volume or length zeroes the
//    performance part, a blank customer or inhabitant count zeroes the ILVNC
//    route, an asset blank zeroes its item. -> coefDecree.
//  - OFB and agency guidance (Rapport national SISPEA 2024, p. 13; RMC webinar,
//    11 Sep 2025): without the data by 31 March 2027 the fee is not modulated
//    and the maximum coefficient applies. -> coefStrict = 1, the upper bound.
//
// Three levers, adding up to (coefficient if nothing changes) − 0.2
// (plus 'nodata' when a blank has no 2023 value to estimate from):
//   blank  – entering the blank fields (worth: strict coefficient − fixed coefficient)
//   asset  – the asset-management items not met once data is complete
//   losses – the performance score missing because the network loses water
import { entityCoefficient } from './coefficient.js';

// The 16 SISPEA fields the agencies list as needed for the 2026 coefficient.
export const REQUIRED = ['produced', 'imported', 'exported', 'domestic', 'nonDomestic', 'fire', 'inhabitants', 'customers', 'lengthKm', 'planA', 'planB', 'materialsPct', 'agePct', 'gis246', 'programme', 'renewed5y'];
export const FIELD_CODES = {
  produced: 'VP.059', imported: 'VP.060', exported: 'VP.061', domestic: 'VP.063', nonDomestic: 'VP.201', fire: 'DC.344',
  inhabitants: 'D101.0', customers: 'VP.056', lengthKm: 'VP.077', planA: 'VP.236', planB: 'VP.237', materialsPct: 'VP.239',
  agePct: 'VP.241', gis246: 'VP.246', programme: 'VP.248', renewed5y: 'VP.140',
};
// Fields where any true value is at least as good as 0: more counted, exported
// or fire water never lowers the score (for any network with under 500 m³
// entering per km per day, i.e. all of them), and renewal only adds. So
// entering 0 gives a coefficient the entity is sure to reach or beat.
export const SAFE_ZERO = ['exported', 'nonDomestic', 'fire', 'renewed5y'];

export const ITEMS = [
  { key: 'plan', label: 'Up-to-date network plan' },
  { key: 'materials', label: 'Materials and diameters known' },
  { key: 'age', label: 'Laying dates known' },
  { key: 'gis', label: 'Leak records in a GIS' },
  { key: 'programme', label: 'Multi-year leak and renewal programme' },
];

export function toInput(r) {
  const renewalRate = r.renewed5y != null && r.lengthKm > 0 ? (100 * r.renewed5y) / 5 / r.lengthKm : null;
  return {
    produced: r.produced, imported: r.imported, exported: r.exported,
    domestic: r.domestic, nonDomestic: r.nonDomestic, fire: r.fire,
    lengthKm: r.lengthKm, customers: r.customers, inhabitants: r.inhabitants,
    plan: r.planA === 1 && r.planB === 1, materialsPct: r.materialsPct, agePct: r.agePct,
    leakGis: r.gis246 === 1, programme: r.programme === 1, renewalRate,
  };
}

// Data as it would be once the blanks are entered.
// basis: 'complete' (nothing blank), 'safe' (only SAFE_ZERO fields blank, set to 0:
// a sure result), 'last-year' (other blanks taken from the entity's 2023 entry:
// an estimate), 'unknown' (blanks with no 2023 value either).
export function fixedData(r) {
  const blanks = REQUIRED.filter((f) => r[f] == null);
  if (blanks.length === 0) return { row: r, basis: 'complete', blanks };
  const row = { ...r };
  let basis = 'safe';
  for (const f of blanks) {
    if (SAFE_ZERO.includes(f)) row[f] = 0;
    else if (r.prev && r.prev[f] != null) { row[f] = r.prev[f]; basis = 'last-year'; }
    else return { row: null, basis: 'unknown', blanks };
  }
  return { row, basis, blanks };
}

export function levers(r) {
  const { row, basis, blanks } = fixedData(r);
  const out = { blanks, basis, coefStrict: 1, coefZero: zeroCoefficient(r), coefDecree: decreeCoefficient(r), coefFixed: null, blank: 0, nodata: 0, asset: 0, losses: 0, items: [], lossCut: null, via: null };
  if (!row) { out.nodata = 0.8; return out; } // no 2024 or 2023 value to estimate from

  const c = entityCoefficient(toInput(row));
  out.coefFixed = c.coefficient;
  out.coefStrict = blanks.length ? 1 : c.coefficient;
  out.blank = round(out.coefStrict - c.coefficient);
  out.via = c.performance.via ?? null;
  out.losses = round(0.55 - c.performance.score);
  c.asset.parts.forEach((value, i) => {
    const gap = 0.05 * (1 - value);
    if (gap > 1e-9) { out.asset += gap; out.items.push({ key: ITEMS[i].key, label: ITEMS[i].label, value, gap: round(gap) }); }
  });
  out.asset = round(out.asset);
  if (c.entering > 0 && row.lengthKm > 0 && out.losses > 1e-9) out.lossCut = lossCutToFullScore(row, c);
  return out;
}

// Blank-as-0 reading: blanks in SAFE_ZERO fields count as 0 (no fire, no export...),
// other blanks leave their indicator at its default of 0 abatement.
export function zeroCoefficient(r) {
  const row = { ...r };
  for (const f of SAFE_ZERO) if (row[f] == null) row[f] = 0;
  return entityCoefficient(toInput(row)).coefficient;
}

// Literal decree reading. entityCoefficient already zeroes the performance part
// for blank produced, imported, exported, domestic, non-domestic or length, the
// ILVNC route for blank customers, and each asset item for its own blank. The
// fire volume is the one input it would read as 0, so a blank fire volume
// zeroes the performance part here as well. A blank renewal length counts as 0.
export function decreeCoefficient(r) {
  const c = entityCoefficient(toInput(r));
  if (r.fire == null && c.performance.score > 0) return Math.round((c.coefficient + c.performance.score) * 1e4) / 1e4;
  return c.coefficient;
}

// Smallest cut in yearly non-counted volume (m³) that earns the full 0.55,
// by either route of D. 213-48-12-3, keeping counted volume fixed.
export function lossCutToFullScore(r, c) {
  const counted = c.counted, entering = c.entering, L = r.lengthKm;
  const nonCounted = entering - counted;
  const ilc = Math.min(25, counted / (L * 365));
  // Yield route: 2.75 % × (100·counted/entering − ILC/5 − 65) ≥ 0.55  ⇔  weighted yield ≥ 85.
  const cutYield = Math.max(0, entering - (100 * counted) / (85 + ilc / 5));
  // ILVNC route: 0.55 − 5·(ILVNC/D − 0.04) ≥ 0.55  ⇔  non-counted ≤ 0.04·customers·365.
  let cutIlvnc = Infinity;
  if (r.customers > 0) {
    const cust = (r.inhabitants ?? 0) > 5 * r.customers ? r.inhabitants / 5 : r.customers;
    cutIlvnc = Math.max(0, nonCounted - 0.04 * cust * 365);
  }
  const cut = Math.min(cutYield, cutIlvnc);
  return { m3: Math.round(cut), shareOfLosses: nonCounted > 0 ? round(cut / nonCounted, 3) : 0 };
}

function round(x, d = 4) { return Math.round(x * 10 ** d) / 10 ** d; }
