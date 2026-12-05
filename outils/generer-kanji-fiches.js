// Fabrique data-kanji-fiches.js : les fiches de la partie « Kanji ».
//   node outils/generer-kanji-fiches.js [chemin/vers/JMdict_e]
// (JMdict_e : https://www.edrdg.org/pub/Nihongo/JMdict_e.gz, décompressé ; sans lui, le
// vocabulaire n'est cherché que parmi les mots du site, dans data-mots.js)
// Sources :
//   - KANJIDIC2 et KRADFILE (via data-kanji.js) : lectures, sens, traits, clé, éléments ;
//   - le niveau JLPT tel que l'affiche Jisho (listes de Jonathan Waller), relevé dans outils/jlpt-jisho.json ;
//   - JMdict (via data-mots.js) : le vocabulaire courant qui contient le kanji ;
//   - KanjiVG (Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net) : le tracé et l'ordre des traits,
//     téléchargé depuis https://github.com/KanjiVG/kanjivg (copie gardée dans outils/kanjivg/).
// Ce sont les données qu'utilise Jisho. La phrase d'exemple est une ligne de chanson
// déjà citée sur le site (on n'ajoute aucune citation) : on la retrouve dans les fiches
// de grammaire par son point et son texte.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const racine = path.join(__dirname, "..");

// Kanji traités, et la ligne de chanson qui les illustre : [point de grammaire, ligne sans furigana]
// Vocabulaire choisi pour chaque kanji : [mot, lecture, sens en français, lecture irrégulière ?].
// Chaque mot est vérifié dans JMdict (mot et lecture) ; le sens français résume le premier
// sens anglais de JMdict, qui est affiché à côté pour contrôle.
const VOCABULAIRE = {
  "大": [["大きい", "おおきい", "grand"], ["大切", "たいせつ", "précieux, important"], ["大好き", "だいすき", "adorer, aimer beaucoup"],
         ["大丈夫", "だいじょうぶ", "ça va, sans problème"], ["大地", "だいち", "la terre, le sol"], ["大人", "おとな", "adulte", true]],
  "人": [["人", "ひと", "personne, quelqu'un"], ["人生", "じんせい", "la vie (d'une personne)"], ["人間", "にんげん", "être humain"],
         ["日本人", "にほんじん", "Japonais, Japonaise"], ["一人", "ひとり", "une personne ; seul", true], ["二人", "ふたり", "deux personnes", true]],
  "日": [["日", "ひ", "jour ; soleil"], ["毎日", "まいにち", "chaque jour"], ["日本", "にほん", "le Japon"],
         ["誕生日", "たんじょうび", "anniversaire"], ["今日", "きょう", "aujourd'hui", true], ["明日", "あした", "demain", true]],
  "見": [["見る", "みる", "voir, regarder"], ["見える", "みえる", "être visible, se voir"], ["見せる", "みせる", "montrer"],
         ["見つける", "みつける", "trouver"], ["意見", "いけん", "avis, opinion"]],
  "生": [["生きる", "いきる", "vivre"], ["生まれる", "うまれる", "naître"], ["人生", "じんせい", "la vie (d'une personne)"],
         ["先生", "せんせい", "professeur"], ["学生", "がくせい", "étudiant, élève"], ["生活", "せいかつ", "la vie quotidienne"]],
  "空": [["空", "そら", "ciel"], ["青空", "あおぞら", "ciel bleu"], ["空気", "くうき", "air ; ambiance"],
         ["空港", "くうこう", "aéroport"], ["空く", "すく", "se vider, être moins plein"]],
};

// Origine du caractère (字源), résumée en français d'après le Wiktionnaire japonais, qui cite
// ses sources savantes (季旭昇『説文新証』 surtout), et le Wiktionnaire anglais (« Glyph origin »).
// [type, explication, ouvrage cité par le Wiktionnaire]
const ORIGINES = {
  "大": ["Pictogramme (象形)", "une personne debout, vue de face. On l'explique souvent par une personne qui écarte bras et jambes, mais les formes anciennes ne montrent pas de bras tendus.", "季旭昇『説文新証』(2014), p. 763-764"],
  "人": ["Pictogramme (象形)", "une personne debout, vue de profil. À gauche d'un autre élément, il s'écrit 亻.", "季旭昇『説文新証』(2014), p. 630"],
  "日": ["Pictogramme (象形)", "le soleil. Le trait du milieu sert à le distinguer d'autres caractères, comme 口.", "季旭昇『説文新証』(2014), p. 531"],
  "見": ["Idéogramme composé (会意)", "目 (l'œil) au-dessus d'une personne agenouillée : un personnage dont la tête est un grand œil, qui regarde.", "裘錫圭『文字学概要』(1988), p. 131 ; 季旭昇『説文新証』(2014), p. 694"],
  "生": ["Pictogramme (象形)", "une pousse qui sort de terre : 屮 (la pousse) au-dessus de 一 (le sol).", "季旭昇『説文新証』(2014), p. 506"],
  "空": ["Idéophonogramme (形声)", "穴 (le trou, la grotte) donne le sens, 工 donne la prononciation. Le sens premier est « trou ».", "何琳儀『戦国古文字典』(1998), p. 414 ; 李学勤主編『字源』(2012), p. 667"],
};

