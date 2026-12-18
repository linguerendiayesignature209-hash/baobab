#!/usr/bin/env python3
"""Générateur de codes d'accès BIG RESET 2027.

Exemples (à lancer dans le dossier qui contient index.html) :
  python3 generer_codes.py --ess 50 --pre 50 --site . --prive ./codes_PRIVE.csv
  python3 generer_codes.py --ess 20 --site . --prive ./codes_PRIVE.csv     (ajoute 20 codes Essentiel)
Les codes déjà créés CONTINUENT de fonctionner : le script ajoute, il n'efface rien.
Pour tout recommencer à zéro : ajoute --reset (les anciens codes cesseront de marcher).

Le site ne reçoit que des empreintes (SHA-256) : les vrais codes ne sont que dans le fichier PRIVÉ.
Ne dépose jamais le fichier codes_PRIVE.csv sur le site.
"""
import argparse, csv, hashlib, json, os, re, secrets, sys, datetime

ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # sans 0 O 1 I L : plus facile à recopier
PREF = {"ess": "ESS", "pre": "PRE"}

def norm(code):
    return re.sub(r"[^A-Z0-9]", "", code.upper())

def h(code):
    return hashlib.sha256(norm(code).encode()).hexdigest()

def nouveau_code(prefix, deja):
    while True:
        c = prefix + "-" + "-".join("".join(secrets.choice(ALPHA) for _ in range(4)) for _ in range(3))
        if h(c) not in deja:
            return c

def lire_config(chemin):
    try:
        t = open(chemin, encoding="utf-8").read()
        return json.loads(t[t.index("=") + 1:t.rindex(";")])
    except Exception:
        return {}

def main():
    a = argparse.ArgumentParser()
    a.add_argument("--ess", type=int, default=0, help="nombre de codes Essentiel à créer")
    a.add_argument("--pre", type=int, default=0, help="nombre de codes Premium à créer")
    a.add_argument("--site", default=".", help="dossier du site (contient config.js)")
    a.add_argument("--prive", default="codes_PRIVE.csv", help="fichier privé des codes (à garder pour toi)")
    a.add_argument("--buy-url", default=None, help="lien de ta page d'achat")
    a.add_argument("--upgrade-url", default=None, help="lien pour passer à Premium")
    a.add_argument("--acces-libre", action="store_true", help="désactive le code (pour tes tests)")
    a.add_argument("--reset", action="store_true", help="efface les anciens codes")
    o = a.parse_args()
    cfgp = os.path.join(o.site, "config.js")
    cfg = {} if o.reset else lire_config(cfgp)
    keys = cfg.get("keys", {})
    lignes = []
    for plan, n in (("ess", o.ess), ("pre", o.pre)):
        for _ in range(n):
            c = nouveau_code(PREF[plan], keys)
            keys[h(c)] = plan
            lignes.append([c, "Essentiel" if plan == "ess" else "Premium", "", "", ""])
    cfg = {"accessRequired": not o.acces_libre, "buyUrl": o.buy_url or cfg.get("buyUrl", "#"),
           "upgradeUrl": o.upgrade_url or cfg.get("upgradeUrl", "#"), "keys": keys}
    with open(cfgp, "w", encoding="utf-8") as f:
        f.write("// Généré par outils/generer_codes.py. Ne contient que des empreintes, pas les vrais codes.\n")
        f.write("window.BR_CONFIG = " + json.dumps(cfg, ensure_ascii=False) + ";\n")
    nouveau = not os.path.exists(o.prive) or o.reset
    with open(o.prive, "w" if o.reset else "a", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        if nouveau:
            w.writerow(["Code", "Formule", "Vendu à (nom)", "Date de vente", "Contact"])
        w.writerows(lignes)
    print(f"{len(lignes)} code(s) créé(s) ; {len(keys)} code(s) actifs au total.")
    print("Fichier privé :", o.prive, "| Site mis à jour :", cfgp, "| accès par code :", cfg["accessRequired"])

if __name__ == "__main__":
    sys.exit(main())
