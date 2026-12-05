// ============================================================
//  PAGE KANJI : la liste des kanji par niveau (kanji.html) et la
//  fiche d'un kanji (kanji.html?k=<kanji>) : lectures, sens, ordre
//  des traits, une ligne de chanson du site, vocabulaire.
//  Données : data-kanji-fiches.js (KANJIDIC2, JMdict, KanjiVG).
// ============================================================

const zoneKanji = document.getElementById("zone-kanji");
const LISTE_KANJI = Object.keys(KANJI_FICHES).sort((a, b) =>
  ["N5", "N4", "N3", "N2", "N1"].indexOf(KANJI_FICHES[a].niveau) - ["N5", "N4", "N3", "N2", "N1"].indexOf(KANJI_FICHES[b].niveau));

function echapper(texte) {
  return String(texte).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function sansMarques(texte) { return texte.replace(/[{}]/g, ""); }
function sansFurigana(texte) { return sansMarques(texte.replace(/\[[^\]]+\]/g, "")); }

// 漢字[かな] -> <ruby>, et le kanji de la fiche mis en valeur (hors furigana)
function furiganaAvecKanji(texte, kanji) {
  const html = echapper(sansMarques(texte)).replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
  return html.split(/(<rt>[^<]*<\/rt>)/).map((morceau) =>
    morceau.startsWith("<rt>") ? morceau : morceau.split(kanji).join(`<mark>${kanji}</mark>`)).join("");
}

const NIVEAUX = ["N5", "N4", "N3", "N2", "N1"];

// Lecture kun de KANJIDIC2 : « おお.きい » -> おお + きい (okurigana), « -り » -> 〜り
function lectureKun(lecture) {
  const debut = lecture.startsWith("-") ? "〜" : "";
  const fin = lecture.endsWith("-") ? "〜" : "";
  const [radical, okurigana] = lecture.replace(/^-|-$/g, "").split(".");
  return `<span class="lecture">${debut}${echapper(radical)}${okurigana ? `<span class="okurigana">${echapper(okurigana)}</span>` : ""}${fin}</span>`;
}

// Le kanji dessiné à partir de KanjiVG ; « jusqua » traits visibles, le dernier en couleur
function svgKanji(fiche, { jusqua = fiche.trace.length, numeros = false, nouveau = false, classe = "" } = {}) {
  const traits = fiche.trace.map((d, i) => {
    const etat = i >= jusqua ? "trait-a-venir" : nouveau && i === jusqua - 1 ? "trait-nouveau" : "trait-fait";
    return `<path class="${etat}" d="${d}" pathLength="1"/>`;
  }).join("");
  const nums = numeros
    ? fiche.numeros.map(([x, y], i) => `<text x="${x}" y="${y}">${i + 1}</text>`).join("")
    : nouveau ? (() => { const [x, y] = fiche.numeros[jusqua - 1]; return `<text class="numero-nouveau" x="${x}" y="${y}">${jusqua}</text>`; })() : "";
  return `<svg class="svg-kanji ${classe}" viewBox="0 0 109 109" aria-hidden="true" focusable="false">
    <path class="quadrillage" d="M54.5 0V109M0 54.5H109"/>${traits}<g class="numeros">${nums}</g></svg>`;
}

// La ligne de chanson choisie, retrouvée dans les fiches de grammaire
function trouverExemple(pointTitre, ligne) {
  const point = POINTS.find((p) => p.titre === pointTitre);
  const ex = point && point.exemples.find((e) => e.chanson && sansFurigana(e.japonais) === ligne);
  return ex ? { ...ex, point } : null;
}
// Les autres lignes du site qui contiennent ce kanji (une par chanson)
function autresExemples(kanji, sauf) {
  const vus = new Set([sauf]);
  const liste = [];
  for (const point of POINTS) for (const ex of point.exemples) {
    if (!ex.chanson || ex.court || !sansFurigana(ex.japonais).includes(kanji) || vus.has(ex.chanson)) continue;
    vus.add(ex.chanson);
    liste.push({ ...ex, point });
  }
  return liste.slice(0, 4);
}
function lienFiche(point) { return "fiches.html?p=" + encodeURIComponent(point.titre); }

function blocChanson(ex, kanji) {
  const titre = ex.chanson.replace(" (album)", "");
  const pochette = typeof POCHETTES !== "undefined" ? POCHETTES[titre] : null;
  const annee = ex.annee || (pochette && pochette.annee);
  const image = pochette
    ? `<img class="pochette-kanji" src="${echapper(urlSure(pochette.image))}" alt="" width="48" height="48" loading="lazy" data-retirer="soi">`
    : "";
  return `
    <blockquote class="chanson">
      <p class="japonais" lang="ja">${furiganaAvecKanji(ex.japonais, kanji)}</p>
      <p class="traduction">${echapper(sansMarques(ex.traduction))}</p>
      <cite>${image}<span>♪ <span lang="ja">${htmlTitre(ex.chanson)}</span>${annee ? ` (${annee})` : ""}
        · Grammaire : <a href="${lienFiche(ex.point)}"><span lang="ja">${echapper(ex.point.titre)}</span> ›</a></span></cite>
    </blockquote>`;
}

