"""Relève la section 字源 (origine du caractère) du Wiktionnaire japonais pour les kanji
de outils/jlpt-jisho.json, et l'écrit dans outils/kanji/wiktionnaire-jigen.json
(première ligne de la section, avec ses références). Contenu CC BY-SA 4.0.

    python3 outils/relever-wiktionnaire.py [dossier-cache]

Les pages sont demandées par lots de 40 à l'API, en respectant les limites du site
(pause entre les lots, nouvelle tentative après un refus 429)."""
import json, os, re, subprocess, sys, time, urllib.parse

ICI = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, "wiktionnaire-cache")
os.makedirs(CACHE, exist_ok=True)
AGENT = "aimyon-grammaire-kanji/0.1 (site d'apprentissage statique)"
listes = json.load(open(os.path.join(ICI, "jlpt-jisho.json"), encoding="utf-8"))
tous = "".join(listes[n] for n in ["N5", "N4", "N3", "N2", "N1"])
fichier = lambda k: os.path.join(CACHE, f"ja-{ord(k):05x}.txt")

reste = [k for k in tous if not os.path.exists(fichier(k)) and not os.path.exists(fichier(k) + ".absent")]
for i in range(0, len(reste), 40):
    lot = reste[i:i + 40]
    url = ("https://ja.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main"
           "&format=json&formatversion=2&titles=" + urllib.parse.quote("|".join(lot)))
    for essai in range(10):
        r = subprocess.run(["curl", "-s", "-A", AGENT, "-w", "\n%{http_code}", url], capture_output=True, text=True).stdout
        corps, code = r.rsplit("\n", 1)
        if code == "200":
            break
        time.sleep(30 * (essai + 1))
    else:
        sys.exit(f"Refusé par le Wiktionnaire (code {code}) : relancer plus tard, les pages déjà reçues sont gardées.")
    for p in json.loads(corps)["query"]["pages"]:
        if p.get("missing"):
            open(fichier(p["title"]) + ".absent", "w").close()
        else:
            open(fichier(p["title"]), "w", encoding="utf-8").write(p["revisions"][0]["slots"]["main"]["content"])
    print(f"{i + len(lot)} / {len(reste)}", flush=True)
    time.sleep(5)

jigen = {}
for k in tous:
    if not os.path.exists(fichier(k)):
        continue
    texte = open(fichier(k), encoding="utf-8").read()
    m = re.search(r"===\s*字源\s*===\n(.*?)(?=\n==|\Z)", texte, re.S)
    lignes = [l for l in m.group(1).split("\n") if l.startswith("*") and not l.startswith("**")] if m else []
    if lignes:
        jigen[k] = lignes[0]
json.dump(jigen, open(os.path.join(ICI, "kanji", "wiktionnaire-jigen.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(jigen), "origines relevées sur", len(tous))
