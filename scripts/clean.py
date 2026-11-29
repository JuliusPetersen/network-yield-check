"""Clean the SISPEA 2024 drinking-water extract (and 2023 for gap filling)
into one JSON row per management entity with the inputs the decree uses.
Emails and personal fields are dropped. Run: .venv/bin/python scripts/clean.py"""
import json, re
import pandas as pd

V24 = {  # decree input -> SISPEA 2024 column
    'inhabitants': 'D101.0', 'customers': 'VP.056', 'produced': 'VP.059', 'imported': 'VP.060',
    'exported': 'VP.061', 'domestic': 'VP.063', 'nonDomestic': 'VP.201', 'fire': 'DC.344',
    'lengthKm': 'VP.077', 'renewed5y': 'VP.140', 'planA': 'VP.236', 'planB': 'VP.237',
    'materialsPct': 'VP.239', 'agePct': 'VP.241', 'gis246': 'VP.246', 'gis247': 'VP.247',
    'programme': 'VP.248', 'yieldReported': 'P104.3', 'ilpReported': 'P106.3',
}
V23 = {k: v.lower().replace('.', '_') for k, v in V24.items()}  # 2023 uses vp_059 style

def num(x):
    if x is None: return None
    s = str(x).strip().replace(' ', '').replace(' ', '').replace(',', '.')
    if s in ('', '.', 'nan', 'None', '-'): return None
    try: return float(s)
    except ValueError: return None

OPS = [('VEOLIA', 'Veolia'), ('SAUR', 'SAUR'), ('SUEZ', 'Suez'), ('SOGEDO', 'Sogedo'), ('STGS', 'STGS'), ('AGUR', 'Agur')]
def operator_group(name, mode):
    if mode != 'Délégation': return 'Régie (public)' if mode == 'Régie' else 'Unknown'
    u = name.upper() if isinstance(name, str) else ''
    for key, label in OPS:
        if re.search(r'\b' + key + r'\b', u): return label
    return 'Other operator'

d24 = pd.read_pickle('.cache/sispea2024.pkl')
d23 = pd.read_pickle('.cache/sispea2023.pkl')
d23 = d23.set_index(d23['id_sispea_serv'].astype(str))

rows = []
for _, r in d24.iterrows():
    eid = str(r["Id SISPEA de l'entité de gestion"])
    agency = str(r["Agence(s) de l'eau"] or '').split(',')[0].strip()
    row = {
        'id': eid,
        'payerId': str(r['Id SISPEA de la collectivité']),
        'payer': r['Nom collectivité'],
        'entity': r["Nom de l'entité de gestion"],
        'dept': r['DPT du siège de la coll.'],
        'agency': agency,
        'distribution': r['Distribution'] == '1',
        'mode': r['Mode de gestion'],
        'operator': operator_group(r["Nom de l'opérateur"], r['Mode de gestion']),
        'operatorName': r["Nom de l'opérateur"] if r['Mode de gestion'] == 'Délégation' and isinstance(r["Nom de l'opérateur"], str) else None,
        'contractEnd': str(r['Date de fin de contrat'])[:10] if pd.notna(r['Date de fin de contrat']) else None,
        'status': r['Statut'],
        'population': num(r['Pop de l\'entité de gestion sans double compte']),
    }
    for k, c in V24.items(): row[k] = num(r[c])
    prev = d23.loc[eid] if eid in d23.index else None
    if isinstance(prev, pd.DataFrame): prev = prev.iloc[0]
    row['prev'] = None if prev is None else {k: num(prev[c]) for k, c in V23.items() if c in prev.index}
    rows.append(row)

clean_nan = lambda o: None if isinstance(o, float) and o != o else ({k: clean_nan(v) for k, v in o.items()} if isinstance(o, dict) else o)
rows = [clean_nan(x) for x in rows]
json.dump(rows, open('data/entities_2024.json', 'w'), ensure_ascii=False, allow_nan=False)
print(len(rows), 'entities;', sum(1 for x in rows if x['prev']), 'matched to 2023')