function afficherListe() {
  document.title = "Kanji — Aimyon 文法";
  zoneKanji.innerHTML = `
    <div class="tete-kanji-liste">
      <h1>Kanji</h1>
      <p>Une fiche par kanji : lectures, sens, ordre des traits, une ligne de chanson d'Aimyon où il apparaît, et le vocabulaire courant qui l'utilise.</p>
      <p class="reglage-aide">Premier essai : ${LISTE_KANJI.length} kanji. Le JLPT ne publie plus de liste officielle de kanji depuis 2010 ; les niveaux sont ceux qu'affiche Jisho, tirés des listes de Jonathan Waller.</p>
    </div>
    ${NIVEAUX.filter((n) => LISTE_KANJI.some((k) => KANJI_FICHES[k].niveau === n)).map((n) => `
    <section aria-labelledby="titre-${n}">
      <h2 id="titre-${n}">${n}</h2>
      <ul class="grille-kanji">
        ${LISTE_KANJI.filter((k) => KANJI_FICHES[k].niveau === n).map((k) => `<li><a href="kanji.html?k=${encodeURIComponent(k)}">
          <span class="tuile-kanji" lang="ja">${k}</span><span class="tuile-sens">${echapper(KANJI_FICHES[k].fr[0] || KANJI_FICHES[k].en[0])}</span></a></li>`).join("")}
      </ul>
    </section>`).join("")}`;
}

