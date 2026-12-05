// Fabrique les données de la partie « Kanji » :
//   data-kanji-liste.js            la liste de tous les kanji (caractère, niveau, sens) ;
//   data-kanji-n5.js … data-kanji-n1.js   les fiches complètes, un fichier par niveau
//                                  (chargé seulement quand on ouvre une fiche de ce niveau).
//
//   node outils/generer-kanji-fiches.js <dossier>
// où <dossier> contient, décompressés :
//   kanjidic2.xml  https://www.edrdg.org/kanjidic/kanjidic2.xml.gz
//   kradfile       https://www.edrdg.org/pub/Nihongo/kradfile.gz
//   JMdict_e       https://www.edrdg.org/pub/Nihongo/JMdict_e.gz
//
// Sources :
//   - KANJIDIC2 et KRADFILE (EDRDG, CC BY-SA 4.0) : lectures, sens, traits, clé, année d'école, fréquence, éléments ;
//   - JMdict (EDRDG, CC BY-SA 4.0) : le vocabulaire (mot, lecture, sens anglais), vérifié ou choisi par fréquence ;
//   - niveaux JLPT : ceux qu'affiche Jisho (listes de Jonathan Waller), relevés dans outils/jlpt-jisho.json ;
//   - tracés : KanjiVG (Ulrich Apel, CC BY-SA 3.0), copie dans outils/kanjivg/ (téléchargée si absente) ;
//   - origine (字源) : Wiktionnaire japonais (CC BY-SA 4.0), sections relevées dans outils/kanji/wiktionnaire-jigen.json,
//     résumées en français (automatiquement pour les idéophonogrammes simples, à la main dans outils/kanji/origines.tsv) ;
//   - choix faits à la main dans outils/kanji/ : vocabulaire.tsv (mots et sens en français),
//     sens.tsv (sens en français), elements.tsv (nom des éléments), extraits.tsv (lignes de chansons ajoutées pour les kanji), exemples.tsv (ligne choisie).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const racine = path.join(__dirname, "..");
const dossier = process.argv[2];
if (!dossier) { console.error("Usage : node outils/generer-kanji-fiches.js <dossier avec kanjidic2.xml, kradfile, JMdict_e>"); process.exit(1); }
const NIVEAUX = ["N5", "N4", "N3", "N2", "N1"];
const JLPT = JSON.parse(fs.readFileSync(path.join(__dirname, "jlpt-jisho.json"), "utf8"));
const NIVEAU = {};
for (const n of NIVEAUX) for (const k of JLPT[n]) if (!NIVEAU[k]) NIVEAU[k] = n;
const TOUS = Object.keys(NIVEAU);

const lireTsv = (nom) => {
  const f = path.join(__dirname, "kanji", nom);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((l) => l.split("\t")) : [];
};

