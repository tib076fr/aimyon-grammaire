#!/usr/bin/env python3
"""Fabrique dico/mots-00.js … mots-31.js : tous les mots de JMdict qui contiennent au moins un des kanji
de la partie Kanji (listes JLPT de Jisho), pour la section « Tous les mots » des fiches.

Usage :
  curl -O https://www.edrdg.org/pub/Nihongo/JMdict.gz && gunzip JMdict.gz   # version multilingue
  python3 outils/generer-dico.py JMdict

Chaque mot : [écriture, lecture, sens, drapeaux] ; drapeaux : 1 = mot courant (marques de fréquence de JMdict),
2 = sens en français (sinon en anglais). Un mot est rangé dans le fichier de chacun de ses kanji
(numéro = code du kanji modulo 32) : une fiche ne charge que le fichier de son kanji.
JMdict : Electronic Dictionary Research and Development Group, CC BY-SA 4.0.
"""
import json, os, re, sys, html

NB = 32
racine = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
jlpt = json.load(open(os.path.join(racine, "outils", "jlpt-jisho.json"), encoding="utf-8"))
KANJI = {k for n in ("N5", "N4", "N3", "N2", "N1") for k in jlpt[n]}

texte = open(sys.argv[1], encoding="utf-8").read()
# Entités de JMdict (&n; …) : on n'en garde que le nom
texte = re.sub(r"&(?!(?:amp|lt|gt|quot|apos);)([a-zA-Z0-9-]+);", r"\1", texte)
MAUVAIS = {"rK", "iK", "oK", "sK", "ateji"}  # formes rares, irrégulières ou désuètes


def coupe(t, n=80):
    return t if len(t) <= n else t[: n - 1].rstrip(" ,;") + "…"


def rang(pris):
    # nfXX : rang de fréquence (01 = plus fréquent) ; sinon 50
    nf = [int(p[2:]) for p in pris if p.startswith("nf")]
    return min(nf) if nf else 50


fichiers = [[] for _ in range(NB)]
total = 0
for e in re.findall(r"<entry>(.*?)</entry>", texte, re.S):
    kes = re.findall(r"<k_ele>(.*?)</k_ele>", e, re.S)
    if not kes:
        continue
    choix = None
    for ke in kes:
        keb = re.search(r"<keb>([^<]+)</keb>", ke).group(1)
        infos = set(re.findall(r"<ke_inf>([^<]+)</ke_inf>", ke))
        if not infos & MAUVAIS:
            choix = (keb, re.findall(r"<ke_pri>([^<]+)</ke_pri>", ke))
            break
    if not choix:
        continue
    mot, pris = choix
    kanji = sorted({c for c in mot if c in KANJI})
    if not kanji:
        continue
    lecture = None
    for re_ in re.findall(r"<r_ele>(.*?)</r_ele>", e, re.S):
        if "<re_nokanji" in re_:
            continue
        restr = re.findall(r"<re_restr>([^<]+)</re_restr>", re_)
        if restr and mot not in restr:
            continue
        lecture = re.search(r"<reb>([^<]+)</reb>", re_).group(1)
        break
    if not lecture:
        continue
    fr = re.findall(r'<gloss xml:lang="fre">([^<]+)</gloss>', e)
    if fr:
        sens, drapeaux = coupe(", ".join(dict.fromkeys(html.unescape(g) for g in fr[:3]))), 2
    else:
        premier = re.search(r"<sense>(.*?)</sense>", e, re.S).group(1)
        en = re.findall(r"<gloss>([^<]+)</gloss>", premier)
        sens, drapeaux = coupe("; ".join(html.unescape(g) for g in en[:3])), 0
    if pris:
        drapeaux |= 1
    total += 1
    ligne = (0 if pris else 1, rang(pris), len(mot), [mot, lecture, sens, drapeaux])
    for n in {ord(k) % NB for k in kanji}:
        fichiers[n].append(ligne)

dossier = os.path.join(racine, "dico")
os.makedirs(dossier, exist_ok=True)
taille = 0
for n, lignes in enumerate(fichiers):
    lignes.sort(key=lambda l: l[:3])
    contenu = ("// FABRIQUÉ par outils/generer-dico.py, ne pas modifier à la main. JMdict (EDRDG), CC BY-SA 4.0,\n"
               "// https://www.edrdg.org/edrdg/licence.html. [écriture, lecture, sens, drapeaux : 1 courant, 2 sens français]\n"
               f"DICO_MOTS[{n}] = " + json.dumps([l[3] for l in lignes], ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(os.path.join(dossier, f"mots-{n:02d}.js"), "w", encoding="utf-8").write(contenu)
    taille += len(contenu.encode())
print(total, "mots ;", NB, "fichiers ;", round(taille / 1e6, 1), "Mo")
