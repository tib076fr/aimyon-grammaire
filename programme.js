// ============================================================
//  MON PROGRAMME (page Oral) : 12 semaines, 15 à 20 minutes par jour.
//  Les cases cochées sont gardées dans ce navigateur seulement
//  (localStorage) : rien n'est envoyé nulle part.
//  Utilise reglagesOral, garderReglages, nouvelleSeance, phraseSuivante,
//  zoneCarte, SUJETS et afficherBilan définis dans oral.js.
// ============================================================

const CLE_PROGRAMME = "aimyon-grammaire:programme";
const JOURS_SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const zoneProgramme = document.getElementById("programme-zone");

let programme = { debut: null, jourCours: null, jours: {}, objectifs: {} };
try {
  const garde = JSON.parse(localStorage.getItem(CLE_PROGRAMME) || "null");
  if (garde && typeof garde === "object") programme = { ...programme, ...garde };
} catch (e) { /* programme vide */ }
function garderProgramme() {
  try { localStorage.setItem(CLE_PROGRAMME, JSON.stringify(programme)); } catch (e) { /* pour cette visite seulement */ }
}

// Dates locales au format AAAA-MM-JJ
const dateCle = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const depuisCle = (cle) => { const [a, m, j] = cle.split("-").map(Number); return new Date(a, m - 1, j); };
const ajouterJours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const ecartJours = (a, b) => Math.round((b - a) / 86400000);
const dateLongue = (d) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

const PHASES = [
  { de: 1, a: 4, nom: "Phase 1 : les bases à voix haute", niveaux: ["N5", "N4"],
    conseil: "Voix lente si besoin.",
    objectif: { id: "presentation", texte: "Apprendre par cœur une présentation de soi (1 à 2 min)." } },
  { de: 5, a: 8, nom: "Phase 2 : la vitesse normale", niveaux: ["N4", "N3"],
    conseil: "Voix normale.",
    objectif: { id: "podcast", parSemaine: true, texte: "Résumer un podcast en une minute, à voix haute." } },
  { de: 9, a: Infinity, nom: "Phase 3 : sans filet", niveaux: ["N3"],
    conseil: "Sans furigana ni indice.",
    objectif: { id: "final", texte: "Semaine 12 : s'enregistrer 2 min en se présentant et comparer avec le premier jour." } },
];
const phaseDe = (semaine) => PHASES.find((p) => semaine >= p.de && semaine <= p.a);

function etapesDuJour(estJourCours, phase) {
  const sujet = SUJETS[new Date().getDay()];
  const etapes = [];
  if (estJourCours) etapes.push({ id: "avant-cours", titre: "Avant le cours (5 min)", texte: "Les phrases de cours.", bouton: "Lancer", action: "cours" });
  etapes.push(
    { id: "repeter", titre: "Répéter (5 min)", texte: `10 phrases ${phase.niveaux.join(" et ")}.`, bouton: "Lancer", action: "repeter" },
    { id: "traduire", titre: "Traduire à l'oral (5 min)", texte: "Du français au japonais, à voix haute.", bouton: "Lancer", action: "traduire" });
  if (estJourCours) etapes.push({ id: "parler", titre: "Le cours", texte: "Placer les phrases de cours." });
  else etapes.push({ id: "parler", titre: "Parler seul (3 à 5 min)", texte: `Sujet du jour : ${sujet.titre.toLowerCase()}.`, bouton: "Voir le sujet", action: "sujet" });
  etapes.push({ id: "ecouter", titre: "Écouter (5 min)", texte: "Un podcast à votre niveau." });
  return etapes;
}

const echapperP = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function optionsJourCours() {
  return `<option value="">Pas de jour fixe</option>` + [1, 2, 3, 4, 5, 6, 0].map((j) =>
    `<option value="${j}"${programme.jourCours === j ? " selected" : ""}>${JOURS_SEMAINE[j]}</option>`).join("");
}

// Où est gardée l'avancée : ce navigateur seul, ou le compte (compte.js)
function noteSauvegarde() {
  return window.compteAimyon && compteAimyon.connecte()
    ? ""
    : `<p class="reglage-aide">Avancée gardée sur cet appareil. <a href="compte.html?retour=oral.html">Se connecter</a> pour la retrouver partout.</p>`;
}

