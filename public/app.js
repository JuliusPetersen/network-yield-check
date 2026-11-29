import { entityCoefficient } from './js/coefficient.js';
import { toInput, FIELD_CODES, SAFE_ZERO, ITEMS } from './js/levers.js';

const $ = (s) => document.querySelector(s);
const FIELD_NAMES = {
  produced: 'produced volume', imported: 'imported volume', exported: 'exported volume', domestic: 'domestic counted volume',
  nonDomestic: 'non-domestic volume', fire: 'volume drawn for fires over 24 h', inhabitants: 'inhabitants served',
  customers: 'number of customers', lengthKm: 'network length', planA: 'network plan exists', planB: 'plan update procedure',
  materialsPct: 'share of length with materials known', agePct: 'share of length with laying date known',
  gis246: 'leak GIS', programme: 'multi-year programme', renewed5y: 'length renewed in 5 years',
};
const ITEM_LABEL = Object.fromEntries(ITEMS.map((i) => [i.key, i.label]));
const PAGE = 50;
const SUBMITTED = new Set(['Publié non vérifié', 'Confirmé / publié', 'En attente de vérification']);
let DATA = [], INPUT_KEYS = [], VALIDATION = [], shown = PAGE;

const eur = (n) => {
  if (n >= 1e6) return '€' + (n / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 1 }) + 'm';
  if (n >= 1e4) return '€' + Math.round(n / 1e3).toLocaleString('en-GB') + 'k';
  return '€' + Math.round(n).toLocaleString('en-GB');
};
const int = (n) => Math.round(n).toLocaleString('en-GB');
const c2 = (x) => (x == null ? '–' : x.toFixed(2));
const year = () => document.querySelector('input[name="year"]:checked').value;
const dept = (d) => String(d ?? '').replace(/^0+(?=\w{2})/, '');
const GENERIC = /^(eau potable|ep|aep|principale?|service|réseau|distribution)?$/i;
function names(r) {
  const e = r.entity.replace(/^eau potable\s*:\s*/i, '').trim();
  return GENERIC.test(e) ? { main: r.payer, sub: `seat in département ${dept(r.dept)}` } : { main: e, sub: `${r.payer}, seat in département ${dept(r.dept)}` };
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function euros(r, y) {
  const rate = y === '2027' ? r.rate2027 : r.rate2026;
  if (rate == null) return null;
  const k = r.m3 * rate;
  return { fee: k * r.coef, floor: k * 0.2, blank: k * r.blank, blankDecree: k * r.blankDecree, blankZero: k * r.blankZero, nodata: k * r.nodata, asset: k * r.asset, losses: k * r.losses, rate };
}

function scopeRows() {
  const op = $('#scope-op').value, dept = $('#scope-dept').value;
  return DATA.filter((r) => (!op || r.operator === op) && (!dept || r.dept === dept));
}

function renderLadder() {
  const y = year(), rows = scopeRows();
  const t = { fee: 0, floor: 0, blank: 0, blankDecree: 0, blankZero: 0, nodata: 0, asset: 0, losses: 0 };
  let withBlank = 0, submitted = 0, people = 0, peopleSub = 0, fireOnly = 0;
  for (const r of rows) {
    const e = euros(r, y); people += r.population || 0;
    if (r.blanks) { withBlank++; if (SUBMITTED.has(r.status)) { submitted++; peopleSub += r.population || 0; } if (r.blanks === 'fire') fireOnly++; }
    if (!e) continue;
    for (const k in t) t[k] += e[k];
  }
  const parts = [
    ['floor', 'Paid even by the best network', 'the 0.2 floor', t.floor],
    ['blank', 'Blank fields in SISPEA', `under OFB's reading. ${eur(t.blankDecree)} under the decree's wording, ${eur(t.blankZero)} if blank volumes count as 0`, t.blank],
    ['nodata', 'Not known', 'services with no usable data, valued at a typical network', t.nodata],
    ['asset', 'Asset records incomplete', 'plan, inventory, GIS, programme', t.asset],
    ['losses', 'Water lost in the network', 'needs fewer leaks or better metering', t.losses],
  ];
  $('#ladder').innerHTML = parts.map(([k, , , v]) => `<div class="seg ${k}" style="flex-grow:${Math.max(v, 0)}" title="${k}: ${eur(v)}"></div>`).join('');
  $('#ladder-legend').innerHTML = parts.map(([k, name, hint, v]) =>
    `<li><span class="sw seg ${k}"></span><span><strong>${name}: ${eur(v)}</strong><span class="v">${hint}</span></span></li>`).join('');
  $('#ladder-table').innerHTML = '<tr><th>Part of the fee</th><th class="num">Euros per year</th><th class="num">Share</th></tr>' +
    parts.map(([, name, , v]) => `<tr><td>${name}</td><td class="num">${int(v)}</td><td class="num">${t.fee ? (100 * v / t.fee).toFixed(0) + " %" : "–"}</td></tr>`).join('') +
    `<tr><td><strong>Total fee</strong></td><td class="num"><strong>${int(t.fee)}</strong></td><td></td></tr>`;
  const scope = [$('#scope-op').value, $('#scope-dept').value && 'département ' + dept($('#scope-dept').value)].filter(Boolean).join(', ') || 'all of metropolitan France';
  $('#ladder-caption').textContent = `${int(rows.length)} services, ${scope}, at ${y} rates, if nothing changes by 31 March 2027: ${eur(t.fee)} a year. From the 2024 data in the SISPEA extract of 28 January 2026. The bar includes ${int(withBlank - submitted)} services that were still entering data then.`;
  $('#facts').innerHTML = `
    <p><b>${int(submitted)}</b> services had submitted 2024 data with a blank field the formula needs (${int(withBlank)} counting those still entering data in January 2026).</p>
    <p><b>${int(peopleSub)}</b> people are served by those ${int(submitted)} services, of ${int(people)} in this view.</p>
    <p><b>${int(fireOnly)}</b> services only left the fire volume DC.344 blank. Read as 0 it costs nothing, under the decree's wording it removes the performance part, under OFB's it means the maximum.</p>`;
}

function rowView(r, y) {
  const e = euros(r, y);
  return { r, e, blankEur: e ? e.blank + e.nodata : 0, lossEur: e ? e.losses : 0, assetEur: e ? e.asset : 0 };
}

function nextAction(r) {
  if (r.blanks) {
    const f = r.blanks.split(' ');
    const list = f.slice(0, 3).map((k) => FIELD_CODES[k]).join(', ') + (f.length > 3 ? ` and ${f.length - 3} more` : '');
    return r.basis === 'safe' ? `Enter 0 or the real value in ${list} before 31 March 2027` : `Enter ${list} before 31 March 2027`;
  }
  if (r.asset > r.losses && r.items) return `Complete records: ${r.items.split(' ').map((k) => ITEM_LABEL[k].toLowerCase()).join(', ')}`;
  if (r.lossCut) return `Cut non-counted water by ${int(r.lossCut)} m³ a year for the full performance score`;
  if (r.items) return `Complete records: ${r.items.split(' ').map((k) => ITEM_LABEL[k].toLowerCase()).join(', ')}`;
  return 'Already at the lowest coefficient';
}

function mini(r) {
  const w = (x) => `${(100 * x / 0.8).toFixed(1)}%`;
  return `<div class="mini" aria-hidden="true"><span class="seg blank" style="width:${w(r.blank)}"></span><span class="seg nodata" style="width:${w(r.nodata)}"></span><span class="seg asset" style="width:${w(r.asset)}"></span><span class="seg losses" style="width:${w(r.losses)}"></span></div>`;
}

function payerRows(rows, y) {
  const m = new Map();
  for (const r of rows) {
    const g = m.get(r.payerId) ?? { r: { id: 'p' + r.payerId, payer: r.payer, dept: r.dept, n: 0, ops: new Set(), m3: 0, blanks: '' }, e: { fee: 0, blank: 0, nodata: 0, asset: 0, losses: 0, base: 0 } };
    g.r.n++; g.r.ops.add(r.operator === 'Other operator' ? r.operatorName || r.operator : r.operator); g.r.m3 += r.m3;
    if (r.blanks) g.r.blanks = 'yes';
    const e = euros(r, y);
    if (e) { for (const k of ['fee', 'blank', 'nodata', 'asset', 'losses']) g.e[k] += e[k]; g.e.base += r.m3 * e.rate; }
    m.set(r.payerId, g);
  }
  return [...m.values()].map((g) => ({ ...g, blankEur: g.e.blank + g.e.nodata, lossEur: g.e.losses, assetEur: g.e.asset }));
}

function renderPayers(rows, y, key) {
  const v = payerRows(rows, y).sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0));
  $('#list tbody').innerHTML = v.slice(0, shown).map(({ r, e }) => `
    <tr><td><div class="name">${esc(r.payer)}</div><div class="meta">seat in département ${esc(dept(r.dept))}, ${r.n} network${r.n > 1 ? 's' : ''}</div></td>
      <td>${esc([...r.ops].join(', '))}</td>
      <td class="num" data-label="Coefficient">${e.base ? c2(e.fee / e.base) : '–'}<div class="meta">weighted by billed m³</div></td>
      <td class="num" data-label="Fee per year">${e.base ? eur(e.fee) : 'no rate'}${e.blank + e.nodata > 0 ? `<div class="meta">${eur(e.blank + e.nodata)} of it from blank fields</div>` : ''}</td>
      <td>${r.blanks ? 'Open its networks to see the fields to enter' : 'No blank fields'}</td></tr>`).join('') || '<tr><td colspan="5">No collectivité matches.</td></tr>';
  $('#list-count').textContent = `Showing ${Math.min(shown, v.length)} of ${int(v.length)} collectivités. The decree weights networks by entering volume; this view uses billed volume.`;
  $('#more').hidden = shown >= v.length;
}

