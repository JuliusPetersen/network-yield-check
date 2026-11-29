# Novelty log: network-yield-check

Prior-art search, 29 Nov 2026. Desk search only, nothing built.

**Result at the top: no identical product found.** The official SISPEA simulator does the same per-service computation, but only for one logged-in collectivité at a time. It has no national, multi-service or operator view and no public export of coefficients.

## Idea in one sentence

A public, portfolio-level view built from the open SISPEA 2024 drinking-water dataset (OFB, data.ofb.fr) that computes for every French drinking-water service (entité de gestion) the 2026 modulation coefficient of the water-agency redevance pour la performance des réseaux d'eau potable (décret 2024-787, art. D213-48-12-2 to -6 Code de l'environnement), splits each service's fee into the part caused by real network losses and the part caused only by missing or zero data fields, and groups it by delegated operator contract (Veolia, SAUR, Suez...) with contract end dates, so an operator's contract manager or a collectivité sees which fix is cheapest.

## Framings searched

- Official simulator (SISPEA contributor extranet, Téléservices des agences de l'eau)
- National or basin-level analysis of coefficients and of abatements lost to missing data
- Operator tools, operator templates and consultant audit offers on the coefficient
- Open code (GitHub code and repos, PyPI, npm) and data.gouv.fr reuses of SISPEA datasets
- Trade press, associations (FNCCR, AMF, Astee, Banque des Territoires) and practitioner posts

## Queries

| # | Track | Query | Date | Notable result |
|---|---|---|---|---|
| 1 | 1 | simulateur coefficient de modulation redevance performance réseaux eau potable SISPEA | 2026-11-29 | AERMC webinar 11 Sep 2025: simulator sits inside SISPEA contributor area, used after data entry |
| 2 | 1, 5 | redevance performance des réseaux d'eau potable coefficient modulation abattement données manquantes SISPEA 2025 | 2026-11-29 | Rapport SISPEA 2024 (Jun 2026), OFB press release Jul 2026, Sénat question Roux |
| 3 | 2 | "redevance pour la performance des réseaux" simulateur outil bureau d'études | 2026-11-29 | Nothing relevant (telecom noise) |
| 4 | 2 | Veolia SAUR Suez redevance performance réseaux eau potable coefficient de modulation collectivités accompagnement | 2026-11-29 | No operator tool. Only mandate-agreement wording in deliberation templates |
| 5 | 2 | Espelia OR "SEPIA Conseils" OR "Service Public 2000" redevance performance réseaux eau potable coefficient modulation | 2026-11-29 | Espelia appears only as SISPEA referential and account support contractor (sispea.referentiel@espelia.fr) |
| 6 | 3 | data.gouv.fr API datasets q=sispea | 2026-11-29 | 4 datasets. AEP "jeux de données exploités pour les rapports nationaux" with 2024 extract |
| 7 | 3 | data.gouv.fr API reuses of the AEP and AC SISPEA datasets, and reuses q=sispea | 2026-11-29 | 7 + 3 + 1 reuses, all consumer water price/quality sites or ANC, none on the redevance |
| 8 | 3 | gh search repos: sispea / redevance performance / coefficient de modulation / rendement primaire / ILVNC / eau potable rendement réseau | 2026-11-29 | Only jul-fls/ha-hydrotarif (tariffs) and pgrandne/sispeal (2021 viz). Nothing on the fee |
| 9 | 3 | gh search code: VP_059 / D213-48-12 / redevance performance réseaux / P104.3 / sispea / coefficient de modulation global | 2026-11-29 | Noise only (legal text dumps, BRGM hubeau price demo, unrelated P104.3) |
| 10 | 4 | redevance performance réseaux eau potable 2026 coefficient modulation collectivités "données" Gazette des communes OR Actu-Environnement OR Hydroplus | 2026-11-29 | No press hit. Local deliberations (Grand Dax coefficient 0.43) |
| 11 | 4 | linkedin "redevance performance" eau potable "coefficient de modulation" rendement ILVNC gestion patrimoniale | 2026-11-29 | No LinkedIn hit. CNE training deck with worked example |
| 12 | 1, 5 | FNCCR redevance performance réseaux eau potable simulateur coefficient modulation analyse nationale | 2026-11-29 | FNCCR-DEB deliberation template V 31/10/2025. No national analysis |
| 13 | 2, 3 | outil calcul coefficient de modulation redevance performance réseaux eau potable Excel tableur collectivités "rendement primaire" (extended) | 2026-11-29 | AELB simulator webinar 29 Sep 2025, Artois-Picardie décryptage. No spreadsheet tool |
| 14 | 5 | combien de services d'eau potable perdent abattement redevance performance données SISPEA non renseignées 2026 bilan agences de l'eau (extended) | 2026-11-29 | No national count. FNCCR: no entry means worst coefficient. SYDEC 40 got 73 % abatement |
| 15 | 1 | SISPEA mandatement délégataire saisie données simulateur coefficient modulation "délégataire" accès | 2026-11-29 | SISPEA guide v3.2: users can get mandates to enter data. Drôme webinar: 180-inhabitant commune with no data pays 1,343 EUR in 2028 |
| 16 | 1, 5 | water utility France "network performance" levy water agencies modulation coefficient SISPEA data analysis 2026 | 2026-11-29 | CAE note Feb 2026 on sector economics, Sénat question Cigolotti. No coefficient analysis |
| 17 | 2 | "redevance performance" eau potable audit OR accompagnement OR optimisation "coefficient de modulation" Altereo OR G2C OR Naldeo OR Calia OR Ginger OR Espelia (extended) | 2026-11-29 | No consultant offer found. Seine-Normandie page gives coefficient bounds (perf 0-0.55, patrimonial 0-0.25) |
| 18 | 2 | Veolia OR Saur OR Suez "redevance pour la performance des réseaux d'eau potable" rapport annuel délégataire coefficient 2026 contrat (extended) | 2026-11-29 | Délégataire annual reports list the fee as a line item. No operator portfolio tool |
| 19 | 1 | Astee OR "Banque des Territoires" redevance performance réseaux eau potable coefficient modulation gestion patrimoniale outil | 2026-11-29 | BdT Observatoire eau 2025 and Aqua Prêt. Nothing on the coefficient |
| 20 | 3 | PyPI and npm search: sispea / eau potable france / rendement reseau | 2026-11-29 | No relevant package |
| 21 | 4 | site:linkedin.com "redevance performance" "eau potable" coefficient SISPEA | 2026-11-29 | No LinkedIn result indexed |
| 22 | 3 | Observable OR Kaggle OR "tableau de bord" SISPEA open data redevance performance coefficient modulation toutes les collectivités carte | 2026-11-29 | No public map or dashboard of coefficients |
| 23 | 4 | actu-environnement OR lagazettedescommunes redevance performance réseaux eau potable coefficient modulation 2026 collectivités SISPEA saisie (extended) | 2026-11-29 | No press hit. Cambrai deliberation: coefficient 0.303 |

Pages read in full or in part: AERMC webinar 11 Sep 2025, AELB simulator webinar 29 Sep 2025, AERMC décryptage of the assainissement simulator (Sep 2025), Rapport SISPEA 2024, OFB press release Jul 2026, Sénat question 251006261 and its answer, SOGEDO deliberation template, services.eaufrance.fr/faq (menu only, SPA).

## What the official simulator does (facts)

- Location: SISPEA contributor extranet at services.eaufrance.fr, login with a collectivité account. Listed in the FAQ menu as "Simulateur du coefficient de modulation de la redevance performance eau". Launched Sept 2025 for 2024 data ([AERMC webinar](https://www.eaurmc.fr/upload/docs/application/pdf/2025-09/webinaire_11.09.25_aep.pdf), [AELB webinar](https://aides-redevances.eau-loire-bretagne.fr/files/live/sites/aides-redevances/files/Redevances-12/redevance-performance-reseaux-eau-potable-simulateur-coefficient-modulation-webinaire-2025-09-29.pdf)).
- Workflow per AELB: on my collectivité's page, pick year 2024 and one entité de gestion, tick the filter "redevance agence / office de l'eau", open the simulator. It shows the data needed, lets the user edit each variable, offers prior-year values, and says to enter 0 if the value is unknown. Orange cells flag anomalies, red cells block. Then "calculer et enregistrer". Back on the standard interface the user opens the next EG. "Ensemble de la compétence eau potable" gives the volume-weighted global coefficient.
- Output: coefficient = 1 - (performance coefficient + patrimonial coefficient), example 1 - (0.46 + 0.25) = 0.29. No export, no multi-collectivité or national view, no operator view mentioned in either webinar.
- Status: a simulation only. Agencies compute the real coefficient from the declaration (by 31 Mar 2027 for 2024 data). The assainissement twin on teleservices.lesagencesdeleau.fr says simulated results are not sent to the agency.
- Missing data rule: "L'absence de l'une de ces données (à défaut, saisir 0) empêcherait l'application d'abattements" (AERMC). The Rapport SISPEA 2024 says that without the data by 31 Mar 2027 the maximum coefficient applies.

## Matches

| Name | Link | Last update | What it does | Class |
|---|---|---|---|---|
| SISPEA simulateur du coefficient de modulation (OFB / agences) | https://www.services.eaufrance.fr/ (contributor extranet), [AELB walkthrough](https://aides-redevances.eau-loire-bretagne.fr/files/live/sites/aides-redevances/files/Redevances-12/redevance-performance-reseaux-eau-potable-simulateur-coefficient-modulation-webinaire-2025-09-29.pdf) | Live since Sep 2025, 2024 data | Per-EG coefficient for one logged-in collectivité, aggregated over its EGs. Flags anomalies, lets user type 0 | Component (same formula, same input data, but one service at a time, private, no loss vs data split, no operator view) |
| Téléservices des agences, outil de simulation assainissement | https://teleservices.lesagencesdeleau.fr/, [décryptage](https://www.eaurmc.fr/upload/docs/application/pdf/2025-10/ae-outil_de_simulation_modulation_rpa.pdf) | Sep 2025 | Same idea for the assainissement performance fee, per STEU, login only | Adjacent |
| Rapport national SISPEA 2024 (OFB) | https://www.eaufrance.fr/sites/default/files/documents/rapport_sispea_2024_vf.pdf | Jun 2026 (data frozen 28 Jan 2026) | National stats: 90 % of AEP services (8,665 of 9,623) covered. 75 % have a SIG (VP_246), 51 % a leak action programme (VP_248). Says missing data means max coefficient. No coefficient distribution, no count of lost abatements | Adjacent |
| OFB press release SISPEA 2024 | https://ofb.gouv.fr/sites/ofb-gouv-fr/files/2026-07/cp_sispea_2024_0.pdf | Jul 2026 | Data entered in SISPEA now flows automatically to the agencies' Téléservices for the 2026 fee | Adjacent |
| Sénat question Roux and government answer | https://www.senat.fr/questions/base/2025/qSEQ251006261.html | Answer 15 Jan 2026 | Small communes struggle with SISPEA entry since DDT support ended. 16 technical data points feed the coefficient. Contractor support extended one year | Adjacent (evidence of the data-gap problem) |
| SISPEA open data, AEP extract 2024 | https://www.data.gouv.fr/datasets/services-publics-deau-potable-jeux-de-donnees-exploites-pour-les-rapports-nationaux-sispea-1 | File dated 22 Jun 2026, 2.3 MB 7z | Open per-service variables and indicators | Enabler |
| Agency fiches (Artois-Picardie décryptage, Seine-Normandie page) | https://www.eau-artois-picardie.fr/sites/default/files/fiche-technique-redevance-performance-reseaux-eau-potable.pdf, https://www.eau-seine-normandie.fr/les-redevances/redevance-de-performance-des-reseaux-d-eau-potable | 2024-2025 | Formula, bounds and worked example | Enabler |
| FNCCR-DEB deliberation template, SOGEDO version | https://sogedo.fr/wp-content/uploads/2025/11/Contre-valeur-Eau-secteur-AE-RMC.pdf | V 31 Oct 2025 | Model council deliberation to set the 2026 supplément de prix, mandate clause for the délégataire | Adjacent |
| Drôme SISPEA webinar | https://collectivites.ladrome.fr/wp-content/uploads/2025/03/Presentation_webinaire_SISPEA_v5.pdf | Mar 2025 | Example: 180-inhabitant commune with no data pays 1,343 EUR in 2028 | Adjacent |
| Local deliberations (Cambrai, SYDEC 40, Grand Dax, CC SGC) | e.g. https://www.agglo-cambrai.fr/fileadmin/Public/DocumentsAdministratifs/Actes/Deliberations/2025/2025-12-18/D20251225_AR_REDEVANCES_PERFORMANCE_2026.pdf, https://www.sydec40.fr/wp-content/uploads/2026/06/RAPPORT-CD-EAU-DU-25-JUIN-2026.pdf | Dec 2025 to Jun 2026 | Single coefficients per collectivité (0.303, 73 % abatement, 0.43, 0.79) | Adjacent (ground truth for validation) |
| Délégataire annual reports (RAD) | e.g. https://s3.eu-west-3.amazonaws.com/cc-draga/4117/9025/7728/2026-133_ANNEXE_Rapport_annuel_du_delegataire_eau_potable.pdf | 2026 | Fee shown as a line item per contract | Adjacent |
| data.gouv.fr reuses: Eau Simple, MonEau, eauenclair, Robinet Clair, mon-eau.com, Domky | https://eausimple.fr, https://moneau.app, https://eauenclair.fr | Oct-Nov 2026 | Consumer pages on tap-water quality and price per commune | False friend |
| Selectra, parts de marché des fournisseurs d'eau | https://eau.selectra.info/parts-de-marche | Apr 2025 | Operator market share from SISPEA | Adjacent (operator grouping, no fee) |
| GitHub jul-fls/ha-hydrotarif, pgrandne/sispeal | https://github.com/jul-fls/ha-hydrotarif, https://github.com/pgrandne/sispeal | Sep 2026, Nov 2021 | Tariff integration for Home Assistant, old SISPEA viz | False friend |

## Gaps that stay open

- LinkedIn and paywalled trade press (Gazette, Actu-Environnement, Hydroplus, Techni.Cités, Le Moniteur) returned nothing through web search. An operator or consultant may still run an internal portfolio calculation that is not public.
- Operators (Veolia, SAUR, Suez) may have internal tools. None is publicly described.
- Could not confirm from public sources whether a délégataire with a SISPEA mandate can open the simulator for several collectivités.

## Closing statement

No identical product or direct predecessor found in 23 queries across these tracks as of 29 Nov 2026. Closest: the SISPEA simulateur du coefficient de modulation (component, because it runs the same formula on the same 16 SISPEA variables, but only for one logged-in collectivité at a time, as a private simulation with no export, no national or operator view, and no split between losses and missing data). Differentiator: a public, all-services computation from the open 2024 extract that attributes each euro of fee to real losses or to missing or zero fields, and rolls it up by delegated operator and contract end date. No public national count of services that lose abatements because of missing data was found either. The national SISPEA report only states the rule.