function afficherKanji(k) {
  const f = KANJI_FICHES[k];
  const index = LISTE_KANJI.indexOf(k);
  const exemple = trouverExemple(...f.exemple);
  const autres = autresExemples(k, exemple && exemple.chanson);
  const sens = (f.fr.length ? f.fr : f.en).slice(0, 3);
  const kunPrincipaux = f.kun.slice(0, 6);
  const kunAutres = f.kun.slice(6);
  const clef = String.fromCodePoint(0x2f00 + f.radical - 1); // bloc Unicode des 214 clés Kangxi
  document.title = `${k} — Kanji — Aimyon 文法`;

  zoneKanji.innerHTML = `
    <p class="fil-ariane"><a href="kanji.html">← Kanji</a></p>
    <article class="fiche fiche-kanji">
      <div class="kanji-haut">
      <div class="kanji-tete">
        <h1 class="kanji-grand"><span lang="ja">${k}</span><span class="lecteur-ecran"> : ${echapper(sens.join(", "))}</span></h1>
        <div class="kanji-infos">
          <p class="kanji-sens">${sens.map(echapper).join(" · ")}</p>
          <dl class="kanji-lectures">
            <div><dt><span class="badge-lecture" lang="ja">音</span> On</dt>
              <dd lang="ja">${f.on.map(echapper).join("・") || "—"}</dd></div>
            <div><dt><span class="badge-lecture badge-kun" lang="ja">訓</span> Kun</dt>
              <dd lang="ja">${kunPrincipaux.map(lectureKun).join("・") || "—"}${kunAutres.length
                ? `<details class="kun-autres"><summary lang="fr">${kunAutres.length} autres lectures</summary>${kunAutres.map(lectureKun).join("・")}</details>` : ""}</dd></div>
          </dl>
          <ul class="kanji-meta">
            <li><span class="niveau">${f.niveau || "Hors JLPT"}</span></li>
            <li>${f.traits} traits</li>
            <li>Clé <span lang="ja">${clef}</span> (n° ${f.radical})</li>
            ${f.classe && f.classe <= 6 ? `<li>Appris en ${f.classe === 1 ? "1re" : f.classe + "e"} année de primaire au Japon</li>` : ""}
            ${f.frequence ? `<li>${f.frequence}<sup>e</sup> kanji le plus fréquent dans la presse</li>` : ""}
          </ul>
          ${f.origine ? `<p class="kanji-origine"><span class="etiquette">Origine</span> <strong>${echapper(f.origine[0])}</strong> : ${echapper(f.origine[1])}
            <span class="origine-source">D'après le Wiktionnaire (<a href="https://ja.wiktionary.org/wiki/${encodeURIComponent(k)}#字源" target="_blank" rel="noopener" hreflang="ja">japonais ↗</a>, <a href="https://en.wiktionary.org/wiki/${encodeURIComponent(k)}#Glyph_origin" target="_blank" rel="noopener" hreflang="en">anglais ↗</a>), qui cite <span lang="zh">${echapper(f.origine[2])}</span>.</span></p>` : ""}
        </div>
      </div>

      <section class="kanji-section k-traits" aria-labelledby="titre-traits">
        <h2 id="titre-traits">Ordre des traits</h2>
        <div class="trace-anime">
          <div role="img" aria-label="${k} tracé trait par trait, ${f.traits} traits">${svgKanji(f, { numeros: true, classe: "svg-anime" })}</div>
          <button type="button" class="bouton-rejouer lien-hasard"><span aria-hidden="true">▶</span> Rejouer le tracé</button>
        </div>
        <ol class="etapes-traits">
          ${f.trace.map((_, i) => `<li><span class="lecteur-ecran">Trait ${i + 1} sur ${f.traits}</span>${svgKanji(f, { jusqua: i + 1, nouveau: true })}</li>`).join("")}
        </ol>
      </section>
      </div>

      <div class="kanji-bas">

      ${exemple ? `
      <section class="kanji-section k-chanson" aria-labelledby="titre-chanson">
        <h2 id="titre-chanson">Dans une chanson</h2>
        ${blocChanson(exemple, k)}
      </section>` : ""}

      <section class="kanji-section k-vocabulaire" aria-labelledby="titre-vocabulaire">
        <h2 id="titre-vocabulaire">Vocabulaire</h2>
        <ul class="vocabulaire">
          ${f.vocabulaire.map((v) => `<li>
            <span class="voc-mot" lang="ja"><ruby>${furiganaAvecKanji(v.mot, k)}<rt>${echapper(v.lecture)}</rt></ruby></span>
            <span class="voc-sens">${echapper(v.fr)}${v.irregulier ? ` <span class="badge-irregulier">lecture irrégulière</span>` : ""}</span>
            <span class="voc-en" lang="en">${echapper(v.en)}</span>
          </li>`).join("")}
        </ul>
      </section>

      ${autres.length ? `
      <section class="kanji-section k-autres" aria-labelledby="titre-autres">
        <h2 id="titre-autres">Ailleurs sur le site</h2>
        <ul class="autres-lignes">
          ${autres.map((ex) => `<li><p class="japonais" lang="ja">${furiganaAvecKanji(ex.japonais, k)}</p>
            <p class="autre-source">♪ <span lang="ja">${htmlTitre(ex.chanson)}</span> · <a href="${lienFiche(ex.point)}"><span lang="ja">${echapper(ex.point.titre)}</span> ›</a></p></li>`).join("")}
        </ul>
      </section>` : ""}
      </div>

      ${f.elements.length ? `<p class="kanji-elements"><span class="etiquette">Éléments</span> <span lang="ja">${f.elements.map(echapper).join("・")}</span></p>` : ""}
      <p class="sources">Sources : KANJIDIC2 et JMdict (EDRDG) · KanjiVG ·
        <a href="https://jisho.org/search/${encodeURIComponent(k)}%20%23kanji" target="_blank" rel="noopener">Jisho ↗</a> ·
        <a href="https://jpdb.io/kanji/${encodeURIComponent(k)}" target="_blank" rel="noopener">jpdb ↗</a> ·
        <a href="https://www.wanikani.com/kanji/${encodeURIComponent(k)}" target="_blank" rel="noopener">WaniKani ↗</a></p>
    </article>
    <nav class="navigation-fiche navigation-kanji" aria-label="Autres kanji">
      ${index > 0 ? `<a class="voisine precedente" href="kanji.html?k=${encodeURIComponent(LISTE_KANJI[index - 1])}"><span class="lecteur-ecran">Kanji précédent : </span><span aria-hidden="true">‹</span> <span lang="ja">${LISTE_KANJI[index - 1]}</span></a>` : "<span></span>"}
      ${index < LISTE_KANJI.length - 1 ? `<a class="voisine suivante" href="kanji.html?k=${encodeURIComponent(LISTE_KANJI[index + 1])}"><span class="lecteur-ecran">Kanji suivant : </span><span lang="ja">${LISTE_KANJI[index + 1]}</span> <span aria-hidden="true">›</span></a>` : "<span></span>"}
    </nav>`;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) animerTrace();
}

// Animation du tracé : chaque trait se dessine à son tour (API Web Animations,
// compatible avec la politique de sécurité qui interdit les styles en ligne).
function animerTrace() {
  const svg = zoneKanji.querySelector(".svg-anime");
  if (!svg) return;
  const traits = [...svg.querySelectorAll("path:not(.quadrillage)")];
  const numeros = svg.querySelector(".numeros");
  numeros.style.opacity = 0;
  traits.forEach((t, i) => t.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { duration: 550, delay: 250 + i * 650, fill: "both", easing: "ease-in-out" }));
  numeros.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 250 + traits.length * 650, fill: "forwards" });
}
document.addEventListener("click", (e) => { if (e.target.closest(".bouton-rejouer")) animerTrace(); });

const demande = new URLSearchParams(location.search).get("k");
if (demande && KANJI_FICHES[demande]) afficherKanji(demande);
else afficherListe();
