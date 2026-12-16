// ============================================================
//  ORAL : séances de 10 phrases à dire à voix haute.
//  - « Répéter » (shadowing) : on écoute la phrase, on la répète.
//  - « Traduire » : on lit le français, on dit la phrase japonaise,
//    puis on vérifie ; les phrases non trouvées reviennent en fin de séance.
//  Voix : synthèse vocale de l'appareil (speechSynthesis). Enregistrement :
//  micro du navigateur (MediaRecorder), gardé en mémoire le temps de la page.
// ============================================================

const NIVEAUX_ORAL = ["N5", "N4", "N3", "N2", "N1", "Hors JLPT"];
const EXERCICES = { repeter: "Répéter", traduire: "Traduire" };
const PHRASES_PAR_SEANCE = 10;
const CLE_ORAL = "aimyon-grammaire:oral";

const reglagesOral = { exercice: "repeter", niveaux: new Set(["N5", "N4"]), sources: new Set(["Phrases modèles"]), lent: false };
try {
  const garde = JSON.parse(localStorage.getItem(CLE_ORAL) || "null");
  if (garde) {
    if (EXERCICES[garde.exercice]) reglagesOral.exercice = garde.exercice;
    if (Array.isArray(garde.niveaux)) reglagesOral.niveaux = new Set(garde.niveaux.filter((n) => NIVEAUX_ORAL.includes(n)));
    if (Array.isArray(garde.sources) && garde.sources.length) reglagesOral.sources = new Set(garde.sources);
    reglagesOral.lent = !!garde.lent;
  }
} catch (e) { /* réglages par défaut */ }
function garderReglages() {
  try {
    localStorage.setItem(CLE_ORAL, JSON.stringify({ exercice: reglagesOral.exercice, niveaux: [...reglagesOral.niveaux],
      sources: [...reglagesOral.sources], lent: reglagesOral.lent }));
  } catch (e) { /* choix pour cette visite */ }
}

const zoneCarte = document.getElementById("carte-oral");

