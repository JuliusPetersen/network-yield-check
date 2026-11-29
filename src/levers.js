// Splits an entity's coefficient above the 0.2 floor into three levers a
// contract manager can act on:
//   blank   – a field the decree needs is empty in SISPEA, so its abatement is lost
//   asset   – the field is filled but the asset-management item is not met
//   losses  – volumes are filled and the network loses too much water
// Blank is an upper bound: once entered, the true value may be worse.
import { entityCoefficient, knownShareStep } from './coefficient.js';

export const ITEMS = [
  { key: 'plan', label: 'Up-to-date network plan', fields: ['planA', 'planB'] },
  { key: 'materials', label: 'Materials and diameters known', fields: ['materialsPct'] },
  { key: 'age', label: 'Laying dates known', fields: ['agePct'] },
  { key: 'gis', label: 'Leak records in a GIS', fields: ['gis246'] },
  { key: 'programme', label: 'Multi-year leak and renewal programme', fields: ['programme'] },
];
const VOLUME_FIELDS = ['produced', 'imported', 'exported', 'domestic', 'nonDomestic', 'lengthKm'];
export const SAFE_ZERO = ['exported', 'nonDomestic', 'fire'];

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

const isBlank = (r, fields) => fields.some((f) => r[f] == null);

export function levers(r) {
  const c = entityCoefficient(toInput(r));
  const out = { coefficient: c.coefficient, blank: 0, asset: 0, losses: 0, items: [], lossCut: null, via: c.performance.via ?? null };

  const perfGap = 0.55 - c.performance.score;
  const volumesBlank = isBlank(r, VOLUME_FIELDS) || !(r.lengthKm > 0);
  if (volumesBlank) out.blank += perfGap;
  else out.losses += perfGap;

  c.asset.parts.forEach((value, i) => {
    const item = ITEMS[i];
    const gap = 0.05 * (1 - value);
    const blank = isBlank(r, item.fields);
    if (gap > 1e-9) {
      if (blank) out.blank += gap; else out.asset += gap;
      out.items.push({ key: item.key, label: item.label, value, gap: round(gap), blank });
    }
  });

  if (!volumesBlank && perfGap > 1e-9 && c.entering > 0) out.lossCut = lossCutToFullScore(r, c);

  // Blank fields where any true value can only help: more counted or exported
  // water never lowers the score (for any network with under 500 m³ entering
  // per km per day, i.e. all of them). Entering 0 is therefore a safe lower bound.
  out.blankFields = [...VOLUME_FIELDS, 'customers', 'planA', 'planB', 'materialsPct', 'agePct', 'gis246', 'programme'].filter((f) => r[f] == null);
  const safe = { ...r };
  for (const f of SAFE_ZERO) if (safe[f] == null) safe[f] = 0;
  out.coefIfZero = entityCoefficient(toInput(safe)).coefficient;
  out.blank = round(out.blank); out.asset = round(out.asset); out.losses = round(out.losses);
  return out;
}

// Smallest cut in yearly non-counted volume (m³) that earns the full 0.55,
// by either route of D. 213-48-12-3, keeping counted volume fixed.
export function lossCutToFullScore(r, c) {
  const counted = c.counted, entering = c.entering, L = r.lengthKm;
  const nonCounted = entering - counted;
  const ilc = Math.min(25, counted / (L * 365));
  // Yield route: 2.75 % × (100·counted/entering − ILC/5 − 65) ≥ 0.55  ⇔  weighted yield ≥ 85.
  const enteringForYield = (100 * counted) / (85 + ilc / 5);
  const cutYield = Math.max(0, entering - enteringForYield);
  // ILVNC route: 0.55 − 5·(ILVNC/D − 0.04) ≥ 0.55  ⇔  ILVNC ≤ 0.04·D.
  let cutIlvnc = Infinity;
  if (r.customers > 0) {
    const cust = (r.inhabitants ?? 0) > 5 * r.customers ? r.inhabitants / 5 : r.customers;
    const allowed = 0.04 * (cust / L) * L * 365;
    cutIlvnc = Math.max(0, nonCounted - allowed);
  }
  const cut = Math.min(cutYield, cutIlvnc);
  return { m3: Math.round(cut), shareOfLosses: nonCounted > 0 ? round(cut / nonCounted, 3) : 0 };
}

function round(x, d = 4) { return Math.round(x * 10 ** d) / 10 ** d; }
export { knownShareStep };
