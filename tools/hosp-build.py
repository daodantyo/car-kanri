#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# 「外国語で受診できる病院」のデータを作る道具（手で動かす。アプリは、これを動かさない）。
#
# もとのデータ（どちらも、厚生労働省ホームページ。公共データ利用規約 第1.0版〔PDL1.0〕）:
#   A. 「外国人患者を受け入れる医療機関の情報を取りまとめたリスト」（厚生労働省・観光庁）の Excel
#        https://www.mhlw.go.jp/stf/newpage_05774.html
#   B. 「医療情報ネットのオープンデータ」の、病院・診療所・歯科診療所の「施設票」（zip の中の CSV）
#        https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html
#
# すること:
#   ・A の1件ずつを、そのまま（名前・住所・電話・時間・言葉の文は、書きかえない。前後の空白と、見えない記号だけ取る）JSON にする。
#   ・A には、地図の位置がない。B（緯度・経度つき）と、「名前と住所」または「住所」が合うものだけ、B の位置を使う（ap=0）。
#     合わないものは、同じ町（ap=1）・同じ市区町村（ap=2）の、B の施設の位置のまん中を「おおよその位置」にする。
#     それも分からないものは、位置なし（ap=3）。
#   ・B の位置には、まちがい（県庁のあたりに、ずれている など）が、まれにある。だから、
#       ① B の1件ずつを、同じ市区町村コードの施設のまん中から、遠すぎないか、で ふるいにかける。
#       ② 決めた位置を、A の住所の市区町村（このアプリの geo/jp-cities.json。総務省統計局ほか）から、遠すぎないか、で もう一度たしかめる。
#   ・言葉の記号（EN・ZH…。ISO 639-1 の2文字）を、文の中から拾って、しぼりこみ用に持つ。文そのものは、変えない。
#   ・できたファイルぜんぶに、同じ印（b。中身から作る12文字）を付ける。アプリは、全国の一覧と、都道府県のファイルの印が同じときだけ使う（古いファイルを、まぜない）。
#
# 使い方:
#   python3 -I tools/hosp-build.py LIST.xlsx PUBDATE(YYYY-MM-DD) HOSPITAL.zip CLINIC.zip DENTAL.zip ODDATE(YYYY-MM-DD) [OUTDIR [CITIES.json]]
#   （openpyxl が要る。ネットには、つながない。ダウンロードしたファイルは、この道具とは別の、空のフォルダーに置くこと）
import sys, re, io, os, csv, json, zipfile, hashlib, unicodedata, collections, statistics, math, warnings

LANGS = ["EN","ZH","KO","PT","ES","VI","FR","RU","TH","TL","ID","NE","DE","IT","MS","HI","KM","MN","MY","BN","SI","UR","FA","AR","TR","UK","LO","TA","UZ"]
KINDS = {"病院":0, "診療所":1, "歯科診療所":2}
PREFS = ["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"]
BAD = re.compile(u"[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]")

def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

# ---- 表示する文: 書きかえない。見えない記号を取り、前後の空白を取るだけ
def one(v, cap):      # 1行のもの（名前・住所・電話）。改行は、空白1つに
    s = BAD.sub("", "" if v is None else str(v)).replace("\r", "\n").replace("\u2028", "\n").replace("\u2029", "\n").replace("\t", " ")
    s = re.sub(r"[ \t\u3000]*\n[ \t\u3000\n]*", " ", s)
    s = re.sub(r"[ \t]{2,}", " ", s).strip(" \t\u3000\u00a0")
    assert len(s) <= cap, ("too long (raise the limit here and in life/app.js hpPref; never cut the text)", cap, s[:60])
    return s
def many(v, cap):     # 何行かあるもの（時間・診療科と言葉）。改行は、のこす
    s = BAD.sub("", "" if v is None else str(v)).replace("\r\n", "\n").replace("\r", "\n").replace("\u2028", "\n").replace("\u2029", "\n").replace("\t", " ")
    s = "\n".join(x.strip(" \t\u3000") for x in s.split("\n"))
    s = re.sub(r"\n{2,}", "\n", s).strip("\n")
    assert len(s) <= cap, ("too long (raise the limit here and in life/app.js hpPref; never cut the text)", cap, s[:60])
    return s