const FICHES = {
  "大": ["の (sujet d'une relative)", "見たことのない大地を走る 走る"],
  "人": ["Adjectifs en な", "好きな人の唇奪う"],
  "日": ["〜より / 〜のほうが", "あの日よりも少し遠くで"],
  "見": ["何か / 何も", "僕らは何も見えない"],
  "生": ["を", "今を生きる"],
  "空": ["Proposition relative", "空の青さを知る人よ"],
};

function charger(fichier, noms) {
  let code = fs.readFileSync(path.join(racine, fichier), "utf8");
  for (const n of noms) code = code.replace(new RegExp("^const " + n + " ", "m"), "globalThis." + n + " ");
  eval(code);
}
charger("data-kanji.js", ["KANJI", "OUVRAGES_KANJI"]);
charger("data-mots.js", ["MOTS"]);

// JMdict complet (anglais), si on le donne : on n'en garde que les entrées utiles.
const JMDICT = [];
if (process.argv[2]) {
  const voulus = new Set(Object.values(VOCABULAIRE).flat().map((v) => v[0]));
  const decoder = (t) => t.replace(/&([a-z0-9-]+);/g, "$1");
  for (const bloc of fs.readFileSync(process.argv[2], "utf8").split("<entry>")) {
    const k = [...bloc.matchAll(/<keb>([^<]+)<\/keb>/g)].map((m) => m[1]);
    if (!k.some((x) => voulus.has(x))) continue;
    const r = [...bloc.matchAll(/<reb>([^<]+)<\/reb>/g)].map((m) => m[1]);
    const sens = bloc.split("<sense>").slice(1).map((x) => [...x.matchAll(/<gloss>([^<]+)<\/gloss>/g)].map((m) => decoder(m[1])).join("; "));
    JMDICT.push({ k, r, s: sens.map((g) => ({ g })) });
  }
}

const dossierVG = path.join(__dirname, "kanjivg");
fs.mkdirSync(dossierVG, { recursive: true });
function kanjiVG(k) {
  const nom = k.codePointAt(0).toString(16).padStart(5, "0") + ".svg";
  const fichier = path.join(dossierVG, nom);
  if (!fs.existsSync(fichier)) {
    execFileSync("curl", ["-sSf", "-o", fichier, "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/" + nom]);
  }
  const svg = fs.readFileSync(fichier, "utf8");
  const traits = [...svg.matchAll(/<path id="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"/g)]
    .sort((a, b) => a[1] - b[1]).map((m) => m[2]);
  const numeros = [...svg.matchAll(/<text transform="matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)">(\d+)<\/text>/g)]
    .sort((a, b) => a[3] - b[3]).map((m) => [Number(m[1]), Number(m[2])]);
  return { traits, numeros };
}

const JLPT = JSON.parse(fs.readFileSync(path.join(__dirname, "jlpt-jisho.json"), "utf8"));
const niveauJisho = (k) => ["N5", "N4", "N3", "N2", "N1"].find((n) => JLPT[n] && JLPT[n].includes(k)) || null;

const sortie = {};
for (const [k, exemple] of Object.entries(FICHES)) {
  const info = KANJI[k];
  if (!info) throw new Error("Absent de KANJIDIC2 : " + k);
  const vg = kanjiVG(k);
  if (vg.traits.length !== info.traits) console.warn(`${k} : ${vg.traits.length} traits dans KanjiVG, ${info.traits} dans KANJIDIC2`);
  const vocabulaire = [];
  for (const [mot, lecture, fr, irregulier] of VOCABULAIRE[k]) {
    const entree = [...JMDICT, ...MOTS].find((m) => m.k.includes(mot) && m.r.includes(lecture));
    if (!entree) { console.warn(`${k} : ${mot} (${lecture}) absent des mots du site, ignoré`); continue; }
    vocabulaire.push({ mot, lecture, fr, en: entree.s[0].g, ...(irregulier ? { irregulier: true } : {}) });
  }
  sortie[k] = {
    on: info.on, kun: info.kun, traits: info.traits, radical: info.radical,
    fr: info.fr || [], en: info.en || [], classe: info.classe || null, frequence: info.frequence || null,
    niveau: niveauJisho(k), elements: info.elements || [],
    origine: ORIGINES[k] || null,
    trace: vg.traits, numeros: vg.numeros, vocabulaire, exemple,
  };
}

const entete = `// Fiches de la partie « Kanji » : FABRIQUÉ par outils/generer-kanji-fiches.js, ne pas modifier à la main.
// Lectures, sens, traits, clé : KANJIDIC2 et KRADFILE ; vocabulaire : JMdict ; niveau JLPT : Jisho (listes de J. Waller).
// Propriété de l'Electronic Dictionary Research and Development Group (EDRDG), licence CC BY-SA 4.0 :
// https://www.edrdg.org/edrdg/licence.html
// Origine : résumé du Wiktionnaire (ja et en, CC BY-SA 4.0).
// Tracé et ordre des traits : KanjiVG, Ulrich Apel, licence CC BY-SA 3.0 : https://kanjivg.tagaini.net
`;
fs.writeFileSync(path.join(racine, "data-kanji-fiches.js"),
  entete + "const KANJI_FICHES = {\n" + Object.entries(sortie).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n};\n");
console.log(Object.keys(sortie).length, "fiches");
