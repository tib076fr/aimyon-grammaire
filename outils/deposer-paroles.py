#!/usr/bin/env python3
"""Dépose les paroles complètes dans le compte Supabase (page paroles.html).

Lit les fichiers .txt d'un dossier (par défaut paroles-locales/, ou le dossier
paroles/ du dépôt privé aimyon-paroles) et les envoie un par un à la fonction
deposer_paroles (voir outils/sql/paroles.sql). Le jeton n'est pas ici : le
proxy de l'environnement Claude l'ajoute dans l'en-tête x-claude-token.

Avec --traductions, dépose des traductions (fichiers <titre>-FR.txt) sous le
titre « traduction:<titre> » : la page paroles les copie dans « Ma traduction ».
Avec --furigana, dépose les paroles annotées ｜漢字《かんじ》 (outils/furigana-paroles.py)
sous le titre « furigana:<titre> ».

Usage : python3 outils/deposer-paroles.py [--traductions | --furigana] [dossier]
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
    args = sys.argv[1:]
    traductions = "--traductions" in args
    furigana = "--furigana" in args
    args = [a for a in args if a not in ("--traductions", "--furigana")]
    dossier = args[0] if args else os.path.join(RACINE, "paroles-locales")
    fichiers = sorted(f for f in os.listdir(dossier) if f.endswith(".txt"))
    total = None
    for nom in fichiers:
        texte = open(os.path.join(dossier, nom), encoding="utf8").read().replace("\r", "").strip()
        titre = nom[:-4]
        if traductions:
            titre = "traduction:" + (titre[:-3] if titre.endswith("-FR") else titre)
        elif furigana:
            titre = "furigana:" + titre
        total = deposer(titre, texte)
    print(f"{len(fichiers)} chanson(s) envoyée(s) ; {total} au total dans le compte")


if __name__ == "__main__":
    main()
