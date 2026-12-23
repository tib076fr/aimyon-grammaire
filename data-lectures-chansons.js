// ============================================================
//  LECTURES DES TITRES DE CHANSONS, pour la recherche en romaji et en
//  kana (page Paroles). Rien n'est affiché : ces données servent
//  seulement à trouver une chanson.
//
//  ROMAJI_OFFICIELS : le titre en romaji publié par la maison de disques
//  dans le catalogue Apple Music hors du Japon (relevé le 23 décembre
//  2026, API publique itunes.apple.com/lookup, boutiques US, GB, FR).
//
//  LECTURES_CHANSONS : la lecture en kana des titres qui contiennent des
//  kanji et n'ont pas de romaji officiel. Chaque mot en kanji a été
//  vérifié dans JMdict (dico/, data-mots.js). Quand la lecture n'est pas
//  attestée (朝陽 : JMdict ne donne que ちょうよう ; 炎曜日 ; 歌 lu か
//  ou うた), les lectures possibles sont toutes gardées.
// ============================================================

const ROMAJI_OFFICIELS = {
  "あのね": "Anone",
  "いつまでも": "Itsumademo",
  "ざらめ": "Zarame",
  "ふたりの世界": "Futari No Sekai",
  "チカ": "Chika",
  "ハルノヒ": "Harunohi",
  "マトリョーシカ": "Matryoshka",
  "ユラユラ": "Yurayura",
  "今日の芸術": "Kyonogeijutsu",
  "双葉": "Futaba",
  "君がいない夜を越えられやしない": "Kimiga Inaiyoruwo Koerareyashinai",
  "君はロックを聴かない": "Kimi wa Rock wo Kikanai",
  "愛の花": "ai no hana",
  "愛を伝えたいだとか": "Ai Wo Tsutaetaidatoka",
  "憧れてきたんだ": "Akogaretekitanda",
  "漂白": "Hyohaku",
  "生きていたんだよな": "Ikiteitandayona",
  "皐月": "Satsuki",
  "葵": "Aoi",
  "青春と青春と青春": "Seishun to Seishun to Seishun",
  "風のささやき": "Kaze No Sasayaki",
};

const LECTURES_CHANSONS = {
  "19歳になりたくない": ["じゅうきゅうさいになりたくない"],
  "from 四階の角部屋": ["from よんかいのかどべや"],
  "あした世界が終わるとしても": ["あしたせかいがおわるとしても"],
  "お互い様やん": ["おたがいさまやん"],
  "さよならの今日に": ["さよならのきょうに"],
  "そんな風に生きている": ["そんなふうにいきている"],
  "どうせ死ぬなら": ["どうせしぬなら"],
  "ほろ酔い": ["ほろよい"],
  "ナウなヤングにバカウケするのは当たり前だのクラッ歌": ["ナウなヤングにバカウケするのはあたりまえだのクラッか", "ナウなヤングにバカウケするのはあたりまえだのクラッカー"],
  "ペルソナの記憶": ["ペルソナのきおく"],
  "ポプリの葉": ["ポプリのは"],
  "二人だけの国": ["ふたりだけのくに"],
  "今夜このまま": ["こんやこのまま"],
  "会いに行くのに": ["あいにいくのに"],
  "偽者": ["にせもの"],
  "分かってくれよ": ["わかってくれよ"],
  "初恋が泣いている": ["はつこいがないている"],
  "君のこゝろ": ["きみのこころ"],
  "君の夢を聞きながら、僕は笑えるアイデアを!": ["きみのゆめをききながら ぼくはわらえるアイデアを"],
  "夜行バス": ["やこうバス"],
  "夢追いベンガル": ["ゆめおいベンガル"],
  "好きって言ってよ": ["すきっていってよ"],
  "姿": ["すがた"],
  "幸せになりたい": ["しあわせになりたい"],
  "強がりました": ["つよがりました"],
  "強くなっちゃったんだ、ブルー": ["つよくなっちゃったんだ ブルー"],
  "彼氏有無": ["かれしうむ"],
  "怪物さん": ["かいぶつさん"],
  "恋をしたから": ["こいをしたから"],
  "愛を知るまでは": ["あいをしるまでは"],
  "朝が嫌い": ["あさがきらい"],
  "朝陽": ["あさひ", "ちょうよう"],
  "栞": ["しおり"],
  "桜が降る夜は": ["さくらがふるよるは"],
  "森のくまさん": ["もりのくまさん"],
  "泣き出しそうだよ": ["なきだしそうだよ"],
  "泥だんごの天才いたよね": ["どろだんごのてんさいいたよね"],
  "満月の夜なら": ["まんげつのよるなら"],
  "炎曜日": ["ほのおようび", "えんようび"],
  "猫": ["ねこ"],
  "猫にジェラシー": ["ねこにジェラシー"],
  "真夏の夜の匂いがする": ["まなつのよるのにおいがする"],
  "神秘の領域へ": ["しんぴのりょういきへ"],
  "私に彼氏ができない理由": ["わたしにかれしができないりゆう"],
  "私に見せてよ": ["わたしにみせてよ"],
  "空の青さを知る人よ": ["そらのあおさをしるひとよ"],
  "裸の心": ["はだかのこころ"],
  "貴方解剖純愛歌 ～死ね～": ["あなたかいぼうじゅんあいか しね", "あなたかいぼうじゅんあいうた しね"],
  "駅前喫茶ポプラ": ["えきまえきっさポプラ"],
  "鯉": ["こい"],
  "黄昏にバカ話をしたあの日を思い出す時を": ["たそがれにバカばなしをしたあのひをおもいだすときを"],
};