function afficherProgramme() {
  if (!programme.debut) {
    zoneProgramme.innerHTML = `
      <p>12 semaines, 15 à 20 minutes par jour.</p>
      <p class="programme-reglage"><label for="jour-cours-debut">Jour de votre cours</label>
        <select id="jour-cours-debut">${optionsJourCours()}</select></p>
      <p><button type="button" class="bouton-principal" data-programme="commencer">Commencer le programme aujourd'hui</button></p>
      ${noteSauvegarde()}`;
    return;
  }
  const aujourdhui = new Date();
  const debut = depuisCle(programme.debut);
  const jour = Math.max(0, ecartJours(debut, depuisCle(dateCle(aujourdhui))));
  const semaine = Math.floor(jour / 7) + 1;
  const phase = phaseDe(semaine);
  const estJourCours = programme.jourCours === aujourdhui.getDay();
  const faites = new Set(programme.jours[dateCle(aujourdhui)] || []);
  const etapes = etapesDuJour(estJourCours, phase);

  // Objectifs : premier enregistrement (semaine 1), puis celui de la phase
  const objectifs = [];
  if (semaine === 1) objectifs.push({ id: "enregistrement-j1", texte: "Premier jour : s'enregistrer 2 min en se présentant (avec le téléphone, pour garder le fichier)." });
  objectifs.push({ ...phase.objectif, id: phase.objectif.parSemaine ? `${phase.objectif.id}-s${semaine}` : phase.objectif.id });

  // Les 7 jours de la semaine du programme
  const debutSemaine = ajouterJours(debut, (semaine - 1) * 7);
  const bandeau = Array.from({ length: 7 }, (_, i) => {
    const d = ajouterJours(debutSemaine, i);
    const n = (programme.jours[dateCle(d)] || []).length;
    const etat = n >= 4 ? "fait" : n ? "partiel" : "rien";
    const libelle = { fait: "fait", partiel: "en partie", rien: d > aujourdhui ? "à venir" : "rien" }[etat];
    const estAujourdhui = dateCle(d) === dateCle(aujourdhui);
    return `<li class="jour-programme jour-${etat}${estAujourdhui ? " jour-aujourdhui" : ""}"${estAujourdhui ? ' aria-current="date"' : ""}>
      <span class="jour-nom">${d.toLocaleDateString("fr-FR", { weekday: "short" })}</span>
      <span class="jour-pastille" aria-hidden="true"></span>
      <span class="lecteur-ecran">${dateLongue(d)} : ${libelle}</span></li>`;
  }).join("");

  zoneProgramme.innerHTML = `
    <p class="programme-semaine"><strong>Semaine ${semaine}${semaine > 12 ? "" : " sur 12"}</strong> · ${phase.nom}</p>
    ${semaine > 12 ? `<p class="programme-fini">Les 12 semaines sont passées : faites l'enregistrement final.</p>` : ""}
    <p class="reglage-aide">${phase.conseil}</p>
    <ol class="semaine-programme" aria-label="Cette semaine">${bandeau}</ol>
    <h3 class="titre-etapes">Aujourd'hui, ${dateLongue(aujourdhui)}${estJourCours ? " (jour de cours)" : ""}</h3>
    <ul class="etapes-programme">${etapes.map((e) => `
      <li class="etape-programme${faites.has(e.id) ? " etape-faite" : ""}">
        <input type="checkbox" id="etape-${e.id}" data-etape="${e.id}"${faites.has(e.id) ? " checked" : ""}>
        <label for="etape-${e.id}"><strong>${e.titre}</strong><span class="etape-texte">${echapperP(e.texte)}</span></label>
        ${e.bouton ? `<button type="button" class="bouton-secondaire" data-programme="${e.action}">${e.bouton}</button>` : ""}
      </li>`).join("")}</ul>
    <p class="programme-compte" role="status">${faites.size} étape${faites.size > 1 ? "s" : ""} sur ${etapes.length} faite${faites.size > 1 ? "s" : ""} aujourd'hui.</p>
    <h3 class="titre-etapes">Objectif${objectifs.length > 1 ? "s" : ""} de la période</h3>
    <ul class="etapes-programme">${objectifs.map((o) => `
      <li class="etape-programme${programme.objectifs[o.id] ? " etape-faite" : ""}">
        <input type="checkbox" id="objectif-${o.id}" data-objectif="${o.id}"${programme.objectifs[o.id] ? " checked" : ""}>
        <label for="objectif-${o.id}">${echapperP(o.texte)}</label></li>`).join("")}</ul>
    <details class="programme-detail">
      <summary>Réglages du programme</summary>
      <p class="programme-reglage"><label for="jour-cours">Jour de votre cours</label>
        <select id="jour-cours">${optionsJourCours()}</select></p>
      <p class="programme-reglage"><label for="date-debut">Date de début</label>
        <input type="date" id="date-debut" value="${programme.debut}" max="${dateCle(aujourdhui)}"></p>
      <p><button type="button" class="bouton-secondaire" data-programme="recommencer">Recommencer le programme aujourd'hui</button></p>
      ${noteSauvegarde()}
    </details>`;
}

// Met les puces des réglages d'oral.js d'accord avec reglagesOral
function majPuces() {
  const etats = {
    "exercice-oral": (v) => reglagesOral.exercice === v,
    "niveaux-oral": (v) => (v === "Tous" ? !reglagesOral.niveaux.size : reglagesOral.niveaux.has(v)),
    "sources-oral": (v) => reglagesOral.sources.has(v),
    "vitesse-oral": (v) => reglagesOral.lent === (v === "lente"),
  };
  for (const [id, estChoisi] of Object.entries(etats)) {
    for (const puce of document.querySelectorAll(`#${id} .puce`)) puce.setAttribute("aria-pressed", estChoisi(puce.dataset.valeur));
  }
}

