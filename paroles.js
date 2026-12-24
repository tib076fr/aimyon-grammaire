// ============================================================
//  PAROLES COMPLÈTES (paroles.html), visibles seulement une fois
//  connecté : les textes sont dans la table Supabase « paroles »,
//  lisible uniquement par le compte propriétaire. Les paroles ne sont
//  pas gardées dans le navigateur ; seule « Ma traduction », écrite par
//  l'utilisateur, l'est (synchronisée avec le compte).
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
      if (liste.length) groupes.push({ nom: album.nom, intl: album.intl, titres: liste, image: album.image });
    }
    if (restants.size) groupes.push({ nom: AUTRES, titres: [...restants] });
  }

  function lienChanson(t) {
    const intl = international(t);
    return `<li><a href="?c=${encodeURIComponent(t)}" data-titre="${echapper(t)}"><span class="paroles-titre" lang="ja">${echapper(t)}</span>${intl ? `<span class="paroles-intl" lang="en">${echapper(intl)}</span>` : ""}</a></li>`;
  }

  // Recherche : titre original ou international, romaji (officiel ou tiré
  // de la lecture, data-lectures-chansons.js), ou kana de la lecture.
  const versHiragana = (t) => t.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const romajiComparable = (t) => (typeof simplifierRomaji === "function" ? simplifierRomaji(t) : t.toLowerCase()).replace(/wo/g, "o").replace(/wa/g, "ha");
  const cles = {};
  function clesDe(t) {
    if (cles[t]) return cles[t];
    const lectures = (typeof LECTURES_CHANSONS !== "undefined" && LECTURES_CHANSONS[t]) || [];
    const kana = [t, ...lectures].filter((l) => !/[一-龯々]/.test(l));
    const romaji = kana.map((l) => typeof kanaVersRomaji === "function" ? kanaVersRomaji(l) : "");
    const officiel = typeof ROMAJI_OFFICIELS !== "undefined" && ROMAJI_OFFICIELS[t];
    if (officiel) romaji.push(officiel);
    return (cles[t] = {
      texte: [t, international(t)].map((x) => x.normalize("NFKC").toLowerCase()),
      kana: kana.map((l) => versHiragana(l.normalize("NFKC")).replace(/[\s　、,!]/g, "")),
      romaji: romaji.filter(Boolean).map(romajiComparable),
    });
  }
  function correspond(t, f) {
    if (!f) return true;
    const c = clesDe(t);
    if (c.texte.some((x) => x.includes(f))) return true;
    const enKana = versHiragana(f).replace(/[\s　]/g, "");
    if (/^[\u3040-\u309fー]+$/.test(enKana) && c.kana.some((x) => x.includes(enKana))) return true;
    if (/^[a-z\s\-'ōū]+$/.test(f)) {
      const r = romajiComparable(f);
      if (r && c.romaji.some((x) => x.includes(r))) return true;
    }
    return false;
  }

  function afficherListe() {
    const f = document.getElementById("paroles-filtre").value.normalize("NFKC").toLowerCase().trim();
    const garde = (t) => correspond(t, f);
    let nb = 0;
    const html = [];
    for (const g of groupes) {
      if (albumsChoisis.size && !albumsChoisis.has(g.nom)) continue;
      const liste = g.titres.filter(garde);
      if (!liste.length) continue;
      nb += liste.length;
      html.push(`<li class="paroles-groupe"><span class="paroles-album">${g.image ? `<img src="${echapper(urlSure(g.image))}" alt="" width="28" height="28" loading="lazy" data-retirer="soi">` : ""}<span${g.nom === AUTRES ? "" : ' lang="ja"'}>${echapper(g.nom)}</span></span><ul>${liste.map(lienChanson).join("")}</ul></li>`);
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
      const g = groupes.find((x) => x.nom === valeur);
      puce.className = valeur === "" || valeur === AUTRES ? "puce" : "puce puce-album";
      puce.dataset.valeur = valeur;
      puce.innerHTML = valeur === "" ? "Tous les albums" : valeur === AUTRES ? AUTRES
        : `${g.image ? `<img src="${echapper(urlSure(g.image))}" alt="" width="36" height="36" loading="lazy" data-retirer="soi">` : `<span class="puce-album-vide" aria-hidden="true">♪</span>`}
          <span class="puce-album-noms"><span lang="ja">${echapper(valeur)}</span>${g.intl ? `<span class="puce-album-intl" lang="en">${echapper(g.intl)}</span>` : ""}</span>`;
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

  const strophes = (texte) => texte.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const enLignes = (s) => echapper(s).replace(/\n/g, "<br>");
  const enParagraphes = (texte) => strophes(texte).map((s) => `<p>${enLignes(s)}</p>`).join("");
  let texteJaponais = "";

  // Retours à la ligne du japonais : entre deux groupes de mots (文節), jamais
  // au milieu d'un mot ni avant une particule. Chrome et Edge le font en CSS
  // (word-break: auto-phrase) ; ailleurs (Safari, Firefox), on découpe ici avec
  // Intl.Segmenter : les terminaisons et particules en hiragana restent collées
  // au mot précédent.
  const phraseNative = typeof CSS !== "undefined" && CSS.supports && CSS.supports("word-break", "auto-phrase");
  const segmenteur = !phraseNative && typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("ja", { granularity: "word" }) : null;
  function japonaisCoupable(l) {
    if (!segmenteur) return echapper(l);
    const morceaux = [];
    for (const { segment } of segmenteur.segment(l)) {
      const debut = /^[\p{sc=Han}\p{sc=Katakana}A-Za-z0-9「『（(]/u.test(segment);
      const avant = morceaux[morceaux.length - 1] || "";
      // Coupure possible après une ponctuation, toujours ; avant un kanji, un katakana
      // ou une lettre, si le mot d'avant finit par un kanji, un katakana ou une
      // particule (pas au milieu d'un verbe composé comme 繋ぎ止める)
      const apresBlanc = /[\s、。！？!?」』）)]$/u.test(avant);
      const finOk = /[\p{sc=Han}\p{sc=Katakana}ーとはがをにでのもへやねよ]$/u.test(avant);
      if (!morceaux.length || apresBlanc || (debut && finOk) || avant.length > 10) morceaux.push(segment);
      else morceaux[morceaux.length - 1] += segment;
    }
    return `<span class="ja-coupable">${morceaux.map(echapper).join("<wbr>")}</span>`;
  }

  // Furigana : texte des paroles annoté ｜漢字《かんじ》 (lectures d'UtaTen), rangé
  // dans le compte sous le titre « furigana:<chanson> », une ligne par ligne des
  // paroles. Affichés à la demande (interrupteur, clé aimyon-grammaire:paroles-furigana).
  const PREFIXE_FURI = "furigana:";
  const CLE_FURI = "aimyon-grammaire:paroles-furigana";
  let lignesFuri = null;
  function furiganaChoisis() {
    try { return localStorage.getItem(CLE_FURI) === "oui"; } catch (e) { return false; }
  }
  const enRuby = (l) => l.split(/｜([^《｜]+)《([^》]+)》/).map((x, i) =>
    i % 3 === 0 ? echapper(x) : i % 3 === 1 ? `<ruby>${echapper(x)}<rt>` : `${echapper(x)}</rt></ruby>`).join("");
  const ligneJaponaise = (l, k) => (lignesFuri && furiganaChoisis() && lignesFuri[k] ? enRuby(lignesFuri[k]) : japonaisCoupable(l));

  // Notes de lecture (data-notes-chansons.js) : appel numéroté à la fin de la
  // première ligne japonaise qui contient l'extrait, liste sous les paroles.
  let notesCourantes = [];
  let appelsParLigne = {};
  function preparerNotes(titre, texte) {
    const toutes = lignesDe(texte);
    // Notes générales d'abord, puis dans l'ordre des lignes
    notesCourantes = ((typeof NOTES_CHANSONS !== "undefined" && NOTES_CHANSONS[titre]) || [])
      .map((n) => ({ ...n, k: n.e ? toutes.findIndex((l) => l.includes(n.e)) : -1 }))
      .sort((a, b) => a.k - b.k);
    appelsParLigne = {};
    notesCourantes.forEach((n, i) => { if (n.k >= 0) (appelsParLigne[n.k] = appelsParLigne[n.k] || []).push(i + 1); });
  }
  const appels = (k) => (appelsParLigne[k] || []).map((n) =>
    `<sup class="appel-note"><a href="#note-${n}" aria-label="Note ${n}">${n}</a></sup>`).join("");
  const japonaisAvecAppels = (texte) => {
    let k = 0;
    return strophes(texte).map((s) => `<p>${lignesDe(s).map((l) => ligneJaponaise(l, k) + appels(k++)).join("<br>")}</p>`).join("");
  };
  const listeNotes = () => notesCourantes.length ? `<section class="paroles-notes" aria-labelledby="titre-notes">
      <h3 id="titre-notes">Notes</h3>
      <ol>${notesCourantes.map((n, i) => `<li id="note-${i + 1}" tabindex="-1">${n.e ? `<span lang="ja">「${echapper(n.e)}」</span> ` : ""}${echapper(n.t)}</li>`).join("")}</ol>
    </section>` : "";

  // Vue « Les deux » : la traduction est alignée automatiquement sur le
  // japonais, sans changer un mot. Chaque ligne japonaise (ou groupe de 2-3
  // lignes) reçoit 0 à 4 lignes traduites consécutives (2-3 lignes japonaises : une seule) ; on choisit le
  // découpage le plus probable d'après la longueur des lignes et les fins de
  // strophe (programmation dynamique, comme pour aligner deux traductions).
  // Les strophes affichées sont celles du japonais.
  const lignesDe = (s) => s.split("\n").map((l) => l.trim()).filter(Boolean);
  const longueur = (l) => l.replace(/[\s　、。,.!?！？「」『』…・〜~\-—()（）]/g, "").length || 1;
  function aligner(texteJp, texteFr) {
    const jp = [], debJp = [];
    strophes(texteJp).forEach((st, n) => lignesDe(st).forEach((l, k) => { jp.push({ l, n }); debJp.push(k === 0); }));
    const fr = [], debFr = [];
    strophes(texteFr).forEach((st) => lignesDe(st).forEach((l, k) => { fr.push(l); debFr.push(k === 0); }));
    const N = jp.length, M = fr.length;
    if (!N || !M) return [];
    let groupes = [];
    if (N === M) groupes = jp.map((_, i) => [i, 1, i, 1]); // même découpage : ligne pour ligne
    else {
      const lj = jp.map((x) => longueur(x.l)), lf = fr.map(longueur);
      const ratio = lf.reduce((x, y) => x + y, 0) / lj.reduce((x, y) => x + y, 0);
      const PEINE = { "1,0": 3, "1,1": 0, "1,2": 0.6, "1,3": 1.4, "1,4": 2.2, "2,1": 0.6, "3,1": 1.4 };
      const cout = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(Infinity));
      const prec = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(null));
      cout[0][0] = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) {
        if (cout[i][j] === Infinity) continue;
        for (const cle in PEINE) {
          const [na, nb] = cle.split(",").map(Number);
          if (i + na > N || j + nb > M) continue;
          if (jp[i + na - 1].n !== jp[i].n) continue; // un groupe ne traverse pas une strophe
          let c = PEINE[cle];
          if (nb) {
            let a = 0, f = 0;
            for (let k = i; k < i + na; k++) a += lj[k];
            for (let k = j; k < j + nb; k++) f += lf[k];
            c += 2 * Math.abs(Math.log((f + 6) / (a * ratio + 6)));
            if (debFr[j] && debJp[i]) c -= 0.8;          // les deux strophes commencent ici
            else if (debFr[j] && j > 0) c += 0.8;        // strophe traduite coupée en plein milieu
            for (let k = j + 1; k < j + nb; k++) if (debFr[k]) c += 1.5; // ne pas fusionner deux strophes
          }
          const t = cout[i][j] + c;
          if (t < cout[i + na][j + nb]) { cout[i + na][j + nb] = t; prec[i + na][j + nb] = [i, j, na, nb]; }
        }
      }
      if (cout[N][M] === Infinity) return [];
      for (let i = N, j = M; i > 0;) { const [pi, pj, na, nb] = prec[i][j]; groupes.unshift([pi, na, pj, nb]); i = pi; j = pj; }
    }
    // Regroupe les lignes par strophe japonaise
    const res = [];
    for (const [i, na, j, nb] of groupes) {
      const n = jp[i].n;
      if (!res[n]) res[n] = [];
      res[n].push({ jp: jp.slice(i, i + na).map((x) => x.l), fr: fr.slice(j, j + nb) });
    }
    return res.filter(Boolean);
  }
  function afficherPaires() {
    const colonnes = document.getElementById("paroles-colonnes");
    const zoneP = document.getElementById("paroles-paires");
    const zoneT = document.getElementById("ma-traduction");
    if (!colonnes || !zoneP || !zoneT) return;
    const trad = !document.getElementById("champ-traduction") && (lireTraductions()[zoneT.dataset.titre] || "");
    const st = vueChoisie() === "deux" && trad ? aligner(texteJaponais, trad) : [];
    let k = 0;
    const lignes = (t, jp) => t.map((x) => `<span class="vers">${jp ? ligneJaponaise(x, k) + appels(k++) : echapper(x)}</span>`).join("");
    const html = st.map((rangs) => `<div class="paire">${rangs.map((r) =>
      `<div class="rang"><p class="japonais" lang="ja">${lignes(r.jp, true)}</p><p lang="fr">${lignes(r.fr)}</p></div>`).join("")}</div>`).join("");
    colonnes.toggleAttribute("data-paires", !!html);
    const choix = document.querySelector(".choix-dessous");
    if (choix) choix.hidden = !html;
    zoneP.innerHTML = html ? `<h3 class="lecteur-ecran">Paroles et traduction, en face l'une de l'autre</h3>
      <div class="paire-tete" aria-hidden="true"><span>Paroles</span><span>Ma traduction</span></div>${html}` : "";
    const note = document.getElementById("note-strophes");
    if (note) note.textContent = "";
  }

  // Affichage : japonais seul, traduction seule, ou les deux (côte à côte
  // sur grand écran, l'un sous l'autre sur téléphone). Choix mémorisé.
  const CLE_VUE = "aimyon-grammaire:paroles-vue";
  const VUES = [["japonais", "Japonais"], ["deux", "Les deux"], ["traduction", "Traduction"]];
  function vueChoisie() {
    let v = null;
    try { v = localStorage.getItem(CLE_VUE); } catch (e) { /* par défaut */ }
    return VUES.some(([x]) => x === v) ? v : "deux";
  }
  function appliquerVue() {
    const colonnes = document.getElementById("paroles-colonnes");
    if (!colonnes) return;
    const v = vueChoisie();
    colonnes.dataset.vue = v;
    colonnes.toggleAttribute("data-dessous", dessousChoisi());
    const inter = document.getElementById("choix-dessous");
    if (inter) inter.checked = dessousChoisi();
    for (const b of document.querySelectorAll("[data-vue]")) if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", b.dataset.vue === v);
    afficherPaires();
  }
  // Dans « Les deux » sur grand écran : traduction sous chaque ligne (par
  // défaut, comme sur téléphone) ou en face, en deux colonnes.
  const CLE_DESSOUS = "aimyon-grammaire:paroles-dessous";
  function dessousChoisi() {
    try { return localStorage.getItem(CLE_DESSOUS) !== "non"; } catch (e) { return true; }
  }
  function afficherOriginal() {
    const corps = document.querySelector(".paroles-original .paroles-corps");
    if (corps) corps.innerHTML = japonaisAvecAppels(texteJaponais);
    const inter = document.getElementById("choix-furigana");
    if (inter) inter.checked = furiganaChoisis();
    const colonnes = document.getElementById("paroles-colonnes");
    if (colonnes) colonnes.toggleAttribute("data-furigana", !!lignesFuri && furiganaChoisis());
  }
  document.addEventListener("change", (e) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.id !== "choix-furigana") return;
    try { localStorage.setItem(CLE_FURI, e.target.checked ? "oui" : "non"); } catch (err) { /* pour cette visite */ }
    afficherOriginal();
    afficherPaires();
  });
  document.addEventListener("change", (e) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.id !== "choix-dessous") return;
    try { localStorage.setItem(CLE_DESSOUS, e.target.checked ? "oui" : "non"); } catch (err) { /* pour cette visite */ }
    appliquerVue();
  });
  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element && e.target.closest("button[data-vue]");
    if (!b) return;
    try { localStorage.setItem(CLE_VUE, b.dataset.vue); } catch (err) { /* pour cette visite */ }
    appliquerVue();
  });

  // « Ma traduction » : écrite par l'utilisateur, gardée dans ce navigateur
  // (clé aimyon-grammaire:traductions) et synchronisée avec son compte.
  const CLE_TRADUCTIONS = "aimyon-grammaire:traductions";
  function lireTraductions() {
    try { return JSON.parse(localStorage.getItem(CLE_TRADUCTIONS)) || {}; } catch (e) { return {}; }
  }
  function ecrireTraduction(titre, texte) {
    const toutes = lireTraductions();
    if (texte) toutes[titre] = texte; else delete toutes[titre];
    try { localStorage.setItem(CLE_TRADUCTIONS, JSON.stringify(toutes)); return true; } catch (e) { return false; }
  }
  function afficherTraduction(titre, edition, message) {
    const zoneT = document.getElementById("ma-traduction");
    if (!zoneT) return;
    const texte = lireTraductions()[titre] || "";
    const statut = `<p class="paroles-aide" role="status" id="statut-traduction">${message ? echapper(message) : ""}</p>`;
    if (edition) {
      zoneT.innerHTML = `<h3 id="titre-traduction">Ma traduction</h3>
        <p><label for="champ-traduction">Votre traduction (une ligne vide entre deux strophes)</label></p>
        <textarea id="champ-traduction" rows="18" spellcheck="true" lang="fr">${echapper(texte)}</textarea>
        <p class="ma-traduction-boutons">
          <button type="button" class="bouton-principal" data-traduction="enregistrer">Enregistrer</button>
          <button type="button" class="bouton-secondaire" data-traduction="annuler">Annuler</button>
          ${texte ? `<button type="button" class="bouton-secondaire bouton-danger" data-traduction="supprimer">Supprimer</button>` : ""}
        </p>${statut}`;
      document.getElementById("champ-traduction").focus();
    } else {
      zoneT.innerHTML = `<h3 id="titre-traduction" tabindex="-1">Ma traduction</h3>
        ${texte ? `<div class="ma-traduction-corps" lang="fr">${enParagraphes(texte)}</div>` : `<p class="paroles-aide">Pas encore de traduction pour cette chanson.</p>`}
        <p class="paroles-aide note-strophes" id="note-strophes"></p>
        <p class="ma-traduction-boutons"><button type="button" class="bouton-secondaire" data-traduction="modifier">${texte ? "Modifier ma traduction" : "Ajouter ma traduction"}</button></p>${statut}`;
    }
    zoneT.dataset.titre = titre;
    afficherPaires();
  }
  document.addEventListener("click", (e) => {
    const bouton = e.target instanceof Element && e.target.closest("[data-traduction]");
    if (!bouton) return;
    const zoneT = document.getElementById("ma-traduction");
    const titre = zoneT.dataset.titre;
    const action = bouton.dataset.traduction;
    if (action === "modifier") {
      if (vueChoisie() === "japonais") { try { localStorage.setItem(CLE_VUE, "deux"); } catch (err) { /* */ } appliquerVue(); }
      return afficherTraduction(titre, true);
    }
    if (action === "annuler") { afficherTraduction(titre, false); return document.querySelector("[data-traduction=modifier]").focus(); }
    if (action === "supprimer" && !confirm("Supprimer votre traduction de cette chanson ?")) return;
    const texte = action === "supprimer" ? "" : document.getElementById("champ-traduction").value.replace(/\r/g, "").trim();
    const ok = ecrireTraduction(titre, texte);
    afficherTraduction(titre, false, !ok ? "Non enregistré (navigation privée ?)." : texte ? "✓ Enregistré" : "✓ Supprimé");
    document.querySelector("[data-traduction=modifier]").focus();
  });
  // Une traduction arrivée d'un autre appareil
  window.addEventListener("aimyon:synchro", () => {
    const zoneT = document.getElementById("ma-traduction");
    appliquerVue();
    if (zoneT && zoneT.dataset.titre && !document.getElementById("champ-traduction")) afficherTraduction(zoneT.dataset.titre, false);
  });

  async function afficherChanson(titre, focus) {
    const cible = document.getElementById("paroles-texte");
    if (!titre) { cible.innerHTML = `<p class="paroles-aide">Choisissez une chanson.</p>`; return; }
    cible.innerHTML = `<p class="paroles-aide" role="status">Chargement…</p>`;
    try {
      const lignes = await compte.lireAvecCompte("/rest/v1/paroles?select=titre,texte&titre=eq." + encodeURIComponent(titre));
      if (!lignes || !lignes.length) { cible.innerHTML = `<p class="paroles-aide">Paroles introuvables pour « <span lang="ja">${echapper(titre)}</span> ».</p>`; return; }
      const intl = international(lignes[0].titre);
      const pochette = (typeof POCHETTES !== "undefined" && POCHETTES[lignes[0].titre]) || null;
      const groupe = groupes.find((g) => g.titres.includes(lignes[0].titre));
      const image = (pochette && pochette.image) || (groupe && groupe.image);
      const disque = pochette ? `${pochette.type === "single" ? "Single" : "Album"} <span lang="ja">${echapper(pochette.disque)}</span>${pochette.annee ? " · " + echapper(pochette.annee) : ""}` : "";
      preparerNotes(lignes[0].titre, lignes[0].texte);
      cible.innerHTML = `<div class="paroles-tete">
        ${image ? `<img class="paroles-pochette" src="${echapper(urlSure(image))}" alt="" width="96" height="96" data-retirer="soi">` : ""}
        <div><h2 id="titre-chanson" tabindex="-1"><span lang="ja">${echapper(lignes[0].titre)}</span>${intl ? `<span class="paroles-intl" lang="en">${echapper(intl)}</span>` : ""}</h2>
        ${disque ? `<p class="paroles-disque">${disque}</p>` : ""}</div>
        </div>
        <p class="paroles-liens"><a href="chansons.html?c=${encodeURIComponent(lignes[0].titre)}">Grammaire de cette chanson</a></p>
        <div class="paroles-vues" role="group" aria-label="Affichage">
          ${VUES.map(([v, nom]) => `<button type="button" data-vue="${v}">${nom}</button>`).join("")}
        </div>
        <label class="interrupteur choix-furigana" hidden>
          <input type="checkbox" id="choix-furigana" role="switch">
          <span class="interrupteur-piste" aria-hidden="true"></span>
          Furigana
        </label>
        <label class="interrupteur choix-dessous" hidden>
          <input type="checkbox" id="choix-dessous" role="switch">
          <span class="interrupteur-piste" aria-hidden="true"></span>
          Traduction sous chaque ligne
        </label>
        <div class="paroles-colonnes" id="paroles-colonnes">
          <section class="paroles-paires" id="paroles-paires"></section>
          <section class="paroles-original" aria-labelledby="titre-original">
            <h3 id="titre-original">Paroles</h3>
            <div class="paroles-corps japonais" lang="ja">${japonaisAvecAppels(lignes[0].texte)}</div>
          </section>
          <section class="ma-traduction" id="ma-traduction" aria-labelledby="titre-traduction"></section>
        </div>${listeNotes()}`;
      texteJaponais = lignes[0].texte;
      lignesFuri = null;
      try {
        const f = await compte.lireAvecCompte("/rest/v1/paroles?select=texte&titre=eq." + encodeURIComponent(PREFIXE_FURI + lignes[0].titre));
        const l = f && f[0] ? lignesDe(f[0].texte) : [];
        // Seulement si chaque ligne des paroles a sa ligne annotée
        if (l.length && l.length === lignesDe(texteJaponais).length) lignesFuri = l;
      } catch (e) { /* sans furigana */ }
      document.querySelector(".choix-furigana").hidden = !lignesFuri;
      afficherOriginal();
      appliquerVue();
      afficherTraduction(lignes[0].titre, false);
      document.title = lignes[0].titre + " — Paroles — Aimyon 文法";
      if (focus) document.getElementById("titre-chanson").focus();
    } catch (e) {
      cible.innerHTML = `<p class="compte-message compte-erreur" role="alert">${echapper(erreur(e))}</p>`;
    }
  }

  // Traductions déposées par Claude dans le compte (titre « traduction:<chanson> ») :
  // copiées une fois dans « Ma traduction », puis de nouveau seulement si un dépôt
  // plus récent arrive (date gardée dans aimyon-grammaire:traductions-importees).
  const PREFIXE_TRAD = "traduction:";
  const CLE_IMPORTEES = "aimyon-grammaire:traductions-importees";
  async function importerTraductions(depots) {
    let faites = {};
    try { faites = JSON.parse(localStorage.getItem(CLE_IMPORTEES)) || {}; } catch (e) { /* aucune */ }
    const nouvelles = depots.filter((d) => faites[d.titre.slice(PREFIXE_TRAD.length)] !== d.maj);
    if (!nouvelles.length) return;
    const textes = await compte.lireAvecCompte("/rest/v1/paroles?select=titre,texte,maj&titre=like." + encodeURIComponent(PREFIXE_TRAD + "*"));
    const toutes = lireTraductions();
    for (const d of textes) {
      const titre = d.titre.slice(PREFIXE_TRAD.length);
      if (faites[titre] === d.maj) continue;
      toutes[titre] = d.texte;
      faites[titre] = d.maj;
    }
    try {
      localStorage.setItem(CLE_TRADUCTIONS, JSON.stringify(toutes));
      localStorage.setItem(CLE_IMPORTEES, JSON.stringify(faites));
    } catch (e) { /* stockage plein ou bloqué : nouvel essai à la prochaine visite */ }
  }

  async function demarrer() {
    if (!compte || !compte.connecte()) return horsConnexion();
    zone.innerHTML = `<p class="paroles-aide" role="status">Chargement…</p>`;
    try {
      const tout = await compte.lireAvecCompte("/rest/v1/paroles?select=titre,maj&order=titre");
      titres = tout.map((l) => l.titre).filter((t) => !t.startsWith(PREFIXE_TRAD) && !t.startsWith(PREFIXE_FURI));
      await importerTraductions(tout.filter((l) => l.titre.startsWith(PREFIXE_TRAD)));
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
          <input type="search" id="paroles-filtre" placeholder="マリーゴールド, marigold, koi…" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="paroles-compte"></p>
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