// ---------- KANJIDIC2 et KRADFILE ----------
const KD = {};
for (const bloc of fs.readFileSync(path.join(dossier, "kanjidic2.xml"), "utf8").split("<character>").slice(1)) {
  const lit = bloc.match(/<literal>(.+?)<\/literal>/)[1];
  if (!NIVEAU[lit]) continue;
  const tous = (re) => [...bloc.matchAll(re)].map((m) => m[1]);
  const un = (re) => { const m = bloc.match(re); return m ? Number(m[1]) : null; };
  KD[lit] = {
    on: tous(/<reading r_type="ja_on">([^<]+)<\/reading>/g), kun: tous(/<reading r_type="ja_kun">([^<]+)<\/reading>/g),
    en: tous(/<meaning>([^<]+)<\/meaning>/g), fr: tous(/<meaning m_lang="fr">([^<]+)<\/meaning>/g),
    traits: un(/<stroke_count>(\d+)<\/stroke_count>/), radical: un(/<rad_value rad_type="classical">(\d+)<\/rad_value>/),
    classe: un(/<grade>(\d+)<\/grade>/), frequence: un(/<freq>(\d+)<\/freq>/),
  };
}
// Sens français de KANJIDIC2 mis en forme : sans les « radical … (no. N) » (la clé est déjà sur la fiche) ni « (kokuji) »,
// puissances de dix en exposant (10**12 -> 10¹²), grands nombres avec espace (10000 -> 10 000), « œ » (cœur, œil, sœur…).
const EXPOSANTS = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
function mettreEnFormeSens(liste) {
  return liste.filter((x) => !/^radical .*\(no\.? ?\d+\)$/.test(x) && x !== "(kokuji)")
    .map((x) => x.replace(/\s*\(radical [^)]*\)/, "")
      .replace(/10\*\*(\d+)/g, (m, e) => "10" + [...e].map((c) => EXPOSANTS[c]).join(""))
      .replace(/\b(\d{1,3})(\d{3})\b/g, "$1 $2").replace(/^1 000 milliards$/, "mille milliards")
      .replace(/oe(?=u|il)/g, "œ").replace(/foetus/g, "fœtus"));
}
for (const k in KD) KD[k].fr = mettreEnFormeSens(KD[k].fr);
// Sens en français écrits à la main (sens.tsv) : pour les kanji que KANJIDIC2 ne traduit pas en français,
// ou pour remplacer ses sens quand leur ordre ou leur formulation ne conviennent pas.
for (const [k, sens] of lireTsv("sens.tsv")) if (KD[k]) KD[k].fr = sens.split(" ; ").map((x) => x.trim());
// KRADFILE remplace certaines formes de clé par un kanji courant qui les contient (汁 pour 氵, etc.,
// voir la documentation de KRADFILE) : on rétablit la forme réelle pour l'affichage.
const SUBSTITUTS_KRAD = { 化: "亻", 个: "𠆢", 并: "丷", 刈: "刂", 込: "辶", 尚: "⺌", 忙: "忄", 扎: "扌", 汁: "氵",
  犯: "犭", 艾: "艹", 邦: "阝", 阡: "阝", 老: "耂", 杰: "灬", 礼: "礻", 疔: "疒", 禹: "禸", 初: "衤", 買: "罒", 滴: "啇", 乞: "𠂉" };
const KRAD = {};
for (const l of new TextDecoder("euc-jp").decode(fs.readFileSync(path.join(dossier, "kradfile"))).split("\n")) {
  if (l.startsWith("#") || !l.includes(" : ")) continue;
  const [k, e] = l.split(" : ");
  KRAD[k.trim()] = [...new Set(e.trim().split(/\s+/).filter((x) => x !== k.trim()).map((x) => SUBSTITUTS_KRAD[x] || x))];
}

// ---------- JMdict : mots courants (index par kanji) et dictionnaire complet pour vérifier ----------
const decoder = (t) => t.replace(/&([a-z0-9-]+);/g, "$1");
const PRIORITE = new Set(["ichi1", "news1", "spec1", "spec2", "ichi2", "news2", "gai1"]);
const MOT = new Map(); // "mot|lecture" -> sens anglais
const COURANTS = {};   // kanji -> [[rang, longueur, mot, lecture, sens]]
for (const bloc of fs.readFileSync(path.join(dossier, "JMdict_e"), "utf8").split("<entry>").slice(1)) {
  const kebs = [...bloc.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)].map((m) => m[1]);
  if (!kebs.length) continue;
  const rebs = [...bloc.matchAll(/<reb>([^<]+)<\/reb>/g)].map((m) => m[1]);
  const sens = bloc.split("<sense>").slice(1).map((s) => [...s.matchAll(/<gloss>([^<]+)<\/gloss>/g)].map((m) => decoder(m[1])).slice(0, 5).join("; "));
  for (const k of kebs) {
    const keb = k.match(/<keb>([^<]+)<\/keb>/)[1];
    for (const r of rebs) if (!MOT.has(keb + "|" + r)) MOT.set(keb + "|" + r, sens[0]);
  }
  const k0 = kebs[0];
  const keb = k0.match(/<keb>([^<]+)<\/keb>/)[1];
  const pri = [...k0.matchAll(/<ke_pri>([^<]+)<\/ke_pri>/g)].map((m) => m[1]);
  if (!pri.some((p) => PRIORITE.has(p))) continue;
  const rang = Math.min(60, ...pri.filter((p) => p.startsWith("nf")).map((p) => Number(p.slice(2))));
  for (const c of new Set(keb)) if (NIVEAU[c]) (COURANTS[c] = COURANTS[c] || []).push([rang, keb.length, keb, rebs[0], sens[0]]);
}