let etapeLancee = null; // étape du programme dont la séance est en cours
function lancer(etape, exercice, niveaux, sources) {
  reglagesOral.exercice = exercice;
  if (niveaux) reglagesOral.niveaux = new Set(niveaux);
  reglagesOral.sources = new Set(sources);
  majPuces();
  garderReglages();
  nouvelleSeance();
  if (!seance) return;
  etapeLancee = etape;
  phraseSuivante();
  zoneCarte.scrollIntoView({ behavior: "smooth", block: "start" });
}

function cocher(id, fait) {
  const cle = dateCle(new Date());
  const faites = new Set(programme.jours[cle] || []);
  if (fait) faites.add(id); else faites.delete(id);
  programme.jours[cle] = [...faites];
  garderProgramme();
}

// Une séance lancée depuis le programme coche son étape quand elle se termine.
const afficherBilanOral = afficherBilan;
afficherBilan = function () {
  afficherBilanOral();
  if (etapeLancee && programme.debut) {
    cocher(etapeLancee, true);
    etapeLancee = null;
    afficherProgramme();
  }
};

zoneProgramme.addEventListener("click", (e) => {
  const bouton = e.target.closest("[data-programme]");
  if (!bouton) return;
  const action = bouton.dataset.programme;
  const semaine = programme.debut ? Math.floor(Math.max(0, ecartJours(depuisCle(programme.debut), depuisCle(dateCle(new Date())))) / 7) + 1 : 1;
  const phase = phaseDe(semaine);
  // Garde le choix « Aimyon » / « Phrases modèles » de l'utilisateur, sans les phrases de cours
  const sourcesGrammaire = [...reglagesOral.sources].filter((s) => s !== "Pour le cours");
  if (action === "commencer" || action === "recommencer") {
    if (action === "recommencer" && !window.confirm("Recommencer le programme aujourd'hui ? Les cases déjà cochées seront effacées.")) return;
    const choix = document.getElementById(action === "commencer" ? "jour-cours-debut" : "jour-cours").value;
    programme = { debut: dateCle(new Date()), jourCours: choix === "" ? null : Number(choix), jours: {}, objectifs: {} };
    garderProgramme();
    afficherProgramme();
    document.getElementById("titre-programme").focus();
  } else if (action === "repeter" || action === "traduire") {
    lancer(action, action, phase.niveaux, sourcesGrammaire.length ? sourcesGrammaire : ["Phrases modèles"]);
  } else if (action === "cours") {
    document.getElementById("bloc-phrases-cours").open = true;
    lancer("avant-cours", "repeter", null, ["Pour le cours"]);
  } else if (action === "sujet") {
    document.getElementById("section-sujet").scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("titre-sujet").focus();
  }
});

zoneProgramme.addEventListener("change", (e) => {
  const cible = e.target;
  if (cible.dataset.etape) {
    cocher(cible.dataset.etape, cible.checked);
  } else if (cible.dataset.objectif) {
    programme.objectifs[cible.dataset.objectif] = cible.checked;
    garderProgramme();
  } else if (cible.id === "jour-cours") {
    programme.jourCours = cible.value === "" ? null : Number(cible.value);
    garderProgramme();
  } else if (cible.id === "date-debut" && cible.value && cible.value <= dateCle(new Date())) {
    programme.debut = cible.value;
    garderProgramme();
  } else return;
  // Réaffiche en gardant le focus sur le même contrôle
  const id = cible.id;
  const ouvert = !!cible.closest("details");
  afficherProgramme();
  if (ouvert) zoneProgramme.querySelector(".programme-detail").open = true;
  const meme = document.getElementById(id);
  if (meme) meme.focus();
});

// Une synchronisation a apporté une avancée faite sur un autre appareil
window.addEventListener("aimyon:synchro", () => {
  try { programme = { debut: null, jourCours: null, jours: {}, objectifs: {}, ...(JSON.parse(localStorage.getItem(CLE_PROGRAMME) || "null") || {}) }; } catch (e) { return; }
  const detail = zoneProgramme.querySelector(".programme-detail");
  const ouvert = detail && detail.open;
  afficherProgramme();
  if (ouvert) zoneProgramme.querySelector(".programme-detail").open = true;
});

document.getElementById("titre-programme").tabIndex = -1;
afficherProgramme();
