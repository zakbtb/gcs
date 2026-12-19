#!/usr/bin/env python3
"""
Importe les relevés Utopya (CSV ; séparateur ;) dans data/tarifs-reparation.json.

Usage : python3 scripts/importer-tarifs-utopya.py data/releves-utopya/samsung-*.csv

Règle de prix GCS (TTC, affichée au client) :
  prix = arrondi_en_9( pièce_TTC × COEF + forfait main-d'œuvre )  avec un plancher par pièce.
  - COEF = 1,5 (règle GCS : pièce × 1,5 minimum)
  - forfait main-d'œuvre selon la difficulté (FORFAIT_MO ci-dessous)
  - arrondi en 9 : 47 → 49, 52 → 59, 60 → 69…
Écrans : deux qualités si disponibles (« Qualité compatible » = Soft OLED / Incell, « Qualité origine » = Service Pack).
Autres pièces : la pièce d'origine quand Utopya la propose, sinon la compatible.
Une pièce absente chez Utopya → null (« Sur devis »).
"""
import csv, json, re, sys, math
from collections import defaultdict
from datetime import date

COEF = 1.5
FORFAIT_MO = {  # € TTC de main-d'œuvre selon la difficulté
    "batterie": 25, "lentille-camera": 15, "boutons": 25, "haut-parleur": 25, "ecouteur-interne": 25, "camera-avant": 25,
    "ecran": 35, "connecteur-charge": 35, "camera-arriere": 35,
    "vitre-arriere": 45,  # dépose laser
}
PLANCHER = defaultdict(lambda: 49, {"lentille-camera": 19})
ANNEES = {  # année de sortie, pour le tri dans le simulateur
    "S25": 2025, "S24": 2024, "S23": 2023, "S22": 2022, "S21": 2021, "S20": 2020, "S10": 2019,
    "A56": 2025, "A55": 2024, "A54": 2023, "A53": 2022, "A52": 2021, "A36": 2025, "A35": 2024, "A34": 2023, "A33": 2022,
    "A26": 2025, "A25": 2024, "A24": 2023, "A23": 2022, "A16": 2024, "A15": 2024, "A14": 2023, "A13": 2022,
    "A06": 2024, "A05": 2023, "A04": 2022, "Flip 6": 2024, "Flip 5": 2023, "Fold 6": 2024, "Fold 5": 2023, "Note 20": 2020, "Note 10": 2019,
}

def arrondi9(x: float) -> int:
    n = math.ceil(x)
    while n % 10 != 9:
        n += 1
    return n

def prix_client(piece_ttc: float, piece: str) -> int:
    return max(PLANCHER[piece], arrondi9(piece_ttc * COEF + FORFAIT_MO[piece]))

def nombre(s):
    s = (s or "").strip().replace("\u202f", "").replace(" ", "").replace(",", ".")
    return float(s) if s else None

def slug(s: str) -> str:
    s = s.lower().replace("+", "-plus")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s

def annee(modele: str) -> int:
    for k, v in ANNEES.items():
        if k in modele:
            return v
    return 2022

def charger(fichiers):
    lignes = []
    for f in fichiers:
        with open(f, encoding="utf-8-sig") as fh:
            lignes += [l for l in csv.DictReader(fh, delimiter=";") if l.get("modele")]
    return lignes

