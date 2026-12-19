// ============================================================
//  MES MOTS (mes-mots.html) : les mots et expressions difficiles à
//  retenir, notés par l'utilisateur. La liste est gardée dans le
//  navigateur (synchronisée avec le compte s'il est connecté) ; les
//  définitions viennent de data-mes-mots.js.
// ============================================================
(function () {
  const CLE = "aimyon-grammaire:mes-mots";
  const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const enHtml = (t) => echapper(t).replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
  const mixte = (t) => enHtml(t).replace(/(?:<ruby>.*?<\/ruby>|[ぁ-ゖァ-ヺー一-龯々〇「」『』〜。、！？…])+/g, (m) => `<span lang="ja">${m}</span>`);
  // Pour comparer : sans espaces ni ponctuation finale, pleine chasse normalisée
  const cle = (t) => String(t).normalize("NFKC").replace(/\s+/g, "").replace(/[。．.！!？?、,]+$/u, "");

  const index = new Map();
  for (const d of (typeof DEFINITIONS_MOTS !== "undefined" ? DEFINITIONS_MOTS : [])) for (const c of d.cles) index.set(cle(c), d);
  const definition = (mot) => index.get(cle(mot)) || null;

  const lire = () => { try { const l = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const ecrire = (liste) => { try { localStorage.setItem(CLE, JSON.stringify(liste)); return true; } catch (e) { return false; } };

  const zone = document.getElementById("liste-mots");
  const formulaire = document.getElementById("form-mot");
  const champMot = document.getElementById("mot-nouveau");
  const champNote = document.getElementById("mot-note");
  const boutonCopier = document.getElementById("copier-a-definir");
  const message = (id, texte, erreur, html) => {
    const p = document.getElementById(id);
    p.classList.toggle("compte-erreur", !!erreur);
    if (html) p.innerHTML = html; else p.textContent = texte;
  };
  let dernierSupprime = null;

  function carte(entree) {
    const d = definition(entree.mot);
    const corps = d ? `
      ${cle(d.mot) === cle(entree.mot) && !d.ecrit ? "" : `<p class="mm-lecture" lang="ja">${enHtml(d.mot)}${d.ecrit ? ` <span class="mm-ecrit" lang="fr">${echapper(d.ecrit)}</span>` : ""}</p>`}
      <ol class="mm-sens">${d.sens.map((s) => `<li>${mixte(s.fr)}${s.ex ? `<br><span class="mm-exemple" lang="ja">${enHtml(s.ex)}</span> <span class="mm-exemple-fr">${echapper(s.exFr || "")}</span>` : ""}</li>`).join("")}</ol>
      ${d.astuce ? `<p class="mm-astuce"><span class="aide-etiquette">Astuce</span> ${mixte(d.astuce)}</p>` : ""}`
      : `<p class="mm-attente">Définition à venir.</p>`;
    return `<li class="fiche mm-carte${d ? "" : " sans-definition"}" data-id="${echapper(entree.id)}">
      <div class="mm-tete">
        <h3 class="mm-titre" lang="ja">${echapper(entree.mot)}</h3>
        <button type="button" class="lien-bouton mm-supprimer" data-supprimer="${echapper(entree.id)}" aria-label="Supprimer ${echapper(entree.mot)}">Supprimer</button>
      </div>
      ${entree.note ? `<p class="mm-note">${mixte(entree.note)}</p>` : ""}
      ${corps}
    </li>`;
  }

  function afficher() {
    const liste = lire();
    zone.innerHTML = liste.length
      ? liste.slice().reverse().map(carte).join("")
      : `<li class="vide">Aucun mot pour l'instant.</li>`;
    const aDefinir = liste.filter((e) => !definition(e.mot));
    boutonCopier.hidden = !aDefinir.length;
    boutonCopier.textContent = `Copier les mots à définir (${aDefinir.length})`;
  }

  formulaire.addEventListener("submit", (e) => {
    e.preventDefault();
    const mot = champMot.value.trim();
    const note = champNote.value.trim();
    champMot.removeAttribute("aria-invalid");
    if (!mot) { message("message-mot", "Indiquez un mot.", true); champMot.setAttribute("aria-invalid", "true"); champMot.focus(); return; }
    const liste = lire();
    if (liste.some((x) => cle(x.mot) === cle(mot))) { message("message-mot", `« ${mot} » est déjà dans la liste.`, true); champMot.focus(); return; }
    liste.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), mot, note, ajout: Date.now() });
    if (!ecrire(liste)) { message("message-mot", "Non enregistré (navigation privée ?).", true); return; }
    champMot.value = champNote.value = "";
    message("message-mot", definition(mot) ? `« ${mot} » ajouté, avec sa définition.` : `« ${mot} » ajouté.`);
    afficher();
    champMot.focus();
  });

  zone.addEventListener("click", (e) => {
    const bouton = e.target.closest("[data-supprimer]");
    if (!bouton) return;
    const liste = lire();
    const i = liste.findIndex((x) => x.id === bouton.dataset.supprimer);
    if (i < 0) return;
    dernierSupprime = { entree: liste[i], position: i };
    liste.splice(i, 1);
    ecrire(liste);
    afficher();
    message("message-liste", "", false, `« <span lang="ja">${echapper(dernierSupprime.entree.mot)}</span> » supprimé. <button type="button" class="lien-bouton" id="annuler-suppression">Annuler</button>`);
    document.getElementById("annuler-suppression").focus();
  });
  document.getElementById("message-liste").addEventListener("click", (e) => {
    if (e.target.id !== "annuler-suppression" || !dernierSupprime) return;
    const liste = lire();
    liste.splice(Math.min(dernierSupprime.position, liste.length), 0, dernierSupprime.entree);
    ecrire(liste);
    const { mot, id } = dernierSupprime.entree;
    dernierSupprime = null;
    afficher();
    message("message-liste", `« ${mot} » remis dans la liste.`);
    const remis = [...zone.querySelectorAll("[data-supprimer]")].find((b) => b.dataset.supprimer === id);
    if (remis) remis.focus();
  });

  boutonCopier.addEventListener("click", async () => {
    const aDefinir = lire().filter((e) => !definition(e.mot));
    const texte = "Mots à définir pour « Mes mots » :\n" + aDefinir.map((e) => "- " + e.mot + (e.note ? " (" + e.note + ")" : "")).join("\n");
    try {
      await navigator.clipboard.writeText(texte);
      message("message-liste", "Copié : collez-le dans la conversation avec Claude.");
    } catch (err) {
      message("message-liste", "", false, `Copie impossible ici. Sélectionnez le texte : <textarea class="mots-a-copier" readonly aria-label="Mots à définir" rows="${aDefinir.length + 1}">${echapper(texte)}</textarea>`);
      document.querySelector(".mots-a-copier").select();
    }
  });

  // Liste modifiée sur un autre appareil (compte) ou un autre onglet
  window.addEventListener("aimyon:synchro", afficher);
  window.addEventListener("storage", (e) => { if (e.key === CLE) afficher(); });
  afficher();
})();
