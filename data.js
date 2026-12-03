// ============================================================
//  LES DONNÉES — outils communs aux fichiers data-n5.js … data-n1.js
//
//  Pour ajouter une fiche, ajoutez dans le fichier du bon niveau :
//
//    point("N5", "titre", "résumé de la règle",
//      modele("phrase japonaise", "traduction"),
//      aimyon("ligne citée", "traduction", "titre de la chanson", année, "remarque")
//    );
//
//  - modele(...) : une phrase inventée pour illustrer la règle (pas d'Aimyon).
//  - aimyon(...) : UNE ligne (ou le titre) d'une chanson. Jamais plus d'une ou
//    deux lignes par chanson : les paroles sont protégées par le droit d'auteur.
//  - Furigana : la lecture entre crochets après les kanji, ex. 帽子[ぼうし].
//  - Mise en valeur : entourez d'accolades la partie qui illustre la règle,
//    ex. 私[わたし]{は}学生[がくせい]です。
//    Faites de même dans la traduction : les deux prennent la même couleur,
//    ex. "Je {suis} étudiant."
// ============================================================

const POINTS = [];

function modele(japonais, traduction) {
  return { japonais, traduction };
}

function aimyon(japonais, traduction, chanson, annee, note) {
  return { japonais, traduction, chanson, annee, note };
}

// Extrait secondaire d'une autre chanson : une ligne et sa traduction,
// affichées repliées sous l'extrait principal (« ＋ 2 autres chansons »).
function autre(japonais, traduction, chanson, annee) {
  return { japonais, traduction, chanson, annee, court: true };
}

function point(niveau, titre, resume, ...exemples) {
  POINTS.push({ niveau, titre, resume, exemples });
}