def flag(v): return 1 if v is not None and str(v).strip() in ("1", "1.0", "１", "○", "〇", "◯") else 0
def url_plain(v):     # オープンデータのアドレス用（そのまま読む）
    m = re.search(r"https?://[A-Za-z0-9._~:/?#\[\]@!$&'*+,;=%\-]+", unicodedata.normalize("NFKC", "" if v is None else str(v)))
    if not m: return ""
    u = m.group(0).rstrip(".,;:)('")
    return u if re.match(r"^https?://[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)+(:\d+)?(/|$|\?|#)", u) and len(u) <= 300 else ""
# 一覧（Excel）のホームページの列は、多くの行で、アドレスの「/」が「.」に変わっている（もとのファイルの中で、こわれている）。
#   例: https://example.jp.hospital.  ←  https://example.jp/hospital/
# そこで: ホスト名は、はじめの jp・com・net・org・info・biz まで（なければ、そのほかの よくある終わり まで）と読む。
#   そのあとに「.」で つながった続きがあれば、こわれている → サイトのトップ（ホスト名まで）だけにして、"cut" と返す。
#   "cut" のアドレスは、同じ施設の、オープンデータのホームページと、ホスト名が同じときだけ使う（main の中で確かめる）。ちがうとき・確かめられないときは、出さない。
STRONG = {"jp", "com", "net", "org", "info", "biz"}
RARE = {"tv", "me", "cc", "md", "coop", "life", "clinic", "tokyo", "goog", "site", "online", "dental", "care", "work", "link", "hospital", "co", "io", "asia", "xyz", "cn", "kyoto", "osaka", "nagoya", "yokohama", "okinawa", "dentist", "health", "page", "app", "dev", "doctor", "rocks"}
LABEL = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?$")
def url(v):           # → (アドレス, どう読んだか)。どう読んだか: "" 空 / "same" / "tidy" / "bare" / "cut" / "drop"
    t = unicodedata.normalize("NFKC", "" if v is None else str(v)).strip()
    if not t: return "", ""
    m = re.search(r"https?://", t)
    if m: scheme, rest = m.group(0).lower(), t[m.end():]
    elif re.match(r"^[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)+/?$", t): scheme, rest = "http://", t
    else: return "", "drop"
    h = re.match(r"[A-Za-z0-9._~\-]+", rest)
    if not h: return "", "drop"
    after = rest[h.end():]
    if after[:1] == "@": return "", "drop"
    if h.group(0)[:1] == ".": return "", "drop"
    labs = h.group(0).rstrip(".").split(".")
    if len(labs) < 2 or not all(labs): return "", "drop"
    i = next((j for j in range(1, len(labs)) if labs[j].lower() in STRONG), -1)
    if i < 0: i = next((j for j in range(1, len(labs)) if labs[j].lower() in RARE), -1)
    if i < 0 or not all(LABEL.match(x) for x in labs[:i + 1]): return "", "drop"
    base = scheme + ".".join(labs[:i + 1])
    if labs[i + 1:]: return base + "/", "cut"
    q = re.match(r"[/?#][A-Za-z0-9._~:/?#\[\]@!$&'*+,;=%\-]*", after)
    u = base + (q.group(0).rstrip(".,;:)('") if q else "")
    if len(u) > 300: return "", "drop"
    return u, ("bare" if not m else "same" if u == t else "tidy")
# 丸印の列（あり・なし）: 丸印なら "yes"、ばつ印・横線なら "no"、空なら ""。文が書いてあるときは、その文（捨てない）
NO = ("×", "✕", "✖", "-", "－", "ー", "―", "‐", "なし", "無し", "無", "不可")
def mark(v):
    s = "" if v is None else str(v).strip()
    return "yes" if flag(s) else "no" if s in NO else s
