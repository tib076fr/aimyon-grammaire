// ============================================================
//  PAROLES COMPLÈTES (paroles.html), visibles seulement une fois
//  connecté : les textes sont dans la table Supabase « paroles »,
//  lisible uniquement par le compte propriétaire. Rien n'est gardé
//  dans le navigateur (ni le site public, ni localStorage).
// ============================================================
(function () {
  const zone = document.getElementById("paroles-zone");
  const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const compte = window.compteAimyon;
  let titres = [];

  function horsConnexion() {
    zone.innerHTML = `<div class="fiche paroles-verrou">
      <p>Cette page n'est visible qu'avec votre compte.</p>
      <p><a class="bouton-principal" href="compte.html?retour=paroles.html">Se connecter</a></p>
    </div>`;
  }
  const erreur = (e) => e.code === "session"
    ? "Session expirée : reconnectez-vous."
    : navigator.onLine === false ? "Hors ligne : les paroles ne sont pas disponibles." : "Chargement impossible (" + e.message + ").";

  // Album de chaque chanson (data-albums.js) et titre international (data-titres.js)
  const albums = typeof ALBUMS !== "undefined" ? ALBUMS : [];
  const international = (t) => (typeof TITRES_INTERNATIONAUX !== "undefined" && TITRES_INTERNATIONAUX[t]) || "";
  const AUTRES = "Autres chansons";
  const albumsChoisis = new Set(); // vide = tous
  let groupes = []; // [{ nom, titres }] dans l'ordre des albums, seulement ceux qui ont des paroles

  function grouper() {
    const restants = new Set(titres);
    groupes = [];
    for (const album of albums) {
      const liste = album.chansons.filter((t) => restants.has(t));
      liste.forEach((t) => restants.delete(t));
      if (liste.length) groupes.push({ nom: album.nom, titres: liste });
    }
    if (restants.size) groupes.push({ nom: AUTRES, titres: [...restants] });
  }

  function lienChanson(t) {
    const intl = international(t);
    return `<li><a href="?c=${encodeURIComponent(t)}" data-titre="${echapper(t)}"><span class="paroles-titre" lang="ja">${echapper(t)}</span>${intl ? `<span class="paroles-intl" lang="en">${echapper(intl)}</span>` : ""}</a></li>`;
  }

  function afficherListe() {
    const f = document.getElementById("paroles-filtre").value.normalize("NFKC").toLowerCase().trim();
    const garde = (t) => !f || t.normalize("NFKC").toLowerCase().includes(f) || international(t).toLowerCase().includes(f);
    let nb = 0;
    const html = [];
    for (const g of groupes) {
      if (albumsChoisis.size && !albumsChoisis.has(g.nom)) continue;
      const liste = g.titres.filter(garde);
      if (!liste.length) continue;
      nb += liste.length;
      html.push(`<li class="paroles-groupe"><span class="paroles-album"${g.nom === AUTRES ? "" : ' lang="ja"'}>${echapper(g.nom)}</span><ul>${liste.map(lienChanson).join("")}</ul></li>`);
    }
    document.getElementById("paroles-liste").innerHTML = nb ? html.join("") : `<li class="vide">Aucune chanson.</li>`;
    document.getElementById("paroles-compte").textContent = `${nb} chanson${nb > 1 ? "s" : ""}`;
    marquerCourante();
  }

  function puceAlbums() {
    const zoneAlbums = document.getElementById("paroles-albums");
    const maj = () => {
      for (const puce of zoneAlbums.children) {
        const v = puce.dataset.valeur;
        puce.setAttribute("aria-pressed", v === "" ? !albumsChoisis.size : albumsChoisis.has(v));
      }
      const n = albumsChoisis.size;
      document.getElementById("paroles-nb-albums").textContent = n ? ` (${n})` : "";
    };
    for (const valeur of ["", ...groupes.map((g) => g.nom)]) {
      const puce = document.createElement("button");
      puce.type = "button";
      puce.className = "puce";
      puce.dataset.valeur = valeur;
      puce.innerHTML = valeur === "" ? "Tous les albums" : valeur === AUTRES ? AUTRES : `<span lang="ja">${echapper(valeur)}</span>`;
      puce.addEventListener("click", () => {
        if (valeur === "") albumsChoisis.clear();
        else if (albumsChoisis.has(valeur)) albumsChoisis.delete(valeur);
        else albumsChoisis.add(valeur);
        maj();
        afficherListe();
      });
      zoneAlbums.appendChild(puce);
    }
    maj();
  }
  function marquerCourante() {
    const courant = new URLSearchParams(location.search).get("c");
    for (const a of document.querySelectorAll("#paroles-liste a")) {
      if (a.dataset.titre === courant) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
  }

  async function afficherChanson(titre, focus) {
    const cible = document.getElementById("paroles-texte");
    if (!titre) { cible.innerHTML = `<p class="paroles-aide">Choisissez une chanson.</p>`; return; }
    cible.innerHTML = `<p class="paroles-aide" role="status">Chargement…</p>`;
    try {
      const lignes = await compte.lireAvecCompte("/rest/v1/paroles?select=titre,texte&titre=eq." + encodeURIComponent(titre));
      if (!lignes || !lignes.length) { cible.innerHTML = `<p class="paroles-aide">Paroles introuvables pour « <span lang="ja">${echapper(titre)}</span> ».</p>`; return; }
      const intl = international(lignes[0].titre);
      cible.innerHTML = `<h2 id="titre-chanson" tabindex="-1"><span lang="ja">${echapper(lignes[0].titre)}</span>${intl ? `<span class="paroles-intl" lang="en">${echapper(intl)}</span>` : ""}</h2>
        <p class="paroles-liens"><a href="chansons.html?c=${encodeURIComponent(lignes[0].titre)}">Grammaire de cette chanson</a></p>
        <div class="paroles-corps japonais" lang="ja">${lignes[0].texte.split(/\n{2,}/).map((c) => `<p>${echapper(c).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;
      document.title = lignes[0].titre + " — Paroles — Aimyon 文法";
      if (focus) document.getElementById("titre-chanson").focus();
    } catch (e) {
      cible.innerHTML = `<p class="compte-message compte-erreur" role="alert">${echapper(erreur(e))}</p>`;
    }
  }

  async function demarrer() {
    if (!compte || !compte.connecte()) return horsConnexion();
    zone.innerHTML = `<p class="paroles-aide" role="status">Chargement…</p>`;
    try {
      titres = (await compte.lireAvecCompte("/rest/v1/paroles?select=titre&order=titre")).map((l) => l.titre);
    } catch (e) {
      if (!compte.connecte()) return horsConnexion();
      zone.innerHTML = `<p class="compte-message compte-erreur" role="alert">${echapper(erreur(e))}</p>`;
      return;
    }
    if (!titres.length) { zone.innerHTML = `<p class="fiche">Aucune parole dans votre compte pour l'instant.</p>`; return; }
    grouper();
    zone.innerHTML = `<section class="panneau-filtres paroles-filtres" aria-label="Filtres">
      <details class="filtres-repliables"${window.matchMedia("(min-width: 701px)").matches ? " open" : ""}>
        <summary>Albums<span class="nb-filtres" id="paroles-nb-albums"></span></summary>
        <div class="groupe-filtres">
          <span class="etiquette-filtre" id="etiquette-albums">Album</span>
          <div id="paroles-albums" class="puces puces-themes" role="group" aria-labelledby="etiquette-albums"></div>
        </div>
      </details>
      </section>
      <div class="paroles-mise">
      <nav class="paroles-nav" aria-label="Chansons">
        <p><label for="paroles-filtre">Chercher une chanson</label>
          <input type="search" id="paroles-filtre" autocomplete="off" spellcheck="false" aria-describedby="paroles-compte"></p>
        <p class="paroles-aide" id="paroles-compte" role="status"></p>
        <ul id="paroles-liste" class="paroles-liste"></ul>
      </nav>
      <article id="paroles-texte" class="fiche paroles-texte" aria-live="polite"></article>
    </div>`;
    puceAlbums();
    afficherListe();
    document.getElementById("paroles-filtre").addEventListener("input", afficherListe);
    document.getElementById("paroles-liste").addEventListener("click", (e) => {
      const lien = e.target.closest("a[data-titre]");
      if (!lien || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState(null, "", "?c=" + encodeURIComponent(lien.dataset.titre));
      marquerCourante();
      afficherChanson(lien.dataset.titre, true);
    });
    window.addEventListener("popstate", () => { marquerCourante(); afficherChanson(new URLSearchParams(location.search).get("c"), false); });
    afficherChanson(new URLSearchParams(location.search).get("c"), false);
  }
  demarrer();
})();
