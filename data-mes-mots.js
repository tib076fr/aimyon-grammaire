// ============================================================
//  DÉFINITIONS DES MOTS NOTÉS DANS « MES MOTS » (mes-mots.html).
//  Rédigées par Claude à la demande, vérifiées dans JMdict (EDRDG,
//  CC BY-SA 4.0). Une définition s'affiche dès que le mot noté
//  correspond à l'une des « cles » (kanji ou kana).
//  Format : mot (avec furigana 漢字[かな]), sens [{ fr, ex, exFr }],
//  astuce (facultatif).
// ============================================================
const DEFINITIONS_MOTS = [
  {
    cles: ["けっこう", "結構", "ケッコウ"],
    mot: "結構[けっこう]",
    ecrit: "Souvent écrit en hiragana.",
    sens: [
      { fr: "Assez, plutôt — souvent plus qu'on ne pensait.", ex: "このラーメン、けっこうおいしいね。", exFr: "Il est plutôt bon, ce ramen !" },
      { fr: "Non merci, ça ira (refus poli).", ex: "いいえ、結構[けっこう]です。", exFr: "Non merci." },
      { fr: "Très bien, parfait (pour accepter, registre soutenu).", ex: "それで結構[けっこう]です。", exFr: "Ça me va très bien." },
    ],
    astuce: "結構[けっこう]です seul peut vouloir dire « oui, ça va » ou « non merci » : seul le contexte tranche. Pour refuser sans ambiguïté : 大丈夫[だいじょうぶ]です。",
  },
  {
    cles: ["ちゃんと", "チャンと"],
    mot: "ちゃんと",
    sens: [
      { fr: "Correctement, comme il faut.", ex: "宿題[しゅくだい]、ちゃんとやった？", exFr: "Tu as bien fait tes devoirs ?" },
      { fr: "Bien, suffisamment.", ex: "昨日[きのう]はちゃんと寝[ね]た？", exFr: "Tu as bien dormi, hier ?" },
      { fr: "ちゃんとした + nom : sérieux, convenable, digne de ce nom.", ex: "ちゃんとした人[ひと]", exFr: "quelqu'un de sérieux" },
    ],
    astuce: "ちゃんとして！ = « Sois sérieux ! / Fais ça bien ! ». Équivalent plus soutenu : きちんと。",
  },
  {
    cles: ["もしかして", "若しかして"],
    mot: "もしかして",
    sens: [
      { fr: "Par hasard… ? Pour vérifier ce qu'on soupçonne.", ex: "もしかして、田中[たなか]さんですか？", exFr: "Vous êtes M. Tanaka, par hasard ?" },
      { fr: "Ne me dis pas que… ? Quand on se rend compte de quelque chose.", ex: "もしかして、忘[わす]れた？", exFr: "Attends… tu as oublié ?" },
    ],
    astuce: "Proche : もしかしたら (« peut-être »), souvent avec 〜かもしれない : もしかしたら雨[あめ]が降[ふ]るかもしれない。",
  },
];