# 言葉は、文の中の「2文字の記号」（ISO 639-1）と、「日本語で書いた言葉の名前」の、両方を拾う（しぼりこみ用。文そのものは、変えない）
JA_LANG = [("英語","EN"),("中国語","ZH"),("北京語","ZH"),("広東語","ZH"),("韓国語","KO"),("朝鮮語","KO"),("ハングル","KO"),("ポルトガル語","PT"),("スペイン語","ES"),("ベトナム語","VI"),("フランス語","FR"),("ロシア語","RU"),("タイ語","TH"),
           ("タガログ語","TL"),("フィリピン語","TL"),("フィリピノ語","TL"),("インドネシア語","ID"),("ネパール語","NE"),("ドイツ語","DE"),("イタリア語","IT"),("マレー語","MS"),("マレーシア語","MS"),("ヒンディー語","HI"),("ヒンディ語","HI"),
           ("クメール語","KM"),("カンボジア語","KM"),("モンゴル語","MN"),("ミャンマー語","MY"),("ビルマ語","MY"),("ベンガル語","BN"),("シンハラ語","SI"),("ウルドゥー語","UR"),("ウルドゥ語","UR"),("ペルシャ語","FA"),("ペルシア語","FA"),
           ("アラビア語","AR"),("トルコ語","TR"),("ウクライナ語","UK"),("ラオス語","LO"),("ラオ語","LO"),("タミル語","TA"),("ウズベク語","UZ")]
def codes(*texts):
    found = set()
    for t in texts:
        t = unicodedata.normalize("NFKC", "" if t is None else str(t))
        for m in re.findall(r"(?<![A-Za-z])[A-Z]{2}(?![A-Za-z])", t): found.add(m)
        for ja, c in JA_LANG:
            if ja in t: found.add(c)
    return "".join(c for c in LANGS if c in found)

# ---- むすびつけるための、くらべる形（表示には、使わない）
KAN = {"〇":"0","一":"1","二":"2","三":"3","四":"4","五":"5","六":"6","七":"7","八":"8","九":"9"}
OLD = str.maketrans("醫學會濟德髙﨑邉邊澤齋齊廣國惠龍眞藏條圓櫻濱冨嶋檮雞ヶヵ", "医学会済徳高崎辺辺沢斎斉広国恵竜真蔵条円桜浜富島梼鶏ケケ")
def nname(s):
    s = unicodedata.normalize("NFKC", str(s or "")).translate(OLD)
    return re.sub(r"[\s\u3000・･.,，、()（）「」『』\-‐－―ー~〜]", "", s)
CORP = re.compile(r"^(?:(?:特定)?(?:医療|社会医療|社会福祉|公益財団|一般財団|公益社団|一般社団|学校|宗教|特定非営利活動|地方独立行政|独立行政|国立研究開発|国立大学|公立大学)法人(?:社団|財団)?)+")
def core(n): return CORP.sub("", n)
def naddr(s, pref):
    s = re.sub(r"[\s\u3000]", "", unicodedata.normalize("NFKC", str(s or ""))).translate(OLD)
    s = re.sub(r"^〒?\d{3}-?\d{4}", "", s)
    while s.startswith(pref): s = s[len(pref):]
    if s.startswith(pref[:-1]) and not s.startswith(pref[:-1] + "市"): s = s[len(pref) - 1:]      # 「茨城坂東市…」のように、「県」が、ぬけているもの
    s = s.replace("大字", "").replace("字", "")                                                  # 「大字」「字」は、書く所と書かない所がある（くらべるときだけ、取る）
    s = re.sub(r"[がヶケ](?=[丘谷原崎浦峰関岳瀬窪池島浜森台根尾洞])", "ケ", s)
    s = re.sub(r"[一二三四五六七八九〇]+(?=丁目|番|号|条|線)", lambda m: "".join(KAN[c] for c in m.group(0)), s)
    s = re.sub(r"(\d)(丁目|番地の|番地|番|号|の|−|‐|－|―|ー)(?=\d)", r"\1-", s)
    return re.sub(r"(丁目|番地|番|号)$", "", s)