function echapper(texte) {
  return String(texte).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function enHtml(texte) {
  return echapper(texte)
    .replace(/([一-龯々0-9]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>")
    .replace(/\{/g, "<mark>").replace(/\}/g, "</mark>");
}
const sansMarques = (texte) => echapper(texte).replace(/[{}]/g, "");
// Le texte lu par la voix : sans furigana, accolades ni 〜
const texteParle = (japonais) => japonais.replace(/\[[^\]]*\]/g, "").replace(/[{}〜]/g, "");
function melanger(liste) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

// ---------- Voix ----------
const voixPossible = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
let voixJaponaise = null;
function chercherVoix() {
  if (!voixPossible) return;
  const toutes = speechSynthesis.getVoices();
  const japonaises = toutes.filter((v) => /^ja/i.test(v.lang));
  voixJaponaise = japonaises.find((v) => v.localService) || japonaises[0] || null;
  const info = document.getElementById("info-voix");
  // Liste vide : certains navigateurs ne la donnent qu'après un premier usage ; on ne conclut rien.
  if (toutes.length && !japonaises.length) {
    info.hidden = false;
    info.textContent = "Aucune voix japonaise sur cet appareil : ajoutez-en une dans les réglages du système (Accessibilité ou Langue et saisie), puis rechargez la page.";
  } else info.hidden = true;
}
if (voixPossible) {
  chercherVoix();
  speechSynthesis.addEventListener("voiceschanged", chercherVoix);
}
function parler(japonais, lent) {
  if (!voixPossible) return;
  speechSynthesis.cancel();
  const enonce = new SpeechSynthesisUtterance(texteParle(japonais));
  enonce.lang = "ja-JP";
  if (voixJaponaise) enonce.voice = voixJaponaise;
  enonce.rate = lent ? 0.65 : 0.95;
  speechSynthesis.speak(enonce);
}

// ---------- Enregistrement ----------
const enregistrementPossible = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
let enregistreur = null;
let adresseEnregistrement = null;
let arretAuto = null;
function oublierEnregistrement() {
  if (enregistreur && enregistreur.state === "recording") enregistreur.stop();
  if (adresseEnregistrement) URL.revokeObjectURL(adresseEnregistrement);
  adresseEnregistrement = null;
}
async function basculerEnregistrement(bouton) {
  if (enregistreur && enregistreur.state === "recording") { enregistreur.stop(); return; }
  const message = zoneCarte.querySelector(".oral-message");
  let flux;
  try {
    flux = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    message.textContent = "Le micro n'est pas accessible : autorisez-le pour ce site dans le navigateur.";
    return;
  }
  speechSynthesis && speechSynthesis.cancel();
  const morceaux = [];
  enregistreur = new MediaRecorder(flux);
  enregistreur.addEventListener("dataavailable", (e) => { if (e.data.size) morceaux.push(e.data); });
  enregistreur.addEventListener("stop", () => {
    clearTimeout(arretAuto);
    for (const piste of flux.getTracks()) piste.stop();
    if (!bouton.isConnected) return; // la carte a changé entre-temps
    if (adresseEnregistrement) URL.revokeObjectURL(adresseEnregistrement);
    adresseEnregistrement = URL.createObjectURL(new Blob(morceaux, { type: enregistreur.mimeType || "audio/mp4" }));
    const audio = zoneCarte.querySelector(".oral-audio");
    audio.src = adresseEnregistrement;
    audio.hidden = false;
    bouton.textContent = "M'enregistrer à nouveau";
    bouton.setAttribute("aria-pressed", "false");
    message.textContent = "Enregistrement terminé : écoutez-le, puis comparez avec la voix.";
  });
  enregistreur.start();
  bouton.textContent = "Arrêter l'enregistrement";
  bouton.setAttribute("aria-pressed", "true");
  message.textContent = "Enregistrement en cours… (20 secondes au plus)";
  arretAuto = setTimeout(() => { if (enregistreur.state === "recording") enregistreur.stop(); }, 20000);
}

// ---------- Séance ----------
// ---------- Phrases utiles pendant le cours ----------
// Registre détendu (comme avec une prof qu'on tutoie) ; la forme polie est donnée dans la note.
const PHRASES_COURS = [
  { fr: "J'ai pas compris.", ja: "ごめん、よく分[わ]からなかった。",
    note: "Au présent, 分[わ]からない = « je comprends pas ». Forme polie : よく分[わ]かりませんでした。" },
  { fr: "J'ai oublié !", ja: "忘[わす]れちゃった！",
    note: "〜ちゃった = 〜てしまった à l'oral : « zut, j'ai oublié ». Forme polie : 忘[わす]れてしまいました。" },
  { fr: "Je le savais pourtant !", ja: "あ、知[し]ってたのに！",
    note: "のに = regret. « J'avais raison » : やっぱり！" },
  { fr: "Je sais.", ja: "知[し]ってる。",
    note: "« Je sais pas » : 知[し]らない。 Forme polie : 知[し]っています。" },
  { fr: "Plus lentement, s'il te plaît.", ja: "もうちょっとゆっくり話[はな]してもらえる？",
    note: "〜てもらえる？ adoucit la demande (« tu pourrais… ? »). Plus court : ゆっくりお願[ねが]い。 Forme polie : もう少[すこ]しゆっくり話[はな]してください。" },
  { fr: "Ce kanji, ça se lit comment ?", ja: "この漢字[かんじ]、なんて読[よ]むの？",
    note: "〜の？ rend la question plus détendue. Forme polie : この漢字[かんじ]は何[なん]と読[よ]みますか。" },
  { fr: "Attends, s'il te plaît, je suis en train d'écrire.", ja: "ちょっと待[ま]って、今[いま]書[か]いてるところ。",
    note: "〜てるところ (= 〜ているところ) : « être en train de », au moment même. Forme polie : ちょっと待[ま]ってください。今[いま]、書[か]いているところです。" },
  { fr: "Tu peux répéter, s'il te plaît ?", ja: "もう一回[いっかい]言[い]ってもらえる？",
    note: "Plus court : もう一回[いっかい]お願[ねが]い。 Forme polie : もう一度[いちど]お願[ねが]いします。" },
  { fr: "Ça veut dire quoi ?", ja: "それ、どういう意味[いみ]？",
    note: "Pour un mot précis : 「〇〇」ってどういう意味[いみ]？ ou 〇〇って何[なに]？ Forme polie : どういう意味[いみ]ですか。" },
  { fr: "Comment on dit « parapluie » en japonais ?", ja: "「parapluie」って日本語[にほんご]でなんて言[い]うの？",
    note: "À l'oral, って remplace souvent は. Ici, la réponse serait 傘[かさ]。 Forme polie : 「parapluie」は日本語[にほんご]で何[なん]と言[い]いますか。" },
];
// Mots pour meubler (フィラー) et pour montrer qu'on écoute (相槌[あいづち])
const FILLERS_COURS = [
  { fr: "Euh… (je cherche ce que je vais dire)", ja: "えーと…",
    note: "Aussi : えっと。" },
  { fr: "Euh… (pour prendre la parole)", ja: "あのー…",
    note: "あのー、質問[しつもん]があるんだけど…" },
  { fr: "Hmm…", ja: "うーん…",
    note: "" },
  { fr: "Voyons…", ja: "そうだね…",
    note: "Forme polie : そうですね…" },
  { fr: "Comment dire…", ja: "なんていうか…",
    note: "Aussi : なんだろう…" },
  { fr: "C'est quoi, déjà ?", ja: "あれ、なんだっけ？",
    note: "〜っけ = « déjà ? »" },
  { fr: "Bon… / Disons…", ja: "まあ…",
    note: "まあ、いいかな (« bon, ça va »)." },
  { fr: "Genre… / En fait…", ja: "なんか…",
    note: "À petite dose." },
  { fr: "Ah, je vois.", ja: "なるほど。",
    note: "Aussi : うん (oui), へえ (ah bon ?), そうなんだ (ah, d'accord)." },
];
const POINT_COURS = { niveau: "Cours", titre: null };
const EXEMPLES_COURS = [...PHRASES_COURS, ...FILLERS_COURS].map((p) => ({ japonais: p.ja, traduction: p.fr, note: p.note }));
// Note en français contenant du japonais : chaque passage japonais reçoit lang="ja"
const noteHtml = (note) => enHtml(note).replace(/[ぁ-ゖァ-ヺー一-龯々〇「」。、！？]+/g, (m) => `<span lang="ja">${m}</span>`);

function phrasesPossibles() {
  const liste = [];
  if (reglagesOral.sources.has("Pour le cours")) for (const ex of EXEMPLES_COURS) liste.push({ point: POINT_COURS, ex });
  for (const point of POINTS) {
    if (reglagesOral.niveaux.size && !reglagesOral.niveaux.has(point.niveau)) continue;
    if (!reglagesOral.sources.has("Aimyon") && !reglagesOral.sources.has("Phrases modèles")) break;
    for (const ex of point.exemples) {
      if (!reglagesOral.sources.has(ex.chanson ? "Aimyon" : "Phrases modèles")) continue;
      liste.push({ point, ex });
    }
  }
  return liste;
}

let seance = null;
function nouvelleSeance() {
  oublierEnregistrement();
  const possibles = phrasesPossibles();
  if (!possibles.length) {
    zoneCarte.innerHTML = `<p class="vide">Aucune phrase ne correspond à ces réglages.</p>`;
    seance = null;
    return;
  }
  seance = { file: melanger(possibles).slice(0, PHRASES_PAR_SEANCE), faites: 0, total: 0, bilan: { trouve: 0, hesite: 0, rate: 0 }, ratees: [], revues: new Map() };
  seance.total = seance.file.length;
  afficherAccueil(possibles.length);
}

function afficherAccueil(nombre) {
  const consigne = reglagesOral.exercice === "repeter"
    ? "Écoutez, répétez avec la voix, puis seul."
    : "Dites la phrase en japonais avant de voir la réponse.";
  zoneCarte.innerHTML = `
    <div class="fiche-tete"><h2>${EXERCICES[reglagesOral.exercice]} : ${seance.total} phrases</h2></div>
    <p>${consigne}</p>
    <div class="fiche-pied"><button type="button" class="bouton-principal" data-action="suivante">Commencer</button></div>`;
}

function phraseSuivante() {
  oublierEnregistrement();
  const element = seance.file.shift();
  if (!element) return afficherBilan();
  seance.faites += 1;
  seance.encours = element;
  const { point, ex } = element;
  const progression = `<p class="oral-progression">Phrase ${Math.min(seance.faites, seance.total)} sur ${seance.total}${seance.faites > seance.total ? " (à revoir)" : ""}</p>`;
  const origine = !ex.chanson ? "" : ex.chanson === "インタビュー" ? `<p class="origine">Aimyon, en interview</p>`
    : `<p class="origine">♪ <span lang="ja">${htmlTitre(ex.chanson.replace(" (album)", ""))}</span></p>`;
  const boutonsVoix = `
    <div class="oral-boutons">
      ${voixPossible ? `<button type="button" class="bouton-secondaire" data-action="ecouter">Écouter</button>
      <button type="button" class="bouton-secondaire" data-action="lent">Écouter lentement</button>` : ""}
      ${enregistrementPossible ? `<button type="button" class="bouton-secondaire" data-action="enregistrer" aria-pressed="false">M'enregistrer</button>` : ""}
    </div>
    <audio class="oral-audio" controls hidden></audio>
    <p class="oral-message reglage-aide" role="status"></p>`;
  const lienPoint = point.titre
    ? `<p class="oral-point">Point de grammaire : <a href="fiches.html?p=${encodeURIComponent(point.titre)}" lang="ja">${echapper(point.titre)}</a></p>`
    : ex.note ? `<p class="oral-point">${noteHtml(ex.note)}</p>` : "";

  if (reglagesOral.exercice === "repeter") {
    zoneCarte.innerHTML = `
      <div class="fiche-tete"><h2>Répétez à voix haute</h2><span class="niveau">${point.niveau}</span></div>
      ${progression}
      <blockquote class="${ex.chanson ? "chanson" : "modele"}">
        <p class="japonais" lang="ja">${enHtml(ex.japonais)}</p>
        <p class="traduction">${sansMarques(ex.traduction)}</p>
        ${origine}
      </blockquote>
      ${boutonsVoix}
      ${lienPoint}
      <div class="fiche-pied"><button type="button" class="bouton-principal" data-action="suivante">Phrase suivante →</button></div>`;
    parler(ex.japonais, reglagesOral.lent);
  } else {
    zoneCarte.innerHTML = `
      <div class="fiche-tete"><h2>Dites-le en japonais</h2><span class="niveau">${point.niveau}</span></div>
      ${progression}
      <blockquote class="${ex.chanson ? "chanson" : "modele"}">
        <p class="traduction traduction-a-dire">${sansMarques(ex.traduction)}</p>
        ${point.titre ? `<details class="indice"><summary>Indice : le point de grammaire</summary>
          <p><span lang="ja">${echapper(point.titre)}</span> : ${echapper(point.resume)}</p></details>` : ""}
      </blockquote>
      <div class="fiche-pied"><button type="button" class="bouton-principal" data-action="reponse">Voir la réponse</button></div>
      <div class="oral-reponse" hidden>
        <p class="japonais" lang="ja">${enHtml(ex.japonais)}</p>
        ${origine}
        ${boutonsVoix}
        ${lienPoint}
        <p class="oral-question" id="question-bilan">L'avez-vous trouvée ?</p>
        <div class="oral-bilan" role="group" aria-labelledby="question-bilan">
          <button type="button" class="bouton-secondaire" data-bilan="trouve">Oui</button>
          <button type="button" class="bouton-secondaire" data-bilan="hesite">Avec hésitation</button>
          <button type="button" class="bouton-secondaire" data-bilan="rate">Non, à revoir</button>
        </div>
      </div>`;
  }
  zoneCarte.querySelector("h2").tabIndex = -1;
  zoneCarte.querySelector("h2").focus();
}

function montrerReponse() {
  zoneCarte.querySelector("[data-action='reponse']").parentElement.remove();
  const reponse = zoneCarte.querySelector(".oral-reponse");
  reponse.hidden = false;
  parler(seance.encours.ex.japonais, reglagesOral.lent);
  reponse.querySelector(".japonais").tabIndex = -1;
  reponse.querySelector(".japonais").focus();
}

function noter(bilan) {
  const element = seance.encours;
  if (!seance.revues.has(element)) {
    seance.bilan[bilan] += 1;
    if (bilan === "rate") seance.ratees.push(element);
  }
  // Une phrase non trouvée revient en fin de séance (deux fois au plus)
  const revue = seance.revues.get(element) || 0;
  if (bilan === "rate" && revue < 2) {
    seance.revues.set(element, revue + 1);
    seance.file.push(element);
  }
  phraseSuivante();
}

function afficherBilan() {
  const b = seance.bilan;
  const traduire = reglagesOral.exercice === "traduire";
  zoneCarte.innerHTML = `
    <div class="fiche-tete"><h2>Séance terminée</h2></div>
    ${traduire ? `<p>${b.trouve} trouvée${b.trouve > 1 ? "s" : ""}, ${b.hesite} avec hésitation, ${b.rate} à revoir.</p>
      ${seance.ratees.length ? `<p>À revoir :</p><ul class="oral-a-revoir">${[...new Set(seance.ratees.map((e) => e.point.titre ? e.point : e.ex))].map((p) =>
        p.titre ? `<li><a href="fiches.html?p=${encodeURIComponent(p.titre)}" lang="ja">${echapper(p.titre)}</a></li>`
          : `<li>${echapper(p.traduction)} <span lang="ja">${enHtml(p.japonais)}</span></li>`).join("")}</ul>` : ""}`
      : `<p>${seance.total} phrases répétées.</p>`}
    <div class="fiche-pied"><button type="button" class="bouton-principal" data-action="nouvelle">Nouvelle séance</button></div>`;
  zoneCarte.querySelector("h2").tabIndex = -1;
  zoneCarte.querySelector("h2").focus();
}

zoneCarte.addEventListener("click", (e) => {
  const bouton = e.target.closest("button");
  if (!bouton || !seance) return;
  const action = bouton.dataset.action;
  if (action === "suivante") phraseSuivante();
  else if (action === "nouvelle") { nouvelleSeance(); phraseSuivante(); }
  else if (action === "reponse") montrerReponse();
  else if (action === "ecouter") parler(seance.encours.ex.japonais, false);
  else if (action === "lent") parler(seance.encours.ex.japonais, true);
  else if (action === "enregistrer") basculerEnregistrement(bouton);
  else if (bouton.dataset.bilan) noter(bouton.dataset.bilan);
});

// ---------- Réglages ----------
function rangee(zone, valeurs, estChoisi, choisir, classe, libelle = (v) => v) {
  const maj = () => { for (const puce of zone.children) puce.setAttribute("aria-pressed", estChoisi(puce.dataset.valeur)); };
  for (const valeur of valeurs) {
    const puce = document.createElement("button");
    puce.type = "button";
    puce.dataset.valeur = valeur;
    puce.className = "puce" + (classe && valeur !== "Tous" ? " " + classe(valeur) : "");
    puce.innerHTML = (classe && valeur !== "Tous" ? '<span class="pastille" aria-hidden="true"></span>' : "") + echapper(libelle(valeur));
    puce.addEventListener("click", () => {
      choisir(valeur);
      maj();
      garderReglages();
      nouvelleSeance();
    });
    zone.appendChild(puce);
  }
  maj();
}
rangee(document.getElementById("exercice-oral"), Object.keys(EXERCICES), (v) => reglagesOral.exercice === v,
  (v) => { reglagesOral.exercice = v; }, null, (v) => EXERCICES[v]);
rangee(document.getElementById("niveaux-oral"), ["Tous", ...NIVEAUX_ORAL],
  (v) => (v === "Tous" ? !reglagesOral.niveaux.size : reglagesOral.niveaux.has(v)),
  (v) => {
    if (v === "Tous") reglagesOral.niveaux.clear();
    else if (reglagesOral.niveaux.has(v)) reglagesOral.niveaux.delete(v);
    else reglagesOral.niveaux.add(v);
  }, (v) => "puce-" + v.replace(/\s+/g, "-"));
rangee(document.getElementById("sources-oral"), ["Pour le cours", "Phrases modèles", "Aimyon"], (v) => reglagesOral.sources.has(v),
  (v) => {
    if (reglagesOral.sources.has(v)) { if (reglagesOral.sources.size > 1) reglagesOral.sources.delete(v); }
    else reglagesOral.sources.add(v);
  });
if (voixPossible) {
  rangee(document.getElementById("vitesse-oral"), ["normale", "lente"], (v) => reglagesOral.lent === (v === "lente"),
    (v) => { reglagesOral.lent = v === "lente"; }, null, (v) => (v === "lente" ? "Lente" : "Normale"));
} else {
  document.getElementById("vitesse-oral").closest(".groupe-filtres").hidden = true;
  const info = document.getElementById("info-voix");
  info.hidden = false;
  info.textContent = "Pas de synthèse vocale dans ce navigateur.";
}

// ---------- Sujet du jour (parler seul) ----------
// Indexé par jour de la semaine (0 = dimanche).
const SUJETS = [
  { titre: "Une chanson ou un film", questions: [
    ["好[す]きな歌[うた]は何[なん]ですか。", "Quelle chanson aimez-vous ?"],
    ["どうして好[す]きですか。", "Pourquoi l'aimez-vous ?"],
    ["いつ聞[き]きますか。", "Quand l'écoutez-vous ?"]] },
  { titre: "Se présenter", questions: [
    ["自己紹介[じこしょうかい]をしてください。", "Présentez-vous."],
    ["仕事[しごと]は何[なん]ですか。", "Quel est votre travail ?"],
    ["どうして日本語[にほんご]を勉強[べんきょう]していますか。", "Pourquoi étudiez-vous le japonais ?"]] },
  { titre: "Sa journée", questions: [
    ["今日[きょう]は何[なに]をしましたか。", "Qu'avez-vous fait aujourd'hui ?"],
    ["朝[あさ]ごはんに何[なに]を食[た]べましたか。", "Qu'avez-vous mangé au petit déjeuner ?"],
    ["今日[きょう]いちばん楽[たの]しかったことは何[なん]ですか。", "Qu'est-ce qui a été le plus agréable aujourd'hui ?"]] },
  { titre: "Ses loisirs", questions: [
    ["趣味[しゅみ]は何[なん]ですか。", "Quels sont vos loisirs ?"],
    ["いつから始[はじ]めましたか。", "Depuis quand ?"],
    ["週末[しゅうまつ]はよく何[なに]をしますか。", "Que faites-vous souvent le week-end ?"]] },
  { titre: "Son travail ou ses études", questions: [
    ["仕事[しごと]や勉強[べんきょう]について話[はな]してください。", "Parlez de votre travail ou de vos études."],
    ["大変[たいへん]なことは何[なん]ですか。", "Qu'est-ce qui est difficile ?"],
    ["これからしたいことは何[なん]ですか。", "Que voulez-vous faire à l'avenir ?"]] },
  { titre: "Le week-end qui vient", questions: [
    ["この週末[しゅうまつ]は何[なに]をするつもりですか。", "Que comptez-vous faire ce week-end ?"],
    ["だれと行[い]きますか。", "Avec qui y allez-vous ?"],
    ["天気[てんき]が悪[わる]かったら、どうしますか。", "S'il fait mauvais, que ferez-vous ?"]] },
  { titre: "Un souvenir de voyage", questions: [
    ["いちばん楽[たの]しかった旅行[りょこう]について話[はな]してください。", "Parlez de votre voyage le plus agréable."],
    ["どこへ行[い]きましたか。", "Où êtes-vous allé ?"],
    ["また行[い]きたいですか。", "Voulez-vous y retourner ?"]] },
];
function afficherSujet() {
  const sujet = SUJETS[new Date().getDay()];
  document.getElementById("sujet-oral").innerHTML = `
    <p><strong>${echapper(sujet.titre)}.</strong> 2 à 3 minutes, à voix haute.</p>
    <ol class="questions-sujet">${sujet.questions.map(([ja, fr]) => `<li><span class="japonais" lang="ja">${enHtml(ja)}</span>
      ${voixPossible ? `<button type="button" class="bouton-ecoute-sujet" data-texte="${echapper(ja)}" aria-label="Écouter la question">Écouter</button>` : ""}
      <details><summary>Traduction</summary>${echapper(fr)}</details></li>`).join("")}</ol>`;
}
document.getElementById("sujet-oral").addEventListener("click", (e) => {
  const bouton = e.target.closest(".bouton-ecoute-sujet");
  if (bouton) parler(bouton.dataset.texte, reglagesOral.lent);
});

// ---------- Liste des phrases du cours ----------
function afficherPhrasesCours() {
  const zonePhrases = document.getElementById("phrases-cours");
  // Note → forme polie (toujours en fin de note) et reste de la note
  const decouper = (note) => {
    const i = (note || "").indexOf("Forme polie : ");
    return i < 0 ? { poli: "", reste: note || "" } : { poli: note.slice(i + 14), reste: note.slice(0, i).trim() };
  };
  const ICONE_LECTURE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  const tableau = (titre, phrases) => `<table class="tableau-cours">
      <caption>${titre}</caption>
      <thead><tr><th scope="col">Français</th><th scope="col">Japonais</th>${voixPossible ? '<th scope="col"><span class="lecteur-ecran">Écouter</span></th>' : ""}</tr></thead>
      <tbody>${phrases.map((p) => `<tr>
        <th scope="row">${echapper(p.fr)}</th>
        <td class="japonais" lang="ja">${enHtml(p.ja)}</td>
        ${voixPossible ? `<td><button type="button" class="bouton-ecoute-cours" data-texte="${echapper(p.ja)}" aria-label="Écouter : ${echapper(p.fr)}">${ICONE_LECTURE}</button></td>` : ""}
      </tr>`).join("")}</tbody></table>`;
  const notes = [...PHRASES_COURS, ...FILLERS_COURS].filter((p) => p.note).map((p) => {
    const { poli, reste } = decouper(p.note);
    return `<li><span class="note-cours-titre">${echapper(p.fr)}</span>
      ${poli ? `<span class="note-cours-poli">Poli : <span lang="ja">${enHtml(poli)}</span></span>` : ""}
      ${reste ? `<span class="note-cours-reste">${noteHtml(reste)}</span>` : ""}</li>`;
  }).join("");
  zonePhrases.innerHTML = `${tableau("Les phrases", PHRASES_COURS)}
    ${tableau("Pour meubler", FILLERS_COURS)}
    <details class="notes-cours"><summary>Formes polies et notes</summary><ul>${notes}</ul></details>
    <p><button type="button" class="bouton-principal" id="entrainer-cours">M'entraîner sur ces phrases</button></p>`;
  zonePhrases.addEventListener("click", (e) => {
    const ecoute = e.target.closest(".bouton-ecoute-cours");
    if (ecoute) parler(ecoute.dataset.texte, reglagesOral.lent);
    if (e.target.closest("#entrainer-cours")) {
      reglagesOral.sources = new Set(["Pour le cours"]);
      for (const puce of document.querySelectorAll("#sources-oral .puce")) puce.setAttribute("aria-pressed", reglagesOral.sources.has(puce.dataset.valeur));
      garderReglages();
      nouvelleSeance();
      phraseSuivante();
      zoneCarte.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

afficherPhrasesCours();
afficherSujet();
nouvelleSeance();
