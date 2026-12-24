// Notes de lecture des chansons (page paroles.html) : jeux de mots, références
// culturelles, expressions. « e » = court extrait (quelques mots) de la ligne
// japonaise où la note s'attache (première ligne qui le contient) ; sans « e »,
// la note porte sur toute la chanson. Les faits sur Aimyon viennent des
// anecdotes sourcées (data-anecdotes.js) ; une lecture non confirmée le dit.
const NOTES_CHANSONS = {
  "1995": [
    { e: "地球は青かった", t: "Phrase célèbre au Japon, attribuée à Youri Gagarine après le premier vol spatial (1961) : « La Terre était bleue »." },
  ],
  "RING DING": [
    { e: "嘘つき泥棒のはじまり", t: "Reprend le proverbe 嘘つきは泥棒のはじまり : « le menteur commence par mentir, il finira voleur »." },
  ],
  "from 四階の角部屋": [
    { e: "四階", t: "Au Japon, le 1階 est le rez-de-chaussée : 四階 correspond au troisième étage français." },
  ],
  "○○ちゃん": [
    { t: "○○ (« maru maru ») remplace un nom qu'on ne veut pas dire : « Machine-chan ». La chanson a été écrite pour sa meilleure amie (voir l'anecdote)." },
  ],
  "いいことしましょ": [
    { t: "いいことする (« faire quelque chose de bien ») est un euphémisme courant pour l'acte sexuel. Aimyon dit s'être inspirée des métaphores de romans érotiques d'occasion (voir l'anecdote)." },
  ],
  "いちについて": [
    { t: "Le titre est le « À vos marques » des courses à pied (位置について、よーい、ドン)." },
    { e: "ピストルの音", t: "Le pistolet du starter, qui donne le départ de la course." },
  ],
  "いつまでも": [
    { e: "生物", t: "UtaTen donne la lecture せいぶつ (« être vivant »). Avec 腐りやすい (« qui se gâte vite »), le mot fait aussi penser à なまもの (« denrées périssables ») : lecture possible (non confirmée)." },
  ],
  "そんな風に生きている": [
    { t: "Jeu sur 風 : そんな風に (« de cette façon », littéralement « de ce vent ») et 風まかせ, 風に乗る (« s'en remettre au vent », « se laisser porter »)." },
  ],
  "ざらめ": [
    { t: "ざらめ (粗目) : le sucre cristallisé à gros grains, utilisé par exemple pour la barbe à papa." },
  ],
  "どうせ死ぬなら": [
    { e: "卒塔婆", t: "卒塔婆 (sotoba) : planchette de bois portant des inscriptions bouddhiques, plantée derrière une tombe ; ce n'est pas la stèle de pierre." },
    { e: "太宰治", t: "Osamu Dazai (1909-1948), romancier, auteur de « La Déchéance d'un homme » (人間失格)." },
  ],
  "インタビュー": [
    { e: "カッコ、わらい", t: "« Parenthèse, rire » : la mention « (笑) », « (rires) », des interviews retranscrites, lue à voix haute." },
  ],
  "キスだけで": [
    { e: "やる気ない", t: "Jeu de sons : やるせない (« tristesse sans remède ») et やる気ない (« aucune envie »), qui ne diffèrent que d'un son." },
  ],
  "サラバ": [
    { t: "さらば : « adieu » un peu ancien, à l'allure crâne, qu'on entend dans les films de samouraïs." },
  ],
  "チカ": [
    { e: "A.P.C.", t: "A.P.C. : marque de mode française." },
  ],
  "ナウなヤングにバカウケするのは当たり前だのクラッ歌": [
    { t: "Le texte est fait de 死語, des expressions à la mode dans les années 1960-1990 et devenues ringardes : le titre en est rempli (ナウな « dans le vent », ヤング « les jeunes », バカウケ « un tabac »)." },
    { e: "当たり前だのクラッカー", t: "Slogan d'une publicité des années 1960 pour les crackers Maeda (前田のクラッカー), jeu de mots avec 当たり前 (« évident ») ; le titre le détourne en クラッ歌 (« chanson »)." },
    { e: "おにゃんこ", t: "おニャン子クラブ (Onyanko Club) : groupe d'idoles féminines des années 1980. 聖子ちゃん : Seiko Matsuda, idole de la même époque." },
    { e: "ジュリアナ東京", t: "Juliana's Tokyo : boîte de nuit emblématique du début des années 1990 (bulle économique)." },
  ],
  "ハルノヒ": [
    { e: "いつかはひとり", t: "Lecture possible (non confirmée) : du point de vue de Hiroshi, le père de Shin-chan (voir l'anecdote), « un jour un, un jour deux » évoquerait les enfants à venir, Shin-chan puis Himawari." },
  ],
  "ビーナスベルト": [
    { t: "La « ceinture de Vénus » est la bande rose qui apparaît dans le ciel, du côté opposé au soleil, juste après le coucher ou avant le lever." },
  ],
  "ペルソナの記憶": [
    { e: "色違い", t: "色違い : le même objet en deux couleurs, comme les tasses ou brosses à dents assorties d'un couple." },
    { t: "Le « sang » du début est le ketchup de l'omuraisu (omelette au riz), sur laquelle on écrit souvent un nom ou un mot au ketchup. ペルソナ : le masque social." },
  ],
  "ミニスカートとハイライト": [
    { e: "ハイライト", t: "Hi-Lite (ハイライト) : marque de cigarettes japonaise." },
  ],
  "リズム64": [
    { e: "貴方が落とした", t: "Clin d'œil au conte de la hache d'or (金の斧), connu au Japon : la déesse du lac demande au bûcheron laquelle des haches il a fait tomber." },
  ],
  "二人だけの国": [
    { e: "ナンマイダ", t: "ナンマイダ : 南無阿弥陀仏 (« namu amida butsu »), la prière bouddhiste au bouddha Amida, prononcée vite. Aimyon s'est aperçue en chantant qu'un vers sonnait comme une psalmodie (voir l'anecdote)." },
    { t: "Inspirée du roman 失楽園 de Jun'ichi Watanabe (voir l'anecdote), où les deux amants finissent par mourir ensemble." },
  ],
  "今夜このまま": [
    { e: "幸せの横棒", t: "Jeu sur l'écriture : 幸 (bonheur) ne diffère de 辛 (peine) que par un trait horizontal (横棒). Elle ne demande que ce petit trait de plus." },
    { e: "アレ下さい", t: "« Donnez-moi ça, vous savez » : la commande habituelle au comptoir, sans la nommer (ici, sans doute une bière : la « mousse » du début)." },
  ],
  "今日の芸術": [
    { t: "『今日の芸術』 (L'art d'aujourd'hui, 1954) est un livre de Tarō Okamoto, dont la lecture a inspiré la chanson (voir l'anecdote)." },
    { e: "爆発を起こす", t: "Écho à la formule la plus célèbre d'Okamoto : 「芸術は爆発だ」 (« l'art est une explosion »)." },
  ],
  "双葉": [
    { e: "双葉", t: "双葉 : les deux premières feuilles d'une plante qui sort de terre ; l'image des jeunes de 18 ans pour qui la chanson a été écrite (voir l'anecdote)." },
  ],
  "君のこゝろ": [
    { e: "こゝろ", t: "ゝ est une ancienne marque de répétition (こゝろ = こころ), comme dans le titre original du roman de Natsume Sōseki 『こゝろ』 (1914). Aimyon n'a pas dit, à notre connaissance, si c'était un clin d'œil." },
  ],
  "君の夢を聞きながら、僕は笑えるアイデアを!": [
    { t: "Lecture possible (non confirmée) : la chanson, écrite pour un film de Doraemon (voir l'anecdote), parle du point de vue de Doraemon ; plusieurs vers évoquent ses gadgets (la poche à quatre dimensions, les biscuits de transformation…)." },
  ],
  "君はロックを聴かない": [
    { e: "ドーナツ盤", t: "ドーナツ盤 (« disque donut ») : le 45 tours, à cause de son grand trou central." },
  ],
  "好きって言ってよ": [
    { e: "河童横丁", t: "Kappabashi (かっぱ橋道具街), à Asakusa : la rue des ustensiles de cuisine de Tokyo, quartier qu'Aimyon aime (voir l'anecdote)." },
  ],
  "幸せになりたい": [
    { e: "針を飲める", t: "Rappelle la comptine des promesses 指切りげんまん、嘘ついたら針千本飲ます (« si tu mens, tu avaleras mille aiguilles »)." },
  ],
  "愛を知るまでは": [
    { e: "手のなる方へ", t: "Reprend la comptine du jeu de chat perché 鬼さんこちら、手の鳴る方へ (« par ici, le chat, vers les mains qui claquent »)." },
  ],
  "森のくまさん": [
    { t: "Le titre reprend celui d'une comptine très connue au Japon (« L'ours de la forêt »), en contraste avec un texte adulte." },
  ],
  "泣き出しそうだよ": [
    { t: "Duo de RADWIMPS avec Aimyon : les couplets alternent une voix masculine (僕) et une voix féminine (私), deux ex qui pensent l'un à l'autre." },
  ],
  "泥だんごの天才いたよね": [
    { e: "ドンキ", t: "ドンキ : Don Quijote, chaîne de magasins discount ouverts tard le soir, lieu de rendez-vous des jeunes." },
  ],
  "漂白": [
    { t: "漂白 : le blanchiment, comme à la lessive. Aimyon l'a placée en fin d'album pour « tout remettre à blanc » avant de le réécouter (voir l'anecdote)." },
  ],
  "炎曜日": [
    { t: "Le titre détourne 火曜日 (mardi, littéralement « jour du feu ») en 炎曜日 (« jour de la flamme »)." },
  ],
  "皐月": [
    { e: "五月雨　皐月の花", t: "皐月 : le cinquième mois de l'ancien calendrier, et l'azalée satsuki qui fleurit alors. 五月雨 (さみだれ) : les pluies de cette saison." },
  ],
  "真夏の夜の匂いがする": [
    { e: "お菓子な家", t: "Jeu de mots : お菓子 (« bonbons ») sonne comme おかしな (« étrange ») : la maison de bonbons du conte et une maison bizarre." },
    { e: "ご苦楽", t: "苦楽 (« joies et peines ») ; ご苦楽 sonne comme 極楽 (gokuraku, « paradis »)." },
    { e: "いとおかし", t: "いとおかし : « très charmant » en japonais classique (Notes de chevet) ; おかし rappelle aussi お菓子 et おかしい (« drôle »)." },
  ],
  "神秘の領域へ": [
    { e: "新規の領域へ", t: "新規 (shinki, « nouveau ») fait écho au 神秘 (shinpi, « mystère ») du refrain." },
  ],
  "私に彼氏ができない理由": [
    { e: "クリスマス", t: "Au Japon, le soir de Noël est surtout une fête d'amoureux : illuminations, restaurants et cafés réservés." },
    { e: "バレンタイン", t: "À la Saint-Valentin japonaise, ce sont les femmes qui offrent du chocolat." },
  ],
  "空の青さを知る人よ": [
    { e: "空になったの", t: "Lecture possible (non confirmée) : 空 se lit そら (« le ciel ») mais aussi から (« vide ») ; « es-tu devenue le ciel ? » pourrait s'entendre aussi « es-tu devenue vide ? »." },
  ],
  "葵": [
    { t: "葵 (la rose trémière) se lit あおい, comme 青い (« bleu ») du titre du film 空の青さを知る人よ, dont c'est le générique de fin (voir l'anecdote)." },
  ],
  "貴方解剖純愛歌 ～死ね～": [
    { t: "Le 「ねえ」 qu'on adresse à quelqu'un qu'on aime a appelé de lui-même la rime 「死ね」 (« meurs ») : Aimyon dit l'avoir écrite en une dizaine de minutes (voir l'anecdote)." },
  ],
  "鯉": [
    { t: "鯉 (la carpe) se lit こい, comme 恋 (l'amour). Le début rappelle le proverbe 逃がした魚は大きい : « le poisson qu'on laisse filer est toujours le plus gros » (selon le critique de Skream!, voir l'anecdote)." },
  ],
  "黄昏にバカ話をしたあの日を思い出す時を": [
    { e: "鐘のなる方", t: "Jeu de mots : 鐘 (kane, « cloche ») se prononce comme 金 (kane, « argent ») du deuxième vers. Elle n'ira pas là où « sonne » l'argent." },
  ],
  "わかってない": [
    { t: "On la lit souvent comme la réponse féminine à 分かってくれよ (2015), écrite du point de vue d'un homme (voir l'anecdote de 分かってくれよ)." },
  ],
  "分かってくれよ": [
    { t: "Écrite du point de vue d'un homme ; on voit souvent dans わかってない (2018) la réponse de la femme (voir l'anecdote)." },
  ],
};