def construire(lignes):
    """-> {marque: {modele: {piece: prix}}} avec prix int | {qualité: int} | None"""
    par = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
    for l in lignes:
        par[l["marque"].strip()][l["modele"].strip()][l["piece"].strip()].append(l)
    out = {}
    for marque, modeles in par.items():
        out[marque] = {}
        for modele, pieces in modeles.items():
            prix = {}
            for piece, rows in pieces.items():
                rows = [r for r in rows if nombre(r["prix_ttc"]) is not None]
                if not rows:
                    prix[piece] = None
                    continue
                if piece == "ecran":
                    # Qualité GCS : pas d'Incell/LCD bas de gamme si un OLED existe ; Service Pack = origine.
                    # Pliables : on tarife l'écran intérieur ; l'écran externe est un devis à part.
                    rows = [r for r in rows if "(externe)" not in r["qualite"]]
                    q = lambda r: r["qualite"].strip().replace(" (interne)", "")
                    oled = [r for r in rows if q(r) == "OLED compatible" and "Refurb" not in (r.get("note") or "")]
                    incell = [r for r in rows if q(r).startswith("Incell")]
                    orig = [r for r in rows if q(r) == "Service Pack" or "Refurb" in (r.get("note") or "")]
                    compat = oled or incell
                    pc = prix_client(min(nombre(r["prix_ttc"]) for r in compat), piece) if compat else None
                    po = prix_client(min(nombre(r["prix_ttc"]) for r in orig), piece) if orig else None
                    if pc is not None and po is not None and pc < po:
                        prix[piece] = {"Qualité compatible": pc, "Qualité origine": po}
                    else:
                        prix[piece] = po if po is not None else pc
                else:
                    orig = [r for r in rows if r["qualite"].strip() == "Origine"]
                    base = orig or rows
                    prix[piece] = prix_client(min(nombre(r["prix_ttc"]) for r in base), piece)
            prix.setdefault("desoxydation", None)
            if all(v is None for v in prix.values()):
                continue  # modèle absent du catalogue fournisseur : on ne l'affiche pas
            out[marque][modele] = prix
    return out

def fusionner(chemin_json, releve):
    t = json.load(open(chemin_json, encoding="utf-8"))
    pieces_connues = list(t["reparations"].keys())
    for marque, modeles in releve.items():
        mid = slug(marque)
        m = next((x for x in t["marques"] if x["id"] == mid), None)
        if not m:
            m = {"id": mid, "nom": marque, "modeles": []}
            t["marques"].append(m)
        m.pop("bientot", None)
        for nom, prix in modeles.items():
            nom_complet = nom if nom.lower().startswith(marque.lower()) or marque != "Samsung" else nom
            existant = next((x for x in m["modeles"] if x["nom"] == nom_complet), None)
            entree = {"id": slug(f"{marque}-{nom}"), "nom": nom_complet, "annee": annee(nom),
                      "prix": {p: prix.get(p) for p in pieces_connues}}
            if existant:
                existant.update(entree)
            else:
                m["modeles"].append(entree)
        def rang(nom):
            if "Ultra" in nom or "Fold" in nom: return 0
            if "+" in nom or "Flip" in nom: return 1
            if " FE" in nom: return 3
            return 2
        m["modeles"].sort(key=lambda x: (-x["annee"], rang(x["nom"]), x["nom"]))
    t["_releve"] = f"Apple : prix recalculés le 01/12/2026 (pièce Utopya TTC + forfait main-d'œuvre GCS, arrondi en 9). Android : relevé Utopya importé le {date.today():%d/%m/%Y} par scripts/importer-tarifs-utopya.py (pièce TTC × {COEF} + forfait, arrondi en 9). null = sur devis."
    json.dump(t, open(chemin_json, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return t

if __name__ == "__main__":
    fichiers = sys.argv[1:]
    if not fichiers:
        sys.exit(__doc__)
    releve = construire(charger(fichiers))
    t = fusionner("data/tarifs-reparation.json", releve)
    for marque, modeles in releve.items():
        print(f"\n{marque} : {len(modeles)} modèles")
        for nom, prix in modeles.items():
            def f(v):
                return "devis" if v is None else (f"{v['Qualité compatible']}/{v['Qualité origine']}" if isinstance(v, dict) else str(v))
            print(f"  {nom:18} écran {f(prix.get('ecran')):8} batt {f(prix.get('batterie')):5} conn {f(prix.get('connecteur-charge')):5} vitre {f(prix.get('vitre-arriere')):5} camAR {f(prix.get('camera-arriere')):5} camAV {f(prix.get('camera-avant')):5} HP {f(prix.get('haut-parleur')):5} bout {f(prix.get('boutons')):5} lent {f(prix.get('lentille-camera'))}")