function renderList() {
  if ($('#group').value === 'payer') {
    const y = year(), q = $('#search').value.trim().toLowerCase();
    const key = $('#sort').value === 'contractEnd' ? 'blankEur' : $('#sort').value;
    return renderPayers(scopeRows().filter((r) => !q || r.payer.toLowerCase().includes(q)), y, key);
  }
  const y = year(), q = $('#search').value.trim().toLowerCase(), key = $('#sort').value;
  let v = scopeRows().filter((r) => !q || (r.entity + ' ' + r.payer).toLowerCase().includes(q)).map((r) => rowView(r, y));
  if (key === 'contractEnd') v = v.filter((x) => x.r.contractEnd && x.r.contractEnd >= '2026').sort((a, b) => a.r.contractEnd.localeCompare(b.r.contractEnd) || b.blankEur + b.lossEur - a.blankEur - a.lossEur);
  else v.sort((a, b) => b[key] - a[key]);
  const body = v.slice(0, shown).map(({ r, e }) => `
    <tr tabindex="0" data-id="${esc(r.id)}">
      <td><div class="name">${esc(names(r).main)}</div><div class="meta">${esc(names(r).sub)}${SUBMITTED.has(r.status) ? '' : `, SISPEA: ${esc(r.status)}`}</div></td>
      <td>${esc(r.operator === 'Other operator' ? r.operatorName || r.operator : r.operator)}${r.contractEnd ? `<div class="meta">contract ends ${r.contractEnd}</div>` : ''}</td>
      <td class="num" data-label="Coefficient">${c2(r.coef)} → ${r.coefFixed == null ? '?' : c2(r.coefFixed)}${r.basis === 'last-year' ? '<div class="est">estimate from 2023</div>' : ''}</td>
      <td class="num" data-label="Fee per year">${e ? eur(e.fee) : 'no rate'}${e && e.blank + e.nodata > 0 ? `<div class="meta">${eur(e.blank + e.nodata)} of it from blank fields</div>` : ''}${mini(r)}</td>
      <td>${esc(nextAction(r))}</td>
    </tr>`).join('');
  $('#list tbody').innerHTML = body || '<tr><td colspan="5">No service matches. Clear the search or pick another operator or département.</td></tr>';
  $('#list-count').textContent = `Showing ${Math.min(shown, v.length)} of ${int(v.length)} services.`;
  $('#more').hidden = shown >= v.length;
}

