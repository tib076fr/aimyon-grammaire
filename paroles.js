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

  function afficherListe(filtre = "") {
    const f = filtre.normalize("NFKC").toLowerCase();
    const choisis = titres.filter((t) => t.normalize("NFKC").toLowerCase().includes(f));
    document.getElementById("paroles-liste").innerHTML = choisis.length
      ? choisis.map((t) => `<li><a href="?c=${encodeURIComponent(t)}" data-titre="${echapper(t)}" lang="ja">${echapper(t)}</a></li>`).join("")
      : `<li class="vide">Aucune chanson.</li>`;
    document.getElementById("paroles-compte").textContent = `${choisis.length} chanson${choisis.length > 1 ? "s" : ""}`;
    marquerCourante();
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
      cible.innerHTML = `<h2 id="titre-chanson" tabindex="-1" lang="ja">${echapper(lignes[0].titre)}</h2>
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
    zone.innerHTML = `<div class="paroles-mise">
      <nav class="paroles-nav" aria-label="Chansons">
        <p><label for="paroles-filtre">Chercher une chanson</label>
          <input type="search" id="paroles-filtre" autocomplete="off" spellcheck="false" aria-describedby="paroles-compte"></p>
        <p class="paroles-aide" id="paroles-compte" role="status"></p>
        <ul id="paroles-liste" class="paroles-liste"></ul>
      </nav>
      <article id="paroles-texte" class="fiche paroles-texte" aria-live="polite"></article>
    </div>`;
    afficherListe();
    document.getElementById("paroles-filtre").addEventListener("input", (e) => afficherListe(e.target.value));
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
