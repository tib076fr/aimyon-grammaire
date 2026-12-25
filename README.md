# Aimyon 文法

La grammaire japonaise (JLPT N5 à N1) expliquée par les chansons d'Aimyon.

- 831 points de grammaire : toutes les pages de grammaire de Bunpro, du N5 au N1, plus 32 points hors JLPT (dont le dialecte du Kansai). Chacun a une phrase modèle et, pour 254 d'entre eux, une courte citation d'une chanson (furigana, traduction, remarque). 93 points ont en plus une ou deux lignes d'autres chansons, présentées en cartes à faire glisser à côté de l'extrait principal (une ligne et sa traduction ; furigana d'UtaTen). Une même chanson n'est jamais citée plus de 4 fois sur le site.
- Le point de grammaire est coloré dans la phrase japonaise et dans sa traduction.
- Chaque fiche donne sa construction, une mise en garde quand la source en signale une, et des liens « Voir aussi » vers les points proches.
- Page Révision : une phrase à trou, quatre choix. Bouton « Je connais » sur chaque fiche (mémorisé dans le navigateur).
- Chaque fiche renvoie vers des guides de grammaire (Tae Kim, Tofugu, Imabi, Bunpro) et vers les paroles complètes sur un site externe.

## Utilisation

Le site compte deux pages, qui fonctionnent en ouvrant simplement le fichier dans un navigateur :

- `index.html` : le sommaire, toutes les fiches en cartes, avec filtres par niveau, par thème et par présence d'une chanson ;
- `fiches.html?p=<titre>` : une fiche, avec la fiche précédente, une au hasard et la suivante (sans `?p=`, la page renvoie au sommaire, qui sert de liste).

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html`, `sommaire.js` | Le sommaire et ses filtres |
| `fiches.html`, `app.js` | La page d'une fiche |
| `style.css` | L'apparence des deux pages |
| `data-categories.js` | Le thème de chaque fiche |
| `data.js` | Mode d'emploi et outils communs aux données |
| `data-n5.js`, `data-n4.js`, `data-n3.js`, `data-n2.js`, `data-n1.js`, `data-hors-jlpt.js` | Les fiches de grammaire, par niveau (niveaux de Bunpro ; 32 points sont classés hors JLPT, dont 20 de dialecte du Kansai) |
| `data-sources.js` | Les sources de chaque fiche |
| `data-paroles.js` | Les liens vers les paroles complètes |
| `data-contexte.js` | La ligne d'avant et d'après chaque extrait de chanson |
| `data-pochettes.js` | Les pochettes (single ou album), chargées depuis Apple Music |
| `data-anecdotes.js` | Les anecdotes sourcées sur les chansons (infobulles) |
| `data-details.js` | Construction et mises en garde de chaque fiche |
| `data-liens.js` | Les points proches (« Voir aussi ») |
| `accessibilite.html` | La déclaration d'accessibilité (RGAA 4.1.2), liée depuis le pied de chaque page |
| `data-titres.js` | Le titre anglais officiel des chansons (catalogue Apple Music international), pour l'option « Titres : internationaux » |
| `revision.html`, `revision.js` | La page de révision |
| `oral.html`, `oral.js`, `programme.js` | L'entraînement à l'oral (répéter, traduire à voix haute, phrases de cours, sujet du jour) et le suivi du programme de 12 semaines (cases gardées dans le navigateur) |
| `mes-mots.html`, `mes-mots.js`, `data-mes-mots.js` | Les mots difficiles notés par l'utilisateur (gardés dans le navigateur, synchronisés avec le compte) ; `data-mes-mots.js` contient les définitions rédigées par Claude, vérifiées dans JMdict ; Claude lit la liste en lecture seule avec `outils/lire-mes-mots.sh` (fonction Supabase `mots_pour_claude`, voir `outils/sql/acces-claude.sql` ; jeton dans les secrets réseau de l'environnement, en-tête `x-claude-token`) ; une tâche planifiée « Définir mes nouveaux mots » le fait chaque soir |
| `paroles.html`, `paroles.js`, `data-lectures-chansons.js`, `data-notes-chansons.js` | Les paroles complètes, visibles seulement une fois connecté (filtre par album, pochettes, titre international, recherche en kana et en romaji : romaji officiel d'Apple Music ou lecture des titres en kanji vérifiée dans JMdict, dans `data-lectures-chansons.js` ; champ « Ma traduction » où l'utilisateur écrit sa propre traduction, affichable avec le japonais (choix Japonais / Les deux / Traduction ; dans « Les deux », la traduction est alignée automatiquement ligne par ligne sur le japonais, sans changer un mot : regroupement des lignes selon leur longueur et les fins de strophe ; sur grand écran (zone de paroles d'au moins 760 px), interrupteur « Traduction sous chaque ligne », activé par défaut, sinon en deux colonnes ; le japonais ne se coupe qu'entre deux groupes de mots : `word-break: auto-phrase` dans Chrome et Edge, découpage par `Intl.Segmenter` ailleurs), gardée dans la clé `aimyon-grammaire:traductions` et synchronisée avec le compte ; Claude peut déposer des traductions avec `outils/deposer-paroles.py --traductions` : rangées dans la table `paroles` sous le titre `traduction:<chanson>`, absentes de la liste, elles sont copiées une fois dans « Ma traduction », puis de nouveau seulement après un nouveau dépôt, date gardée dans `aimyon-grammaire:traductions-importees`) : elles sont dans la table Supabase `paroles` (lecture réservée au compte, voir `outils/sql/paroles.sql`), jamais dans ce dépôt ; Claude les dépose avec `outils/deposer-paroles.py` (même jeton que « Mes mots ») ; boutons d'album avec pochette et titre anglais officiel ; notes de lecture de `data-notes-chansons.js` (jeux de mots, références culturelles, expressions ; 58 notes sur 46 chansons, chacune avec un extrait de quelques mots seulement) : petit numéro à la fin de la ligne japonaise concernée, liste « Notes » sous les paroles ; interrupteur « Furigana » (désactivé par défaut, clé `aimyon-grammaire:paroles-furigana`) : lectures d'UtaTen reportées sur nos paroles par `outils/furigana-paroles.py` (format ｜漢字《かんじ》, dossier `paroles-furigana/` ignoré par Git), déposées avec `outils/deposer-paroles.py --furigana` sous le titre `furigana:<chanson>` ; 102 chansons, l'interrupteur n'apparaît que pour elles |
| `aide-cours.html`, `aide-cours.js`, `data-cours.js`, `aide-cours.pdf` | L'aide-mémoire des phrases de cours, conçu pour tenir sur un demi-écran, et sa version PDF A4 (à refaire après chaque changement de `data-cours.js` : `node outils/generer-pdf-aide-cours.js`) ; `data-cours.js` contient les phrases (partagées avec la page Oral) |
| `compte.html`, `compte.js` | Compte facultatif (bouton en haut à droite, page Compte : connexion, création, mot de passe, suppression ; via Supabase) : synchronise entre appareils toutes les clés `aimyon-grammaire:…` du navigateur (réglages, programme d'oral), la plus récente gagnant clé par clé |
| `chansons.html`, `chansons.js`, `data-albums.js` | La liste des chansons par album, avec les points de grammaire de chacune |
| `loupe-kanji.js`, `deinflexion.js`, `data-mots.js`, `data-kanji.js` | La loupe : au survol d'un texte japonais (ou en le touchant), le mot qui commence là, même conjugué (onglet « Mots », JMdict), et la fiche du kanji (onglet « Kanji » : lectures, sens, traits, clé, éléments), avec des liens vers Jisho et le Wiktionnaire ; un bouton loupe (字) dans la barre du haut de chaque page qui a la loupe l'active ou la coupe (même réglage que la page Réglages) |
| `kanji.html`, `kanji.js`, `data-kanji-liste.js`, `data-kanji-n5.js` … `data-kanji-n1.js` | La partie Kanji : les 2 211 kanji des listes JLPT de Jisho, du N5 au N1, avec un filtre par niveau, une recherche par kanji, sens (français) ou lecture (kana ou romaji), et par élément (`kanji.html?element=言`, éléments de KRADFILE, nommés dans `outils/kanji/elements.tsv`) : une fiche par kanji avec lectures, sens, niveau, clé, ordre des traits animé et pas à pas, une ligne de chanson déjà citée sur le site, et du vocabulaire. Données : KANJIDIC2 et JMdict (EDRDG), tracés KanjiVG (CC BY-SA 3.0), niveaux JLPT de Jisho (listes de J. Waller, relevées dans `outils/jlpt-jisho.json`). Ces fichiers sont fabriqués par `outils/generer-kanji-fiches.js` (choix faits à la main dans `outils/kanji/`, origines relevées dans le Wiktionnaire japonais par `outils/relever-wiktionnaire.py`, de préférence avec `--export` et l'export public de dumps.wikimedia.org ; les idéophonogrammes simples et les formes simplifiées sont résumés automatiquement, les autres origines à la main) |
| `dico/mots-00.js` … `mots-31.js` | Tous les mots de JMdict (version multilingue) qui contiennent un des 2 211 kanji, pour la section « Tous les mots » des fiches de kanji (mots contenant le kanji, commençant ou finissant par lui) : sens en français quand JMdict en donne un, sinon en anglais. Rangés par kanji en 32 fichiers, chargés à la demande. Fabriqués par `outils/generer-dico.py` |
| `theme.js` | Applique l'apparence choisie dans les Réglages (mode clair/sombre, couleurs Souci/Sakura/Encre, taille du texte, police japonaise) avant l'affichage de chaque page ; thème de Noël automatique le 25 décembre (date de l'appareil, attribut `data-noel` : rouge houx et vert sapin, guirlande, neige légère immobile si « réduire les animations », vœux sur l'accueil), désactivable dans les Réglages (clé `aimyon-grammaire:noel` = `non`) |
| `reglages.html`, `reglages.js` | La page Réglages (⚙) : furigana, loupe, surlignage, langue des explications de la loupe, et le mode hors ligne (télécharger, mettre à jour, supprimer) |
| `sw.js` | Le service worker du mode hors ligne, installé seulement si l'on télécharge le site depuis les Réglages : réseau d'abord, copie téléchargée sans connexion |
| `romaji.js`, `data-lectures.js` | La recherche en romaji (fiches, chansons, kanji), et la lecture en kana des titres écrits en kanji |

## Paroles complètes (usage personnel)

Le texte entier des chansons n'est pas dans ce dépôt. Pour le récupérer en local (dossier `paroles-locales/`, ignoré par Git) :

```bash
python3 outils/telecharger-paroles.py
```

## Loupe : mettre à jour les données

`data-mots.js` est fabriqué à partir de JMdict, et `data-kanji.js` à partir de KANJIDIC2 et de KRADFILE (les sources de l'extension 10ten), en ne gardant que les mots et les kanji présents sur le site. Après avoir ajouté des fiches :

```bash
curl -O https://www.edrdg.org/kanjidic/kanjidic2.xml.gz && gunzip kanjidic2.xml.gz
curl -O https://www.edrdg.org/pub/Nihongo/kradfile.gz && gunzip kradfile.gz
curl -O https://www.edrdg.org/pub/Nihongo/JMdict.gz && gunzip JMdict.gz
python3 outils/generer-kanji.py kanjidic2.xml kradfile
# Tous les mots des fiches de kanji : la version multilingue de JMdict (sens en français)
python3 outils/generer-dico.py JMdict
node outils/generer-mots.js JMdict
```

## Droits

Les extraits de chansons sont de courtes citations à but pédagogique. Paroles © Aimyon et ses ayants droit.

Les données de la loupe (`data-mots.js`, `data-kanji.js`) et les mots des fiches de kanji (`dico/`) viennent de JMdict, KANJIDIC2 et KRADFILE, propriété de l'[Electronic Dictionary Research and Development Group](https://www.edrdg.org/), utilisées selon [sa licence](https://www.edrdg.org/edrdg/licence.html) (CC BY-SA 4.0) ; ces fichiers sont sous la même licence.
