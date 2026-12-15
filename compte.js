// ============================================================
//  COMPTE (facultatif) : connexion par e-mail et mot de passe, et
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
      if (e.statut >= 400 && e.statut < 500) { oublierSession(); afficherCompte("Ta session a expiré : reconnecte-toi."); }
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
        if (e.statut === 401) { oublierSession(); afficherCompte("Ta session a expiré : reconnecte-toi."); }
        else afficherCompte(navigator.onLine === false ? "Hors ligne : la synchronisation reprendra au retour du réseau." : "La synchronisation a échoué (" + e.message + ").");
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

  // ---------- Interface (page Réglages) ----------
  const echapperC = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function afficherCompte(message) {
    const zone = document.getElementById("compte-zone");
    if (!zone) return;
    const ancien = zone.querySelector(".compte-message");
    const texte = message !== undefined ? message : (ancien ? ancien.textContent : "");
    if (session) {
      const derniere = Number(lire(CLE_DERNIERE));
      zone.innerHTML = `
        <p>Connecté avec <strong>${echapperC(session.user.email)}</strong>. Tes réglages et ton programme sont les mêmes sur tous les appareils où tu es connecté.</p>
        <p class="reglage-aide">${derniere ? "Dernière synchronisation : " + new Date(derniere).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) + "." : "Pas encore synchronisé."}</p>
        <p class="compte-boutons">
          <button type="button" class="bouton-secondaire" data-compte="synchro">Synchroniser maintenant</button>
          <button type="button" class="bouton-secondaire" data-compte="deconnexion">Se déconnecter</button>
        </p>
        <p class="compte-message" role="status">${echapperC(texte)}</p>`;
    } else {
      zone.innerHTML = `
        <p>Facultatif : connecte-toi pour retrouver tes réglages et ton programme d'oral sur tous tes appareils (PC, iPhone…).</p>
        <form class="compte-formulaire" novalidate>
          <p><label for="compte-email">E-mail</label>
            <input type="email" id="compte-email" name="email" autocomplete="username" required spellcheck="false" autocapitalize="off"></p>
          <p><label for="compte-mdp">Mot de passe</label>
            <input type="password" id="compte-mdp" name="password" autocomplete="current-password" required minlength="6"></p>
          <p class="compte-boutons">
            <button type="submit" class="bouton-principal">Se connecter</button>
            <button type="button" class="bouton-secondaire" data-compte="creation">Créer mon compte</button>
          </p>
        </form>
        <p class="compte-message" role="status">${echapperC(texte)}</p>
        <p class="reglage-aide">Tes données (e-mail, réglages, cases cochées) sont stockées chez Supabase, un service d'hébergement de données ; rien d'autre n'est envoyé.</p>`;
    }
  }
  function messageCompte(texte) {
    const zone = document.getElementById("compte-zone");
    const p = zone && zone.querySelector(".compte-message");
    if (p) p.textContent = texte;
  }
  async function soumettre(creation) {
    const zone = document.getElementById("compte-zone");
    const email = zone.querySelector("#compte-email").value.trim();
    const mdp = zone.querySelector("#compte-mdp").value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { messageCompte("Indique une adresse e-mail valide."); zone.querySelector("#compte-email").focus(); return; }
    if (mdp.length < 6) { messageCompte("Le mot de passe doit faire 6 caractères au moins."); zone.querySelector("#compte-mdp").focus(); return; }
    for (const b of zone.querySelectorAll("button")) b.disabled = true;
    messageCompte(creation ? "Création du compte…" : "Connexion…");
    try {
      const r = await connecter(email, mdp, creation);
      afficherCompte(r && r.ok ? (creation ? "Compte créé : les réglages de cet appareil y sont enregistrés." : "Connecté : tes réglages sont synchronisés.") : undefined);
      const bouton = document.querySelector("#compte-zone [data-compte='synchro']");
      if (bouton) bouton.focus();
    } catch (e) {
      for (const b of zone.querySelectorAll("button")) b.disabled = false;
      messageCompte(MESSAGES[e.code] || (e.code === "confirmation" ? e.message : "Échec : " + e.message));
    }
  }
  document.addEventListener("submit", (e) => {
    if (!e.target.closest || !e.target.closest("#compte-zone")) return;
    e.preventDefault();
    soumettre(false);
  });
  document.addEventListener("click", async (e) => {
    const bouton = e.target.closest && e.target.closest("#compte-zone [data-compte]");
    if (!bouton) return;
    const action = bouton.dataset.compte;
    if (action === "creation") {
      const champ = document.getElementById("compte-mdp");
      if (champ) champ.autocomplete = "new-password";
      soumettre(true);
    } else if (action === "synchro") {
      bouton.disabled = true;
      messageCompte("Synchronisation…");
      const r = await synchroniser("manuelle");
      if (r.ok) messageCompte(r.modifieIci ? "Synchronisé : des réglages venus d'un autre appareil ont été appliqués." : "Synchronisé.");
      const b = document.querySelector("#compte-zone [data-compte='synchro']");
      if (b) b.disabled = false;
    } else if (action === "deconnexion") {
      await deconnecter();
      afficherCompte("Déconnecté. Tes réglages restent sur cet appareil.");
      const champ = document.getElementById("compte-email");
      if (champ) champ.focus();
    }
  });

  // ---------- Pour les autres scripts ----------
  window.compteAimyon = { connecte: () => !!session, email: () => (session ? session.user.email : null), synchroniser };

  // ---------- Démarrage ----------
  function demarrer() {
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
