#!/usr/bin/env python3
"""Fabrique les furigana des paroles (page paroles.html, interrupteur « Furigana »).

Les lectures viennent d'UtaTen (furigana écrits par le site, pages listées
ci-dessous). Pour chaque chanson, on reprend NOTRE texte des paroles (dossier
paroles/ du dépôt privé aimyon-paroles) ligne par ligne et on y reporte les
lectures au format ｜漢字《かんじ》. Une ligne absente d'UtaTen reste sans
furigana. Rien n'est publié : le résultat va dans paroles-furigana/ (ignoré
par Git), puis dans le compte avec :
    python3 outils/deposer-paroles.py --furigana paroles-furigana

Usage : python3 outils/furigana-paroles.py <dossier des paroles>
"""
import difflib, hashlib, html, json, os, re, sys, time, unicodedata, urllib.request

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, "paroles-furigana")
CACHE = os.path.join(SORTIE, ".pages")
# Pages UtaTen (relevé du 24 décembre 2026). Manquent : キスだけで, 怪物さん,
# 泣き出しそうだよ (duos), 猫 (reprise), サラバ.
UTATEN = {
 "1995": "/lyric/mi19090426/",
 "19歳になりたくない": "/lyric/ya15120240/",
 "3636": "/lyric/ma22072910/",
 "GOOD NIGHT BABY": "/lyric/ma19012208/",
 "MIO": "/lyric/mi17042522/",
 "RING DING": "/lyric/mi17090506/",
 "die die die": "/lyric/qa31137023/",
 "from 四階の角部屋": "/lyric/sa19012568/",
 "○○ちゃん": "/lyric/yc15051404/",
 "あした世界が終わるとしても": "/lyric/ma19012207/",
 "あなたのために": "/lyric/qk18081098/",
 "あのね": "/lyric/mi23111041/",
 "いいことしましょ": "/lyric/yc15051409/",
 "いちについて": "/lyric/hw25070302/",
 "いつまでも": "/lyric/mi17090504/",
 "おじゃまします": "/lyric/sz25091604/",
 "おばけがでるぞ": "/lyric/qa50227037/",
 "お互い様やん": "/lyric/yc15051405/",
 "さながらロンリー": "/lyric/mi26092936/",
 "さよならの今日に": "/lyric/mi20020511/",
 "ざらめ": "/lyric/ma24073010/",
 "そんな風に生きている": "/lyric/tt20090974/",
 "どうせ死ぬなら": "/lyric/ya15120246/",
 "ねむい": "/lyric/qa40483028/",
 "ひかりもの": "/lyric/sa19012565/",
 "ふたりの世界": "/lyric/mi17090503/",
 "ほろ酔い": "/lyric/ya15120245/",
 "ら、のはなし": "/lyric/sa19012562/",
 "わかってない": "/lyric/sa18033002/",
 "インタビュー": "/lyric/ac22080306/",
 "シガレット": "/lyric/tt20090970/",
 "ジェニファー": "/lyric/mi17090507/",
 "スケッチ": "/lyric/tt24120902/",
 "スーパーガール": "/lyric/ma20121837/",
 "チカ": "/lyric/tt20090973/",
 "テレパしい": "/lyric/qk19067044/",
 "ナウなヤングにバカウケするのは当たり前だのクラッ歌": "/lyric/yc15051401/",
 "ノット・オーケー": "/lyric/ma23100411/",
 "ハッピー": "/lyric/mi17042521/",
 "ハルノヒ": "/lyric/qk19037095/",
 "ハート": "/lyric/hw21092803/",
 "ビーナスベルト": "/lyric/sz25091603/",
 "プレゼント": "/lyric/sa19012564/",
 "ペルソナの記憶": "/lyric/ac22080304/",
 "ポプリの葉": "/lyric/tt20090972/",
 "マシマロ": "/lyric/tt20090971/",
 "マトリョーシカ": "/lyric/mi17090502/",
 "マリーゴールド": "/lyric/ma18062909/",
 "ミニスカートとハイライト": "/lyric/mi21050605/",
 "ユラユラ": "/lyric/qk20056031/",
 "ラッキーカラー": "/lyric/mi24070504/",
 "リズム64": "/lyric/ma24020210/",
 "二人だけの国": "/lyric/sa19012563/",
 "今夜このまま": "/lyric/ma18101201/",
 "今日の芸術": "/lyric/qc16110117/",
 "会いに行くのに": "/lyric/qa40483027/",
 "偽者": "/lyric/mi24083013/",
 "分かってくれよ": "/lyric/yc15051406/",
 "初恋が泣いている": "/lyric/hw22040704/",
 "双葉": "/lyric/ma22032411/",
 "君がいない夜を越えられやしない": "/lyric/qc16110118/",
 "君のこゝろ": "/lyric/ac22080302/",
 "君の夢を聞きながら、僕は笑えるアイデアを!": "/lyric/qa50227036/",
 "君はロックを聴かない": "/lyric/sa17070510/",
 "夜行バス": "/lyric/yc15051403/",
 "夢追いベンガル": "/lyric/sa19012567/",
 "好きって言ってよ": "/lyric/ya15120241/",
 "姿": "/lyric/ac22080301/",
 "幸せになりたい": "/lyric/yc15051402/",
 "強がりました": "/lyric/yc15051408/",
 "強くなっちゃったんだ、ブルー": "/lyric/ac22080303/",
 "彼氏有無": "/lyric/qa30511066/",
 "恋をしたから": "/lyric/sa19012566/",
 "愛の花": "/lyric/mi23032729/",
 "愛を伝えたいだとか": "/lyric/sa17040511/",
 "愛を知るまでは": "/lyric/mt20210416/",
 "憧れてきたんだ": "/lyric/mi17090501/",
 "朝が嫌い": "/lyric/mi24083014/",
 "朝陽": "/lyric/tt20090975/",
 "桜が降る夜は": "/lyric/nm21021718/",
 "森のくまさん": "/lyric/qa11025064/",
 "泥だんごの天才いたよね": "/lyric/ya15120242/",
 "満月の夜なら": "/lyric/sa18031302/",
 "漂白": "/lyric/mi17090508/",
 "炎曜日": "/lyric/mi24083012/",
 "猫にジェラシー": "/lyric/mi24083015/",
 "生きていたんだよな": "/lyric/qc16110116/",
 "皐月": "/lyric/qa20512031/",
 "真夏の夜の匂いがする": "/lyric/qk19067043/",
 "神秘の領域へ": "/lyric/ac22080305/",
 "私に彼氏ができない理由": "/lyric/ya15120244/",
 "私に見せてよ": "/lyric/mi24083010/",
 "空の青さを知る人よ": "/lyric/mi19090424/",
 "葵": "/lyric/mi19090425/",
 "裸の心": "/lyric/ma20051211/",
 "貴方解剖純愛歌 ～死ね～": "/lyric/yc15051407/",
 "青春と青春と青春": "/lyric/mi17072038/",
 "風のささやき": "/lyric/mi17090505/",
 "駅前喫茶ポプラ": "/lyric/mi24083011/",
 "鯉": "/lyric/qk19037096/",
 "黄昏にバカ話をしたあの日を思い出す時を": "/lyric/tt20090969/",
 "栞": "/lyric/sa18082201/"
}

