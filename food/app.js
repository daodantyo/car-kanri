// MUSLIM SUPPORT JAPAN — 食品チェック（2027-01。第2段階）
//   原材料の文（自分で入れた文・写真から読んだ文・バーコードで見つかった文）を調べて、気をつける言葉に色をつける。
//   ★ このページは、「ハラールです」とは言わない。表示の文字を読むだけ。緑は、運営が認証を確かめた商品だけ。
// このファイルは、index.html が「食品チェック」を開いたときに読み込む（foodHtml）。言葉は /food/l-xx.js（window.__FOODL[xx] = { ui:{…}, g:{…} }）
// 上の半分は、調べるしくみ（画面に関係ない。試験は tools/food-test.js）。下の半分は、画面。
(function(){
"use strict";

// ====== 1. 気をつける言葉 ======
// [まとまり, 代表の言葉（説明の表の見出し）, "書き方1|書き方2|…", 印]
//   まとまり: p 豚 / a お酒 / c アルコール（添加・少し）/ m 肉（ハラールの処理が分からない）/ u 由来が分からない / i 虫から / s 魚いがいの海のもの / ok 安全な言葉（中の文字を、まちがえて拾わないため）
//   印: H … ひらがなの短い言葉。前がひらがなでなく、後ろが区切り・カタカナ・決まった文字のときだけ / L … 前がカタカナのときは拾わない（「グラム」の中の「ラム」など）
var KW = [
  ["p","豚肉","豚肉|ぶた肉|ブタ肉|豚ひき肉|豚挽肉|豚バラ|豚ロース|豚もも"],
  ["p","豚","豚|ブタ|猪肉|猪"], ["p","豚","ぶた","H"], ["p","豚","ぶたまん|豚まん|肉まん"],
  ["p","ポーク","ポーク"],
  ["p","ポークエキス","ポークエキス|豚エキス|豚肉エキス|ポークブイヨン|ポークパウダー|ポークオイル|豚骨エキス|とんこつエキス"],
  ["p","ラード","ラード|豚脂|豚油|背脂|背油"],
  ["p","ベーコン","ベーコン"], ["p","ハム","ハム|生ハム|ロースハム"],
  ["p","ソーセージ","ソーセージ|ウインナー|ウィンナー|フランクフルト|サラミ|チョリソー|ペパロニ"],
  ["p","とんこつ","豚骨|とんこつ|トンコツ"],
  ["p","チャーシュー","チャーシュー|焼豚|焼き豚|叉焼|煮豚|角煮"],
  ["p","とんかつ","とんかつ|トンカツ|豚カツ|カツ丼|カツサンド|ポークカツ|カツカレー"],
  // お酒
  ["a","酒","酒"], ["a","清酒","清酒|日本酒|料理酒|合成清酒|調理酒"], ["a","洋酒","洋酒"], ["a","果実酒","果実酒|梅酒"], ["a","紹興酒","紹興酒|老酒"],
  ["a","酒粕","酒粕|酒かす|酒糟"], ["a","みりん","みりん|味醂|本みりん|ミリン|味りん"],
  ["a","ワイン","ワイン|赤ワイン|白ワイン|ぶどう酒|葡萄酒|シャンパン|シードル"],
  ["a","ブランデー","ブランデー|コニャック"], ["a","ラム酒","ラム酒|ラムレーズン|ホワイトラム|ダークラム"], ["a","ラム酒","ラム","L"],
  ["a","ウイスキー","ウイスキー|ウィスキー|バーボン"],
  ["a","リキュール","リキュール|キュラソー|コアントロー|グランマルニエ|キルシュ|アマレット|カルーア"],
  ["a","ビール","ビール|発泡酒"], ["a","焼酎","焼酎|ウォッカ|ウオッカ|テキーラ|泡盛|マッコリ|チューハイ"],
  // アルコール（添加・少し・酢など。考え方が分かれるもの）
  ["c","酒精","酒精"], ["c","アルコール","アルコール|エタノール|エチルアルコール|醸造アルコール"], ["c","ノンアルコール","ノンアルコール|ノンアルコールビール|ノンアルコールビールテイスト|ノンアルコールワイン|ノンアルコール飲料|ビールテイスト|アルコールフリービール"],
  ["c","みりん風調味料","みりん風調味料|みりん風"], ["c","発酵調味料","発酵調味料|醗酵調味料"],
  ["c","ワインビネガー","ワインビネガー|ぶどう酢|ワイン酢"], ["c","ビール酵母","ビール酵母"], ["c","甘酒","甘酒"],
  ["c","バニラエッセンス","バニラエッセンス|バニラエクストラクト|バニラエキス"],
  // 肉（ハラールの処理をしたか、表示では分からない）
  ["m","牛肉","牛肉|ビーフ|牛|牛ひき肉|牛挽肉|牛すじ|牛タン|コンビーフ"],
  ["m","牛脂","牛脂|ヘット|ビーフオイル|牛油|ビーフタロー"],
  ["m","ビーフエキス","ビーフエキス|牛エキス|牛肉エキス|ビーフブイヨン|ビーフコンソメ|ビーフパウダー|ビーフシーズニング|牛骨エキス"],
  ["m","鶏肉","鶏肉|チキン|鶏|鳥肉|とり肉|若鶏|鶏ひき肉|鶏挽肉|ささみ|ササミ|手羽"],
  ["m","チキンエキス","チキンエキス|鶏エキス|鶏肉エキス|チキンブイヨン|チキンコンソメ|チキンパウダー|鶏ガラ|鶏がら|ガラスープ|チキンオイル|鶏油|鶏脂|チキンシーズニング"],
  ["m","羊肉","羊肉|マトン|ラム肉|ラムチョップ|羊|山羊肉"],
  ["m","肉","肉|食肉|畜肉|ひき肉|挽肉|合挽|合いびき|ミート|肉エキス|ミートエキス|畜肉エキス|レバー|馬肉|鴨|合鴨|七面鳥|ターキー|鹿肉"],
  // 由来が分からない（動物からのことがある。豚のこともある）
  ["u","ゼラチン","ゼラチン"], ["u","コラーゲン","コラーゲン|コラーゲンペプチド"],
  ["u","動物性油脂","動物性油脂|動物油脂|動物性脂肪|動物脂|動物性たん白|動物性たんぱく|動物エキス|畜産エキス"],
  ["u","ショートニング","ショートニング"], ["u","マーガリン","マーガリン|ファットスプレッド"],
  ["u","乳化剤","乳化剤"],
  ["u","グリセリン","グリセリン|グリセリン脂肪酸エステル|ショ糖脂肪酸エステル|ソルビタン脂肪酸エステル|脂肪酸エステル|ステアリン酸|モノグリセリド"],
  ["u","加工油脂","加工油脂|精製加工油脂|食用加工油脂|食用油脂|食用精製加工油脂"],
  ["u","たんぱく加水分解物","たんぱく加水分解物|たん白加水分解物|タンパク加水分解物|蛋白加水分解物"],
  ["u","ブイヨン","ブイヨン|コンソメ|フォンドボー|フォン・ド・ボー|デミグラス|ガラ"],
  ["u","レンネット","レンネット|凝乳酵素|動物性酵素|ペプシン|リパーゼ|パンクレアチン"],
  ["u","システイン","システイン"], ["u","魚肉ソーセージ","魚肉ソーセージ|魚肉ハム"],
  ["u","骨","骨粉|骨エキス|ボーンエキス|骨カルシウム|骨油"], ["u","プラセンタ","プラセンタ|コンドロイチン|エラスチン"],
  // 虫から
  ["i","コチニール","コチニール|コチニール色素|カルミン|カルミン酸|カルミン酸色素"],
  ["i","シェラック","シェラック|セラック|ラック色素|光沢剤"],
  // 魚いがいの海のもの（考え方が分かれる。はじめは「気にしない」）
  ["s","えび","エビ|海老|蝦|オキアミ|えびせん|干しえび|乾燥えび|桜えび|さくらえび|小えび|甘えび"], ["s","えび","えび","H"],
  ["s","かに","カニ|蟹"], ["s","かに","かに","H"],
  ["s","いか","烏賊|スルメイカ|ヤリイカ|ホタルイカ|するめ|するめいか|さきいか|あたりめ|いか墨|イカ墨"], ["s","いか","イカ","L"], ["s","いか","いか","H"],
  ["s","たこ","タコ|蛸|たこ焼|たこやき"], ["s","たこ","たこ","H"],
  ["s","貝","貝|ホタテ|帆立|ほたて|あさり|アサリ|しじみ|シジミ|はまぐり|ハマグリ|牡蠣|オイスター|かきエキス|カキエキス|ムール|あわび|アワビ|サザエ|クラム"],
  ["s","魚介","魚介|シーフード|海鮮"],
  // 安全な言葉（この中の文字は、拾わない）
  ["ok","","糖アルコール|酒石酸|グラハム|ハムスター|果肉|魚肉|肉桂|肉厚|牛乳|牛蒡|乳牛|大豆ミート|ソイミート|大豆肉|植物肉|代替肉|鶏卵|ラムネ|ラムダ|タコス|タコライス|メカニ|ビーフン|羊羹|羊かん|羊乳|山羊乳|貝割れ|植物油脂|植物性油脂|植物油|植物性ショートニング|植物性マーガリン|植物性たん白|植物性たんぱく|大豆たん白|大豆たんぱく|小麦たん白|ガラス|ガラナ|ガラクト|ガラムマサラ|オイスターソース風"]
];
// まとまりごとの、はじめの考え方: avoid さける（赤）/ check 確かめる（黄）/ ok 気にしない
var GROUPS = ["p","a","c","m","u","i","s","x"];   // x = 同じ工場・同じ製造ラインで使っている、という注意書き
var CRIT_DEF = { p:"avoid", a:"avoid", c:"check", m:"avoid", u:"check", i:"check", s:"ok", x:"check" };
var CRIT_OPTS = { p:["avoid"], a:["avoid","check"], c:["avoid","check","ok"], m:["avoid","check"], u:["avoid","check"], i:["avoid","check","ok"], s:["avoid","check","ok"], x:["avoid","check","ok"] };

// ====== 2. 文字をそろえる（全角・半角、読みまちがえやすい字、空白） ======
var CN = { "剂":"剤","凉":"涼","鷄":"鶏","鸡":"鶏","酱":"醤","盐":"塩","鲜":"鮮","类":"類","壳":"殻","虾":"蝦","猪":"猪","麦":"麦","汁":"汁","颗":"顆","黄":"黄","乳":"乳","脂":"脂","胶":"膠","质":"質","制":"製", "酉":"酒" };   // さいごの「酉」は、読み取りが「酒」の左がわ（さんずい）を落としたときの字（食品の表示には、ふつう出ない字）
var LOOK = { "力":"カ","口":"ロ","工":"エ","夕":"タ","二":"ニ","卜":"ト","八":"ハ" };   // 漢字とカタカナで、形が同じもの（となりがカタカナのときだけ、カタカナにする）
var HAN = "パバピビプブペベポボぱばぴびぷぶぺべぽぼ";   // 半だく点 → だく点（読み取りが、よくまちがえる。くらべるときだけ、同じにする）
var BARS = "一―—–‐-−─━ｰ_";
function isKata(c){ return c >= "ァ" && c <= "ヺ" || c === "ー"; }
function isHira(c){ return c >= "ぁ" && c <= "ゖ"; }
function fold(a){   // a: 文字の並び。読みまちがえやすい字を、同じ字にそろえる（くらべるため。見せる文は変えない）
  var i, c, k;
  for(i = 0; i < a.length; i++){ if(CN[a[i]]) a[i] = CN[a[i]]; }
  for(i = 0; i < a.length; i++){   // ひらがなの「へ・べ・ぺ」と、カタカナの「ヘ・ベ・ペ」は、形が同じ。となりがカタカナ（や、のばす棒）なら、カタカナにする
    k = "へべぺ".indexOf(a[i]);
    if(k >= 0 && ((i > 0 && isKata(a[i-1])) || (i+1 < a.length && (isKata(a[i+1]) || BARS.indexOf(a[i+1]) >= 0)))) a[i] = "ヘベペ"[k];
  }
  for(i = 0; i < a.length; i++){
    c = a[i];
    if(BARS.indexOf(c) >= 0 && i > 0 && isKata(a[i-1]) && !(c === "-" && i+1 < a.length && /[0-9a-z]/i.test(a[i+1]))) a[i] = "ー";
    else if(LOOK[c] && ((i > 0 && isKata(a[i-1]) && a[i-1] !== "ー") || (i+1 < a.length && isKata(a[i+1]) && a[i+1] !== "ー"))) a[i] = LOOK[c];
  }
  for(i = 0; i < a.length; i++){ k = HAN.indexOf(a[i]); if(k >= 0 && k % 2 === 0) a[i] = HAN[k+1]; else if(a[i] >= "A" && a[i] <= "Z") a[i] = a[i].toLowerCase(); }
  return a;
}
function nfkc(s){ try{ return s.normalize("NFKC"); }catch(_){ return s; } }
// 文 → { a: そろえた文字の並び, map: もとの文の何文字目か }
function prep(src){
  src = String(src == null ? "" : src);
  var a = [], map = [], brk = [], i = 0, j, u, n, nl = 0;
  while(i < src.length){
    j = i + 1;
    while(j < src.length && "\u3099\u309a\uff9e\uff9f".indexOf(src[j]) >= 0) j++;   // だく点・半だく点が、別の字になっているとき
    u = nfkc(src.slice(i, j));
    for(n = 0; n < u.length; n++){ if(/\s/.test(u[n])){ if(u[n] === "\n" || u[n] === "\r") nl = 1; continue; } a.push(u[n]); map.push(i); brk.push(nl); nl = 0; }
    i = j;
  }
  return { a: fold(a), map: map, brk: brk, src: src };
}
function foldStr(s){ return fold(nfkc(String(s)).replace(/\s+/g, "").split("")).join(""); }

// 言葉の表を、くらべやすい形にする（1回だけ）
var PAT = null;
function pats(){
  if(PAT) return PAT; PAT = [];
  KW.forEach(function(k){ k[2].split("|").forEach(function(v){ var f = foldStr(v); if(f) PAT.push({ g:k[0], c:k[1], v:f, raw:v, f:k[3] || "" }); }); });
  PAT.sort(function(x, y){ return y.v.length - x.v.length; });
  return PAT;
}
var NEG_AFTER = /^(?:類|成分|エキス|由来原料|由来成分|由来)?(?:[・、,\/及びおよと][^、。()\n]{1,8}){0,4}(?:は|を|も|等|など)?(?:一切|いっさい)?(?:不使用|無添加|フリー|ゼロ|0%|0\.0+%|使用していません|使用しておりません|使っていません|使っておりません|使用せず|含まない|含まず|含みません|含んでいません|含んでおりません|不含|なし|無し)/;
var NEG_BEFORE = /(?:ノン|non|no)$/i;
var FAC = /(?:工場|ライン|設備|施設|製造所)(?:で|に|内|では|にて)|(?:同じ|同一|共通の)(?:工場|ライン|設備|施設)|コンタミ/;
var PLANT = /大豆|植物|なたね|菜種|パーム|ヤシ|やし|ひまわり|米|コーン|とうもろこし|オリーブ|ごま|魚|海藻|微生物|乳|卵|紅花|べに花|綿実/;
var ANIMAL = /豚|牛|鶏|動物|ボーク|ビーフ|チキン|肉/;
var H_NEXT = "、・,()/。:;を類肉み風玉味粉殻と入や及エキスパウダー";
// ====== 3. 調べる ======
// text: 原材料の文。crit: { p,a,c,m,u,i,s,x: "avoid"|"check"|"ok" }。opt: { conf: 写真の読み取りの自信（0〜1）, verified: 運営が確かめた記録 }
// 返す: { color: "green"|"blue"|"yellow"|"red"|"grey", hits:[{ g, c, s, e, text, kind, lv }], enough, why }
//   kind: hit ふつう / neg 「不使用」などと書いてある / plant 植物由来などと書いてある / fac 同じ工場・ラインの注意書き
function scan(P, crit){
  var a = P.a, s = a.join(""), n = a.length, used = new Uint8Array(n), hits = [], list = pats(), k, p, q, x, ok;
  for(k = 0; k < list.length; k++){
    p = list[k]; q = -1;
    while((q = s.indexOf(p.v, q + 1)) >= 0){
      var e = q + p.v.length; ok = true;
      for(x = q; x < e; x++) if(used[x]){ ok = false; break; }
      if(!ok) continue;
      if(p.f === "H"){ if((q > 0 && isHira(a[q-1])) || (e < n && H_NEXT.indexOf(a[e]) < 0 && !isKata(a[e]))) continue; }
      if(p.f === "L"){ if(q > 0 && isKata(a[q-1])) continue; }
      for(x = q; x < e; x++) used[x] = 1;
      if(p.g === "ok") continue;
      hits.push({ g:p.g, c:p.c, s:q, e:e });
    }
  }
  hits.sort(function(x, y){ return x.s - y.s; });
  hits.forEach(function(h){
    var after = s.slice(h.e, h.e + 40), before = s.slice(Math.max(0, h.s - 6), h.s), m;
    // 文（。で区切ったひとまとまり）の中に、工場・ラインの言葉があるか
    var a0 = s.lastIndexOf("。", h.s - 1) + 1, a1 = s.indexOf("。", h.e); if(a1 < 0) a1 = n;
    var sent = s.slice(Math.max(a0, h.s - 60), Math.min(a1, h.e + 60));
    h.kind = "hit";
    if(NEG_AFTER.test(after) || NEG_BEFORE.test(before)) h.kind = "neg";
    else if(FAC.test(sent) && !/原材料名/.test(s.slice(a0, h.s))) h.kind = "fac";
    else if(h.g === "u"){
      m = /^\(([^()]{1,24})\)/.exec(after);
      if(m && PLANT.test(m[1]) && !ANIMAL.test(m[1])) h.kind = "plant";
      else if(/(?:植物性|植物|大豆|なたね|菜種)$/.test(before)) h.kind = "plant";
    }
    var lv = h.kind === "neg" || h.kind === "plant" ? "ok" : crit[h.g];
    if(h.kind === "fac" && lv !== "ok") lv = crit.x === "ok" ? "ok" : (crit.x === "avoid" ? lv : "check");
    h.lv = lv;
    h.os = P.map[h.s]; h.oe = P.map[h.e - 1] + 1; while(h.oe < P.src.length && "\u3099\u309a\uff9e\uff9f".indexOf(P.src[h.oe]) >= 0) h.oe++;
    h.text = P.src.slice(h.os, h.oe);
  });
  return { hits: hits, s: s, n: n };
}
function analyze(text, crit, opt){
  opt = opt || {}; crit = critOf(crit);
  var P = prep(text), R = scan(P, crit), hits = R.hits, s = R.s, n = R.n, i;
  // 行の終わりと次の行のはじめが、どちらもカタカナのとき: 行のはじめの「ー」が落ちていることがある（写真の読み取り・手で写したとき）。「ー」を足した形でも、さがす
  var a2 = [], m2 = [], add = 0;
  for(i = 0; i < n; i++){ if(i > 0 && P.brk[i] && isKata(P.a[i-1]) && isKata(P.a[i]) && P.a[i-1] !== "ー" && P.a[i] !== "ー"){ a2.push("ー"); m2.push(P.map[i]); add++; } a2.push(P.a[i]); m2.push(P.map[i]); }
  if(add){
    scan({ a: a2, map: m2, src: P.src }, crit).hits.forEach(function(h){
      if(hits.some(function(o){ return h.os < o.oe && o.os < h.oe; })) return;
      h.guess = true; hits.push(h);
    });
    hits.sort(function(x, y){ return x.os - y.os; });
  }
  var red = 0, yel = 0;
  hits.forEach(function(h){ if(h.lv === "avoid") red++; else if(h.lv === "check") yel++; });
  // 青にしてよいだけの文があるか（短すぎる文・原材料の形でない文は、灰）
  var seps = (s.match(/[、,・]/g) || []).length, enough = n >= 12 && (s.indexOf("原材料") >= 0 || seps >= 2), why = "";
  if(!n) why = "empty"; else if(!enough) why = "short";
  if(enough && opt.conf != null && opt.conf < 0.8){ enough = false; why = "blur"; }
  var color = red ? "red" : yel ? "yellow" : enough ? "blue" : "grey";
  var v = opt.verified, green = false;
  if(v && v.ok){ if(!red && !yel){ color = "green"; green = true; } }
  return { color: color, hits: hits, enough: enough, why: why, red: red, yellow: yel, halalWord: /ハラール|ハラル|halal|حلال/i.test(s), verified: v || null, green: green, len: n };
}
function critOf(c){ var o = {}, k; c = c || {}; GROUPS.forEach(function(g){ k = c[g]; o[g] = CRIT_OPTS[g].indexOf(k) >= 0 ? k : CRIT_DEF[g]; }); return o; }

// ====== 4. 原材料を1つずつに分ける（ことばの表で、利用者の言葉にするため） ======
var END_MARK = /内容量|賞味期限|消費期限|保存方法|製造者|販売者|輸入者|加工者|原産国名?|栄養成分|固形量|使用上の注意|お問い?合わせ|名称[:：]/;
function items(text){
  var s = nfkc(String(text || "")).replace(/[\r\n]+/g, ""), i = s.search(/原材料名?[:：\s]?/), m;
  if(i >= 0){ s = s.slice(i).replace(/^原材料名?[:：\s]*/, ""); m = END_MARK.exec(s); if(m) s = s.slice(0, m.index); }
  var out = [], cur = "", seen = {}, c, k;
  function push(){ cur = cur.replace(/^[\s●■・]+|[\s。]+$/g, "").replace(/を含む$|^一部に/g, ""); if(cur && cur.length <= 30 && !seen[cur]){ seen[cur] = 1; out.push(cur); } cur = ""; }
  for(k = 0; k < s.length; k++){ c = s[k]; if("、,/()[]【】「」;:".indexOf(c) >= 0 || c === "／" || c === "・") push(); else cur += c; }
  push();
  return out.filter(function(x){ return !/^(国産|国内製造|外国製造|遺伝子組換えでない|遺伝子組み換えでない|分別生産流通管理済み|その他|.{1,10}由来|.{1,8}製造|.{1,6}産)$/.test(x) && !/^[0-9.%gmlkc]+$/i.test(x); }).slice(0, 80);
}
// ことばの表（g: { 日本語: 訳 }）で、1つの材料を訳す。ぴったりがなければ、中に入っている言葉を、長いものからさがす
function gloss(item, g){
  if(!g) return "";
  var f = item.replace(/\s+/g, ""); if(g[f]) return g[f];
  var keys = gloss.keys && gloss.src === g ? gloss.keys : (gloss.src = g, gloss.keys = Object.keys(g).sort(function(x, y){ return y.length - x.length; }));
  var parts = [], rest = f, k, i, guard = 0;
  while(rest && guard++ < 8){
    var best = null, at = 1e9;
    for(k = 0; k < keys.length; k++){ if(keys[k].length < 2) continue; i = rest.indexOf(keys[k]); if(i >= 0 && (i < at || (i === at && keys[k].length > best.length))){ at = i; best = keys[k]; } }
    if(!best) break; parts.push(g[best]); rest = rest.slice(at + best.length);
  }
  return parts.join(" + ");
}

var FE = { analyze: analyze, prep: prep, items: items, gloss: gloss, critOf: critOf, KW: KW, GROUPS: GROUPS, CRIT_DEF: CRIT_DEF, CRIT_OPTS: CRIT_OPTS, foldStr: foldStr };
if(typeof module !== "undefined" && module.exports){ module.exports = FE; return; }
window.FoodEngine = FE;
// 食品の言葉の表の、日本語のがわ（書き方がいくつかあるものは「|」で並べる）。意味は、言葉ごとのファイル（/food/l-xx.js の g）に、同じ並びで入っている
var GKEYS = ["豚肉|ぶた肉|ブタ肉|豚ひき肉|豚挽肉|豚バラ|豚ロース|豚もも","豚|ぶた|ブタ|猪肉|猪","ポーク","ポークエキス|豚エキス|豚肉エキス|ポークブイヨン|ポークパウダー|ポークオイル|豚骨エキス|とんこつエキス","ラード|豚脂|豚油","背脂|背油","ベーコン","ハム|生ハム|ロースハム","ソーセージ|ウインナー|ウィンナー|フランクフルト","サラミ|チョリソー|ペパロニ","とんこつ|豚骨|トンコツ","チャーシュー|焼豚|焼き豚|叉焼|煮豚","角煮","とんかつ|トンカツ|豚カツ|カツ丼|カツサンド|ポークカツ|カツカレー","ぶたまん|豚まん|肉まん","酒","清酒|日本酒|合成清酒","料理酒|調理酒","洋酒","果実酒","梅酒","紹興酒|老酒","酒粕|酒かす|酒糟","みりん|味醂|本みりん|ミリン|味りん","ワイン|赤ワイン|白ワイン|ぶどう酒|葡萄酒","シャンパン|シードル","ブランデー|コニャック","ラム酒|ホワイトラム|ダークラム|ラム","ラムレーズン","ウイスキー|ウィスキー|バーボン","リキュール|キュラソー|コアントロー|グランマルニエ|キルシュ|アマレット|カルーア","ビール|発泡酒","焼酎|泡盛","ウォッカ|ウオッカ|テキーラ|マッコリ|チューハイ","酒精","アルコール|エタノール|エチルアルコール","醸造アルコール","ノンアルコール|ノンアルコールビール|ノンアルコールビールテイスト|ノンアルコールワイン|ノンアルコール飲料|ビールテイスト|アルコールフリービール","みりん風調味料|みりん風","発酵調味料|醗酵調味料","ワインビネガー|ぶどう酢|ワイン酢","ビール酵母","甘酒","バニラエッセンス|バニラエクストラクト|バニラエキス","牛肉|牛|牛ひき肉|牛挽肉|牛すじ|牛タン","ビーフ|コンビーフ","牛脂|ヘット|ビーフオイル|牛油|ビーフタロー","ビーフエキス|牛エキス|牛肉エキス|ビーフブイヨン|ビーフコンソメ|ビーフパウダー|ビーフシーズニング|牛骨エキス","鶏肉|鶏|鳥肉|とり肉|若鶏|鶏ひき肉|鶏挽肉|ささみ|ササミ|手羽","チキン","チキンエキス|鶏エキス|鶏肉エキス|チキンブイヨン|チキンコンソメ|チキンパウダー|チキンシーズニング","鶏ガラ|鶏がら|ガラスープ|ガラ","チキンオイル|鶏油|鶏脂","羊肉|マトン|ラム肉|ラムチョップ|羊|山羊肉","肉|食肉|畜肉","ひき肉|挽肉|合挽|合いびき","ミート|肉エキス|ミートエキス|畜肉エキス","レバー","馬肉|鴨|合鴨|七面鳥|ターキー|鹿肉","ゼラチン","コラーゲン|コラーゲンペプチド","動物性油脂|動物油脂|動物性脂肪|動物脂","動物性たん白|動物性たんぱく|動物エキス|畜産エキス","ショートニング","マーガリン|ファットスプレッド","乳化剤","グリセリン|モノグリセリド","グリセリン脂肪酸エステル|ショ糖脂肪酸エステル|ソルビタン脂肪酸エステル|脂肪酸エステル","ステアリン酸","加工油脂|精製加工油脂|食用加工油脂|食用油脂|食用精製加工油脂","たんぱく加水分解物|たん白加水分解物|タンパク加水分解物|蛋白加水分解物","ブイヨン|コンソメ|フォンドボー|フォン・ド・ボー|デミグラス","レンネット|凝乳酵素|動物性酵素","ペプシン|リパーゼ|パンクレアチン","システイン","魚肉ソーセージ|魚肉ハム","骨|骨粉|骨エキス|ボーンエキス|骨カルシウム|骨油","プラセンタ|コンドロイチン|エラスチン","コチニール|コチニール色素|カルミン|カルミン酸|カルミン酸色素","シェラック|セラック|ラック色素","光沢剤","えび|エビ|海老|蝦|えびせん|干しえび|乾燥えび|桜えび|さくらえび|小えび|甘えび|オキアミ","かに|カニ|蟹","いか|イカ|烏賊|スルメイカ|ヤリイカ|ホタルイカ|するめ|するめいか|さきいか|あたりめ|いか墨|イカ墨","たこ|タコ|蛸|たこ焼|たこやき","貝|ホタテ|帆立|ほたて|あさり|アサリ|しじみ|シジミ|はまぐり|ハマグリ|ムール|あわび|アワビ|サザエ|クラム","牡蠣|オイスター|かきエキス|カキエキス","魚介|シーフード|海鮮","小麦粉|小麦","砂糖","食塩|塩","水","水あめ|還元水あめ","ぶどう糖|果糖|ぶどう糖果糖液糖|果糖ぶどう糖液糖|麦芽糖|乳糖","はちみつ|蜂蜜","黒糖|黒砂糖","米|うるち米|もち米|玄米|米飯|ご飯","米粉","大麦|麦芽|麦芽エキス|モルト","そば粉|そば","でん粉|澱粉|でんぷん|コーンスターチ|加工でん粉|加工デンプン","デキストリン","植物油|植物油脂|植物性油脂","大豆油|なたね油|菜種油|パーム油|ごま油|オリーブ油|米油|コーン油|ひまわり油","バター|発酵バター","牛乳|生乳","乳製品|乳成分|乳","全粉乳|脱脂粉乳|粉乳","クリーム|生クリーム","練乳|加糖練乳","チーズ|ナチュラルチーズ|プロセスチーズ","ヨーグルト|発酵乳","ホエイパウダー|ホエイ|乳清|乳たんぱく|カゼイン","卵|鶏卵|全卵|液卵|たまご","卵黄","卵白","大豆|脱脂加工大豆","大豆たん白|大豆たんぱく|植物性たん白|植物性たんぱく","豆乳","豆腐","みそ|味噌","しょうゆ|醤油|粉末しょうゆ","食酢|醸造酢|米酢|りんご酢|黒酢|穀物酢|酢","ソース","ケチャップ|トマトケチャップ","マヨネーズ","からし|マスタード","わさび","こしょう|胡椒","唐辛子|とうがらし","香辛料|スパイス","カレー粉","にんにく|ガーリック","しょうが|生姜","ねぎ|長ねぎ","玉ねぎ|たまねぎ|オニオン","にんじん|人参","じゃがいも|ばれいしょ|馬鈴薯|乾燥マッシュポテト","さつまいも","トマト|トマトペースト","キャベツ","ほうれん草","とうもろこし|コーン|コーングリッツ","かぼちゃ","ごぼう","大根","きのこ|しいたけ|マッシュルーム","野菜|野菜エキス","果汁|濃縮果汁|果実|果肉","りんご","もも","ぶどう|レーズン","オレンジ|みかん","レモン|ゆず","いちご","バナナ","梅|梅干し","栗","あずき|小豆|あん|餡|こしあん|つぶあん","きなこ","ごま|胡麻","落花生|ピーナッツ","アーモンド","くるみ|カシューナッツ|ナッツ","ココナッツ","カカオマス|ココアバター|ココアパウダー|ココア","チョコレート","抹茶|緑茶","紅茶|ほうじ茶|麦茶|ウーロン茶|茶","コーヒー","魚|魚肉|魚肉すり身|すり身","かつお節|かつおぶし|鰹節|かつお|かつおエキス|かつおぶしエキス","さば|まぐろ|ツナ|さけ|鮭|たら|いわし|煮干し|煮干","魚介エキス","昆布|こんぶ|昆布エキス|こんぶエキス","わかめ|のり|海苔|ひじき|海藻","寒天","酵母|イースト|パン酵母","酵母エキス","麹|米こうじ|米麹|こうじ","食物繊維","調味料|調味料(アミノ酸等)|調味料(アミノ酸)|アミノ酸等|アミノ酸|核酸","酸味料","甘味料","着色料","香料","保存料","酸化防止剤","増粘剤|増粘多糖類|安定剤|ゲル化剤","膨張剤|膨脹剤|ベーキングパウダー|重曹","pH調整剤|ph調整剤","乳酸|クエン酸|リンゴ酸","炭酸Ca|炭酸カルシウム|乳酸Ca|卵殻Ca","ビタミンC|ビタミンE|ビタミンB1|ビタミンB2|V.C|V.E","カラメル色素|カラメル","カロチノイド色素|カロチン色素|カロテン色素|クチナシ色素|パプリカ色素|アナトー色素|ウコン色素|紅麹色素|ベニコウジ色素","ソルビトール|ソルビット|キシリトール|還元麦芽糖水あめ|糖アルコール","ステビア|スクラロース|アスパルテーム|アセスルファムK","トレハロース","ペクチン|カラギナン|キサンタンガム|グァーガム|ローカストビーンガム|セルロース","かんすい","リン酸塩|リン酸塩(Na)","発色剤|亜硝酸Na","ソルビン酸|ソルビン酸K|安息香酸Na","レシチン|大豆レシチン","たん白|たんぱく質|たん白質","酵素","ホップ","炭酸|炭酸水","カフェイン","パン粉","小麦たん白|グルテン","めん|麺|うどん|油揚げめん","もち|餅","パン","スープ|たれ|つゆ|だし|出汁","かやく|具","酒石酸"];
// ====== 5. 画面（ここから下は、ブラウザだけ） ======
// index.html の中のものを使う: lang・ui・render・esc・carxLoad・carxErrHtml・openModal・closeModal・localUid・isAdminUser・navTo・jcOpen・curToken・FOOD_VER
var FDL = window.__FOODL = window.__FOODL || {}, fdLangSt = {};
var F = { text:"", src:"text", res:null, conf:null, prod:null, ver:null, offHalal:false, mod:"", note:"", critOpen:false };
var VER = function(){ return window.FOOD_VER || 1; };
function fdLangLoad(l){
  if(FDL[l]){ fdLangSt[l] = 2; return true; }
  if(!fdLangSt[l]){ fdLangSt[l] = 1; carxLoad("/food/l-"+l+".js?v="+VER(), function(ok){ fdLangSt[l] = (ok && FDL[l]) ? 2 : 3; if(ui.tab === "food") render(); }); }
  return fdLangSt[l] >= 2;
}
function T(k, v){
  var a = FDL[lang], b = FDL.en, s = (a && a.ui && a.ui[k] != null) ? a.ui[k] : ((b && b.ui && b.ui[k]) || "");
  if(v) Object.keys(v).forEach(function(x){ s = s.split("{"+x+"}").join(v[x]); });
  return s;
}
function GL(){   // { 日本語: いまの言葉での意味 }
  var a = FDL[lang]; if(lang === "ja" || !a || !a.g || !a.g.length) return null;
  if(!a.map){ a.map = {}; GKEYS.forEach(function(k, i){ if(a.g[i]) k.split("|").forEach(function(v){ a.map[v] = a.g[i]; a.map[FE.foldStr(v)] = a.map[FE.foldStr(v)] || a.g[i]; }); }); }
  return a.map;
}
function glOf(h){ var g = GL(); if(!g) return ""; var raw = FE.foldStr(h.text); return g[h.text] || g[raw] || g[h.c] || ""; }
function $(id){ return document.getElementById(id); }
function svg(d, c){ return '<svg class="fdi'+(c ? " "+c : "")+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'; }
var I_BAR = '<path d="M4 6v12M7.5 6v12M10.5 6v8M13.5 6v12M16.5 6v8M20 6v12M10.5 16.5v1.5M16.5 16.5v1.5"/>', I_CAM = '<path d="M4 8.2h3.2l1.5-2.4h6.6l1.5 2.4H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.3" r="3.4"/>',
    I_IMG = '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/>', I_ROT = '<path d="M20 11a8 8 0 1 0-2.3 6.3M20 4.5V11h-6.5"/>',
    SIGN = { green:'<circle cx="12" cy="12" r="9"/><path d="M7.6 12.3l3 3 5.8-6.4"/>', blue:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.4v.2"/>', yellow:'<path d="M12 3.6l9.3 16.2H2.7z"/><path d="M12 10v4.6M12 17.2v.2"/>', red:'<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2z"/><path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4"/>', grey:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2M12 17.2v.2"/>' };

function css(){
  if($("fdcss")) return;
  var s = document.createElement("style"); s.id = "fdcss";
  s.textContent = '.fdi{width:22px;height:22px;flex:none}'
  + '.fdin{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.fdin button{min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:10px 6px;border-radius:16px;border:1.5px solid #c9d6cd;background:var(--card);color:var(--emd);font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.35;cursor:pointer;text-align:center;overflow-wrap:anywhere}.fdin .fdi{width:28px;height:28px}'
  + '.fdta{padding:12px 14px;margin-bottom:12px}.fdta label{display:block;font-size:13.5px;font-weight:700;color:var(--sub);margin-bottom:6px}.fdta textarea{width:100%;min-height:120px;font-size:16px;line-height:1.6;border:1.5px solid #c9d6cd;border-radius:12px;padding:10px;font-family:inherit;background:#fff;color:#111;resize:vertical;box-sizing:border-box}'
  + '.fdrow{display:flex;gap:8px;margin-top:10px}.fdrow button,.fdgo{min-height:48px;border-radius:14px;font-family:inherit;font-size:15.5px;font-weight:800;cursor:pointer;padding:10px 16px;line-height:1.3}.fdgo{flex:1;border:0;background:#0f6e4d;color:#fff}.fdgo:disabled{opacity:.55}.fdcl{border:1.5px solid #c9d6cd;background:var(--card);color:var(--ink)}'
  + '.fdnote{font-size:13.5px;line-height:1.6;color:#7a4a00;background:#fff6dd;border:1px solid #ecd28a;border-radius:12px;padding:9px 12px;margin:0 0 12px}'
  + '.fdres{display:flex;gap:12px;align-items:flex-start;border-radius:18px;padding:14px 14px;margin-bottom:10px;border:2px solid;line-height:1.5}.fdres .fdi{width:40px;height:40px;stroke-width:2}.fdres b{display:block;font-size:17.5px;line-height:1.4}.fdres p{margin:5px 0 0;font-size:14px;line-height:1.6}'
  + '.fd-green{background:#e3f6ea;border-color:#1c8a4e;color:#0c4d2a}.fd-blue{background:#e4effc;border-color:#2b6cc4;color:#123c78}.fd-yellow{background:#fff3cc;border-color:#c79200;color:#5e4200}.fd-red{background:#fde5e3;border-color:#c93a2e;color:#7c1710}.fd-grey{background:#eef0f2;border-color:#7b858f;color:#333c45}'
  + '.fdbox{padding:12px 14px;margin-bottom:10px}.fdbox h3{margin:0 0 8px;font-size:14.5px;color:var(--emd);line-height:1.4}.fdhit{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;padding:9px 0;border-top:1px solid var(--line);align-items:start}.fdhit:first-of-type{border-top:0}.fdhit .tg{grid-row:span 2;align-self:start;font-size:12px;font-weight:800;border-radius:8px;padding:4px 8px;line-height:1.3;min-width:58px;text-align:center}'
  + '.tg.av{background:#c93a2e;color:#fff}.tg.ck{background:#f3c746;color:#3b2a00}.tg.nf{background:#dfe5e9;color:#2f3a44}.fdhit .w{font-size:16.5px;font-weight:800;color:var(--ink);line-height:1.45}.fdhit .w span{font-weight:600;font-size:14.5px;color:var(--sub)}.fdhit small{font-size:13px;line-height:1.55;color:var(--sub)}'
  + '.fdtx{font-size:16px;line-height:1.9;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere}.fdtx mark{border-radius:4px;padding:1px 2px;color:#111}.fdtx .m-avoid{background:#ffc9c4;box-shadow:inset 0 -3px #c93a2e;font-weight:800}.fdtx .m-check{background:#ffe79a;box-shadow:inset 0 -3px #c79200;font-weight:800}.fdtx .m-ok{background:#e1e7ec;box-shadow:inset 0 -2px #7b858f}'
  + '.fdtr{display:grid;grid-template-columns:1fr 1fr;gap:0}.fdtr div{padding:7px 6px;border-top:1px solid var(--line);font-size:14.5px;line-height:1.5;overflow-wrap:anywhere}.fdtr .j{font-weight:700;color:var(--ink)}.fdtr .m{color:var(--sub)}.fddt summary{cursor:pointer;font-size:14.5px;font-weight:800;color:var(--emd);padding:4px 0;min-height:32px}'
  + '.fdsrc{font-size:13px;line-height:1.6;color:var(--sub);margin:0 2px 12px}.fdlinks{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}.fdlinks button,.fdlinks a{min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:14px;border:1.5px solid #0f6e4d;background:var(--card);color:var(--emd);font-family:inherit;font-size:15px;font-weight:700;padding:9px 12px;text-decoration:none;cursor:pointer;line-height:1.35}'
  + '.fdcrit{padding:4px 14px 12px;margin-bottom:12px}.fdcrit>button{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;border:0;background:none;font-family:inherit;font-size:15.5px;font-weight:800;color:var(--emd);cursor:pointer;padding:6px 0;text-align:start}.fdcr{padding:10px 0;border-top:1px solid var(--line)}.fdcr b{display:block;font-size:14.5px;color:var(--ink);line-height:1.45}.fdcr small{display:block;font-size:12.5px;color:var(--sub);line-height:1.5;margin:2px 0 7px}.fdcr .seg{margin:0}.fdcr .seg button{min-height:40px;padding:6px 12px;font-size:13.5px}'
  + '.fdfoot{font-size:12px;line-height:1.6;color:var(--sub);margin:4px 2px 18px} .fdfoot a { display:inline-block; padding:9px 6px; margin:-4px 0; font-weight:700; }.fdfoot a{color:inherit}'
  + '.fdcam{position:relative;background:#000;border-radius:14px;overflow:hidden;aspect-ratio:4/3;margin-bottom:10px}.fdcam video{width:100%;height:100%;object-fit:cover;display:block}.fdcam i{position:absolute;left:8%;right:8%;top:32%;bottom:32%;border:3px solid #ffe07a;border-radius:10px;box-shadow:0 0 0 999px rgba(0,0,0,.28)}'
  + '.fdmsg{font-size:14.5px;line-height:1.6;color:#1e293b;margin:0 0 10px;min-height:22px}.fdman{display:flex;gap:8px;align-items:stretch}.fdman input{flex:1;min-width:0;min-height:48px;font-size:17px;letter-spacing:.04em}.fdman button{flex:none}'
  + '.fdcrop{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;background:#111;border-radius:12px;overflow:hidden;margin-bottom:10px;line-height:0}.fdcrop canvas{width:100%;height:auto;display:block}.fdcb{position:absolute;border:2px solid #ffe07a;box-shadow:0 0 0 999px rgba(0,0,0,.45);cursor:move}.fdcb u{position:absolute;width:34px;height:34px;margin:-4px;border-radius:50%;background:rgba(255,224,122,.95);border:2px solid #5a4300}'
  + '.fdbar{height:10px;border-radius:6px;background:#dfe7e2;overflow:hidden;margin:8px 0}.fdbar i{display:block;height:100%;width:0;background:#0f6e4d;transition:width .2s}'
  + '.fdver{padding:12px 14px;margin-bottom:10px;border:1.5px solid #1c8a4e}.fdver dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0;font-size:14px;line-height:1.5}.fdver dt{color:var(--sub)}.fdver dd{margin:0;color:var(--ink);font-weight:700;overflow-wrap:anywhere}'
  + '.fdadm{padding:12px 14px;margin-bottom:14px}.fdadm input,.fdadm textarea{width:100%;box-sizing:border-box;margin-bottom:8px;min-height:44px;font-size:15px}.fdadm .it{border-top:1px solid var(--line);padding:8px 0;font-size:13.5px;line-height:1.5;display:flex;gap:8px;align-items:center;justify-content:space-between}'
  + '@media(max-width:350px){.fdin button{font-size:12.5px;min-height:78px}.fdres b{font-size:16px}}';
  document.head.appendChild(s);
}

// ---- わたしの基準（この端末の中だけ） ----
function critKey(){ return "car-fcrit-" + localUid(); }
function critGet(){ try{ return FE.critOf(JSON.parse(localStorage.getItem(critKey()) || "{}")); }catch(_){ return FE.critOf(null); } }
function critSet(g, v){ var c = critGet(); if(FE.CRIT_OPTS[g] && FE.CRIT_OPTS[g].indexOf(v) >= 0){ c[g] = v; try{ localStorage.setItem(critKey(), JSON.stringify(c)); }catch(_){} } rerun(); paint(); }
function critReset(){ try{ localStorage.removeItem(critKey()); }catch(_){} rerun(); paint(); }
function critHtml(){
  var c = critGet(), h = '<div class="card fdcrit" id="fdcrit"><button type="button" id="fd_critbtn" aria-expanded="'+(F.critOpen ? "true" : "false")+'" onclick="fdCritToggle()"><span>'+esc(T("critHead"))+'</span>'+ic(F.critOpen ? "x" : "down")+'</button>';
  if(!F.critOpen) return h + '</div>';
  h += '<p class="fdsrc" style="margin:0 0 6px">'+esc(T("critLead"))+'</p>';
  FE.GROUPS.forEach(function(g){
    h += '<div class="fdcr"><b>'+esc(T("g"+g))+'</b><small>'+esc(T("w"+g))+'</small><div class="seg" role="group" aria-label="'+esc(T("g"+g))+'">';
    if(g === "p") h += '<button type="button" aria-pressed="true" disabled>'+esc(T("critPork"))+'</button>';
    else FE.CRIT_OPTS[g].forEach(function(o){ h += '<button type="button" id="fdc_'+g+'_'+o+'" aria-pressed="'+(c[g] === o ? "true" : "false")+'" onclick="fdCrit(\''+g+'\',\''+o+'\')">'+esc(T("o_"+o))+'</button>'; });
    h += '</div></div>';
  });
  return h + '<div class="fdrow"><button type="button" class="fdcl" id="fd_critreset" onclick="fdCritReset()">'+esc(T("critReset"))+'</button></div></div>';
}

// ---- 調べる・結果 ----
function verOk(v){ return !!(v && v.body && (!v.until || v.until >= new Date().toISOString().slice(0, 10))); }
function rerun(){
  var has = F.text.replace(/\s+/g, "").length > 0;
  if(!has && !F.ver && !F.prod){ F.res = null; return; }
  F.res = FE.analyze(F.text, critGet(), { conf: (F.src === "photo" && !F.edit) ? F.conf : null, verified: F.ver ? { ok: verOk(F.ver) } : null });
}
function subText(r){
  if(r.color === "green") return T("sGreen");
  if(r.color === "blue") return T("sBlue");
  if(r.color === "yellow") return T("sYellow");
  if(r.color === "red") return T("sRed");
  return T(r.why === "blur" ? "sGreyBlur" : r.why === "empty" ? (F.prod ? "bcNoIng" : "sGreyEmpty") : "sGreyShort");
}
function markHtml(text, hits){
  var out = "", at = 0;
  hits.forEach(function(h){ if(h.os < at) return; out += esc(text.slice(at, h.os)) + '<mark class="m-'+h.lv+'">'+esc(text.slice(h.os, h.oe))+'</mark>'; at = h.oe; });
  return out + esc(text.slice(at));
}
function uniq(hs){ var seen = {}; return hs.filter(function(h){ var k = h.g+"|"+FE.foldStr(h.text)+"|"+h.kind+"|"+h.lv; if(seen[k]) return false; seen[k] = 1; return true; }); }
function hitRow(h){
  var tg = h.lv === "avoid" ? '<span class="tg av">'+esc(T("o_avoid"))+'</span>' : h.lv === "check" ? '<span class="tg ck">'+esc(T("o_check"))+'</span>' : '<span class="tg nf">'+esc(T("tagInfo"))+'</span>';
  var gl = glOf(h), why = h.kind === "neg" ? T("negWhy") : h.kind === "plant" ? T("plantWhy") : h.kind === "fac" ? T("wx") : T("w"+h.g);
  return '<div class="fdhit">'+tg+'<div class="w"><bdi lang="ja">'+esc(h.text.replace(/\s+/g, ""))+'</bdi>'+(gl ? ' <span>— '+esc(gl)+'</span>' : '')+'</div><small>'+esc(T("n"+h.g))+(h.kind === "fac" ? ' · '+esc(T("nx")) : '')+' — '+esc(why)+'</small></div>';
}
function verHtml(v){
  if(!v) return "";
  var ok = verOk(v), rows = [[T("bcProd"), v.name], [T("vBody"), v.body], [T("vScope"), v.scope], [T("vNo"), v.no], [T("vDate"), v.at], [T("vUntil"), v.until]].filter(function(x){ return x[1]; });
  return '<div class="card fdver" id="fd_ver"><h3 style="margin:0 0 8px;font-size:14.5px">'+esc(T("vHead"))+'</h3><dl>'+rows.map(function(x){ return '<dt>'+esc(x[0])+'</dt><dd dir="auto">'+esc(x[1])+'</dd>'; }).join("")+'</dl>'+(ok ? '' : '<p class="fdnote" style="margin:10px 0 0">'+esc(T("vExpired"))+'</p>')+'</div>';
}
function resHtml(){
  var r = F.res; if(!r) return "";
  var h = "", col = r.color, hs = uniq(r.hits), bad = hs.filter(function(x){ return x.lv !== "ok"; }), inf = hs.filter(function(x){ return x.lv === "ok"; });
  if(F.prod) h += '<div class="card fdbox" id="fd_prod"><h3>'+esc(T("bcProd"))+'</h3><div class="fdtx" style="line-height:1.6" dir="auto">'+esc(F.prod.name || "—")+(F.prod.brand ? ' <small>('+esc(F.prod.brand)+')</small>' : '')+'</div><p class="fdsrc" style="margin:6px 0 0" dir="ltr">'+esc(T("bcCode"))+': '+esc(F.prod.code)+'</p></div>';
  h += '<div class="fdres fd-'+col+'" id="fd_banner" data-color="'+col+'" role="status">'+svg(SIGN[col])+'<div><b>'+esc(T("c_"+col))+'</b><p>'+esc(subText(r))+'</p></div></div>';
  if(F.ver) h += verHtml(F.ver);
  if(r.halalWord && col !== "green") h += '<p class="fdnote" id="fd_hw">'+esc(T("halalWord"))+'</p>';
  if(F.offHalal && col !== "green") h += '<p class="fdnote" id="fd_oh">'+esc(T("offHalal"))+'</p>';
  if(bad.length) h += '<div class="card fdbox" id="fd_hits"><h3>'+esc(T("found"))+'</h3>'+bad.map(hitRow).join("")+'</div>';
  if(inf.length) h += '<div class="card fdbox" id="fd_info"><h3>'+esc(T("infoHead"))+'</h3>'+inf.map(hitRow).join("")+'</div>';
  if(r.len){
    h += '<div class="card fdbox" id="fd_text"><h3>'+esc(T("hlHead"))+'</h3><div class="fdtx" lang="ja" dir="ltr">'+markHtml(F.text, r.hits)+'</div></div>';
    var g = GL(), it = g ? FE.items(F.text) : [];
    if(it.length) h += '<details class="card fdbox fddt" id="fd_tr"><summary>'+esc(T("trHead"))+'</summary><p class="fdsrc" style="margin:4px 0 8px">'+esc(T("trNote"))+'</p><div class="fdtr">'+it.map(function(x){ var m = FE.gloss(x, g); return '<div class="j" lang="ja" dir="ltr">'+esc(x)+'</div><div class="m">'+(m ? esc(m) : '—')+'</div>'; }).join("")+'</div></details>';
  }
  h += '<p class="fdsrc" id="fd_src">'+esc(F.src === "photo" ? T("srcPhoto") : F.src === "off" ? T("srcOff", { d: F.mod || "—" }) : F.src === "ver" ? T("srcVer") : T("srcText"))+'</p>';
  h += '<div class="fdlinks">';
  if(col !== "green") h += '<button type="button" id="fd_ask" onclick="fdAsk()">'+esc(T("ask"))+'</button>';
  if(lang !== "ja" && r.len) h += '<a id="fd_gtr" target="_blank" rel="noopener" href="https://translate.google.com/?sl=ja&tl='+encodeURIComponent(lang)+'&op=translate&text='+encodeURIComponent(F.text.slice(0, 1500))+'">'+esc(T("gtr"))+'</a>';
  return h + '</div>';
}
function pageHtml(){
  var h = '<div class="listhead" id="fdhead">'+esc(T("title"))+'</div><div class="card advlead fdlead" id="fdlead">'+esc(T("lead"))+'</div>';
  h += '<div class="fdin" id="fdin"><button type="button" id="fd_bbar" onclick="fdScan()">'+svg(I_BAR)+'<span>'+esc(T("bBar"))+'</span></button><button type="button" id="fd_bcam" onclick="fdPick(1)">'+svg(I_CAM)+'<span>'+esc(T("bPhoto"))+'</span></button><button type="button" id="fd_bimg" onclick="fdPick(0)">'+svg(I_IMG)+'<span>'+esc(T("bGallery"))+'</span></button></div>';
  h += '<input type="file" id="fd_fcam" accept="image/*" capture="environment" hidden onchange="fdFile(this)"><input type="file" id="fd_fimg" accept="image/*" hidden onchange="fdFile(this)">';
  h += '<div class="card fdta"><label for="fd_ta">'+esc(T("taLabel"))+'</label>'+(F.note ? '<p class="fdnote" id="fd_note">'+esc(F.note)+'</p>' : '')+'<textarea id="fd_ta" lang="ja" dir="ltr" maxlength="4000" placeholder="'+esc(T("taPh"))+'" oninput="fdInput(this.value)">'+esc(F.text)+'</textarea>'
    + '<div class="fdrow"><button type="button" class="fdgo" id="fd_go" onclick="fdCheck()">'+esc(T("check"))+'</button><button type="button" class="fdcl" id="fd_clear" onclick="fdClear()">'+esc(T("clear"))+'</button></div></div>';
  h += '<div id="fd_res" aria-live="polite">'+resHtml()+'</div>' + critHtml();
  h += '<div class="fdlinks"><button type="button" id="fd_words" onclick="navTo(\'ingr\')">'+esc(T("words"))+'</button><button type="button" id="fd_report" onclick="navTo(\'contact\')">'+esc(T("report"))+'</button></div>';
  h += '<p class="fdfoot" id="fd_foot">'+esc(T("foot"))+' <a href="/food/LICENSES.txt" target="_blank" rel="noopener">Licenses</a></p>';
  if(isAdminUser()) h += admHtml();
  return h;
}
function paint(){ var r = $("fd_res"); if(ui.tab !== "food" || !r){ return; } r.innerHTML = resHtml(); var c = $("fdcrit"); if(c) c.outerHTML = critHtml(); }
function showRes(){ paint(); var b = $("fd_prod") || $("fd_banner"); if(b){ try{ b.scrollIntoView({ block:"start", behavior:"smooth" }); }catch(_){ b.scrollIntoView(); } } }
function foodPage(){
  css();
  var a = fdLangLoad(lang), b = fdLangLoad("en");
  if(!a || !b) return '<div class="empty" id="food_wait">'+esc(t("loading"))+'</div>';
  if(!FDL[lang] && !FDL.en){ fdLangSt = {}; return carxErrHtml(); }
  return pageHtml();
}
window.foodPage = foodPage;
window.fdInput = function(v){ F.text = String(v || "").slice(0, 4000); F.edit = true; if(F.src !== "text" && F.src !== "photo"){ F.src = "text"; F.ver = null; F.prod = null; F.offHalal = false; } };
window.fdCheck = function(){ var ta = $("fd_ta"); if(ta) F.text = ta.value.slice(0, 4000); F.note = ""; var n = $("fd_note"); if(n) n.remove(); rerun(); if(!F.res) F.res = FE.analyze("", critGet()); showRes(); };
window.fdClear = function(){ F.text = ""; F.edit = false; F.src = "text"; F.res = null; F.conf = null; F.prod = null; F.ver = null; F.offHalal = false; F.note = ""; render(); var ta = $("fd_ta"); if(ta) ta.focus(); };
window.fdCrit = critSet; window.fdCritReset = critReset;
window.fdCritToggle = function(){ F.critOpen = !F.critOpen; paint(); var b = $("fd_critbtn"); if(b) b.focus(); };
window.fdAsk = function(){   // 見つかった言葉に合う質問を、まとめて見せる（多くても4つ）
  var r = F.res, g = {}, c = {}, ks = []; if(r) r.hits.forEach(function(h){ if(h.lv !== "ok"){ g[h.g] = 1; c[h.c] = 1; } });
  if(g.p) ks.push("c2"); if(g.a || g.c) ks.push("c7", "c3"); if(g.m) ks.push("c4", "c12");
  if(c["ゼラチン"] || c["コラーゲン"]) ks.push("c10"); if(c["乳化剤"] || c["ショートニング"] || c["マーガリン"]) ks.push("c11");
  if(!ks.length) ks = ["c2", "c7"]; ks = ks.slice(0, 4);
  if(window.jcMulti) window.jcMulti(ks); else jcOpen(ks[0]);
};

// ---- バーコード ----
function eanOk(c){
  if(!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c)) return false;
  var s = 0, i, n = c.length; for(i = 0; i < n - 1; i++) s += (c.charCodeAt(i) - 48) * (((n - 1 - i) % 2) ? 3 : 1);
  return (10 - s % 10) % 10 === c.charCodeAt(n - 1) - 48;
}
var cam = { stream:null, timer:0, det:null, busy:false, zx:0 };
function camStop(){ if(cam.timer){ clearInterval(cam.timer); cam.timer = 0; } if(cam.stream){ try{ cam.stream.getTracks().forEach(function(x){ x.stop(); }); }catch(_){} cam.stream = null; } cam.busy = false; }
function bmsg(s){ var m = $("fd_bmsg"); if(m) m.textContent = s; }
function zxLoad(cb){
  if(cam.zx === 2) return cb(true); if(cam.zx === 1) return;
  cam.zx = 1; carxLoad("/food/zx.js?v="+VER(), function(ok){ try{ if(ok && window.ZXingWASM){ window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: function(p){ return "/food/" + p + "?v=" + VER(); } } }); cam.zx = 2; } else cam.zx = 3; }catch(_){ cam.zx = 3; } cb(cam.zx === 2); });
}
function scanTick(){
  var v = $("fd_v"); if(!v){ camStop(); return; }
  if(cam.busy || v.readyState < 2 || !v.videoWidth) return;
  cam.busy = true;
  var done = function(code){ cam.busy = false; if(code && eanOk(code)){ try{ if(navigator.vibrate) navigator.vibrate(60); }catch(_){} camStop(); lookup(code); } };
  if(cam.det){ cam.det.detect(v).then(function(a){ done(a && a[0] && a[0].rawValue); }, function(){ done(""); }); return; }
  if(cam.zx !== 2){ cam.busy = false; return; }
  try{
    var w = Math.min(960, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth), c = cam.cv || (cam.cv = document.createElement("canvas")); c.width = w; c.height = h;
    var g = c.getContext("2d", { willReadFrequently:true }); g.drawImage(v, 0, 0, w, h);
    window.ZXingWASM.readBarcodes(g.getImageData(0, 0, w, h), { formats:["EAN-13","EAN-8","UPC-A","UPC-E"], tryHarder:true, maxNumberOfSymbols:1 }).then(function(a){ done(a && a[0] && a[0].text); }, function(){ done(""); });
  }catch(_){ cam.busy = false; }
}
function scanStart(keep){   // keep = true: さがした結果の文（見つからない・つながらない）を出したまま、カメラだけ、もう一度動かす。カメラが使えなくても、その文を上書きしない
  var v = $("fd_v"); if(!v) return;
  var nocam = function(){ if(!keep) bmsg(T("bcNoCam")); };
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ nocam(); return; }
  navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:{ ideal:"environment" }, width:{ ideal:1280 }, height:{ ideal:720 } } }).then(function(st){
    if(!$("fd_v")){ st.getTracks().forEach(function(x){ x.stop(); }); return; }
    cam.stream = st; v.srcObject = st; var p = v.play(); if(p && p.catch) p.catch(function(){});
    cam.det = null;
    var go = function(){ if(cam.stream === st) cam.timer = setInterval(scanTick, 220); };
    if(window.BarcodeDetector){ try{ cam.det = new window.BarcodeDetector({ formats:["ean_13","ean_8","upc_a","upc_e"] }); }catch(_){ cam.det = null; } }
    if(cam.det) go(); else zxLoad(function(ok){ if(ok) go(); else nocam(); });
  }, nocam);
}
window.fdScan = function(){
  camStop();
  openModal('<div class="overlay" onclick="fdScanClose(event)"><div class="sheet" onclick="event.stopPropagation()" id="fd_scan"><div class="sheethead"><h2>'+esc(T("bBar"))+'</h2><button class="xbtn" id="fd_bx" aria-label="'+esc(t("close"))+'" onclick="fdScanClose()">✕</button></div>'
    + '<div class="fdcam"><video id="fd_v" playsinline muted autoplay></video><i></i></div><p class="fdmsg" id="fd_bmsg" role="status">'+esc(T("bcHint"))+'</p>'
    + '<label for="fd_code">'+esc(T("bcManual"))+'</label><div class="fdman"><input type="text" id="fd_code" inputmode="numeric" pattern="[0-9]*" maxlength="14" dir="ltr" autocomplete="off" placeholder="4901234567894" onkeydown="if(event.key===\'Enter\')fdCodeGo()"><button type="button" class="fdgo" id="fd_codego" onclick="fdCodeGo()">'+esc(T("bcGo"))+'</button></div></div></div>');
  scanStart();
};
window.fdScanClose = function(ev){ if(ev && ev.target !== ev.currentTarget) return; camStop(); closeModal(); };
window.fdCodeGo = function(){ var i = $("fd_code"), c = i ? i.value.replace(/[^0-9]/g, "") : ""; if(!eanOk(c)){ bmsg(T("bcBad")); return; } camStop(); lookup(c); };
function lookup(code){
  bmsg(T("bcWait")); var b = $("fd_codego"); if(b) b.disabled = true;
  fetch("/api/food?code=" + encodeURIComponent(code)).then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); }).then(function(d){
    var ver = d && d.verified, off = d && d.off, ing = (ver && ver.ingredients) || (off && off.ingredients) || "";
    if(!ver && !off){ bmsg(T("bcNone")); if(b) b.disabled = false; if(!cam.stream) scanStart(true); return; }
    F.prod = { code: code, name: (ver && ver.name) || (off && off.name) || "", brand: (off && off.brand) || "" };
    F.ver = ver || null; F.text = String(ing).slice(0, 4000); F.src = ver ? "ver" : "off"; F.conf = null; F.offHalal = !ver && !!(off && off.halalTag); F.mod = (off && off.modified) || ""; F.note = "";
    rerun(); closeModal(); render(); showRes();
  }).catch(function(){ bmsg(T("bcErr")); if(b) b.disabled = false; if(!cam.stream) scanStart(true); });
}
FE._eanOk = eanOk;
// ---- 写真から読む（スマホの中だけ。写真は、どこにも送らない） ----
// 読み取りの部品（/food/ocr-worker.js と /food/ocr/ の中。あわせて約17MB）は、はじめて使うときに1回だけ落として、この端末にしまう（次からは、電波がなくても使える）
var OCRV = 1, OCR_FILES = ["det.onnx","det.w8","det.qn","det.lo","det.sc","rec.onnx","rec.w16","dict.txt","ort-wasm-simd-threaded.wasm"], OCR_BYTES = 28230416, OCR_MB = 17;
var ocr = { p:null, w:null, n:0, cb:{} }, ph = { src:null, box:null, drag:null, busy:false, okDl:false };
function ocrCan(){ return !!(window.Worker && window.WebAssembly && window.OffscreenCanvas && window.createImageBitmap && window.fetch && window.Promise); }
function ocrHave(){ try{ return localStorage.getItem("car-focr") === String(OCRV); }catch(_){ return false; } }
function pump(rd, onb){ var parts = [], n = 0; function step(){ return rd.read().then(function(x){ if(x.done){ var out = new Uint8Array(n), at = 0; parts.forEach(function(p){ out.set(p, at); at += p.length; }); return out.buffer; } parts.push(x.value); n += x.value.length; onb(x.value.length); return step(); }); } return step(); }
function ocrFile(name, onb){
  var url = "/food/ocr/" + name + "?v=" + OCRV, box = null;
  var open = window.caches ? window.caches.open("msj-food-ocr-" + OCRV).then(function(c){ box = c; return c.match(url); }).catch(function(){ return null; }) : Promise.resolve(null);
  return open.then(function(hit){
    if(hit) return hit.arrayBuffer().then(function(b){ onb(b.byteLength); return b; });
    return fetch(url).then(function(r){
      if(!r.ok) throw new Error("http " + r.status);
      var keep = box ? r.clone() : null, body = (r.body && r.body.getReader) ? pump(r.body.getReader(), onb) : r.arrayBuffer().then(function(b){ onb(b.byteLength); return b; });
      return body.then(function(b){ return keep ? box.put(url, keep).catch(function(){}).then(function(){ return b; }) : b; });
    });
  });
}
function ocrCall(msg, tr, onp){ return new Promise(function(ok, ng){ var id = ++ocr.n; ocr.cb[id] = { ok: ok, ng: ng, p: onp }; msg.id = id; try{ ocr.w.postMessage(msg, tr || []); }catch(e){ delete ocr.cb[id]; ng(e); } }); }
function ocrReady(onp){
  if(ocr.p) return ocr.p;
  var got = 0, bytes = {}, i = 0;
  function next(){ if(i >= OCR_FILES.length) return Promise.resolve(); var n = OCR_FILES[i++]; return ocrFile(n, function(b){ got += b; if(onp) onp(Math.min(1, got / OCR_BYTES)); }).then(function(b){ bytes[n] = b; return next(); }); }
  ocr.p = next().then(function(){
    ocr.w = new Worker("/food/ocr-worker.js?v=" + VER());
    ocr.w.onmessage = function(e){ var d = e.data, c = ocr.cb[d.id]; if(!c) return; if(d.prog){ if(c.p) c.p(d.prog[0], d.prog[1]); return; } delete ocr.cb[d.id]; if(d.ok) c.ok(d); else c.ng(new Error(d.err || "ocr")); };
    ocr.w.onerror = function(){ Object.keys(ocr.cb).forEach(function(k){ var c = ocr.cb[k]; delete ocr.cb[k]; c.ng(new Error("worker")); }); };
    var U = function(n){ return new Uint8Array(bytes[n]); }, dict = new TextDecoder("utf-8").decode(bytes["dict.txt"]);
    var files = { det: { g: U("det.onnx"), w8: U("det.w8"), q: new Uint32Array(bytes["det.qn"]), lo: new Float32Array(bytes["det.lo"]), sc: new Float32Array(bytes["det.sc"]) }, rec: { g: U("rec.onnx"), w16: U("rec.w16") }, dict: dict, wasm: bytes["ort-wasm-simd-threaded.wasm"] };
    return ocrCall({ op:"init", base: location.origin + "/food/ocr/", files: files }, OCR_FILES.filter(function(n){ return n !== "dict.txt"; }).map(function(n){ return bytes[n]; }));
  }).then(function(){
    try{ localStorage.setItem("car-focr", String(OCRV)); }catch(_){}
    try{ if(window.caches) window.caches.keys().then(function(ks){ ks.forEach(function(k){ if(k.indexOf("msj-food-ocr-") === 0 && k !== "msj-food-ocr-" + OCRV) window.caches.delete(k); }); }); }catch(_){}
  }).catch(function(e){ ocr.p = null; if(ocr.w){ try{ ocr.w.terminate(); }catch(_){} ocr.w = null; } throw e; });
  return ocr.p;
}
function viaImg(file){ return new Promise(function(ok, ng){ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ URL.revokeObjectURL(u); ok(im); }; im.onerror = function(){ URL.revokeObjectURL(u); ng(new Error("img")); }; im.src = u; }); }
function loadImg(file){
  var p = window.createImageBitmap ? window.createImageBitmap(file, { imageOrientation:"from-image" }).catch(function(){ return viaImg(file); }) : viaImg(file);
  return p.then(function(bm){ var w0 = bm.naturalWidth || bm.width, h0 = bm.naturalHeight || bm.height, k = Math.min(1, 2600 / Math.max(w0, h0)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k)); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); if(bm.close) bm.close(); return c; });
}
function pmsg(s){ var m = $("fd_pmsg"); if(m) m.textContent = s; }
function pbar(v){ var b = $("fd_pbar"); if(b){ b.parentNode.hidden = false; b.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + "%"; } }
function cropDraw(){ var b = $("fd_cb"), x = ph.box; if(!b) return; b.style.left = (x.x0 * 100) + "%"; b.style.top = (x.y0 * 100) + "%"; b.style.width = ((x.x1 - x.x0) * 100) + "%"; b.style.height = ((x.y1 - x.y0) * 100) + "%"; }
function cropShow(){
  var pc = $("fd_pc"); if(!pc || !ph.src) return;
  var k = Math.min(1, 1000 / Math.max(ph.src.width, ph.src.height)); pc.width = Math.round(ph.src.width * k); pc.height = Math.round(ph.src.height * k); pc.getContext("2d").drawImage(ph.src, 0, 0, pc.width, pc.height); cropDraw();
}
function cropBind(){
  var el = $("fd_crop"); if(!el) return;
  el.onpointerdown = function(e){
    if(ph.busy) return; var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, b = ph.box, h = e.target && e.target.getAttribute ? e.target.getAttribute("data-h") : "";
    if(!h) h = (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) ? "mv" : ((y < (b.y0 + b.y1) / 2 ? "n" : "s") + (x < (b.x0 + b.x1) / 2 ? "w" : "e"));
    ph.drag = { h: h, x: x, y: y, b: { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 } }; try{ el.setPointerCapture(e.pointerId); }catch(_){} e.preventDefault();
  };
  el.onpointermove = function(e){
    var d = ph.drag; if(!d) return; var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, b = ph.box, o = d.b, M = 0.08, cl = function(v){ return Math.max(0, Math.min(1, v)); };
    if(d.h === "mv"){ var dx = Math.max(-o.x0, Math.min(1 - o.x1, x - d.x)), dy = Math.max(-o.y0, Math.min(1 - o.y1, y - d.y)); b.x0 = o.x0 + dx; b.x1 = o.x1 + dx; b.y0 = o.y0 + dy; b.y1 = o.y1 + dy; }
    else { if(d.h[0] === "n") b.y0 = Math.min(cl(y), b.y1 - M); else b.y1 = Math.max(cl(y), b.y0 + M); if(d.h[1] === "w") b.x0 = Math.min(cl(x), b.x1 - M); else b.x1 = Math.max(cl(x), b.x0 + M); }
    cropDraw(); e.preventDefault();
  };
  el.onpointerup = el.onpointercancel = function(){ ph.drag = null; };
}
function cropOpen(){
  ph.busy = false; ph.okDl = false;
  openModal('<div class="overlay" onclick="fdPhotoClose(event)"><div class="sheet" onclick="event.stopPropagation()" id="fd_photo"><div class="sheethead"><h2>'+esc(T("phTitle"))+'</h2><button class="xbtn" id="fd_px" aria-label="'+esc(t("close"))+'" onclick="fdPhotoClose()">✕</button></div>'
    + '<p class="fdmsg">'+esc(T("phHint"))+'</p><div class="fdcrop" id="fd_crop"><canvas id="fd_pc"></canvas><div class="fdcb" id="fd_cb"><u data-h="nw" style="left:0;top:0"></u><u data-h="ne" style="right:0;top:0"></u><u data-h="sw" style="left:0;bottom:0"></u><u data-h="se" style="right:0;bottom:0"></u></div></div>'
    + '<div class="fdbar" hidden><i id="fd_pbar"></i></div><p class="fdmsg" id="fd_pmsg" role="status"></p>'
    + '<div class="fdrow"><button type="button" class="fdcl" id="fd_prot" onclick="fdRotate()">'+svg(I_ROT)+'<span class="sr" style="margin-inline-start:6px">'+esc(T("phRotate"))+'</span></button><button type="button" class="fdgo" id="fd_pread" onclick="fdRead()">'+esc(T("phRead"))+'</button></div></div></div>');
  var rb = $("fd_prot"); if(rb){ rb.style.display = "flex"; rb.style.alignItems = "center"; }
  cropShow(); cropBind();
}
window.fdPick = function(camera){ var i = $(camera ? "fd_fcam" : "fd_fimg"); if(i){ i.value = ""; i.click(); } };
window.fdFile = function(inp){
  var f = inp && inp.files && inp.files[0]; if(!f) return;
  loadImg(f).then(function(c){ ph.src = c; ph.box = { x0:0, y0:0, x1:1, y1:1 }; cropOpen(); }, function(){ F.note = T("phFail"); render(); });
};
window.fdPhotoClose = function(ev){ if(ev && ev.target !== ev.currentTarget) return; if(ph.busy) return; ph.src = null; closeModal(); };
window.fdRotate = function(){
  if(ph.busy || !ph.src) return; var s = ph.src, c = document.createElement("canvas"); c.width = s.height; c.height = s.width; var g = c.getContext("2d"); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(s, 0, 0);
  ph.src = c; ph.box = { x0:0, y0:0, x1:1, y1:1 }; cropShow();
};
function cropBlob(){
  var s = ph.src, b = ph.box, x = Math.round(b.x0 * s.width), y = Math.round(b.y0 * s.height), w = Math.max(8, Math.round((b.x1 - b.x0) * s.width)), h = Math.max(8, Math.round((b.y1 - b.y0) * s.height)), c = document.createElement("canvas"); c.width = w; c.height = h;
  c.getContext("2d").drawImage(s, x, y, w, h, 0, 0, w, h);
  return new Promise(function(ok, ng){ try{ c.toBlob(function(bl){ if(bl) ok(bl); else ng(new Error("blob")); }, "image/jpeg", 0.95); }catch(e){ ng(e); } });
}
window.fdRead = function(){
  if(ph.busy || !ph.src) return;
  if(!ocrCan()){ pmsg(T("phUnsupported")); return; }
  var go = $("fd_pread"), rot = $("fd_prot");
  if(!ocrHave() && !ocr.p && !ph.okDl){ ph.okDl = true; pmsg(T("phDl", { n: OCR_MB })); if(go) go.textContent = T("phDlGo"); return; }
  ph.busy = true; if(go) go.disabled = true; if(rot) rot.disabled = true;
  var fail = function(msg){ ph.busy = false; if(go){ go.disabled = false; go.textContent = T("phRead"); } if(rot) rot.disabled = false; pmsg(msg); };
  pbar(0); pmsg(T("phDling", { p: 0 }));
  ocrReady(function(p){ pbar(p); pmsg(T("phDling", { p: Math.round(p * 100) })); }).then(function(){ pbar(0); pmsg(T("phReading", { a: 0, b: "…" })); return cropBlob(); })
  .then(function(bl){ return ocrCall({ op:"read", blob: bl }, [], function(d, n){ pbar(n ? d / n : 0); pmsg(T("phReading", { a: d, b: n })); }); })
  .then(function(r){
    var tx = String(r.text || "").trim(); if(!tx){ fail(T("phNoText")); return; }
    ph.busy = false; ph.src = null; F.text = tx.slice(0, 4000); F.src = "photo"; F.conf = r.conf; F.edit = false; F.prod = null; F.ver = null; F.offHalal = false; F.note = T("phFix");
    rerun(); closeModal(); render(); showRes();
  }).catch(function(){ fail(T("phFail")); });
};
// ---- 運営だけ：認証を確かめた商品（緑で出すもの）を、登録する・消す ----
// 緑は、ここに入れた商品だけ。認証の団体・範囲・確かめた日を、かならず入れる。期限がすぎたものは、緑にしない（サーバーと、この画面の両方で見る）
var adm = { items:null, st:0, msg:"" };
function admApi(method, q, body){
  return curToken().then(function(tok){ if(!tok) throw new Error("login");
    return fetch("/api/food" + (q || ""), { method: method, headers: { "Authorization": "Bearer " + tok, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(!r.ok) throw new Error(d.error || ("http " + r.status)); return d; }); });
}
function admLoad(){ adm.st = 1; admApi("GET", "?list=1").then(function(d){ adm.items = d.items || []; adm.st = 2; admPaint(); }, function(e){ adm.st = 3; adm.msg = "読めませんでした（" + e.message + "）"; admPaint(); }); }
function admPaint(){ var a = $("fd_adm"); if(a) a.outerHTML = admHtml(); }
function admHtml(){
  var today = new Date().toISOString().slice(0, 10), h = '<div class="card fdadm" id="fd_adm"><h3 style="margin:0 0 6px;font-size:15px">運営：認証を確かめた商品（緑で出す）</h3><p class="fdsrc" style="margin:0 0 10px">認証書やパッケージの認証マークを、自分の目で確かめた商品だけ、入れてください。うわさ・ネットの書きこみだけでは、入れません。期限がすぎると、緑では出なくなります。</p>';
  h += '<input id="fa_code" inputmode="numeric" maxlength="14" dir="ltr" placeholder="バーコードの数字（8〜14けた）" autocomplete="off"><input id="fa_name" maxlength="80" placeholder="商品の名前" autocomplete="off"><input id="fa_body" maxlength="80" placeholder="認証の団体（例：日本ムスリム協会）" autocomplete="off"><input id="fa_scope" maxlength="120" placeholder="認証の範囲（例：この商品・この工場の製品）" autocomplete="off"><input id="fa_no" maxlength="40" placeholder="認証番号（あれば）" autocomplete="off">'
    + '<label style="font-size:13px">確かめた日</label><input id="fa_at" type="date" value="'+today+'" max="'+today+'"><label style="font-size:13px">認証の期限（分かるとき）</label><input id="fa_until" type="date">'
    + '<textarea id="fa_ing" maxlength="2000" lang="ja" placeholder="原材料の文（あれば。パッケージのとおりに）"></textarea><input id="fa_src" maxlength="200" placeholder="確かめた方法（例：認証団体のサイト・パッケージの写真）。外には出ません" autocomplete="off">'
    + '<button type="button" class="fdgo" id="fa_save" style="width:100%" onclick="fdAdmSave()">登録する</button><p class="fdmsg" id="fa_msg" role="status" style="margin-top:8px">'+esc(adm.msg)+'</p>';
  if(adm.st === 0) h += '<button type="button" class="fdcl" id="fa_load" style="min-height:44px;border-radius:12px;padding:8px 14px;font-family:inherit;font-weight:700" onclick="fdAdmLoad()">登録した商品を見る</button>';
  else if(adm.st === 1) h += '<p class="fdsrc">読み込み中…</p>';
  else if(adm.items) h += '<p class="fdsrc" style="margin:6px 0">登録: '+adm.items.length+' 件</p>' + adm.items.map(function(x){ return '<div class="it"><span dir="auto"><b dir="ltr">'+esc(x.code)+'</b> '+esc(x.name)+'<br>'+esc(x.body)+' ／ '+esc(x.at)+(x.until ? ' 〜 '+esc(x.until) : '')+'</span><button type="button" class="fdcl" style="min-height:40px;border-radius:10px;padding:6px 12px;font-family:inherit" onclick="fdAdmDel(\''+esc(x.code)+'\')">消す</button></div>'; }).join("");
  return h + '</div>';
}
window.fdAdmLoad = admLoad;
window.fdAdmSave = function(){
  var v = function(id){ var e = $(id); return e ? e.value.trim() : ""; }, b = { code: v("fa_code").replace(/[^0-9]/g, ""), name: v("fa_name"), body: v("fa_body"), scope: v("fa_scope"), no: v("fa_no"), at: v("fa_at"), until: v("fa_until"), ingredients: v("fa_ing"), src: v("fa_src") }, m = $("fa_msg");
  if(!eanOk(b.code)){ if(m) m.textContent = "バーコードの数字が、正しくありません。"; return; }
  if(b.name.length < 2 || b.body.length < 2 || b.scope.length < 2 || !b.at){ if(m) m.textContent = "名前・認証の団体・範囲・確かめた日は、かならず入れてください。"; return; }
  var s = $("fa_save"); if(s) s.disabled = true;
  admApi("POST", "", b).then(function(){ adm.msg = "登録しました（" + b.code + "）。出るまで、10分ほどかかることがあります。"; admLoad(); }, function(e){ if(s) s.disabled = false; if(m) m.textContent = "登録できませんでした（" + e.message + "）"; });
};
window.fdAdmDel = function(code){ if(!window.confirm(code + " を消しますか？")) return; admApi("DELETE", "?code=" + encodeURIComponent(code)).then(function(){ adm.msg = "消しました（" + code + "）。"; admLoad(); }, function(e){ adm.msg = "消せませんでした（" + e.message + "）"; admPaint(); }); };
})();