function openDetail(id) {
  const r = DATA.find((x) => x.id === id); if (!r) return;
  const y = year(), e = euros(r, y);
  const blanks = r.blanks ? r.blanks.split(' ') : [];
  const items = r.items ? r.items.split(' ') : [];
  const html = [];
  html.push(`<h2 id="detail-title">${esc(names(r).main)}</h2>`);
  html.push(`<dl><dt>Collectivité</dt><dd>${esc(r.payer)}, seat in département ${esc(dept(r.dept))}</dd>
    <dt>Operator</dt><dd>${esc(r.operatorName || r.operator)}${r.contractEnd ? `, contract ends ${r.contractEnd}` : ''}</dd>
    <dt>Agency, ${y} rate</dt><dd>${esc(r.agency)}, ${e ? '€' + e.rate.toFixed(3) + ' per m³' : 'no rate found'}</dd>
    <dt>Billed volume used</dt><dd>${int(r.m3)} m³ (${r.m3Basis === '2024' ? '2024 counted volume' : r.m3Basis === '2023' ? '2023 counted volume' : 'estimated from population'})</dd>
    <dt>SISPEA status</dt><dd>${esc(r.status)} (extract of 28 January 2026)</dd>
    <dt>Coefficient now</dt><dd>${c2(r.coef)} under OFB's reading, ${c2(r.coefDecree)} under the decree's wording, ${c2(r.coefZero)} if blank volumes count as 0${e ? `. Fee ${eur(e.fee)}, ${eur(e.rate * r.m3 * r.coefDecree)} or ${eur(e.rate * r.m3 * r.coefZero)} a year` : ''}</dd>
    <dt>Once blanks are entered</dt><dd>${r.coefFixed == null ? 'cannot be estimated: no 2023 values either' : c2(r.coefFixed) + (r.basis === 'last-year' ? ' (estimate, blanks taken from the 2023 entry)' : r.basis === 'safe' ? ' or better' : '')}</dd></dl>`);
  if (blanks.length) html.push(`<h3>Blank in SISPEA 2024</h3><ul>${blanks.map((k) => `<li><code>${FIELD_CODES[k]}</code> ${FIELD_NAMES[k]}${SAFE_ZERO.includes(k) ? ': entering 0 or the real value is sure to help' : ''}</li>`).join('')}</ul>`);
  if (items.length) html.push(`<h3>Asset records not met</h3><ul>${items.map((k) => `<li>${ITEM_LABEL[k]} (worth 0.05${e ? ', ' + eur(e.rate * r.m3 * 0.05) + ' a year' : ''})</li>`).join('')}</ul>`);
  if (r.lossCut) html.push(`<h3>Losses</h3><p>Cutting non-counted water by ${int(r.lossCut)} m³ a year would earn the full performance score (${r.via === 'ilvnc' ? 'current best route: non-counted volume per customer' : 'current best route: yield'}).</p>`);
  if (r.flags.length) html.push(`<h3>Worth checking</h3><ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`);
  if (r.in) {
    html.push(`<div class="whatif"><h3>Try a fix</h3>
      ${items.map((k) => `<label><input type="checkbox" data-item="${k}"> ${ITEM_LABEL[k]}</label>`).join('')}
      <label>Cut non-counted water by <input type="range" id="cut" min="0" max="60" step="5" value="0" aria-describedby="cut-out"> <output id="cut-out">0 %</output></label>
      <p>Coefficient <output id="wi-coef">${c2(r.coefFixed)}</output>, fee <output id="wi-fee">${e ? eur(e.rate * r.m3 * r.coefFixed) : '–'}</output> a year once blanks are entered.</p></div>`);
  }
  $('#detail-body').innerHTML = html.join('');
  const dlg = $('#detail'); dlg.showModal();
  if (r.in) {
    const update = () => {
      const row = Object.fromEntries(INPUT_KEYS.map((k, i) => [k, r.in[i]]));
      const pct = +$('#cut').value / 100;
      $('#cut-out').textContent = `${pct * 100} %`;
      const nonCounted = (row.produced + row.imported - row.exported) - (row.domestic + row.nonDomestic + (row.fire || 0));
      row.produced = row.produced - Math.max(0, nonCounted) * pct;
      for (const cb of dlg.querySelectorAll('[data-item]')) if (cb.checked) {
        const k = cb.dataset.item;
        if (k === 'plan') { row.planA = 1; row.planB = 1; }
        if (k === 'materials') row.materialsPct = 100;
        if (k === 'age') row.agePct = 100;
        if (k === 'gis') row.gis246 = 1;
        if (k === 'programme') { row.programme = 1; row.renewed5y = Math.max(row.renewed5y || 0, 0.012 * 5 * row.lengthKm); }
      }
      const c = entityCoefficient(toInput(row)).coefficient;
      $('#wi-coef').textContent = c2(c);
      $('#wi-fee').textContent = e ? eur(e.rate * r.m3 * c) : '–';
    };
    dlg.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
  }
}

