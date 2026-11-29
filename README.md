# Network yield check

Since 2025 every French drinking-water service pays its water agency a fee on the performance of its network, modulated from 2026 by its SISPEA data. 1,677 services filed their 2024 data with gaps that could add €6m to €36m a year to that fee.

Live page: https://network-yield-check.bot-pulse.workers.dev (not published yet)

## What it does

The fee is billed m³ × the agency's rate × a coefficient between 0.2 and 1. The coefficient comes from 16 fields each service entered in SISPEA for 2024 (décret n° 2024-787).

What a blank field costs depends on how it is read. The decree gives the indicator a blank feeds its default value (art. D. 213-48-26), so a blank volume removes the performance part and a blank asset field removes its item. A milder reading counts a blank fire, export or non-domestic volume as 0. OFB's national report says that without the data by 31 March 2027 the maximum coefficient applies. The tool computes all three.

This tool computes the coefficient for all 9,306 services in metropolitan France from the open SISPEA extract and splits each service's fee into five parts:

- the 0.2 floor every service pays,
- blank fields (OFB's reading, with the other two next to it),
- services with no usable data, valued at a typical network,
- asset records that are incomplete (network plan, inventory, leak GIS, multi-year programme),
- water lost in the network.

For each service and operator contract it names the next action: which SISPEA codes to enter, which record to complete, or how many m³ of non-counted water to cut for the full performance score. A detail view lets you try a fix and see the new coefficient.

## What it found (extract of 28 January 2026, 2026 rates)

- 1,677 services had submitted 2024 data with at least one blank field the formula needs. They serve 10.7 million people. 2,863 have a blank if you count those still entering data in January 2026.
- For the 1,677, the blanks are worth €6m a year if blank volumes count as 0, €18m under the decree's wording and €36m under OFB's. Which reading the agencies apply is the first question to settle with them.
- 752 services only left the fire volume DC.344 blank, a field new in 2024. Read as 0 it costs nothing, under the decree's wording it removes the performance part, under OFB's it means the maximum.
- Some large services are among them. Vendée Eau left the non-domestic volume VP.201 and DC.344 blank. Métropole de Lyon published a yield but no volumes.
- Across all 9,306 services the fee is €207m a year at 2026 rates. €81m of it is the floor every service pays and €74m comes from water lost in the network.

## How the idea changed

1. I started by splitting each coefficient into data gaps, asset records and losses, treating a blank as a lost part of the score. Data gaps came out at 15 % of the fee above the floor, so losses looked like the whole story.
2. OFB's national report (June 2026) says a missing datum means no modulation at all. Rebuilt with that rule, blanks became the second largest part and the most urgent one, because the deadline is 31 March 2027.
3. Services with no data at all first counted as fully fixable. They now have their own part, since nothing says what their coefficient would be.
4. An independent review pointed out that the decree itself is narrower (art. D. 213-48-26: a default value per indicator). A second round caught that my first decree figure still read blank volumes as 0. The tool now shows three readings: €6m, €18m and €36m. The spread is a finding in itself.

## Checks

- `tests/coefficient.test.js`: the three worked examples from the agencies' joint fact sheet (coefficients 0.25, 0.58 and 0.316, fees €225,000, €116,000 and €347,600), the steps of article D. 213-48-12-6, caps and missing data.
- `tests/levers.test.js`: the parts always add up to the coefficient, the safe-zero rule, the loss cut that earns the full score, every real entity.
- `scripts/validate.mjs`: coefficients that councils published in their 2026 fee decisions.

| Collectivité | Council figure | This model |
|---|---|---|
| Grand Dax (decision DEL20251217-23) | 0.43 | 0.430 |
| CC Seille et Grand Couronné | 0.79 | 0.790 |
| SYDEC 40 | 0.27 | 0.266 |
| CA de Cambrai | 0.303 | 0.405 (0.306 without its 3 networks that have blanks) |

## Not validated yet

- The extract is from January 2026. Services can still enter 2024 data until 31 March 2027. The euros are what is at stake if nothing changes, not a forecast.
- A blank in the open extract may be filled in the contributor space but not published.
- The leak GIS item uses VP.246 (RMC webinar, Sept 2025). The October 2024 fact sheet names VP.247. With VP.247, 1,451 services move by 0.05 (306 up, 1,145 down) and the national fee falls by about €0.3m (`scripts/gis-sensitivity.mjs`).
- Billed m³ is approximated by counted volume. For 1,006 services the page falls back to population × 54 m³ because no usable volume exists.
- Services with no usable data are valued at 0.42, the volume-weighted coefficient of services with complete data.
- Nobody who manages contracts or fills SISPEA has used it yet. See `PRODUCT_NOTES.md` for the test plan.

## What exists already

The official SISPEA simulator computes the same coefficient for one logged-in collectivité at a time, with no export or cross-service view. No public tool ranks services or contracts by what missing data costs (`research/novelty_log.md`, 23 searches, 29 Nov 2026).

## Run it

```bash
python3 -m venv .venv && .venv/bin/pip install pandas openpyxl xlrd
.venv/bin/python scripts/clean.py      # needs the SISPEA 2023 and 2024 extracts in .cache/
node scripts/build-data.mjs
node scripts/summary.mjs
node scripts/validate.mjs
npm test
```

Data: SISPEA open data, OFB (data.ofb.fr). Rates: Journal officiel notices and agency pages, in `research/agency_rates.md`.

Independent work, not affiliated with or endorsed by any water operator, water agency, OFB or Palantir. Built by Julius Petersen (MSc student, Nova SBE, Lisbon) with Claude Code. [LinkedIn](https://www.linkedin.com/in/julius-petersen-is)