// Vocabulaire choisi à la main (avec le sens en français) : kanji, mot, lecture, sens, « irr » si lecture irrégulière
const CHOIX = {};
for (const [k, mot, lecture, fr, irr] of lireTsv("vocabulaire.tsv")) {
  if (!mot.includes(k)) { console.warn(`vocabulaire.tsv : ${mot} ne contient pas ${k}, ignoré`); continue; }
  const en = MOT.get(mot + "|" + lecture);
  if (!en) { console.warn(`vocabulaire.tsv : ${mot} (${lecture}) absent de JMdict, ignoré`); continue; }
  (CHOIX[k] = CHOIX[k] || []).push({ mot, lecture, fr, en, ...(irr === "irr" ? { irregulier: true } : {}) });
}
// Sinon : les mots les plus fréquents de JMdict (sens anglais seulement)
function vocabulaireAuto(k) {
  const vus = new Set();
  return (COURANTS[k] || []).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .filter(([, , mot]) => !vus.has(mot) && vus.add(mot)).slice(0, 4)
    .map(([, , mot, lecture, en]) => ({ mot, lecture, fr: null, en }));
}

// ---------- Origine (字源) ----------
const JIGEN = fs.existsSync(path.join(__dirname, "kanji", "wiktionnaire-jigen.json"))
  ? JSON.parse(fs.readFileSync(path.join(__dirname, "kanji", "wiktionnaire-jigen.json"), "utf8")) : {};
