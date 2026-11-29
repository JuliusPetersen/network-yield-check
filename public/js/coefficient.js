// Modulation coefficient of the French "redevance pour la performance des
// réseaux d'eau potable", as set by décret n° 2024-787 (Code de
// l'environnement, art. D. 213-48-12-2 to D. 213-48-12-6).
// One function per article, so each line can be checked against the text.

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;

// D. 213-48-12-2: volume entering the network.
export function enteringVolume({ produced, imported, exported }) {
  return produced + imported - exported;
}

// D. 213-48-12-4 II 1°: counted volume (domestic + non-domestic + fires > 24 h).
export function countedVolume({ domestic, nonDomestic, fire = 0 }) {
  return domestic + nonDomestic + fire;
}

// D. 213-48-12-4: score from the weighted primary yield.
export function yieldScore({ entering, counted, lengthKm }) {
  const ilc = Math.min(25, counted / (lengthKm * 365));
  const weightedYield = (100 * counted) / entering - ilc / 5;
  const raw = 0.0275 * (weightedYield - 65);
  return { ilc, weightedYield, score: clamp(raw, 0, 0.55) };
}

// D. 213-48-12-5: score from non-counted volume per km and per customer density.
export function ilvncScore({ entering, counted, lengthKm, customers, inhabitants }) {
  const ilvnc = (entering - counted) / (lengthKm * 365);
  const retainedCustomers =
    inhabitants > 5 * customers ? inhabitants / 5 : customers;
  const density = retainedCustomers / lengthKm;
  const raw = 0.55 - 5 * (ilvnc / density - 0.04);
  return { ilvnc, density, score: clamp(raw, 0, 0.55) };
}

// D. 213-48-12-6 2° and 3°: stepped value for a share of known network length.
export function knownShareStep(percent) {
  if (percent >= 95) return 1;
  if (percent >= 90) return 0.8;
  if (percent >= 80) return 0.6;
  if (percent >= 70) return 0.4;
  if (percent >= 50) return 0.2;
  return 0;
}

// D. 213-48-12-6: asset-management score, 0.05 × (C1 + ... + C5).
// renewalRate is the mean yearly share of length renewed over 5 years, in %.
export function assetScore({ plan, materialsPct, agePct, leakGis, programme, renewalRate }, performanceScore) {
  const c1 = plan ? 1 : 0;
  const c2 = knownShareStep(materialsPct);
  const c3 = knownShareStep(agePct);
  const c4 = leakGis ? 1 : 0;
  const c5 = programme && (performanceScore > 0 || renewalRate >= 1.2) ? 1 : 0;
  return { parts: [c1, c2, c3, c4, c5], score: round(0.05 * (c1 + c2 + c3 + c4 + c5)) };
}

// Coefficient of one management entity: 1 − (A + B), between 0.2 and 1.
// Missing inputs are passed as null; they count as zero, which is how the
// agencies describe it ("à défaut, saisir 0").
export function entityCoefficient(input) {
  const v = (x) => (x == null || Number.isNaN(x) ? null : x);
  const produced = v(input.produced), imported = v(input.imported), exported = v(input.exported);
  const domestic = v(input.domestic), nonDomestic = v(input.nonDomestic);
  const lengthKm = v(input.lengthKm), customers = v(input.customers), inhabitants = v(input.inhabitants);

  const volumesKnown =
    [produced, imported, exported, domestic, nonDomestic, lengthKm].every((x) => x != null) && lengthKm > 0;
  let perf = { score: 0, reason: 'missing volumes or length' };
  let entering = null, counted = null;
  if (volumesKnown) {
    entering = enteringVolume({ produced, imported, exported });
    counted = countedVolume({ domestic, nonDomestic, fire: v(input.fire) ?? 0 });
    if (entering > 0) {
      const y = yieldScore({ entering, counted, lengthKm });
      const densityKnown = customers != null && customers > 0;
      const i = densityKnown
        ? ilvncScore({ entering, counted, lengthKm, customers, inhabitants: inhabitants ?? 0 })
        : { score: 0 };
      perf = y.score >= i.score
        ? { score: y.score, via: 'yield', yield: y, ilvnc: i }
        : { score: i.score, via: 'ilvnc', yield: y, ilvnc: i };
    } else {
      perf = { score: 0, reason: 'entering volume is zero or negative' };
    }
  }
  const asset = assetScore(
    {
      plan: input.plan,
      materialsPct: v(input.materialsPct) ?? 0,
      agePct: v(input.agePct) ?? 0,
      leakGis: input.leakGis,
      programme: input.programme,
      renewalRate: v(input.renewalRate) ?? 0,
    },
    perf.score,
  );
  const coefficient = round(1 - (round(perf.score) + asset.score));
  return { coefficient, performance: perf, asset, entering, counted };
}

// D. 213-48-12-2 last paragraph and IV of L. 213-10-5: several entities of one
// payer are weighted by their entering volume.
export function globalCoefficient(entities) {
  const withVolume = entities.filter((e) => e.entering > 0);
  if (withVolume.length === 0) return null;
  const total = withVolume.reduce((s, e) => s + e.entering, 0);
  return round(withVolume.reduce((s, e) => s + e.entering * e.coefficient, 0) / total);
}

// Fee = billed m³ × agency rate × coefficient.
export function fee({ billedM3, rate, coefficient }) {
  return billedM3 * rate * coefficient;
}
