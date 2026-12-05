// ============================================================
//  PAGE KANJI : la liste des kanji par niveau (kanji.html) et la
//  fiche d'un kanji (kanji.html?k=<kanji>) : lectures, sens, ordre
//  des traits, une ligne de chanson du site, vocabulaire.
//  Données : data-kanji-fiches.js (KANJIDIC2, JMdict, KanjiVG).
// ============================================================

const zoneKanji = document.getElementById("zone-kanji");
const NIVEAUX = ["N5", "N4", "N3", "N2", "N1"];
// Tous les kanji, niveau par niveau (data-kanji-liste.js) ; les fiches d'un niveau
// sont chargées à la demande (data-kanji-n5.js … n1.js).
const LISTE_KANJI = Object.keys(KANJI_LISTE);
function chargerNiveau(niveau) {
  if (KANJI_FICHES[niveau]) return Promise.resolve();
  return new Promise((ok, erreur) => {
    const script = document.createElement("script");
    script.src = `data-kanji-${niveau.toLowerCase()}.js`;
    script.onload = ok;
    script.onerror = erreur;
    document.head.appendChild(script);
  });
}

// ---------- Tous les mots (JMdict, dico/mots-XX.js, chargés à la demande) ----------
const DICO_MOTS = {};
const DICO_NB = 32;
function chargerDico(k) {
  const n = k.codePointAt(0) % DICO_NB;
  if (DICO_MOTS[n]) return Promise.resolve(DICO_MOTS[n]);
  return new Promise((ok, erreur) => {
    const script = document.createElement("script");
    script.src = `dico/mots-${String(n).padStart(2, "0")}.js`;
    script.onload = () => ok(DICO_MOTS[n]);
    script.onerror = erreur;
    document.head.appendChild(script);
  });
}
const PAR_PAGE = 50;
function afficherDico(zone, k, mots) {
  const avec = mots.filter((m) => m[0].includes(k));
  const etat = { position: "contenant", courants: true, montres: PAR_PAGE };
  const positions = { contenant: "Contenant", debut: "Commençant par", fin: "Finissant par" };
  zone.innerHTML = `
    <div class="dico-controles">
      <div class="puces" role="group" aria-label="Position du kanji dans le mot">
        ${Object.entries(positions).map(([v, t]) => `<button type="button" class="puce" data-position="${v}" aria-pressed="${v === "contenant"}">${t} <span lang="ja">${k}</span></button>`).join("")}
      </div>
      <label class="interrupteur-dico"><input type="checkbox" class="dico-courants" checked> Mots courants seulement</label>
    </div>
    <p class="dico-compte reglage-aide" role="status"></p>
    <ul class="vocabulaire dico-liste"></ul>
    <button type="button" class="bouton-dico dico-plus" hidden>Afficher plus de mots</button>`;
  const liste = zone.querySelector(".dico-liste");
  const plus = zone.querySelector(".dico-plus");
  const garder = (m) => (!etat.courants || m[3] & 1) && (etat.position === "contenant"
    || (etat.position === "debut" ? m[0].startsWith(k) : m[0].endsWith(k)));
  function rendre() {
    const choisis = avec.filter(garder);
    const montres = choisis.slice(0, etat.montres);
    liste.innerHTML = montres.map((m) => `<li>
      <span class="voc-mot" lang="ja"><ruby>${furiganaAvecKanji(m[0], k)}<rt>${echapper(m[1])}</rt></ruby></span>
      <span class="voc-sens"${m[3] & 2 ? "" : ` lang="en"`}>${echapper(m[2])}${m[3] & 2 ? "" : ` <span class="badge-anglais" lang="fr">anglais</span>`}</span></li>`).join("");
    zone.querySelector(".dico-compte").textContent = `${choisis.length} mot${choisis.length > 1 ? "s" : ""}` +
      (choisis.length > montres.length ? ` (${montres.length} affichés)` : "");
    plus.hidden = choisis.length <= montres.length;
  }
  zone.addEventListener("click", (e) => {
    const puce = e.target.closest("[data-position]");
    if (puce) {
      etat.position = puce.dataset.position; etat.montres = PAR_PAGE;
      for (const p of zone.querySelectorAll("[data-position]")) p.setAttribute("aria-pressed", p === puce);
      rendre();
    } else if (e.target === plus) {
      const avant = etat.montres;
      etat.montres += PAR_PAGE * 2;
      rendre();
      const premier = liste.children[avant];
      if (premier) { premier.tabIndex = -1; premier.focus(); }
    }
  });
  zone.querySelector(".dico-courants").addEventListener("change", (e) => { etat.courants = e.target.checked; etat.montres = PAR_PAGE; rendre(); });
  rendre();
}
document.addEventListener("click", (e) => {
  const bouton = e.target.closest(".bouton-dico[data-k]");
  if (!bouton) return;
  const zone = bouton.closest(".zone-dico");
  bouton.disabled = true;
  bouton.textContent = "Chargement…";
  chargerDico(bouton.dataset.k).then((mots) => {
    afficherDico(zone, bouton.dataset.k, mots);
    zone.querySelector("[data-position]").focus();
  }, () => { zone.innerHTML = `<p>Les mots n'ont pas pu être chargés.</p>`; });
});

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
function lienParoles(titre) {
  return (typeof PAROLES !== "undefined" && PAROLES[titre])
    || "https://www.google.com/search?q=" + encodeURIComponent("あいみょん " + titre + " 歌詞");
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
        ${ex.point ? `· Grammaire : <a href="${lienFiche(ex.point)}"><span lang="ja">${echapper(ex.point.titre)}</span> ›</a>` : ""}</span></cite>
    </blockquote>`;
}

// Un élément (partie d'un kanji) : lien vers la liste des kanji qui le contiennent.
const elementsDe = (k) => [...(KANJI_LISTE[k][4] || "")];
function lienElement(e) {
  const n = LISTE_KANJI.filter((k) => elementsDe(k).includes(e)).length;
  return `<a class="element-lien" href="kanji.html?element=${encodeURIComponent(e)}"><span class="element-car" lang="ja">${echapper(e)}</span>
    <span class="element-nom">${echapper(ELEMENTS_NOMS[e] || "")}</span><span class="element-compte">${n} kanji</span></a>`;
}

function afficherListe() {
  // ?element=言 (ou plusieurs : ?element=言羊) : seulement les kanji qui contiennent tous ces éléments
  const elementsChoisis = [...new Set([...(new URLSearchParams(location.search).get("element") || "")])].filter((e) => ELEMENTS_NOMS[e]);
  document.title = (elementsChoisis.length ? `Kanji contenant ${elementsChoisis.join(" + ")} — ` : "") + "Kanji — Aimyon 文法";
  zoneKanji.innerHTML = `
    <div class="tete-kanji-liste">
      <h1>Kanji</h1>
      <p>Une fiche par kanji : lectures, sens, origine, ordre des traits, une ligne de chanson d'Aimyon quand il y en a une, et le vocabulaire courant qui l'utilise.</p>
      <p class="reglage-aide">${LISTE_KANJI.length} kanji. Le JLPT ne publie plus de liste officielle de kanji depuis 2010 ; les niveaux sont ceux qu'affiche Jisho, tirés des listes de Jonathan Waller.</p>
      ${elementsChoisis.length ? `
      <div class="filtre-element" role="region" aria-label="Filtre par élément">
        <p><strong>Kanji contenant</strong> ${elementsChoisis.map((e) => `<span class="element-choisi"><span lang="ja">${e}</span> (${echapper(ELEMENTS_NOMS[e])})${elementsChoisis.length > 1
          ? ` <a href="kanji.html?element=${encodeURIComponent(elementsChoisis.filter((x) => x !== e).join(""))}" aria-label="Retirer ${echapper(ELEMENTS_NOMS[e])}">×</a>` : ""}</span>`).join(" + ")}</p>
        ${(() => { // éléments présents dans ces kanji, pour affiner la recherche (comme la recherche par éléments de Jisho)
          const avec = LISTE_KANJI.filter((k) => elementsChoisis.every((e) => elementsDe(k).includes(e)));
          const compte = {};
          for (const k of avec) for (const e of elementsDe(k)) if (!elementsChoisis.includes(e)) compte[e] = (compte[e] || 0) + 1;
          const autres = Object.keys(compte).sort((a, b) => compte[b] - compte[a]);
          return autres.length ? `<details class="affiner-element"><summary>Affiner avec un autre élément (${autres.length})</summary>
            <ul class="puces-elements">${autres.map((e) => `<li><a href="kanji.html?element=${encodeURIComponent(elementsChoisis.join("") + e)}"
              title="${echapper(ELEMENTS_NOMS[e])}"><span lang="ja">${e}</span> <span class="element-nom">${echapper(ELEMENTS_NOMS[e])}</span> <span class="element-compte">${compte[e]}<span class="lecteur-ecran"> kanji</span></span></a></li>`).join("")}</ul></details>` : "";
        })()}
        <p>${elementsChoisis.filter((e) => KANJI_LISTE[e]).map((e) => `<a href="kanji.html?k=${encodeURIComponent(e)}">Fiche du kanji <span lang="ja">${e}</span> ›</a> · `).join("")}<a href="kanji.html">Tous les kanji</a></p>
      </div>` : ""}
      <div class="recherche-kanji">
      <label for="recherche-kanji">Chercher un kanji, une lecture ou un sens</label>
      <input type="search" id="recherche-kanji" autocomplete="off" spellcheck="false" autocapitalize="none" enterkeyhint="search"
        placeholder="人, ひと, hito, être humain…" aria-describedby="aide-recherche-kanji">
      <p id="aide-recherche-kanji" class="reglage-aide">Lectures en kana ou en romaji (hito, kou, shi ou si…).</p>
      </div>
      <div class="filtre-niveaux-kanji">
        <span class="etiquette-filtre" id="etiquette-niveaux-kanji">Niveau</span>
        <div class="puces" role="group" aria-labelledby="etiquette-niveaux-kanji">
          ${["Tous", ...NIVEAUX].map((n) => `<button type="button" class="puce${n === "Tous" ? "" : " puce-" + n}" data-niveau="${n}" aria-pressed="${n === "Tous"}">${n === "Tous" ? "Tous" : `<span class="pastille" aria-hidden="true"></span>${n}`}</button>`).join("")}
        </div>
      </div>
      <p id="compte-kanji" class="reglage-aide" role="status"></p>
    </div>
    ${NIVEAUX.map((n) => {
      const ks = LISTE_KANJI.filter((k) => KANJI_LISTE[k][0] === n);
      return `
    <section class="niveau-kanji" data-niveau="${n}" aria-labelledby="titre-${n}">
      <h2 id="titre-${n}">${n} <span class="compte-niveau">${ks.length} kanji</span></h2>
      <ul class="grille-kanji">
        ${ks.map((k) => `<li data-k="${k}"><a href="kanji.html?k=${encodeURIComponent(k)}">
          <span class="tuile-kanji" lang="ja">${k}</span><span class="tuile-sens">${echapper(KANJI_LISTE[k][1])}</span></a></li>`).join("")}
      </ul>
    </section>`;
    }).join("")}`;
  const champ = document.getElementById("recherche-kanji");
  const niveaux = new Set(); // niveaux cochés ; vide = tous
  const puces = zoneKanji.querySelectorAll(".filtre-niveaux-kanji .puce");
  for (const puce of puces) puce.addEventListener("click", () => {
    const n = puce.dataset.niveau;
    if (n === "Tous") niveaux.clear();
    else if (niveaux.has(n)) niveaux.delete(n);
    else niveaux.add(n);
    if (niveaux.size === NIVEAUX.length) niveaux.clear();
    for (const p of puces) p.setAttribute("aria-pressed", p.dataset.niveau === "Tous" ? !niveaux.size : niveaux.has(p.dataset.niveau));
    filtrer();
  });
  champ.addEventListener("input", filtrer);

  function filtrer() {
    const cherche = preparerRecherche(champ.value);
    let n = 0;
    for (const section of zoneKanji.querySelectorAll(".niveau-kanji")) {
      const niveauOk = !niveaux.size || niveaux.has(section.dataset.niveau);
      let visibles = 0;
      for (const li of section.querySelectorAll(".grille-kanji li")) {
        const ok = niveauOk && (!cherche || correspond(li.dataset.k, cherche))
          && elementsChoisis.every((e) => elementsDe(li.dataset.k).includes(e));
        li.hidden = !ok;
        if (ok) visibles++;
      }
      section.hidden = !visibles;
      n += visibles;
    }
    document.getElementById("compte-kanji").textContent = cherche || niveaux.size || elementsChoisis.length ? `${n} kanji trouvé${n > 1 ? "s" : ""}` : "";
  }
  if (elementsChoisis.length) filtrer();
}

// ---------- Recherche : kanji, sens (sans tenir compte des accents), lecture en kana ou en romaji ----------
const sansAccents = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Romaji comparable : Hepburn (si -> shi, tu -> tsu…), voyelles longues ramenées à une seule (voir romaji.js).
function romajiComparable(t) {
  return simplifierRomaji(t.toLowerCase()
    .replace(/[âā]/g, "a").replace(/[îī]/g, "i").replace(/[êē]/g, "e")
    .replace(/si/g, "shi").replace(/ti/g, "chi").replace(/tu/g, "tsu").replace(/(?<![sc])hu/g, "fu").replace(/zi/g, "ji")
    .replace(/sy([aou])/g, "sh$1").replace(/[tc]y([aou])/g, "ch$1").replace(/[zj]y([aou])/g, "j$1")
    .replace(/n'/g, "n"));
}
const LECTURES_ROMAJI = {};
for (const k of LISTE_KANJI) LECTURES_ROMAJI[k] = KANJI_LISTE[k][2].split(" ").filter(Boolean).map((l) => romajiComparable(kanaVersRomaji(l)));
const motsSeuls = (t) => " " + sansAccents(t).replace(/[^a-z0-9]+/g, " ").trim();
const SENS_MOTS = {};
for (const k of LISTE_KANJI) SENS_MOTS[k] = motsSeuls(KANJI_LISTE[k][3] || KANJI_LISTE[k][1]);
function preparerRecherche(valeur) {
  const q = valeur.trim();
  if (!q) return null;
  const kanji = [...q].filter((c) => KANJI_LISTE[c]);
  const kana = /^[\u3040-\u30ff\s]+$/.test(q);
  const latin = /^[a-zA-Z\u00c0-\u017f' -]+$/.test(q);
  return {
    kanji,
    texte: motsSeuls(q).trim(),
    romaji: kana ? romajiComparable(kanaVersRomaji(q)) : latin ? romajiComparable(q) : null,
  };
}
function correspond(k, c) {
  if (c.kanji.length) return c.kanji.includes(k);
  if (c.romaji && LECTURES_ROMAJI[k].some((l) => l.startsWith(c.romaji))) return true;
  return !!c.texte && SENS_MOTS[k].includes(" " + c.texte); // le sens doit commencer un mot (« eau » ne trouve pas « beau »)
}

function afficherKanji(k) {
  const f = KANJI_FICHES[KANJI_LISTE[k][0]][k];
  const index = LISTE_KANJI.indexOf(k);
  const exemple = !f.exemple ? null : f.exemple.site ? trouverExemple(...f.exemple.site)
    : { ...f.exemple.extrait, point: null };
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
                ? `<details class="kun-autres"><summary lang="fr">${kunAutres.length} ${kunAutres.length > 1 ? "autres lectures" : "autre lecture"}</summary>${kunAutres.map(lectureKun).join("・")}</details>` : ""}</dd></div>
          </dl>
          <ul class="kanji-meta">
            <li><span class="niveau">${f.niveau || "Hors JLPT"}</span></li>
            <li>${f.traits} traits</li>
            <li>Clé <span lang="ja">${clef}</span> (n° ${f.radical})</li>
            ${f.classe && f.classe <= 6 ? `<li>Appris en ${f.classe === 1 ? "1re" : f.classe + "e"} année de primaire au Japon</li>` : ""}
            ${f.frequence ? `<li>${f.frequence}<sup>e</sup> kanji le plus fréquent dans la presse</li>` : ""}
          </ul>
          ${f.origine ? `<p class="kanji-origine"><span class="etiquette">Origine</span> <strong>${echapper(f.origine[0])}</strong> : ${echapper(f.origine[1])}
            <span class="origine-source">D'après le Wiktionnaire (<a href="https://ja.wiktionary.org/wiki/${encodeURIComponent(k)}#字源" target="_blank" rel="noopener" hreflang="ja">japonais ↗</a>, <a href="https://en.wiktionary.org/wiki/${encodeURIComponent(k)}#Glyph_origin" target="_blank" rel="noopener" hreflang="en">anglais ↗</a>)${f.origine[2] ? `, qui cite <span lang="zh">${echapper(f.origine[2])}</span>` : ""}.</span></p>` : ""}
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

      ${!exemple && f.chansons && f.chansons.length ? `
      <section class="kanji-section k-chanson" aria-labelledby="titre-chanson">
        <h2 id="titre-chanson">Dans les chansons</h2>
        <p>On trouve ce kanji dans les paroles de :</p>
        <ul class="liste-chansons-kanji">${f.chansons.map((t) => `<li><a href="${echapper(urlSure(lienParoles(t)))}" target="_blank" rel="noopener"><span lang="ja">${htmlTitre(t)}</span> ↗</a></li>`).join("")}</ul>
      </section>` : ""}

      <section class="kanji-section k-vocabulaire" aria-labelledby="titre-vocabulaire">
        <h2 id="titre-vocabulaire">Vocabulaire</h2>
        <ul class="vocabulaire">
          ${f.vocabulaire.map((v) => `<li>
            <span class="voc-mot" lang="ja"><ruby>${furiganaAvecKanji(v.mot, k)}<rt>${echapper(v.lecture)}</rt></ruby></span>
            ${v.fr ? `<span class="voc-sens">${echapper(v.fr)}${v.irregulier ? ` <span class="badge-irregulier">lecture irrégulière</span>` : ""}</span>
            <span class="voc-en" lang="en">${echapper(v.en)}</span>` : `<span class="voc-sens" lang="en">${echapper(v.en)}</span>`}
          </li>`).join("")}
        </ul>
      </section>

      <section class="kanji-section k-dico" aria-labelledby="titre-dico">
        <h2 id="titre-dico">Tous les mots avec <span lang="ja">${k}</span></h2>
        <p class="reglage-aide">Tout JMdict : les mots courants d'abord, sens en français quand JMdict en donne un, sinon en anglais.</p>
        <div class="zone-dico"><button type="button" class="bouton-dico" data-k="${k}">Afficher les mots</button></div>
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

      ${f.elements.length ? `
      <section class="kanji-section kanji-elements" aria-labelledby="titre-elements">
        <h2 id="titre-elements">Éléments</h2>
        <p class="reglage-aide">Les parties qui composent ce kanji (KRADFILE). Choisissez-en une pour voir les autres kanji qui la contiennent.</p>
        <ul class="liste-elements">
          ${f.elements.map((e) => `<li>${lienElement(e)}</li>`).join("")}
        </ul>
      </section>` : ""}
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
if (demande && KANJI_LISTE[demande]) {
  chargerNiveau(KANJI_LISTE[demande][0]).then(() => afficherKanji(demande), () => {
    zoneKanji.innerHTML = `<p>La fiche n'a pas pu être chargée. <a href="kanji.html">Retour à la liste</a></p>`;
  });
} else afficherListe();