const ORIGINES_MAIN = {};
for (const [k, type, texte, ouvrage] of lireTsv("origines.tsv")) ORIGINES_MAIN[k] = [type, texte, ouvrage || null];
const sansLiens = (t) => t.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{phoneme\|[^}]*\}\}/g, "").trim();
// Premier ouvrage cité par le Wiktionnaire (balises <ref>)
function ouvrageCite(ligne) {
  const m = ligne.match(/<ref[^>]*>([\s\S]*?)<\/ref>/);
  if (!m) return null;
  return sansLiens(m[1].split(/<br\s*\/?>/)[0]).replace(/\[https?:\/\/\S+ ([^\]]+)\]/g, "$1").replace(/<[^>]+>/g, "").replace(/。$/, "").trim();
}
// Sens des éléments qui portent le sens dans les idéophonogrammes, et la forme qu'ils prennent
// souvent dans un kanji (indiquée seulement si KRADFILE la relève dans ce kanji).
const SENS_ELEMENT = {
  水: ["l'eau", "氵"], 人: ["la personne", "亻"], 手: ["la main", "扌"], 心: ["le cœur", "忄"], 木: ["l'arbre, le bois"],
  言: ["la parole"], 糸: ["le fil"], 辵: ["la marche", "辶"], 艸: ["l'herbe", "艹"], 土: ["la terre"], 肉: ["la chair", "月"],
  口: ["la bouche"], 日: ["le soleil"], 貝: ["le coquillage, la richesse"], 金: ["le métal"], 女: ["la femme"], 宀: ["le toit"],
  阜: ["la colline", "阝"], 力: ["la force"], 火: ["le feu", "灬"], 衣: ["le vêtement", "衤"], 刀: ["le couteau", "刂"],
  竹: ["le bambou"], 石: ["la pierre"], 目: ["l'œil"], 示: ["l'autel, le divin", "礻"], 攴: ["l'action de frapper", "攵"],
  攵: ["l'action de frapper"], 頁: ["la tête"], 山: ["la montagne"], 車: ["le char"], 禾: ["la céréale"], 邑: ["la ville", "阝"],
  雨: ["la pluie"], 玉: ["le jade", "王"], 广: ["l'abri"], 彳: ["le chemin"], 巾: ["l'étoffe"], 犬: ["le chien", "犭"],
  疒: ["la maladie"], 隹: ["l'oiseau"], 馬: ["le cheval"], 田: ["le champ"], 走: ["la course"], 食: ["la nourriture"],
  米: ["le riz"], 足: ["le pied"], 羽: ["les plumes"], 酉: ["la jarre d'alcool"], 虫: ["l'insecte, le serpent"], 穴: ["le trou"],
  彡: ["les traits décoratifs"], 舟: ["le bateau"], 門: ["la porte"], 欠: ["la bouche ouverte"], 月: ["la lune"], 冫: ["la glace"],
  牛: ["le bœuf"], 尸: ["le corps"], 斗: ["la louche"], 戸: ["la porte"], 皿: ["le récipient"], 鬼: ["le revenant"],
  子: ["l'enfant"], 魚: ["le poisson"], 鳥: ["l'oiseau"], 耳: ["l'oreille"], 止: ["le pied"], 又: ["la main"],
  厂: ["la falaise"], 网: ["le filet", "罒"], 囗: ["l'enceinte"], 行: ["le carrefour"], 羊: ["le mouton"], 耒: ["la charrue"],
  音: ["le son"], 弓: ["l'arc"], 立: ["la personne debout"], 歹: ["les os, la mort"], 矢: ["la flèche"], 斤: ["la hache"],
  豕: ["le porc"], 革: ["le cuir"], 瓦: ["la tuile"], 殳: ["l'arme, l'action de frapper"], 片: ["la planche"], 風: ["le vent"],
  香: ["le parfum"], 黑: ["le noir"], 虍: ["le tigre"], 黍: ["le millet"], 匚: ["le coffre"], 卜: ["la divination"],
  戈: ["la hallebarde"], 寸: ["la main"], 角: ["la corne"], 鼎: ["le chaudron"], 耳: ["l'oreille"], 聿: ["le pinceau"], 疋: ["le pied"],
};
function element(x, k) {
  const s = SENS_ELEMENT[x];
  if (!s) return x;
  const forme = s[1] && s[1] !== x && (KRAD[k] || []).includes(s[1]) ? `, écrit ${s[1]} dans ce kanji` : "";
  return `${x} (${s[0]}${forme})`;
}
function nettoyer(ligne) {
  return sansLiens(ligne.replace(/<ref[^>]*\/>/g, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")).replace(/\{\{[^}]*\}\}/g, "");
}
// Idéophonogramme simple : « 形声。「A」+音符「B」。 »
function formeSimple(k, ligne) {
  const m = nettoyer(ligne).match(/^\*\s*形声(?:文字)?[、。]\s*「([^」\s（*]+)[^」]*」(?:（[^）]*）)?\s*[+＋]\s*(?:音符|声符)\s*「([^」\s（(]+)[^」]*」(?:。|\s*$)/);
  return m ? `${element(m[1], k)} donne le sens, ${m[2]} la prononciation.` : null;
}
function origine(k) {
  const ligne = JIGEN[k];
  const ouvrage = ligne ? ouvrageCite(ligne) : null;
  if (ORIGINES_MAIN[k]) return [ORIGINES_MAIN[k][0], ORIGINES_MAIN[k][1], ORIGINES_MAIN[k][2] || ouvrage];
  if (!ligne) return null;
  const simple = formeSimple(k, ligne);
  if (simple) return ["Idéophonogramme (形声)", simple, ouvrage];
  // Renvoi à une autre forme : « 「國」の略体 », « 來の異体字 »…
  const propre = nettoyer(ligne);
  let r = propre.match(/^\*\s*「?([^」\s])\s*」?\s*の(略体|略字|新字体|異体字|俗字)/);
  // « 「讀」の草書に由来する略体 … 讀#字源の項目を参照 » : même forme citée en tête et en renvoi
  if (!r) {
    const tete = propre.match(/^\*\s*「([^」\s])」/), renvoi = propre.match(/(\S)#字源/);
    const nature = propre.match(/略体|略字|新字体|異体字|俗字/);
    if (tete && renvoi && tete[1] === renvoi[1] && nature && !/[+＋]/.test(propre)) r = [null, tete[1], nature[0]];
  }
  if (r && r[1] !== k) {
    // Une variante ou une forme simplifiée a la même origine que la forme d'origine
    const type = /異体字|俗字/.test(r[2]) ? `Variante de ${r[1]} (異体字)` : `Forme simplifiée de ${r[1]} (略体)`;
    const cible = JIGEN[r[1]];
    if (ORIGINES_MAIN[r[1]]) return [type, ORIGINES_MAIN[r[1]][1], ORIGINES_MAIN[r[1]][2] || (cible && ouvrageCite(cible))];
    const suite = cible && formeSimple(k, cible);
    if (suite) return [type, suite, ouvrageCite(cible) || ouvrage];
  }
  return null;
}

// ---------- Lignes de chansons ----------
function charger(fichier, noms) {
  let code = fs.readFileSync(path.join(racine, fichier), "utf8");
  for (const n of noms) code = code.replace(new RegExp("^(const|let) " + n + " ", "m"), "globalThis." + n + " ");
  (0, eval)(code);
}
charger("data.js", ["POINTS"]);
for (const n of ["n5", "n4", "n3", "n2", "n1"]) charger(`data-${n}.js`, []);
charger("data-hors-jlpt.js", []);
const sansFurigana = (t) => t.replace(/\[[^\]]+\]/g, "").replace(/[{}]/g, "");
const LIGNES_SITE = [];
for (const p of POINTS) for (const ex of p.exemples) if (ex.chanson) LIGNES_SITE.push({ point: p.titre, ligne: sansFurigana(ex.japonais), court: !!ex.court });
const EXEMPLES_MAIN = {};
for (const [k, point, ligne] of lireTsv("exemples.tsv")) EXEMPLES_MAIN[k] = [point, ligne];
const EXTRAITS = lireTsv("extraits.tsv").map(([chanson, annee, japonais, traduction]) => ({ chanson, annee: Number(annee) || null, japonais, traduction }));
function exemple(k) {
  if (EXEMPLES_MAIN[k]) return { site: EXEMPLES_MAIN[k] };
  const site = LIGNES_SITE.filter((l) => l.ligne.includes(k)).sort((a, b) => a.court - b.court || a.ligne.length - b.ligne.length)[0];
  if (site) return { site: [site.point, site.ligne] };
  const extrait = EXTRAITS.find((e) => sansFurigana(e.japonais).includes(k));
  return extrait ? { extrait } : null;
}

// Chansons dont les paroles contiennent le kanji (titres seulement, sans citation) : lues dans
// paroles-locales/ (dossier personnel, voir outils/telecharger-paroles.py) s'il est là.
const PAROLES = {};
const dossierParoles = path.join(racine, "paroles-locales");
if (fs.existsSync(dossierParoles)) for (const f of fs.readdirSync(dossierParoles)) {
  if (f.endsWith(".txt")) PAROLES[f.slice(0, -4)] = fs.readFileSync(path.join(dossierParoles, f), "utf8");
}
const chansonsAvec = (k) => Object.keys(PAROLES).filter((t) => PAROLES[t].includes(k)).slice(0, 6);

// ---------- KanjiVG ----------
const dossierVG = path.join(__dirname, "kanjivg");
fs.mkdirSync(dossierVG, { recursive: true });
function kanjiVG(k) {
  const nom = k.codePointAt(0).toString(16).padStart(5, "0") + ".svg";
  const fichier = path.join(dossierVG, nom);
  if (!fs.existsSync(fichier)) execFileSync("curl", ["-sSf", "-o", fichier, "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/" + nom]);
  const svg = fs.readFileSync(fichier, "utf8");
  const traits = [...svg.matchAll(/<path id="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"/g)].sort((a, b) => a[1] - b[1]).map((m) => m[2]);
  const numeros = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)<\/text>/g)]
    .sort((a, b) => a[3] - b[3]).map((m) => [Number(m[1]), Number(m[2])]);
  return { traits, numeros };
}

