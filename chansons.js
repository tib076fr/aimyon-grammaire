// ============================================================
//  CHANSONS : toutes les chansons, rangées par album. Un clic sur une
//  chanson déplie les points de grammaire qu'elle illustre, avec la
//  courte citation déjà présente sur la fiche.
// ============================================================

const filtres = {
  albums: new Set(), // albums cochés ; vide = tous
  texte: "",
  seulementCitees: false,
  avecAnecdote: false,
};
const zoneListe = document.getElementById("liste-chansons");
const zoneVideChansons = document.getElementById("vide-chansons");
const zoneCompteur = document.getElementById("compteur-chansons");
const champChansons = document.getElementById("recherche-chansons");

function echapper(texte) {
  return String(texte).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function enHtml(texte) {
  return echapper(texte)
    .replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>")
    .replace(/\{/g, "<mark>").replace(/\}/g, "</mark>");
}
function traductionHtml(texte) {
  return echapper(texte).replace(/\{/g, "<mark>").replace(/\}/g, "</mark>");
}

// Pour chaque chanson : les points qu'elle illustre, avec la citation
const PAR_CHANSON = {};
for (const point of POINTS) {
  for (const ex of point.exemples) {
    if (!ex.chanson) continue;
    const titre = ex.chanson.replace(" (album)", "");
    (PAR_CHANSON[titre] = PAR_CHANSON[titre] || []).push({ point, ex });
  }
}
const ORDRE_NIVEAUX = ["N5", "N4", "N3", "N2", "N1", "Hors JLPT"];
for (const liste of Object.values(PAR_CHANSON)) {
  liste.sort((a, b) => ORDRE_NIVEAUX.indexOf(a.point.niveau) - ORDRE_NIVEAUX.indexOf(b.point.niveau));
}

function sansAccentsMin(t) {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Anecdote d'une chanson (data-anecdotes.js), s'il y en a une
function anecdoteDe(titre) {
  return (typeof ANECDOTES !== "undefined" && ANECDOTES[titre]) || null;
}

function blocAnecdote(titre) {
  const a = anecdoteDe(titre);
  if (!a) return "";
  return `<div class="anecdote-chanson">
      <p class="etiquette">Anecdote</p>
      ${a.textes.map((t) => `<p>${echapper(t)}</p>`).join("")}
      <p class="sources">Sources : ${a.sources.map((s) =>
        `<a href="${echapper(urlSure(s.url))}" target="_blank" rel="noopener">${echapper(s.nom)} ↗</a>`).join(" · ")}</p>
    </div>`;
}

function correspond(titre, album) {
  if (filtres.albums.size && !filtres.albums.has(album.nom)) return false;
  if (filtres.seulementCitees && !PAR_CHANSON[titre]) return false;
  if (filtres.avecAnecdote && !anecdoteDe(titre)) return false;
  if (!filtres.texte) return true;
  const cherche = sansAccentsMin(filtres.texte);
  if (sansAccentsMin(titre).includes(cherche)) return true;
  // un mot des paroles citées dans les fiches (« 泣いている », ou en kana)
  const sansEspaces = filtres.texte.replace(/[\s　]/g, "");
  if (/[\u3040-\u30ff\u4e00-\u9fff\u3005]/.test(sansEspaces) && (PAR_CHANSON[titre] || []).some(({ ex }) => {
    const brut = ex.japonais.replace(/[{}]/g, "");
    return brut.replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "$1").includes(sansEspaces)
      || brut.replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "$2").includes(sansEspaces);
  })) return true;
  // le titre international officiel aussi (« marigold »)
  const international = typeof TITRES_INTERNATIONAUX !== "undefined" && TITRES_INTERNATIONAUX[titre];
  if (international && sansAccentsMin(international).includes(cherche)) return true;
  // recherche en romaji sur les titres en kana
  if (/^[a-z\s\-']+$/.test(cherche)) {
    const romaji = simplifierRomaji(kanaVersRomaji(titre));
    if (romaji && romaji.includes(simplifierRomaji(cherche))) return true;
  }
  return sansAccentsMin(album.nom).includes(cherche);
}

function carteChanson(titre, album) {
  const pochette = POCHETTES[titre];
  const image = (pochette && pochette.image) || album.image;
  const exemples = PAR_CHANSON[titre] || [];
  const disque = pochette ? `${pochette.type === "single" ? "Single" : "Album"} <span lang="ja">${echapper(pochette.disque)}</span>${pochette.annee ? " · " + echapper(pochette.annee) : ""}` : "";
  const id = "chanson-" + encodeURIComponent(titre).replace(/%/g, "");
  const liste = exemples.length
    ? `<ul class="points-chanson">${exemples.map(({ point, ex }) => `
        <li>
          <a class="point-chanson" href="fiches.html?p=${encodeURIComponent(point.titre)}">
            <span class="niveau niveau-${point.niveau.replace(/\s+/g, "-")}">${echapper(point.niveau)}</span>
            <span class="point-titre" lang="ja">${echapper(point.titre)}</span>
          </a>
          <p class="japonais" lang="ja">${enHtml(ex.japonais)}</p>
          <p class="traduction">${traductionHtml(ex.traduction)}</p>
        </li>`).join("")}
      </ul>`
    : `<p class="pas-encore">Aucune ligne de cette chanson n'est encore citée dans les fiches.</p>`;
  const paroles = PAROLES[titre]
    ? `<a class="lien-paroles" href="${echapper(urlSure(PAROLES[titre]))}" target="_blank" rel="noopener">Paroles complètes ↗</a>` : "";
  return `
    <article class="chanson" id="${id}">
      <button type="button" class="chanson-tete" aria-expanded="false" aria-controls="${id}-detail">
        ${image ? `<img class="chanson-pochette" src="${echapper(urlSure(image))}" alt="" width="64" height="64" loading="lazy" data-retirer="soi">` : `<span class="chanson-pochette sans-image" aria-hidden="true">♪</span>`}
        <span class="chanson-infos">
          <span class="chanson-titre" lang="ja">${htmlTitre(titre)}</span>
          <span class="chanson-disque">${disque}</span>
        </span>
        ${anecdoteDe(titre) ? `<span class="chanson-anecdote" title="Anecdote disponible" aria-label="Anecdote disponible">💬</span>` : ""}
        <span class="chanson-compte" title="Points de grammaire illustrés">${exemples.length}</span>
      </button>
      <div class="chanson-detail" id="${id}-detail" hidden>
        ${blocAnecdote(titre)}
        ${liste}
        ${paroles}
      </div>
    </article>`;
}

function afficherChansons() {
  const html = [];
  let nb = 0, nbCitees = 0;
  for (const album of ALBUMS) {
    const titres = album.chansons.filter((t) => correspond(t, album));
    if (!titres.length) continue;
    nb += titres.length;
    nbCitees += titres.filter((t) => PAR_CHANSON[t]).length;
    html.push(`
      <section class="album">
        <header class="album-tete">
          ${album.image ? `<img class="album-pochette" src="${echapper(urlSure(album.image))}" alt="" width="56" height="56" loading="lazy" data-retirer="soi">` : ""}
          <div>
            <h2 lang="ja">${echapper(album.nom)} <span class="compte">${titres.length}</span></h2>
            <p class="album-type">${echapper(album.type)}${album.annee ? " · " + echapper(album.annee) : ""}</p>
          </div>
        </header>
        <div class="grille-chansons">${titres.map((t) => carteChanson(t, album)).join("")}</div>
      </section>`);
  }
  zoneListe.innerHTML = html.join("");
  zoneVideChansons.hidden = nb > 0;
  zoneCompteur.textContent = `${nb} chanson${nb > 1 ? "s" : ""} · ${nbCitees} citée${nbCitees > 1 ? "s" : ""} dans les fiches`;
}

// Ouvrir / fermer une chanson
zoneListe.addEventListener("click", (e) => {
  const tete = e.target.closest(".chanson-tete");
  if (!tete) return;
  const ouvrir = tete.getAttribute("aria-expanded") !== "true";
  tete.setAttribute("aria-expanded", ouvrir);
  document.getElementById(tete.getAttribute("aria-controls")).hidden = !ouvrir;
});

// Albums : interrupteurs à choix multiple
const zoneAlbums = document.getElementById("filtre-albums");
function majAlbums() {
  for (const puce of zoneAlbums.children) {
    const v = puce.dataset.valeur;
    puce.setAttribute("aria-pressed", v === "Tous" ? !filtres.albums.size : filtres.albums.has(v));
  }
}
for (const valeur of ["Tous", ...ALBUMS.map((a) => a.nom)]) {
  const puce = document.createElement("button");
  puce.type = "button";
  puce.className = "puce";
  puce.dataset.valeur = valeur;
  puce.innerHTML = valeur === "Tous" ? "Tous les albums" : `<span lang="ja">${echapper(valeur)}</span>`;
  puce.addEventListener("click", () => {
    if (valeur === "Tous") filtres.albums.clear();
    else if (filtres.albums.has(valeur)) filtres.albums.delete(valeur);
    else filtres.albums.add(valeur);
    majAlbums();
    afficherChansons();
  });
  zoneAlbums.appendChild(puce);
}
majAlbums();

document.getElementById("filtre-anecdotes").addEventListener("change", (e) => {
  filtres.avecAnecdote = e.target.checked;
  afficherChansons();
});
document.getElementById("filtre-cites").addEventListener("change", (e) => {
  filtres.seulementCitees = e.target.checked;
  afficherChansons();
});
document.getElementById("formulaire-chansons").addEventListener("submit", (e) => {
  e.preventDefault();
  filtres.texte = champChansons.value.trim();
  champChansons.blur();
  afficherChansons();
});
champChansons.addEventListener("input", () => {
  if (!champChansons.value.trim() && filtres.texte) {
    filtres.texte = "";
    afficherChansons();
  }
});

afficherChansons();

// chansons.html?c=<titre> : ouvre directement cette chanson
const demandee = new URLSearchParams(location.search).get("c");
if (demandee) {
  const article = document.getElementById("chanson-" + encodeURIComponent(demandee).replace(/%/g, ""));
  if (article) {
    article.querySelector(".chanson-tete").click();
    article.scrollIntoView({ block: "start" });
  }
}
