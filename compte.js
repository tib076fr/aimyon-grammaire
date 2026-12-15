// ============================================================
//  COMPTE (facultatif) : connexion par e-mail et mot de passe (page
//  compte.html, bouton en haut à droite de chaque page), et
//  synchronisation entre appareils de tout ce que le site garde dans
//  le navigateur (réglages, programme d'oral…), via Supabase.
//
//  - Seules les clés « aimyon-grammaire:… » de localStorage sont
//    synchronisées ; la session est rangée à part (« aimyon-compte:… »).
//  - Chaque clé porte sa date de modification : à la fusion, la plus
//    récente gagne, clé par clé.
//  - Côté serveur, une ligne par compte (table « progression »),
//    protégée par des règles : chacun ne lit et n'écrit que la sienne.
//  - Sans connexion, le site fonctionne exactement comme avant.
//  La clé ci-dessous est la clé publique du projet, faite pour être
//  visible dans le code d'un site.
// ============================================================
(function () {
  const SUPABASE = "https://frbqermnwxpobgpfnkds.supabase.co";
  const CLE_PUBLIQUE = "sb_publishable_h_CUYmqQttV7qe6D8KM-jQ_7ElPER3L";
  const PREFIXE = "aimyon-grammaire:";
  const CLE_SESSION = "aimyon-compte:session";
  const CLE_DATES = "aimyon-compte:dates";
  const CLE_DERNIERE = "aimyon-compte:derniere-synchro";
  const EXCLUES = new Set(["aimyon-grammaire:connus"]); // ancienne clé supprimée au chargement

  const stockage = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  if (!stockage) return;
  const setOrigine = Storage.prototype.setItem;
  const removeOrigine = Storage.prototype.removeItem;
  const lire = (cle) => { try { return stockage.getItem(cle); } catch (e) { return null; } };
  const ecrireBrut = (cle, valeur) => {
    try { valeur === null ? removeOrigine.call(stockage, cle) : setOrigine.call(stockage, cle, valeur); } catch (e) { /* plein ou bloqué */ }
  };
  const lireJson = (cle, defaut) => { try { return JSON.parse(lire(cle)) || defaut; } catch (e) { return defaut; } };

  let session = lireJson(CLE_SESSION, null);
  let dates = lireJson(CLE_DATES, {});
  const garderDates = () => ecrireBrut(CLE_DATES, JSON.stringify(dates));
  const suivie = (cle) => typeof cle === "string" && cle.startsWith(PREFIXE) && !EXCLUES.has(cle);

  // ---------- Repérer chaque modification locale ----------
  let minuterie = null;
  function noterChangement(cle) {
    dates[cle] = Date.now();
    garderDates();
    if (session) {
      clearTimeout(minuterie);
      minuterie = setTimeout(() => synchroniser("envoi"), 1500);
    }
  }
  Storage.prototype.setItem = function (cle, valeur) {
    const avant = this === stockage && suivie(cle) ? this.getItem(cle) : undefined;
    setOrigine.call(this, cle, valeur);
    if (avant !== undefined && avant !== String(valeur)) noterChangement(cle);
  };
  Storage.prototype.removeItem = function (cle) {
    const avant = this === stockage && suivie(cle) ? this.getItem(cle) : undefined;
    removeOrigine.call(this, cle);
    if (avant !== undefined && avant !== null) noterChangement(cle);
  };

  // ---------- Appels à Supabase ----------
  async function appel(chemin, options = {}, avecSession = false) {
    const entetes = { apikey: CLE_PUBLIQUE, "Content-Type": "application/json", ...(options.headers || {}) };
    if (avecSession) entetes.Authorization = "Bearer " + session.access_token;
    const reponse = await fetch(SUPABASE + chemin, { ...options, headers: entetes });
    const texte = await reponse.text();
    let corps = null;
    try { corps = texte ? JSON.parse(texte) : null; } catch (e) { corps = texte; }
    if (!reponse.ok) {
      const erreur = new Error((corps && (corps.msg || corps.message || corps.error_description)) || "Erreur " + reponse.status);
      erreur.code = (corps && (corps.error_code || corps.code || corps.error)) || String(reponse.status);
      erreur.statut = reponse.status;
      throw erreur;
    }
    return corps;
  }
  function garderSession(donnees) {
    session = {
      access_token: donnees.access_token,
      refresh_token: donnees.refresh_token,
      expires_at: donnees.expires_at || Math.floor(Date.now() / 1000) + (donnees.expires_in || 3600),
      user: { id: donnees.user.id, email: donnees.user.email },
    };
    ecrireBrut(CLE_SESSION, JSON.stringify(session));
  }
  function oublierSession() {
    session = null;
    ecrireBrut(CLE_SESSION, null);
    ecrireBrut(CLE_DERNIERE, null);
  }
  async function sessionValide() {
    if (!session) return false;
    if (session.expires_at - 60 > Date.now() / 1000) return true;
    try {
      garderSession(await appel("/auth/v1/token?grant_type=refresh_token", {
        method: "POST", body: JSON.stringify({ refresh_token: session.refresh_token }),
      }));
      return true;
    } catch (e) {
      if (e.statut >= 400 && e.statut < 500) { oublierSession(); afficherCompte("Ta session a expiré : reconnecte-toi.", true); }
      return false;
    }
  }

  // ---------- Fusion ----------
  function etatLocal() {
    const valeurs = {};
    for (let i = 0; i < stockage.length; i++) {
      const cle = stockage.key(i);
      if (suivie(cle)) valeurs[cle] = lire(cle);
    }
    return valeurs;
  }
  // Retourne { aEnvoyer, modifieIci } ; applique ici ce qui est plus récent ailleurs.
  function fusionner(distant) {
    const valeursD = (distant && distant.valeurs) || {};
    const datesD = (distant && distant.dates) || {};
    const valeursL = etatLocal();
    const resultat = { valeurs: {}, dates: {} };
    let modifieIci = false;
    let differentDuDistant = false;
    const cles = new Set([...Object.keys(valeursD), ...Object.keys(datesD), ...Object.keys(valeursL), ...Object.keys(dates)]);
    for (const cle of cles) {
      if (!suivie(cle)) continue;
      const dL = dates[cle] || 0;
      const dD = datesD[cle] || 0;
      const vL = cle in valeursL ? valeursL[cle] : null;
      const vD = cle in valeursD ? valeursD[cle] : null;
      if (dD > dL || (dD === dL && dL === 0 && vL === null)) {
        // l'autre appareil est plus récent (ou l'on n'a rien ici)
        if (vD !== vL) { ecrireBrut(cle, vD); modifieIci = true; }
        if (dD) dates[cle] = dD;
        resultat.valeurs[cle] = vD;
        resultat.dates[cle] = dD;
      } else {
        resultat.valeurs[cle] = vL;
        resultat.dates[cle] = dL;
        if (vL !== vD || dL !== dD) differentDuDistant = true;
      }
    }
    // On ne garde pas les suppressions anciennes inutiles
    for (const cle of Object.keys(resultat.valeurs)) if (resultat.valeurs[cle] === null && !resultat.dates[cle]) { delete resultat.valeurs[cle]; delete resultat.dates[cle]; }
    garderDates();
    return { resultat, modifieIci, aEnvoyer: differentDuDistant || !distant };
  }

  let enCours = null;
  async function synchroniser(raison) {
    if (enCours) return enCours; // une seule à la fois
    enCours = (async () => {
      if (!(await sessionValide())) return { ok: false };
      try {
        const lignes = await appel("/rest/v1/progression?select=donnees", {}, true);
        const distant = lignes && lignes[0] ? lignes[0].donnees : null;
        const { resultat, modifieIci, aEnvoyer } = fusionner(distant);
        if (aEnvoyer) {
          await appel("/rest/v1/progression?on_conflict=user_id", {
            method: "POST",
            headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
            body: JSON.stringify({ user_id: session.user.id, donnees: resultat, maj: new Date().toISOString() }),
          }, true);
        }
        ecrireBrut(CLE_DERNIERE, String(Date.now()));
        if (modifieIci) {
          window.dispatchEvent(new CustomEvent("aimyon:synchro"));
          // Au chargement, on recharge une fois pour appliquer partout les réglages venus d'ailleurs
          // (jamais deux fois en 10 secondes : pas de boucle possible)
          let dernier = 0;
          try { dernier = Number(sessionStorage.getItem("aimyon-compte:recharge")) || 0; } catch (e) { dernier = Date.now(); }
          if (raison === "chargement" && Date.now() - dernier > 10000) {
            try { sessionStorage.setItem("aimyon-compte:recharge", String(Date.now())); } catch (e) { /* pas de rechargement */ }
            location.reload();
          }
        }
        afficherCompte();
        return { ok: true, modifieIci };
      } catch (e) {
        if (e.statut === 401) { oublierSession(); afficherCompte("Ta session a expiré : reconnecte-toi.", true); }
        else afficherCompte(navigator.onLine === false ? "Hors ligne : la synchronisation reprendra au retour du réseau." : "La synchronisation a échoué (" + e.message + ").", true);
        return { ok: false };
      }
    })();
    try { return await enCours; } finally { enCours = null; }
  }

  // ---------- Connexion ----------
  const MESSAGES = {
    invalid_credentials: "E-mail ou mot de passe incorrect.",
    user_already_exists: "Un compte existe déjà avec cet e-mail : utilise « Se connecter ».",
    email_exists: "Un compte existe déjà avec cet e-mail : utilise « Se connecter ».",
    weak_password: "Mot de passe trop court : 6 caractères au moins (plus, c'est mieux).",
    validation_failed: "Vérifie l'adresse e-mail.",
    email_address_invalid: "Cette adresse e-mail n'est pas acceptée.",
    signup_disabled: "Les nouvelles inscriptions sont fermées.",
    over_request_rate_limit: "Trop d'essais : patiente quelques minutes.",
  };
  async function connecter(email, motDePasse, creation) {
    const donnees = creation
      ? await appel("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password: motDePasse }) })
      : await appel("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password: motDePasse }) });
    if (!donnees || !donnees.access_token) throw Object.assign(new Error("Compte créé, mais la confirmation par e-mail est activée sur le projet."), { code: "confirmation" });
    garderSession(donnees);
    // À la première connexion, ce qui est sur cet appareil sans date compte comme « ancien » :
    // un appareil déjà synchronisé l'emporte ; sinon, il est envoyé tel quel.
    try { sessionStorage.removeItem("aimyon-compte:recharge"); } catch (e) { /* rien */ }
    return synchroniser("chargement");
  }
  async function deconnecter() {
    try { if (await sessionValide()) await appel("/auth/v1/logout", { method: "POST" }, true); } catch (e) { /* on oublie la session quand même */ }
    oublierSession();
  }

  async function changerMotDePasse(nouveau) {
    if (!(await sessionValide())) throw Object.assign(new Error("session"), { code: "session" });
    await appel("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: nouveau }) }, true);
  }
  async function supprimerCompte() {
    if (!(await sessionValide())) throw Object.assign(new Error("session"), { code: "session" });
    await appel("/rest/v1/rpc/supprimer_mon_compte", { method: "POST", body: "{}" }, true);
    oublierSession();
  }

  // ---------- Interface ----------
  const echapperC = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pageActuelle = () => (location.pathname.split("/").pop() || "index.html") + location.search;
  // Page où revenir après la connexion (seulement une page du site)
  function pageRetour() {
    const r = new URLSearchParams(location.search).get("retour");
    return r && /^[a-z-]+\.html(\?[^#]*)?$/.test(r) && !r.startsWith("compte.html") ? r : null;
  }
  const dateSynchro = () => {
    const d = Number(lire(CLE_DERNIERE));
    return d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : null;
  };

  // Menu en haut à droite, sur toutes les pages (ouverture gérée par commun.js)
  function afficherBoutonNav() {
    const surCompte = pageActuelle().startsWith("compte.html");
    const lienCompte = surCompte ? "compte.html" : "compte.html?retour=" + encodeURIComponent(pageActuelle());
    for (const bouton of document.querySelectorAll(".nav-compte")) {
      const texte = bouton.querySelector(".nav-compte-texte");
      if (texte) texte.textContent = session ? "Mon compte" : "Se connecter";
      bouton.classList.toggle("est-connecte", !!session);
    }
    const menu = document.getElementById("menu-compte");
    if (!menu) return;
    const courant = (page) => (pageActuelle().startsWith(page) ? ' aria-current="page"' : "");
    menu.innerHTML = session
      ? `<p class="menu-compte-etat">Connecté avec<br><strong>${echapperC(session.user.email)}</strong></p>
         <ul class="menu-compte-liens">
           <li><a href="compte.html"${courant("compte.html")}>Mon compte</a></li>
           <li><a href="reglages.html"${courant("reglages.html")}>Réglages</a></li>
           <li><button type="button" data-menu="deconnexion">Se déconnecter</button></li>
         </ul>`
      : `<p class="menu-compte-etat">Non connecté : tes réglages restent dans ce navigateur.</p>
         <ul class="menu-compte-liens">
           <li><a href="${lienCompte}"${courant("compte.html")}>Se connecter ou créer un compte</a></li>
           <li><a href="reglages.html"${courant("reglages.html")}>Réglages</a></li>
         </ul>`;
  }
  document.addEventListener("click", async (e) => {
    if (!(e.target.closest && e.target.closest("#menu-compte [data-menu='deconnexion']"))) return;
    await deconnecter();
    afficherCompte("Déconnecté. Tes réglages restent sur cet appareil.");
    const bouton = document.querySelector(".nav-compte");
    if (bouton) bouton.focus();
  });

  // Résumé dans la page Réglages
  function afficherResume() {
    const zone = document.getElementById("compte-resume");
    if (!zone) return;
    zone.innerHTML = session
      ? `<p>Connecté avec <strong>${echapperC(session.user.email)}</strong> : ces réglages sont synchronisés sur tous tes appareils.</p>
         <p><a href="compte.html">Gérer mon compte</a></p>`
      : `<p>Ces réglages sont gardés dans ce navigateur. Connecte-toi pour les retrouver sur tous tes appareils.</p>
         <p><a href="compte.html?retour=reglages.html">Se connecter ou créer un compte</a></p>`;
  }

  let modeCreation = false;
  function afficherPage(message, estErreur) {
    const zone = document.getElementById("compte-page");
    if (!zone) return;
    const msg = (cls) => `<p class="compte-message${estErreur ? " compte-erreur" : ""}" role="${estErreur ? "alert" : "status"}" id="${cls}">${message ? echapperC(message) : ""}</p>`;
    if (session) {
      const synchro = dateSynchro();
      zone.innerHTML = `
        <section class="compte-bloc" aria-labelledby="titre-synchro">
          <h2 id="titre-synchro" tabindex="-1">Connecté</h2>
          <p>Compte : <strong>${echapperC(session.user.email)}</strong></p>
          <p>Tes réglages et ton programme d'oral sont les mêmes sur tous les appareils où tu es connecté.</p>
          <p class="reglage-aide" id="date-synchro">${synchro ? "Dernière synchronisation : " + synchro + "." : "Pas encore synchronisé."}</p>
          <p class="compte-boutons">
            <button type="button" class="bouton-secondaire" data-compte="synchro">Synchroniser maintenant</button>
            <button type="button" class="bouton-secondaire" data-compte="deconnexion">Se déconnecter</button>
          </p>
          ${msg("message-compte")}
        </section>
        <section class="compte-bloc" aria-labelledby="titre-mdp">
          <h2 id="titre-mdp">Changer le mot de passe</h2>
          <form class="compte-formulaire" data-formulaire="mdp" novalidate>
            <input type="email" autocomplete="username" value="${echapperC(session.user.email)}" hidden>
            <p><label for="nouveau-mdp">Nouveau mot de passe</label>
              <input type="password" id="nouveau-mdp" autocomplete="new-password" minlength="6" required aria-describedby="aide-mdp"></p>
            <p class="reglage-aide" id="aide-mdp">6 caractères au moins.</p>
            <p><label for="nouveau-mdp-2">Confirmer le mot de passe</label>
              <input type="password" id="nouveau-mdp-2" autocomplete="new-password" required></p>
            <p class="compte-boutons"><button type="submit" class="bouton-secondaire">Changer le mot de passe</button></p>
            <p class="compte-message" role="status" id="message-mdp"></p>
          </form>
        </section>
        <section class="compte-bloc compte-danger" aria-labelledby="titre-suppression">
          <h2 id="titre-suppression">Supprimer mon compte</h2>
          <p>Le compte et tout ce qui est synchronisé sont effacés définitivement. Les réglages de cet appareil restent dans ce navigateur.</p>
          <p><label class="compte-confirmation"><input type="checkbox" id="confirmer-suppression"> Je veux supprimer mon compte définitivement</label></p>
          <p class="compte-boutons"><button type="button" class="bouton-secondaire bouton-danger" data-compte="suppression">Supprimer mon compte</button></p>
          <p class="compte-message" role="status" id="message-suppression"></p>
        </section>`;
    } else {
      const creation = modeCreation;
      zone.innerHTML = `
        <section class="compte-bloc compte-connexion" aria-labelledby="titre-connexion">
          <div class="compte-modes" role="group" aria-label="J'ai déjà un compte ou non">
            <button type="button" data-mode="connexion" aria-pressed="${!creation}">Se connecter</button>
            <button type="button" data-mode="creation" aria-pressed="${creation}">Créer un compte</button>
          </div>
          <h2 id="titre-connexion" tabindex="-1">${creation ? "Créer un compte" : "Se connecter"}</h2>
          <p class="reglage-aide">${creation ? "Les réglages de cet appareil seront enregistrés dans ton nouveau compte." : "Tu retrouveras tes réglages et ton programme d'oral."}</p>
          <form class="compte-formulaire" data-formulaire="connexion" novalidate>
            <p><label for="compte-email">E-mail</label>
              <input type="email" id="compte-email" autocomplete="username" required spellcheck="false" autocapitalize="off"></p>
            <p><label for="compte-mdp">Mot de passe</label>
              <input type="password" id="compte-mdp" autocomplete="${creation ? "new-password" : "current-password"}" required minlength="6"${creation ? ' aria-describedby="aide-mdp-creation"' : ""}></p>
            ${creation ? `<p class="reglage-aide" id="aide-mdp-creation">6 caractères au moins.</p>
            <p><label for="compte-mdp-2">Confirmer le mot de passe</label>
              <input type="password" id="compte-mdp-2" autocomplete="new-password" required></p>` : ""}
            <p class="compte-boutons"><button type="submit" class="bouton-principal">${creation ? "Créer mon compte" : "Se connecter"}</button></p>
          </form>
          ${msg("message-compte")}
          ${creation ? "" : `<details class="compte-oubli"><summary>Mot de passe oublié ?</summary>
            <p>Le site n'envoie pas d'e-mail : le mot de passe se réinitialise depuis le tableau de bord Supabase du projet (Authentication › Users).</p></details>`}
        </section>
        <p class="reglage-aide">Le compte est facultatif : sans lui, le site fonctionne pareil et garde tes réglages dans ce navigateur.
          Avec lui, ton e-mail, tes réglages et tes cases cochées sont stockés chez Supabase (service d'hébergement de données) ; rien d'autre n'est envoyé.</p>`;
    }
  }

  function afficherCompte(message, estErreur) {
    afficherBoutonNav();
    afficherResume();
    const zone = document.getElementById("compte-page");
    if (!zone) return;
    const etat = session ? "connecte" : "deconnecte";
    // Même état qu'affiché et pas de message : on ne touche qu'à la date (pour ne pas effacer une saisie)
    if (message === undefined && zone.dataset.etat === etat) {
      const date = document.getElementById("date-synchro");
      const synchro = dateSynchro();
      if (date && synchro) date.textContent = "Dernière synchronisation : " + synchro + ".";
      return;
    }
    zone.dataset.etat = etat;
    afficherPage(message, estErreur);
  }
  const ecrireMessage = (id, texte, erreur) => {
    const p = document.getElementById(id);
    if (!p) return;
    p.classList.toggle("compte-erreur", !!erreur);
    p.setAttribute("role", erreur ? "alert" : "status");
    p.textContent = texte;
  };
  const texteErreur = (e) => MESSAGES[e.code] || (e.code === "confirmation" ? e.message
    : e.code === "session" ? "Ta session a expiré : reconnecte-toi." : "Échec : " + e.message);

  async function soumettreConnexion(formulaire) {
    const email = formulaire.querySelector("#compte-email").value.trim();
    const mdp = formulaire.querySelector("#compte-mdp").value;
    const confirmation = formulaire.querySelector("#compte-mdp-2");
    const erreur = (texte, champ) => { ecrireMessage("message-compte", texte, true); champ.setAttribute("aria-invalid", "true"); champ.focus(); };
    for (const champ of formulaire.querySelectorAll("input")) champ.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erreur("Indique une adresse e-mail valide.", formulaire.querySelector("#compte-email"));
    if (mdp.length < 6) return erreur("Le mot de passe doit faire 6 caractères au moins.", formulaire.querySelector("#compte-mdp"));
    if (confirmation && confirmation.value !== mdp) return erreur("Les deux mots de passe ne sont pas identiques.", confirmation);
    for (const b of formulaire.querySelectorAll("button")) b.disabled = true;
    ecrireMessage("message-compte", modeCreation ? "Création du compte…" : "Connexion…");
    try {
      const creation = modeCreation;
      const r = await connecter(email, mdp, creation);
      const retour = pageRetour();
      if (retour && !(r && r.modifieIci)) { location.href = retour; return; }
      modeCreation = false;
      afficherCompte(creation ? "Compte créé : les réglages de cet appareil y sont enregistrés." : "Connecté : tes réglages sont synchronisés.");
      const titre = document.getElementById("titre-synchro");
      if (titre) titre.focus();
    } catch (e) {
      for (const b of formulaire.querySelectorAll("button")) b.disabled = false;
      ecrireMessage("message-compte", texteErreur(e), true);
    }
  }
  async function soumettreMotDePasse(formulaire) {
    const champ = formulaire.querySelector("#nouveau-mdp");
    const champ2 = formulaire.querySelector("#nouveau-mdp-2");
    for (const c of [champ, champ2]) c.removeAttribute("aria-invalid");
    if (champ.value.length < 6) { ecrireMessage("message-mdp", "Le mot de passe doit faire 6 caractères au moins.", true); champ.setAttribute("aria-invalid", "true"); champ.focus(); return; }
    if (champ2.value !== champ.value) { ecrireMessage("message-mdp", "Les deux mots de passe ne sont pas identiques.", true); champ2.setAttribute("aria-invalid", "true"); champ2.focus(); return; }
    const bouton = formulaire.querySelector("button");
    bouton.disabled = true;
    ecrireMessage("message-mdp", "Enregistrement…");
    try {
      await changerMotDePasse(champ.value);
      champ.value = champ2.value = "";
      ecrireMessage("message-mdp", "Mot de passe changé. Utilise-le sur tes autres appareils à la prochaine connexion.");
    } catch (e) {
      ecrireMessage("message-mdp", e.code === "same_password" ? "C'est déjà ton mot de passe actuel." : texteErreur(e), true);
    }
    bouton.disabled = false;
  }

  document.addEventListener("submit", (e) => {
    const formulaire = e.target.closest && e.target.closest("#compte-page form");
    if (!formulaire) return;
    e.preventDefault();
    if (formulaire.dataset.formulaire === "mdp") soumettreMotDePasse(formulaire);
    else soumettreConnexion(formulaire);
  });
  document.addEventListener("click", async (e) => {
    const mode = e.target.closest && e.target.closest("#compte-page [data-mode]");
    if (mode) {
      const email = document.getElementById("compte-email");
      const garde = email ? email.value : "";
      modeCreation = mode.dataset.mode === "creation";
      afficherPage("");
      document.getElementById("compte-email").value = garde;
      document.querySelector(`#compte-page [data-mode="${mode.dataset.mode}"]`).focus();
      return;
    }
    const bouton = e.target.closest && e.target.closest("#compte-page [data-compte]");
    if (!bouton) return;
    const action = bouton.dataset.compte;
    if (action === "synchro") {
      bouton.disabled = true;
      ecrireMessage("message-compte", "Synchronisation…");
      const r = await synchroniser("manuelle");
      if (r.ok) afficherPage(r.modifieIci ? "Synchronisé : des réglages venus d'un autre appareil ont été appliqués." : "Synchronisé.");
      const b = document.querySelector("#compte-page [data-compte='synchro']");
      if (b) { b.disabled = false; b.focus(); }
    } else if (action === "deconnexion") {
      await deconnecter();
      afficherCompte("Déconnecté. Tes réglages restent sur cet appareil.");
      document.getElementById("titre-connexion").focus();
    } else if (action === "suppression") {
      const caseConfirmation = document.getElementById("confirmer-suppression");
      if (!caseConfirmation.checked) { ecrireMessage("message-suppression", "Coche d'abord la case de confirmation.", true); caseConfirmation.focus(); return; }
      bouton.disabled = true;
      ecrireMessage("message-suppression", "Suppression…");
      try {
        await supprimerCompte();
        afficherCompte("Compte supprimé. Les réglages de cet appareil restent dans ce navigateur.");
        document.getElementById("titre-connexion").focus();
      } catch (err) {
        bouton.disabled = false;
        ecrireMessage("message-suppression", err.statut === 404 || err.code === "PGRST202"
          ? "La suppression de compte n'est pas encore activée sur le projet Supabase."
          : texteErreur(err), true);
      }
    }
  });

  // ---------- Pour les autres scripts ----------
  window.compteAimyon = { connecte: () => !!session, email: () => (session ? session.user.email : null), synchroniser };

  // ---------- Démarrage ----------
  function demarrer() {
    if (new URLSearchParams(location.search).get("mode") === "creation") modeCreation = true;
    afficherCompte();
    if (session) synchroniser("chargement");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
  // Retour sur l'onglet ou l'application : on récupère ce qui a changé ailleurs, on envoie le reste
  document.addEventListener("visibilitychange", () => {
    if (session && document.visibilityState === "visible") synchroniser("retour");
    if (session && document.visibilityState === "hidden" && minuterie) { clearTimeout(minuterie); minuterie = null; synchroniser("envoi"); }
  });
})();
