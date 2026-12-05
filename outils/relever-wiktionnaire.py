"""Relève la section 字源 (origine du caractère) du Wiktionnaire japonais pour les kanji
de outils/jlpt-jisho.json, et l'écrit dans outils/kanji/wiktionnaire-jigen.json
(première ligne de la section, avec ses références). Contenu CC BY-SA 4.0.
Quand une page renvoie à une autre forme (« 「國」の略体 », « 異体字 »…), la page de cette
forme est relevée aussi, pour que le générateur puisse reprendre son origine.

    python3 outils/relever-wiktionnaire.py [dossier-cache] [--export jawiktionary-…-pages-articles.xml.bz2]

Avec --export, les pages viennent de l'export public du Wiktionnaire (dumps.wikimedia.org),
sinon de l'API, par lots de 40, en respectant les limites du site (pause entre les lots,
nouvelle tentative après un refus 429)."""
import bz2, json, os, re, subprocess, sys, time, urllib.parse
import xml.etree.ElementTree as ET

ICI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
EXPORT = None
if "--export" in args:
    i = args.index("--export"); EXPORT = args[i + 1]; del args[i:i + 2]
CACHE = args[0] if args else os.path.join(ICI, "wiktionnaire-cache")
os.makedirs(CACHE, exist_ok=True)
AGENT = "aimyon-grammaire-kanji/0.1 (site d'apprentissage statique)"
listes = json.load(open(os.path.join(ICI, "jlpt-jisho.json"), encoding="utf-8"))
tous = "".join(listes[n] for n in ["N5", "N4", "N3", "N2", "N1"])
fichier = lambda k: os.path.join(CACHE, f"ja-{ord(k):05x}.txt")
manque = lambda ks: [k for k in ks if not os.path.exists(fichier(k)) and not os.path.exists(fichier(k) + ".absent")]


def depuis_export(ks):
    voulu = set(ks)
    for _, el in ET.iterparse(bz2.open(EXPORT), events=("end",)):
        if el.tag.endswith("}page"):
            ns = el.tag[:-4]
            t = el.findtext(ns + "title")
            if t in voulu:
                texte = el.find(".//" + ns + "text")
                if texte is not None and texte.text:
                    open(fichier(t), "w", encoding="utf-8").write(texte.text)
                    voulu.discard(t)
            el.clear()
    for t in voulu:
        open(fichier(t) + ".absent", "w").close()


def depuis_api(ks):
    for i in range(0, len(ks), 40):
        lot = ks[i:i + 40]
        url = ("https://ja.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main"
               "&format=json&formatversion=2&titles=" + urllib.parse.quote("|".join(lot)))
        for essai in range(10):
            r = subprocess.run(["curl", "-s", "-A", AGENT, "-w", "\n%{http_code}", url], capture_output=True, text=True).stdout
            corps, code = r.rsplit("\n", 1)
            if code == "200":
                break
            time.sleep(30 * (essai + 1))
        else:
            sys.exit(f"Refusé par le Wiktionnaire (code {code}) : relancer plus tard ou utiliser --export ; les pages reçues sont gardées.")
        for p in json.loads(corps)["query"]["pages"]:
            if p.get("missing"):
                open(fichier(p["title"]) + ".absent", "w").close()
            else:
                open(fichier(p["title"]), "w", encoding="utf-8").write(p["revisions"][0]["slots"]["main"]["content"])
        print(f"{i + len(lot)} / {len(ks)}", flush=True)
        time.sleep(5)


def telecharger(ks):
    ks = manque(ks)
    if ks:
        (depuis_export if EXPORT else depuis_api)(ks)


def premiere_ligne(k):
    if not os.path.exists(fichier(k)):
        return None
    texte = open(fichier(k), encoding="utf-8").read()
    m = re.search(r"===\s*字源\s*===\n(.*?)(?=\n==|\Z)", texte, re.S)
    # Une référence <ref>…</ref> peut s'étendre sur plusieurs lignes : on la remet sur une seule
    section = re.sub(r"<ref[^>/]*>[\s\S]*?</ref>", lambda r: r.group(0).replace("\n", " "), m.group(1)) if m else ""
    lignes = [l for l in section.split("\n") if l.startswith("*") and not l.startswith("**")] if m else []
    return lignes[0] if lignes else None


telecharger(tous)
jigen = {k: l for k in tous if (l := premiere_ligne(k))}
# Formes auxquelles renvoient les pages (« 「國」の略体 », « 來の異体字 »…)
RENVOI = re.compile(r"^\*\s*「?\[*([^\]」\s|])\]*\s*」?\s*の\[*(?:略体|略字|異体字|新字体|俗字)")
cibles = {m.group(1) for l in jigen.values() if (m := RENVOI.match(l))}
cibles |= {c for l in jigen.values() for c in re.findall(r"\[\[([^\]|#])#字源", l)}
cibles = sorted(cibles - set(tous))
telecharger(cibles)
for k in cibles:
    if (l := premiere_ligne(k)):
        jigen[k] = l
json.dump(jigen, open(os.path.join(ICI, "kanji", "wiktionnaire-jigen.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(jigen), "origines relevées :", sum(k in jigen for k in tous), "sur", len(tous), "kanji, et", len(cibles), "formes de renvoi")
