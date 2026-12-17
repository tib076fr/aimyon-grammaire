// ============================================================
//  PHRASES UTILES EN COURS (registre détendu : on tutoie la prof).
//  Utilisées par la page Oral (oral.js) et l'aide-mémoire
//  (aide-cours.html). « Forme polie : … » à la fin d'une note est
//  repris à part dans l'aide-mémoire.
// ============================================================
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
  { fr: "Ah, dommage !", ja: "あー、残念[ざんねん]！",
    note: "Raté de peu : 惜[お]しい！ Forme polie : それは残念[ざんねん]ですね。" },
];