// ---------- Écriture ----------
const entete = `// FABRIQUÉ par outils/generer-kanji-fiches.js, ne pas modifier à la main.
// Lectures, sens, traits, clé : KANJIDIC2 et KRADFILE ; vocabulaire : JMdict (EDRDG, CC BY-SA 4.0,
// https://www.edrdg.org/edrdg/licence.html). Niveaux JLPT : Jisho (listes de J. Waller).
// Tracés : KanjiVG, Ulrich Apel (CC BY-SA 3.0, https://kanjivg.tagaini.net).
// Origine : résumé du Wiktionnaire japonais (CC BY-SA 4.0).
`;
const liste = {};
const stats = { vocabMain: 0, origine: 0, exemple: 0, ecartTraits: [] };
for (const n of NIVEAUX) {
  const sortie = {};
  for (const k of JLPT[n]) {
    if (NIVEAU[k] !== n) continue;
    const kd = KD[k];
    if (!kd) { console.warn("Absent de KANJIDIC2 :", k); continue; }
    const vg = kanjiVG(k);
    if (vg.traits.length !== kd.traits) stats.ecartTraits.push(k);
    const vocabulaire = CHOIX[k] || vocabulaireAuto(k);
    if (CHOIX[k]) stats.vocabMain++;
    const o = origine(k); if (o) stats.origine++;
    const e = exemple(k); if (e) stats.exemple++;
    sortie[k] = { ...kd, niveau: n, elements: KRAD[k] || [], trace: vg.traits, numeros: vg.numeros, vocabulaire, origine: o, exemple: e,
      ...(e ? {} : { chansons: chansonsAvec(k) }) };
    // Lectures en kana sans okurigana (ひと.つ -> ひと) pour la recherche en kana ou en romaji, et tous les sens.
    const lectures = [...new Set([...kd.on, ...kd.kun].map((l) => l.split(".")[0].replace(/-/g, "")))].join(" ");
    liste[k] = [n, (kd.fr[0] || kd.en[0] || ""), lectures, (kd.fr.length ? kd.fr : kd.en).join(" ; "), (KRAD[k] || []).join("")];
  }
  fs.writeFileSync(path.join(racine, `data-kanji-${n.toLowerCase()}.js`), entete +
    `KANJI_FICHES[${JSON.stringify(n)}] = {\n` + Object.entries(sortie).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n};\n");
}
fs.writeFileSync(path.join(racine, "data-kanji-liste.js"), entete +
  "// La liste de tous les kanji : caractère -> [niveau, premier sens, lectures en kana, tous les sens, éléments (KRADFILE)].\n" +
  "// Les fiches sont dans data-kanji-n5.js … n1.js.\n" +
  "const KANJI_LISTE = " + JSON.stringify(liste) + ";\nconst KANJI_FICHES = {};\n" +
  "// Nom en français de chaque élément (outils/kanji/elements.tsv)\n" +
  "const ELEMENTS_NOMS = " + JSON.stringify(Object.fromEntries(lireTsv("elements.tsv").map(([e, nom]) => [e, nom]))) + ";\n");
console.log(Object.keys(liste).length, "kanji ; vocabulaire choisi à la main :", stats.vocabMain, "; origine :", stats.origine,
  "; exemple :", stats.exemple, "; traits KanjiVG ≠ KANJIDIC2 :", stats.ecartTraits.join(""));
