#!/usr/bin/env python3
"""Dépose les paroles complètes dans le compte Supabase (page paroles.html).

Lit les fichiers .txt d'un dossier (par défaut paroles-locales/, ou le dossier
paroles/ du dépôt privé aimyon-paroles) et les envoie un par un à la fonction
deposer_paroles (voir outils/sql/paroles.sql). Le jeton n'est pas ici : le
proxy de l'environnement Claude l'ajoute dans l'en-tête x-claude-token.

Usage : python3 outils/deposer-paroles.py [dossier]
"""
import json
import os
import sys
import urllib.request

SUPABASE = "https://frbqermnwxpobgpfnkds.supabase.co"
CLE_PUBLIQUE = "sb_publishable_h_CUYmqQttV7qe6D8KM-jQ_7ElPER3L"
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def deposer(titre, texte):
    corps = json.dumps({"p_titre": titre, "p_texte": texte}).encode("utf8")
    requete = urllib.request.Request(SUPABASE + "/rest/v1/rpc/deposer_paroles", data=corps, method="POST", headers={
        "apikey": CLE_PUBLIQUE, "Content-Type": "application/json", "User-Agent": "aimyon-grammaire-outils"})
    with urllib.request.urlopen(requete, timeout=30) as reponse:
        return json.loads(reponse.read())


def main():
    dossier = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RACINE, "paroles-locales")
    fichiers = sorted(f for f in os.listdir(dossier) if f.endswith(".txt"))
    total = None
    for nom in fichiers:
        texte = open(os.path.join(dossier, nom), encoding="utf8").read().strip()
        total = deposer(nom[:-4], texte)
    print(f"{len(fichiers)} chanson(s) envoyée(s) ; {total} au total dans le compte")


if __name__ == "__main__":
    main()