def town(a):
    m = re.match(r"^[^\d]+", a); return m.group(0) if m else ""
def nums(a): return re.findall(r"\d+", a)
def host(u):
    m = re.match(r"https?://([^/\s]+)", u.lower()); h = m.group(1) if m else ""
    return h[4:] if h.startswith("www.") else h
def agree(xa, ya):
    # strong: 町の名前も、番地の数字のならびも合う / prefix: 片方に番地がなく、町の名前までが合う / conflict: 合わない
    xt, yt, nx, ny = town(xa), town(ya), nums(xa), nums(ya)
    if nx and ny:
        k = min(len(nx), len(ny))
        # さいごの数字は、「14」と「142（= 14 番の 2階）」のように、階の数字が、くっついていることがある
        last = nx[k - 1] == ny[k - 1] or (k >= 2 and (nx[k - 1].startswith(ny[k - 1]) or ny[k - 1].startswith(nx[k - 1])))
        return "strong" if nx[:k - 1] == ny[:k - 1] and last and (xt == yt or (len(yt) >= 4 and xt.startswith(yt)) or (len(xt) >= 4 and yt.startswith(xt))) else "conflict"
    if not ny: return "prefix" if len(ya) >= 4 and xa.startswith(ya) else "conflict"
    return "prefix" if len(xa) >= 4 and ya.startswith(xa) else "conflict"
def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371.0088 * 2 * math.asin(min(1, math.sqrt(h)))
def middle(pts):
    c = (statistics.median(p[0] for p in pts), statistics.median(p[1] for p in pts))
    d = sorted(km(c, p) for p in pts)
    return c, d[min(len(d) - 1, int(len(d) * 0.9))]

def read_cities(path):
    j = json.load(io.open(path, encoding="utf-8"))["p"]; out = {}
    for p in range(1, 48):
        out[p] = [(naddr(c[0], "\0"), float(c[3]), float(c[4])) for c in j["%02d" % p]]
    return out
def muni_of(a, cities):
    # 住所の先頭が、どの市区町村か（「○○郡」が前に付いていても、よい）。いちばん長く合う名前。分からなければ -1
    tries = [a]; i = a.find("郡")
    if 1 <= i <= 6: tries.append(a[i + 1:])
    best, bi = 0, -1
    for t in tries:
        for k, c in enumerate(cities):
            if len(c[0]) > best and t.startswith(c[0]): best, bi = len(c[0]), k
    return bi
def pct(v, q):
    v = sorted(v); return v[min(len(v) - 1, int(len(v) * q))]

def read_open(paths, cities):
    by = collections.defaultdict(list); n = 0
    for path, kind in zip(paths, (0, 1, 2)):
        z = zipfile.ZipFile(path); txt = z.open(z.infolist()[0]).read().decode("utf-8-sig")
        rd = csv.reader(io.StringIO(txt)); h = next(rd)
        ix = [h.index(k) for k in ("ID", "正式名称", "略称", "都道府県コード", "所在地", "所在地座標（緯度）", "所在地座標（経度）", "案内用ホームページアドレス", "市区町村コード")]
        for r in rd:
            if len(r) < len(h): continue
            try: la, lo = float(r[ix[5]]), float(r[ix[6]])
            except ValueError: continue
            if not (20 <= la <= 46 and 122 <= lo <= 154): continue
            p = r[ix[3]].zfill(2)
            if not (p.isdigit() and 1 <= int(p) <= 47): continue
            pref = PREFS[int(p) - 1]
            a = naddr(r[ix[4]], pref)
            by[int(p)].append(dict(id=r[ix[0]], n=nname(r[ix[1]]), ab=nname(r[ix[2]]), a=a, la=la, lo=lo, h=host(url_plain(r[ix[7]])), k=kind, mc=r[ix[8]], m=muni_of(a, cities[int(p)]))); n += 1
    # ① 同じ市区町村コードの施設のまん中から、遠すぎるものは、位置を信じない（5件以上ある市区町村だけ、はかれる）
    dropped = 0
    for p in list(by):
        grp = collections.defaultdict(list)
        for y in by[p]: grp[y["mc"]].append(y)
        keep = []
        for g in grp.values():
            if len(g) >= 5:
                c = (statistics.median(y["la"] for y in g), statistics.median(y["lo"] for y in g)); d = [km(c, (y["la"], y["lo"])) for y in g]; lim = max(12.0, 2 * pct(d, 0.75) + 5)
                for y, dd in zip(g, d):
                    if dd <= lim: keep.append(y)
                    else: dropped += 1
            else: keep.extend(g)
        by[p] = keep
    # 市区町村ごとの、たしかめの もと（まん中と、ゆるす距離）
    mu = {}
    for p in by:
        grp = collections.defaultdict(list)
        for y in by[p]:
            if y["m"] >= 0: grp[y["m"]].append((y["la"], y["lo"]))
        for k, c in enumerate(cities[p]):
            g = grp.get(k, [])
            if len(g) >= 5:
                ref = (statistics.median(q[0] for q in g), statistics.median(q[1] for q in g)); lim = max(12.0, 2 * pct([km(ref, q) for q in g], 0.75) + 5)
            else: ref, lim = (c[1], c[2]), 30.0
            mu[(p, k)] = (ref, lim, len(g))
    return by, n, dropped, mu