def page(titre):
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, hashlib.md5(titre.encode()).hexdigest() + ".html")
    if not os.path.exists(f):
        r = urllib.request.Request("https://utaten.com" + UTATEN[titre], headers={"User-Agent": "Mozilla/5.0"})
        open(f, "wb").write(urllib.request.urlopen(r, timeout=30).read())
        time.sleep(1)
    return open(f, encoding="utf-8", errors="ignore").read()
def norm(t): return re.sub(r'[\s\u3000]','',unicodedata.normalize('NFKC',t))
def lignes_ut(page):
    m=re.search(r'<div class="hiragana"[^>]*>(.*?)</div>',page,re.S)
    if not m: return []
    b=m.group(1)
    out=[]
    for l in re.split(r'<br\s*/?>',b):
        toks=[]  # (texte, lecture|None)
        pos=0
        for m in re.finditer(r'<span class="ruby"><span class="rb">(.*?)</span><span class="rt"[^>]*>(.*?)</span></span>',l,re.S):
            avant=html.unescape(re.sub(r'<[^>]+>','',l[pos:m.start()]))
            if avant: toks.append((avant,None))
            toks.append((html.unescape(m.group(1)),html.unescape(m.group(2))))
            pos=m.end()
        reste=html.unescape(re.sub(r'<[^>]+>','',l[pos:]))
        if reste: toks.append((reste,None))
        plain=''.join(t for t,_ in toks).strip()
        if plain: out.append((plain,toks))
    return out
