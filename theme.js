// ============================================================
//  APPARENCE : chargé dans <head>, avant l'affichage, pour éviter
//  tout clignotement. Lit les choix de la page Réglages et les
//  pose sur <html> :
//    data-sombre     (présent = thème sombre ; « auto » suit le système)
//    data-ambiance   souci (par défaut) | sakura | encre
//    data-taille     normal | grand
//    data-police     gothique | mincho
//    data-presentation  onglets | deuxcol (fiches sur ordinateur)
//    classe traductions-cachees : traductions des exemples floutées
//    data-noel       présent le 25 décembre (date de l'appareil), sauf si
//                    le réglage « Thème de Noël » est désactivé
// ============================================================
(function () {
  const racine = document.documentElement;
  const systemeSombre = window.matchMedia("(prefers-color-scheme: dark)");
  function lire(cle) {
    try { return localStorage.getItem("aimyon-grammaire:" + cle); } catch (e) { return null; }
  }
  function majCouleurBarre() {
    // Couleur de la barre du navigateur sur téléphone = couleur de fond
    const meta = document.querySelector('meta[name="theme-color"]');
    const fond = getComputedStyle(racine).getPropertyValue("--fond").trim();
    if (meta && fond) meta.setAttribute("content", fond);
  }
  function appliquerApparence() {
    const mode = lire("mode") || "auto";
    const sombre = mode === "sombre" || (mode === "auto" && systemeSombre.matches);
    racine.toggleAttribute("data-sombre", sombre);
    const ambiance = lire("ambiance");
    racine.dataset.ambiance = ambiance === "sakura" || ambiance === "encre" ? ambiance : "souci";
    racine.dataset.taille = lire("taille") === "grand" ? "grand" : "normal";
    racine.dataset.police = lire("police") === "mincho" ? "mincho" : "gothique";
    racine.dataset.presentation = lire("presentation") === "deuxcol" ? "deuxcol" : "onglets";
    racine.classList.toggle("traductions-cachees", lire("traductions-cachees") === "1");
    const auj = new Date();
    racine.toggleAttribute("data-noel", auj.getMonth() === 11 && auj.getDate() === 25 && lire("noel") !== "non");
    if (document.readyState !== "loading") majCouleurBarre();
  }
  appliquerApparence();
  document.addEventListener("DOMContentLoaded", majCouleurBarre);
  systemeSombre.addEventListener("change", appliquerApparence);
  // Un réglage changé dans un autre onglet s'applique ici aussi
  window.addEventListener("storage", appliquerApparence);
  window.appliquerApparence = appliquerApparence;
  // Page restée ouverte à minuit : le thème de Noël arrive ou part
  setInterval(appliquerApparence, 60000);
})();