def tries(x, cands, index):
    # 位置の候補を、たしかな順に出す → (緯度, 経度, ap, どう決めたか, B の ID)
    xn, xa = x["_n"], x["_a"]
    same = [y for y in cands if y["n"] == xn]
    ok = [y for y in same if agree(xa, y["a"]) != "conflict"]
    if len(ok) == 1: yield ok[0]["la"], ok[0]["lo"], 0, "name", ok[0]["id"]
    if not ok:      # 名前が、ぴったり同じで、町の名前までも同じ（番地だけが、少しちがう）
        xt = town(xa); ok = [y for y in same if len(xt) >= 4 and town(y["a"]) == xt]
        if len(ok) == 1: yield ok[0]["la"], ok[0]["lo"], 0, "name+town", ok[0]["id"]
    cx = core(xn)
    rel = [y for y in cands if agree(xa, y["a"]) != "conflict" and (y["n"] == xn or core(y["n"]) == cx or (len(y["n"]) >= 4 and xn.endswith(y["n"])) or (len(cx) >= 4 and y["n"].endswith(cx)) or (len(y["ab"]) >= 4 and (y["ab"] == cx or xn.endswith(y["ab"]))))]
    if len(rel) > 1:
        r2 = [y for y in rel if y["k"] == x["k"]]; rel = r2 if len(r2) == 1 else rel
    if len(rel) == 1: yield rel[0]["la"], rel[0]["lo"], 0, "name~", rel[0]["id"]
    if x["_h"]:
        hh = [y for y in cands if y["h"] == x["_h"] and agree(xa, y["a"]) == "strong"]
        if len(hh) == 1: yield hh[0]["la"], hh[0]["lo"], 0, "web", hh[0]["id"]
    if nums(xa):
        sa = index["addr"].get(xa, [])
        if sa:
            c, spread = middle([(y["la"], y["lo"]) for y in sa])
            if spread <= 0.3: yield c[0], c[1], 0, "addr", sa[0]["id"]
    xt = town(xa)
    if len(xt) >= 4:
        tw = index["town"].get(xt, [])
        if tw:
            c, spread = middle([(y["la"], y["lo"]) for y in tw])
            if spread <= 3: yield c[0], c[1], 1, "town", ""
def locate(x, cands, index, mu):
    # mu = A の住所の市区町村の（まん中, ゆるす距離, 施設の数）。分からないときは None
    bad = 0
    for t in tries(x, cands, index):
        if mu is None or km((t[0], t[1]), mu[0]) <= mu[1]: return t + (bad,)
        bad += 1
    if mu is not None: return mu[0][0], mu[0][1], 2, "city", "", bad
    return 0, 0, 3, "none", "", bad