def annoter(ligne,toks):
    # reporte les lectures sur NOTRE ligne : on avance caractère par caractère, espaces ignorés
    res='';i=0
    for t,r in toks:
        for part in [t] if r else [t]:
            pass
        # consommer dans ligne les caractères de t (en sautant les blancs de ligne)
        seg=''
        for c in t:
            if c.isspace() or c=='\u3000':
                continue
            while i<len(ligne) and (ligne[i].isspace()) and not c.isspace():
                if r is None or not seg: res+=ligne[i]
                else: seg+=ligne[i]
                i+=1
            if i>=len(ligne) or unicodedata.normalize('NFKC',ligne[i])!=unicodedata.normalize('NFKC',c): return None
            seg+=ligne[i]; i+=1
        if r: res+=f'｜{seg}《{r}》'
        else: res+=seg
    res+=ligne[i:]
    return res if norm(re.sub(r'[｜]|《[^》]*》','',res))==norm(ligne) else None
import difflib
def par_mots(ligne,ut):
    # ligne voisine chez UtaTen (texte presque identique) : chaque mot à lecture
    # est reporté s'il se trouve tel quel dans notre ligne, dans l'ordre
    best=max(ut,key=lambda x:difflib.SequenceMatcher(None,norm(x[0]),norm(ligne)).ratio(),default=None)
    if not best or difflib.SequenceMatcher(None,norm(best[0]),norm(ligne)).ratio()<0.75: return None
    res='';i=0;n=0
    for t,r in best[1]:
        if not r: continue
        j=ligne.find(t,i)
        if j<0: continue
        res+=ligne[i:j]+f'｜{t}《{r}》'; i=j+len(t); n+=1
    res+=ligne[i:]
    return res if n or not any(r for _,r in best[1]) else None

def par_mots(ligne, ut):
    # ligne voisine chez UtaTen (texte presque identique) : chaque mot à lecture
    # est reporté s'il se trouve tel quel dans notre ligne, dans l'ordre
    best = max(ut, key=lambda x: difflib.SequenceMatcher(None, norm(x[0]), norm(ligne)).ratio(), default=None)
    if not best or difflib.SequenceMatcher(None, norm(best[0]), norm(ligne)).ratio() < 0.75: return None
    res = ""; i = 0; n = 0
    for t, r in best[1]:
        if not r: continue
        j = ligne.find(t, i)
        if j < 0: continue
        res += ligne[i:j] + f"｜{t}《{r}》"; i = j + len(t); n += 1
    res += ligne[i:]
    return res if n or not any(r for _, r in best[1]) else None

def main():
    dossier = sys.argv[1]
    os.makedirs(SORTIE, exist_ok=True)
    for t in UTATEN:
        chemin = os.path.join(dossier, t + ".txt")
        if not os.path.exists(chemin): continue
        ut = lignes_ut(page(t))
        idx = {}
        for p, toks in ut: idx.setdefault(norm(p), toks)
        sortie = []
        for l in open(chemin, encoding="utf-8").read().strip("\n").split("\n"):
            if not l.strip(): sortie.append(l); continue
            propre = re.sub(r"\([ぁ-んー]+\)", "", l.strip())  # lectures déjà entre parenthèses
            toks = idx.get(norm(propre)); a = annoter(propre, toks) if toks else None
            if a is None: a = par_mots(propre, ut)
            if a is None: a = re.sub(r"([\u4e00-\u9fff々]+)\(([ぁ-んー]+)\)", r"｜\1《\2》", l.strip())
            sortie.append(a)
        open(os.path.join(SORTIE, t + ".txt"), "w", encoding="utf-8").write("\n".join(sortie))
    print(len(os.listdir(SORTIE)) - 1, "chanson(s) dans paroles-furigana/")

if __name__ == "__main__":
    main()