function renderValidation() {
  $('#validation').innerHTML = '<tr><th>Collectivité</th><th class="num">Council figure</th><th class="num">This model</th><th class="num">Networks</th></tr>' +
    VALIDATION.map((v) => `<tr><td>${esc(v.name)}</td><td class="num">${v.published.toFixed(3)}</td><td class="num">${v.fixed.toFixed(3)}</td><td class="num">${v.entities}</td></tr>`).join('');
}

async function init() {
  try {
    const [d, v] = await Promise.all([fetch('data/entities.json').then((r) => r.json()), fetch('data/validation.json').then((r) => r.json())]);
    INPUT_KEYS = d.inputKeys; VALIDATION = v.filter((x) => x.fixed != null);
    DATA = d.rows.map((row) => Object.fromEntries(d.cols.map((c, i) => [c, row[i]])));
  } catch (err) {
    $('#ladder-caption').textContent = 'The data did not load. Reload the page; if it keeps failing, the file data/entities.json is missing from the deployment.';
    return;
  }
  const ops = [...new Set(DATA.map((r) => r.operator))].sort((a, b) => DATA.filter((r) => r.operator === b).length - DATA.filter((r) => r.operator === a).length);
  $('#scope-op').insertAdjacentHTML('beforeend', ops.map((o) => `<option>${esc(o)}</option>`).join(''));
  const depts = [...new Set(DATA.map((r) => r.dept))].sort();
  $('#scope-dept').insertAdjacentHTML('beforeend', depts.map((o) => `<option value="${esc(o)}">${esc(dept(o))}</option>`).join(''));
  const params = new URLSearchParams(location.search);
  const pick = (sel, v) => { if (v && [...$(sel).options].some((o) => o.value === v)) $(sel).value = v; };
  pick('#scope-op', params.get('op')); pick('#scope-dept', params.get('dept')); pick('#group', params.get('view'));
  const all = () => { shown = PAGE; renderLadder(); renderList(); };
  ['#scope-op', '#scope-dept', '#sort', '#group'].forEach((s) => $(s).addEventListener('change', all));
  document.querySelectorAll('input[name="year"]').forEach((i) => i.addEventListener('change', all));
  $('#search').addEventListener('input', () => { shown = PAGE; renderList(); });
  $('#more').addEventListener('click', () => { shown += PAGE; renderList(); });
  $('#list tbody').addEventListener('click', (ev) => { const tr = ev.target.closest('tr[data-id]'); if (tr) openDetail(tr.dataset.id); });
  $('#list tbody').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const tr = ev.target.closest('tr[data-id]'); if (tr) openDetail(tr.dataset.id); } });
  renderValidation();
  all();
}
init();