def main(argv):
    if len(argv) < 7: print(__doc__ or "usage: hosp-build.py LIST.xlsx PUBDATE HOSP.zip CLINIC.zip DENTAL.zip ODDATE [OUTDIR]"); return 2
    import openpyxl
    warnings.simplefilter("ignore")
    xlsx, pub, zips, oddate = argv[1], argv[2], argv[3:6], argv[6]
    here = os.path.dirname(os.path.abspath(__file__))
    out = argv[7] if len(argv) > 7 else os.path.join(here, "..", "life")
    cities = read_cities(argv[8] if len(argv) > 8 else os.path.join(here, "..", "geo", "jp-cities.json"))
    assert re.fullmatch(r"\d{4}-\d\d-\d\d", pub) and re.fullmatch(r"\d{4}-\d\d-\d\d", oddate)
    od, odn, dropped, mus = read_open(zips, cities)
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    sheets = [s for s in wb.sheetnames if re.match(r"^\s*[0-9０-９]+\s*[.．]", s)]
    assert len(sheets) == 47, sheets
    HEAD = ["都道府県※", "二次医療圏※", "医療機関※", "医療機関(英語)※", "郵便番号※", "住所※", "住所(英語)※", "電話番号※", "受付時間※", "WEBサイト", "", "", "対応診療科と対応外国語", "利用可能なクレジットカード"]
    CARDS = ["VISA", "MASTER", "AMEX", "Diners Club", "JCB", "GINREI"]
    SUP = [28, 30, 32, 34, 36]
    index, cnt, how, files, rejected, web, odd = [], [], collections.Counter(), {}, 0, collections.Counter(), collections.Counter()
    for pi, sheet in enumerate(sheets):
        p = pi + 1; pref = PREFS[pi]
        assert int(unicodedata.normalize("NFKC", re.match(r"^\s*([0-9０-９]+)", sheet).group(1))) == p and pref in sheet, sheet
        rows = list(wb[sheet].iter_rows(values_only=True))
        assert [("" if c is None else str(c).replace("\n", "")) for c in rows[2][:14]] == HEAD, (sheet, rows[2][:14])
        assert [("" if c is None else str(c)) for c in rows[3][13:19]] == CARDS, (sheet, rows[3][13:19])
        cands = od.get(p, []); ix = {"addr": collections.defaultdict(list), "town": collections.defaultdict(list)}
        for y in cands:
            if nums(y["a"]): ix["addr"][y["a"]].append(y)
            if len(town(y["a"])) >= 4: ix["town"][town(y["a"])].append(y)
        lst = []
        for r in rows[4:]:
            r = list(r) + [None] * 40
            if r[2] is None or not str(r[2]).strip(): continue
            assert str(r[0]).strip()[:2] == "%02d" % p, (sheet, r[0])
            kind = str(r[26]).strip() if r[26] is not None else ""
            assert kind in KINDS, (sheet, r[2], kind)
            wr = [url(r[9]), url(r[10]), url(r[11])]; w = [u for u, _ in wr]
            rec = {"n": one(r[2], 200), "e": one(r[3], 300), "z": one(r[4], 40), "a": one(r[5], 300), "b": one(r[6], 400), "t": one(r[7], 200), "o": many(r[8], 1000),
                   "w": w, "d": many(r[12], 6000), "c": [CARDS[i] for i in range(6) if flag(r[13 + i])], "cx": "", "q": one(r[20], 600),
                   "h": flag(r[21]), "dp": flag(r[22]), "jm": flag(r[23]), "ji": flag(r[24]), "ct": one(r[25], 60), "k": KINDS[kind], "em": one(r[27], 120), "r": one(r[1], 60),
                   "s": []}
            # そのほかのカード: 丸印 → "○"、文 → その文（数字だけ・ばつ印は、意味が分からないので、出さない）
            m19 = mark(r[19]); rec["cx"] = "○" if m19 == "yes" else "" if m19 in ("no", "") or re.fullmatch(r"[0-9０-９]+", m19) else one(r[19], 200)
            # 24時間365日: 丸印だけを「はい」にする。「救急搬送のみ」などの文は、「はい」にしないで、文のまま持つ（hx）
            m21 = mark(r[21]); rec["hx"] = "" if m21 in ("yes", "no", "") else many(r[21], 600)
            if rec["hx"]: odd["24h"] += 1
            # 言葉のサポート: 丸印か、説明の文があれば、入れる。丸印の列に、文が書いてあるときは、その文も、いっしょに入れる
            for i, c in enumerate(SUP):
                f, d = mark(r[c]), many(r[c + 1], 1500)
                if f == "yes" or (f == "" and d): rec["s"].append([i, d])
                elif f == "no":
                    if d: rec["s"].append([i, many(r[c], 200) + "\n" + d]); odd["support"] += 1
                elif f: rec["s"].append([i, many(r[c], 1500) + ("\n" + d if d else "")]); odd["support"] += 1
            x = {"_n": nname(r[2]), "_a": naddr(r[5], pref), "_h": host(url_plain(r[9])), "k": rec["k"]}
            mi = muni_of(x["_a"], cities[p])
            la, lo, ap, why, oid, bad = locate(x, cands, ix, mus.get((p, mi)) if mi >= 0 else None); how[why] += 1; rejected += bad
            lg = codes(r[12], *([r[c + 1] for c in SUP] + [r[c] for c in SUP if mark(r[c]) not in ("yes", "no", "")]))
            # こわれたアドレス（"cut"）は、同じ施設の、オープンデータのホームページと、ホスト名が同じときだけ使う
            hosts = set(y["h"] for y in cands if ap == 0 and y["h"] and round(y["la"], 5) == round(la, 5) and round(y["lo"], 5) == round(lo, 5))
            for k, (u, why) in enumerate(wr):
                if why == "cut" and host(u) not in hosts: rec["w"][k] = ""; why = "cut-drop"
                if why: web[why] += 1
            rec["g"] = lg
            if ap < 3: rec["la"], rec["lo"] = round(la, 5), round(lo, 5)
            rec["ap"] = ap
            lst.append(rec); index.append([round(la, 5) if ap < 3 else 0, round(lo, 5) if ap < 3 else 0, ap, rec["k"], rec["h"], lg])
        cnt.append(len(lst)); files["hosp-%02d.json" % p] = {"v": 1, "p": p, "pub": pub, "list": lst}
    meta = {"v": 1, "pub": pub, "od": oddate, "n": len(index), "cnt": cnt, "langs": LANGS, "how": dict(how), "web": dict(web), "odd": dict(odd),
            "src": {"list": {"sha256": sha(xlsx), "bytes": os.path.getsize(xlsx)}, "open": [{"sha256": sha(z), "bytes": os.path.getsize(z)} for z in zips], "openRows": odn, "openDropped": dropped, "rejected": rejected}}
    # 「同じ回に作ったデータ」の印: 全国の一覧と、都道府県のファイルが、同じ回のものかを、アプリが確かめる（古いファイルが、スマホに残っていても、まぜない）
    stamp = hashlib.sha256(json.dumps([files["hosp-%02d.json" % q]["list"] for q in range(1, 48)] + [index], ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")).hexdigest()[:12]
    for q in range(1, 48): files["hosp-%02d.json" % q]["b"] = stamp
    meta["b"] = stamp
    files["hosp-index.json"] = {"v": 1, "b": stamp, "pub": pub, "od": oddate, "cnt": cnt, "list": index}
    files["hosp-meta.json"] = meta
    os.makedirs(out, exist_ok=True); total = 0
    for name, obj in files.items():
        s = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"
        with io.open(os.path.join(out, name), "w", encoding="utf-8", newline="\n") as f: f.write(s)
        total += len(s.encode("utf-8"))
    print("records", len(index), "| web", dict(web), "| marks with text", dict(odd), "| how", dict(how), "| open data rows", odn, "dropped as outliers", dropped, "| positions rejected by the municipality check", rejected, "| files", len(files), "| bytes", total)
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv))
