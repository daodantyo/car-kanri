// MUSLIM SUPPORT JAPAN — 自動車の3つのページ（2026-12-20）
//   stock    … 在庫と利益（「仕入れ」に入れたものに、印・かかった経費・売った値段を足して、1つごとの利益を出す）
//   cardue   … 車検・保険の期限（車ごとに、車検・自賠責保険・任意保険の期限。近いものは、TOP にお知らせ）
//   carwords … 車のことば（車検証・オークション表・整備・手続きの言葉の説明。10の言葉）
// このファイルは、index.html が、上のページを開いたときに読み込む（carxHtml）。
// 言葉は、/car/l-xx.js（いまの言葉と、英語。英語は、足りない文のため）。window.__CARL[xx] = { ui:{…}, w:{…} }
// index.html の中のものを使う: db・lang・ui・t・esc・yen・save・render・openModal・closeModal・askDel・needLogin・todayStr・fmtDay・openVForm・
//   carxLoad・carxErrHtml・CARX_VER・CARX_TABS・carDueDays・CARDUE_KINDS
// 記録の入れ物:
//   db.vehicles（前からある「仕入れ」）に足す項目 … st: "deal"（商談中）/ "sold"（売れた）/ なし（在庫）・costs: [{ n:名前, a:金額 }]・sold: 売った値段・soldDate: 売った日
//   db.cardue … { id, name, plate, shaken, jibai, nini, memo }（日付は "2027-01-02" の形。入れていないものは、空）

var CXL = window.__CARL = window.__CARL || {};
var cxLangSt = {};   // 言葉のファイル: 1 読み込み中 / 2 できた / 3 だめ
function cxNeed(l){
  if(CXL[l]){ cxLangSt[l] = 2; return true; }
  if(cxLangSt[l]===3) return true;   // 読めなかった（英語か日本語で出す）
  if(!cxLangSt[l]){
    cxLangSt[l] = 1;
    carxLoad("/car/l-"+l+".js?v="+CARX_VER, function(ok){ cxLangSt[l] = (ok && CXL[l]) ? 2 : 3; if(CARX_TABS[ui.tab]) render(); });
  }
  return false;
}
function cxReady(){ var a = cxNeed("en"), b = (lang==="en") ? true : cxNeed(lang); return a && b; }
function cx(k){
  var a = CXL[lang], b = CXL.en, c = CXL.ja;
  if(a && a.ui && a.ui[k]!=null) return a.ui[k];
  if(b && b.ui && b.ui[k]!=null) return b.ui[k];
  return (c && c.ui && c.ui[k]!=null) ? c.ui[k] : k;
}
function cxFill(s, o){ s = String(s); Object.keys(o).forEach(function(k){ s = s.split("{"+k+"}").join(String(o[k])); }); return (typeof carxOne==="function") ? carxOne(s) : s; }   // carxOne: 英語の「1 days」→「1 day」（index.html）

// ページの入口（index.html の carxHtml から）
function carxPage(tab){
  if(!cxReady()) return '<div class="empty" id="carx_wait">'+esc(t("loading"))+'</div>';
  if(!CXL[lang] && !CXL.en){ cxLangSt = {}; return carxErrHtml(); }   // 言葉のファイルが、1つも読めなかった
  cxCss();
  return tab==="stock" ? cxStockHtml() : (tab==="cardue" ? cxDueHtml() : cxWordsHtml());
}

var cxCssDone = false;
function cxCss(){
  if(cxCssDone) return; cxCssDone = true;
  var s = document.createElement("style"); s.id = "cxcss";
  s.textContent = [
    ".cxsum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;text-align:center;padding:14px 8px;margin-bottom:8px}",
    ".cxsum .l{font-size:12px;color:#64748b;line-height:1.3}",
    ".cxsum .n{font-size:17px;font-weight:800;color:#0b4d33;line-height:1.3;overflow-wrap:anywhere}",
    ".cxsum .n.big{font-size:20px}.cxsum .n.pos{color:#047857}.cxsum .n.neg{color:#b91c1c}",
    ".cxnote{font-size:12px;color:#64748b;margin:0 4px 12px;line-height:1.5}",
    ".cxpills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}",
    ".cxpill{min-height:40px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:999px;padding:7px 14px;font-family:inherit;font-size:13px;font-weight:700;line-height:1.3;cursor:pointer}",
    ".cxpill.on{background:#0b4d33;border-color:#0b4d33;color:#fff}",
    ".cxcard .vtop{gap:8px}.cxcard .vmodel,.cxcard .vgrade{overflow-wrap:anywhere}",
    ".cxchip{flex:none;font-size:13px;font-weight:700;padding:4px 12px}",
    ".cxrows{margin-top:10px}",
    ".cxrow{display:flex;justify-content:space-between;gap:12px;font-size:15px;color:#475569;padding:3px 0}",
    ".cxrow span:first-child{min-width:0;overflow-wrap:anywhere}.cxrow span:last-child{flex:none;font-variant-numeric:tabular-nums}",
    ".cxrow.b{font-weight:700;color:#1e293b}",
    ".cxprofit{display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:start;color:#047857}",
    ".cxprofit.neg{color:#b91c1c}",
    ".cxprofit span:first-child{font-size:15px;font-weight:700}.cxprofit span:last-child{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}",
    ".cxbtns{display:flex;gap:8px;margin-top:10px}",
    ".cxb{flex:1 1 0;min-width:0;min-height:44px;border:none;background:#f1f5f9;color:#334155;border-radius:12px;padding:10px 6px;font-family:inherit;font-size:14px;font-weight:700;line-height:1.3;cursor:pointer;overflow-wrap:anywhere}",
    ".cxb.on{background:#0b4d33;color:#fff}",
    ".cxlink{display:block;width:100%;min-height:40px;margin-top:6px;border:none;background:none;color:#1d4ed8;font-family:inherit;font-size:14px;font-weight:600;line-height:1.3;cursor:pointer;text-decoration:underline}",
    ".cxsub{font-size:15px;font-weight:700;color:#0f172a;margin:-6px 0 12px;overflow-wrap:anywhere}",
    ".cxcl{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:15px;color:#1e293b}",
    ".cxcl span:first-child{min-width:0;overflow-wrap:anywhere}.cxcl .r{flex:none;display:flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums}",
    ".cxcl .del{margin:0}",
    ".cxct{display:flex;justify-content:space-between;gap:8px;font-size:15px;font-weight:700;color:#0b4d33;padding:8px 0 14px}",
    ".cxgrey{background:#e2e8f0;color:#1e293b;margin-top:8px}",
    ".cxdue{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #f1f5f9}",
    ".cxdue .k{font-size:15px;font-weight:700;color:#1e293b;overflow-wrap:anywhere}.cxdue .d{font-size:13px;color:#64748b}",
    ".cxday{flex:none;max-width:58%;font-size:15px;font-weight:800;border-radius:999px;padding:5px 12px;text-align:center;line-height:1.3}",
    ".cxday.ok{color:#047857;background:#d1fae5}.cxday.soon{color:#9a3412;background:#ffedd5}.cxday.over{color:#fff;background:#b91c1c}",
    ".cxducard .vtop{margin-bottom:8px;gap:8px}.cxducard .vmodel,.cxducard .vgrade{overflow-wrap:anywhere}",
    ".cxmemo{font-size:13.5px;color:#475569;border-top:1px solid #f1f5f9;padding-top:8px;overflow-wrap:anywhere;white-space:pre-wrap}",
    ".cxacts{flex:none;display:flex;align-items:center;gap:2px}",
    ".cxedit{min-height:40px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:6px 12px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer}",
    ".cxsearch{margin-bottom:10px}",
    ".cxcount{font-size:12.5px;color:#64748b;margin:0 4px 8px}",
    ".cxjp{font-size:21px;font-weight:700;color:#0f172a;line-height:1.35;overflow-wrap:anywhere}",
    ".cxyomi{font-size:13px;color:#64748b;margin-top:2px;overflow-wrap:anywhere}",
    ".cxdef{font-size:16px;line-height:1.65;color:#1e293b;margin-top:8px;overflow-wrap:anywhere}",
    ".cxcat{display:inline-block;font-size:11.5px;font-weight:700;color:#0369a1;background:#e0f2fe;border-radius:999px;padding:2px 9px;margin-bottom:6px}",
    "html[dir=rtl] .cxjp,html[dir=rtl] .cxyomi{text-align:right}"
  ].join("\n");
  document.head.appendChild(s);
}

// ---- 共通の小さな道具 ----
function cxNum(v){ v = Number(v); return isFinite(v) ? v : 0; }
function cxMoney(n){ n = cxNum(n); return (n<0 ? "\u2212" : "") + yen(Math.abs(n)); }   // マイナスは「−¥1,000」
function cxDateText(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||"")); if(!m) return "";
  if(lang==="ja") return (+m[1])+"年"+(+m[2])+"月"+(+m[3])+"日";
  var s = ""; try { s = fmtDay(new Date(Date.UTC(+m[1], +m[2]-1, +m[3])), true, true); } catch(_){}
  return s || String(iso);
}
function cxIdOf(el){ var c = el && el.closest ? el.closest("[data-id]") : null; return c ? c.getAttribute("data-id") : ""; }
function cxFind(list, id){ list = list || []; for(var i=0;i<list.length;i++){ if(String(list[i].id)===String(id)) return list[i]; } return null; }

// ====== ① 在庫と利益 ======
function cxSt(v){ return v.st==="sold" ? "sold" : (v.st==="deal" ? "deal" : "stock"); }
function cxCosts(v){ return (Array.isArray(v.costs) ? v.costs : []).filter(function(c){ return c && typeof c==="object"; }); }
function cxCostSum(v){ return cxCosts(v).reduce(function(s,c){ return s + cxNum(c.a); }, 0); }
function cxProfit(v){ return cxNum(v.sold) - cxNum(v.cost) - cxCostSum(v); }
function cxSetF(f){ ui.cxF = f; render(); }
function cxStockHtml(){
  var all = (db.vehicles||[]).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
  var ym = todayStr().slice(0,7), nStock = 0, value = 0, month = 0;
  all.forEach(function(v){
    if(cxSt(v)==="sold"){ if(String(v.soldDate||"").slice(0,7)===ym) month += cxProfit(v); }
    else { nStock++; value += cxNum(v.cost); }
  });
  var f = ui.cxF || "all";
  var list = all.filter(function(v){ return f==="all" || cxSt(v)===f; });
  var h = '<div class="listhead">'+esc(t("tabStock"))+'</div>';
  h += '<div class="card advlead" id="cx_stlead">'+esc(cx("stLead"))+'</div>';
  h += '<div class="card cxsum" id="cx_sum">'
    + '<div><div class="l">'+esc(cx("stSumStock"))+'</div><div class="n big" id="cx_s1">'+esc(cxFill(cx("stCount"), { n:nStock }))+'</div></div>'
    + '<div><div class="l">'+esc(cx("stSumValue"))+'</div><div class="n" id="cx_s2" dir="ltr">'+esc(yen(value))+'</div></div>'
    + '<div><div class="l">'+esc(cx("stSumMonth"))+'</div><div class="n '+(month<0 ? "neg" : "pos")+'" id="cx_s3" dir="ltr">'+esc((month>0 ? "+" : "")+cxMoney(month))+'</div></div></div>';
  h += '<div class="cxnote">'+esc(cx("stValueNote"))+'</div>';
  h += '<div class="cxpills" id="cx_filter" role="group">';
  [["all","stAll"],["stock","stStock"],["deal","stDeal"],["sold","stSold"]].forEach(function(x){
    h += '<button type="button" class="cxpill'+(f===x[0] ? " on" : "")+'" aria-pressed="'+(f===x[0])+'" data-f="'+x[0]+'" onclick="cxSetF(\''+x[0]+'\')">'+esc(cx(x[1]))+'</button>';
  });
  h += '</div><div id="cx_list">';
  if(!all.length) h += '<div class="empty" id="cx_none">'+esc(cx("stNone"))+'</div>';
  else if(!list.length) h += '<div class="empty" id="cx_none">'+esc(cx("stNoneF"))+'</div>';
  list.forEach(function(v){ h += cxStockCard(v); });
  h += '</div>';   // 「＋ 仕入れを追加」は、画面の下の、いつものボタン（carxFab）
  return h;
}
function cxStockCard(v){
  var st = cxSt(v), cs = cxCosts(v), sum = cxCostSum(v);
  var chip = st==="sold" ? ["emerald","stSold"] : (st==="deal" ? ["amber","stDeal"] : ["sky","stStock"]);
  var names = cs.map(function(c){ return String(c.n||"").trim(); }).filter(function(x){ return !!x; });
  var nm = names.slice(0,3).join(lang==="ja" ? "・" : ", ") + (names.length>3 ? " …" : "");
  var row = function(a, b, cls){ return '<div class="cxrow'+(cls ? " "+cls : "")+'"><span>'+esc(a)+'</span><span dir="ltr">'+esc(b)+'</span></div>'; };
  var h = '<div class="vcard cxcard" data-id="'+esc(String(v.id))+'" data-st="'+st+'"><div class="vtop"><div><div class="vmodel">'+esc(v.model)+'</div>'
    + (v.grade ? '<div class="vgrade">'+esc(v.grade)+'</div>' : '')+'</div><span class="chip '+chip[0]+' cxchip">'+esc(cx(chip[1]))+'</span></div>';
  h += '<div class="cxrows">' + row(cx("stCost"), yen(v.cost)) + row(cx("stCosts") + (nm ? (lang==="ja" ? "（"+nm+"）" : " ("+nm+")") : ""), yen(sum));
  if(st==="sold"){
    h += row(cx("stSoldPrice"), yen(v.sold)) + (v.soldDate ? '<div class="cxrow"><span>'+esc(cx("stSoldDate"))+'</span><span>'+esc(cxDateText(v.soldDate))+'</span></div>' : '') + '</div>';
    var p = cxProfit(v);
    h += '<div class="vcost cxprofit'+(p<0 ? " neg" : "")+'"><span>'+esc(cx("stProfit"))+'</span><span dir="ltr">'+esc((p>0 ? "+" : "")+cxMoney(p))+'</span></div>';
    h += '<div class="cxbtns"><button type="button" class="cxb" data-a="cost" onclick="cxCostOpen(this)">'+esc(cx("stAddCost"))+'</button>'
      + '<button type="button" class="cxb" data-a="sale" onclick="cxSaleOpen(this)">'+esc(cx("stEditSale"))+'</button></div>'
      + '<button type="button" class="cxlink" data-a="back" onclick="cxUnsell(this)">'+esc(cx("stToStock"))+'</button>';
  } else {
    h += row(cx("stSoFar"), yen(cxNum(v.cost)+sum), "b") + '</div>';
    h += '<div class="cxbtns"><button type="button" class="cxb" data-a="cost" onclick="cxCostOpen(this)">'+esc(cx("stAddCost"))+'</button>'
      + '<button type="button" class="cxb on" data-a="sale" onclick="cxSaleOpen(this)">'+esc(cx("stMarkSold"))+'</button></div>'
      + '<button type="button" class="cxlink" data-a="st" onclick="cxSetSt(this,\''+(st==="deal" ? "" : "deal")+'\')">'+esc(cx(st==="deal" ? "stToStock" : "stToDeal"))+'</button>';
  }
  return h + '</div>';
}
function cxSetSt(el, st){
  if(needLogin()) return;
  var v = cxFind(db.vehicles, cxIdOf(el)); if(!v) return;
  if(st==="deal") v.st = "deal"; else delete v.st;
  save(); render();
}
function cxUnsell(el){
  if(needLogin()) return;
  var v = cxFind(db.vehicles, cxIdOf(el)); if(!v) return;
  if(!confirm(cx("stCfBack"))) return;
  delete v.st; delete v.sold; delete v.soldDate;
  save(); render();
}
// かかった経費（足す・消す）。閉じたとき、ページを描き直す
var cxCur = "";
function cxCostListHtml(v){
  var cs = cxCosts(v), h = "";
  if(!cs.length) return '<div class="cxnote" id="cx_cnone">'+esc(cx("stCostNone"))+'</div>';
  cs.forEach(function(c, i){
    h += '<div class="cxcl"><span>'+esc(String(c.n||""))+'</span><span class="r"><span dir="ltr">'+esc(yen(c.a))+'</span>'
      + '<button type="button" class="del" aria-label="delete" onclick="cxCostDel('+i+')">🗑</button></span></div>';
  });
  return h + '<div class="cxct"><span>'+esc(cx("stCostTotal"))+'</span><span dir="ltr" id="cx_ctotal">'+esc(yen(cxCostSum(v)))+'</span></div>';
}
function cxCostOpen(el){
  if(needLogin()) return;
  var v = cxFind(db.vehicles, cxIdOf(el)); if(!v) return;
  cxCur = String(v.id);
  openModal('<div class="overlay" onclick="cxCostClose(event)"><div class="sheet" id="cx_costsheet" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>'+esc(cx("stCostTitle"))+'</h2><button class="xbtn" aria-label="close" onclick="cxCostClose()">✕</button></div>'
    + '<div class="cxsub">'+esc(v.model)+'</div>'
    + '<div id="cx_costlist">'+cxCostListHtml(v)+'</div>'
    + '<label for="cx_cn">'+esc(cx("stCostName"))+'</label><input type="text" id="cx_cn" maxlength="60" placeholder="'+esc(cx("stCostNamePh"))+'">'
    + '<label for="cx_ca">'+esc(cx("stCostAmt"))+'</label><div class="yeninput"><span>¥</span><input type="number" inputmode="numeric" id="cx_ca" placeholder="0"></div>'
    + '<button type="button" class="submit dark" id="cx_cadd" onclick="cxCostAdd()">'+esc(cx("stCostAdd"))+'</button>'
    + '<button type="button" class="submit cxgrey" id="cx_cclose" onclick="cxCostClose()">'+esc(cx("stClose"))+'</button>'
    + '</div></div>');
}
function cxCostAdd(){
  var v = cxFind(db.vehicles, cxCur); if(!v) return;
  var n = document.getElementById("cx_cn").value.trim(), raw = document.getElementById("cx_ca").value, a = Number(raw);
  if(!n){ alert(cx("stAlCostName")); return; }
  if(raw==="" || !isFinite(a) || a<=0){ alert(cx("stAlCostAmt")); return; }
  if(cxCosts(v).length >= 50){ alert(mx("m22")); return; }   // 前の経費を、だまって消さない
  v.costs = cxCosts(v); v.costs.push({ n:n.slice(0,60), a:Math.round(a) });
  save();
  document.getElementById("cx_costlist").innerHTML = cxCostListHtml(v);
  document.getElementById("cx_cn").value = ""; document.getElementById("cx_ca").value = "";
}
function cxCostDel(i){
  var v = cxFind(db.vehicles, cxCur); if(!v) return;
  if(!askDel()) return;
  var cs = cxCosts(v); cs.splice(i, 1);
  if(cs.length) v.costs = cs; else delete v.costs;
  save();
  var box = document.getElementById("cx_costlist"); if(box) box.innerHTML = cxCostListHtml(v);
}
function cxCostClose(ev){ if(ev && ev.target!==ev.currentTarget) return; closeModal(); cxCur = ""; if(CARX_TABS[ui.tab]) render(); }
// 売れた（売った値段と、売った日）
function cxSaleOpen(el){
  if(needLogin()) return;
  var v = cxFind(db.vehicles, cxIdOf(el)); if(!v) return;
  cxCur = String(v.id);
  var sold = cxSt(v)==="sold";
  openModal('<div class="overlay" onclick="closeModal(event)"><div class="sheet" id="cx_salesheet" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>'+esc(cx("stSaleTitle"))+'</h2><button class="xbtn" aria-label="close" onclick="closeModal()">✕</button></div>'
    + '<div class="cxsub">'+esc(v.model)+'</div>'
    + '<label for="cx_sp">'+esc(cx("stSoldPrice"))+'</label><div class="yeninput"><span>¥</span><input type="number" inputmode="numeric" id="cx_sp" placeholder="0" value="'+(sold ? esc(String(cxNum(v.sold))) : "")+'"></div>'
    + '<label for="cx_sd">'+esc(cx("stSoldDate"))+'</label><input type="date" id="cx_sd" value="'+esc(sold && v.soldDate ? String(v.soldDate) : todayStr())+'">'
    + '<button type="button" class="submit dark" id="cx_ssave" onclick="cxSaleSave()">'+esc(cx("stSaleSave"))+'</button>'
    + '</div></div>');
}
function cxSaleSave(){
  var v = cxFind(db.vehicles, cxCur); if(!v) return;
  var raw = document.getElementById("cx_sp").value, p = Number(raw), d = document.getElementById("cx_sd").value;
  if(raw==="" || !isFinite(p) || p<0){ alert(cx("stAlPrice")); return; }
  v.st = "sold"; v.sold = Math.round(p); v.soldDate = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr();
  cxCur = "";
  save(); closeModal(); render();
}

// ====== ② 車検・保険の期限 ======
function cxDueMin(c){ var m = null; CARDUE_KINDS.forEach(function(k){ var n = carDueDays(c[k]); if(n!==null && (m===null || n<m)) m = n; }); return m; }
function cxDayPill(n){
  var cls = n<0 ? "over" : (n<=30 ? "soon" : "ok");
  var txt = n<0 ? cxFill(cx("duOver"), { n:-n }) : (n===0 ? cx("duToday") : cxFill(cx("duLeft"), { n:n }));
  return '<span class="cxday '+cls+'" data-n="'+n+'">'+esc(txt)+'</span>';
}
function cxDueHtml(){
  var list = (db.cardue||[]).slice().sort(function(a,b){
    var x = cxDueMin(a), y = cxDueMin(b);
    if(x===null && y===null) return 0; if(x===null) return 1; if(y===null) return -1; return x - y;
  });
  var h = '<div class="listhead">'+esc(t("tabDue"))+'</div>';
  h += '<div class="card advlead" id="cx_dulead">'+esc(cx("duLead"))+'<div class="free">'+esc(cx("duNote"))+'</div></div>';
  h += '<div id="cx_dulist">';
  if(!list.length) h += '<div class="empty" id="cx_dunone">'+esc(cx("duNone"))+'</div>';
  list.forEach(function(c){
    var rows = CARDUE_KINDS.map(function(k){ return { k:k, iso:c[k], n:carDueDays(c[k]) }; }).filter(function(r){ return r.n!==null; }).sort(function(a,b){ return a.n - b.n; });
    h += '<div class="vcard cxducard" data-id="'+esc(String(c.id))+'"><div class="vtop"><div><div class="vmodel">'+esc(c.name)+'</div>'
      + (c.plate ? '<div class="vgrade" dir="auto">'+esc(c.plate)+'</div>' : '')+'</div>'
      + '<div class="cxacts"><button type="button" class="cxedit" onclick="cxDueOpen(this)">'+esc(cx("duEdit"))+'</button>'
      + '<button type="button" class="del" aria-label="delete" onclick="cxDueDel(this)">🗑</button></div></div>';
    rows.forEach(function(r){
      h += '<div class="cxdue" data-k="'+r.k+'"><div><div class="k">'+esc(t("dueK_"+r.k))+'</div><div class="d">'+esc(cxDateText(r.iso))+'</div></div>'+cxDayPill(r.n)+'</div>';
    });
    if(c.memo) h += '<div class="cxmemo">'+esc(c.memo)+'</div>';
    h += '</div>';
  });
  h += '</div>';   // 「＋ 車を追加」は、画面の下の、いつものボタン（carxFab）
  return h;
}
function cxDueOpen(el){
  if(needLogin()) return;
  var c = el ? cxFind(db.cardue, cxIdOf(el)) : null;
  cxCur = c ? String(c.id) : "";
  var val = function(k){ return c && c[k] ? esc(String(c[k])) : ""; };
  openModal('<div class="overlay" onclick="closeModal(event)"><div class="sheet" id="cx_duesheet" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>'+esc(cx(c ? "duFormEdit" : "duFormAdd"))+'</h2><button class="xbtn" aria-label="close" onclick="closeModal()">✕</button></div>'
    + '<label for="cx_dn">'+esc(cx("duName"))+'</label><input type="text" id="cx_dn" maxlength="60" placeholder="'+esc(cx("duNamePh"))+'" value="'+val("name")+'">'
    + '<label for="cx_dp">'+esc(cx("duPlate"))+'</label><input type="text" id="cx_dp" maxlength="40" dir="auto" placeholder="'+esc(cx("duPlatePh"))+'" value="'+val("plate")+'">'
    + '<label for="cx_d_shaken">'+esc(cx("duShaken"))+'</label><input type="date" id="cx_d_shaken" value="'+val("shaken")+'">'
    + '<label for="cx_d_jibai">'+esc(cx("duJibai"))+'</label><input type="date" id="cx_d_jibai" value="'+val("jibai")+'">'
    + '<label for="cx_d_nini">'+esc(cx("duNini"))+'</label><input type="date" id="cx_d_nini" value="'+val("nini")+'">'
    + '<label for="cx_dm">'+esc(cx("duMemo"))+'</label><input type="text" id="cx_dm" maxlength="200" value="'+val("memo")+'">'
    + '<button type="button" class="submit dark" id="cx_dsave" onclick="cxDueSave()">'+esc(cx("duSave"))+'</button>'
    + '</div></div>');
}
function cxDueSave(){
  var g = function(id){ var e = document.getElementById(id); return e ? e.value.trim() : ""; };
  var name = g("cx_dn"); if(!name){ alert(cx("duAlName")); return; }
  var rec = { name:name.slice(0,60) }, any = false;
  var plate = g("cx_dp"); if(plate) rec.plate = plate.slice(0,40);
  CARDUE_KINDS.forEach(function(k){ var d = g("cx_d_"+k); if(/^\d{4}-\d{2}-\d{2}$/.test(d)){ rec[k] = d; any = true; } });
  if(!any){ alert(cx("duAlDate")); return; }
  var memo = g("cx_dm"); if(memo) rec.memo = memo.slice(0,200);
  if(!Array.isArray(db.cardue)) db.cardue = [];
  var old = cxCur ? cxFind(db.cardue, cxCur) : null;
  if(old){ rec.id = old.id; db.cardue[db.cardue.indexOf(old)] = rec; }
  else { rec.id = Date.now(); db.cardue.push(rec); }
  cxCur = "";
  save(); closeModal(); render();
}
function cxDueDel(el){
  if(needLogin()) return;
  var id = cxIdOf(el); if(!cxFind(db.cardue, id)) return;
  if(!askDel()) return;
  db.cardue = db.cardue.filter(function(c){ return String(c.id)!==String(id); });
  save(); render();
}

// ====== ③ 車のことば ======
// [ id, 種類（doc 車検証 / auc オークション表 / fix 整備 / proc 手続き）, 日本語, よみ, ローマ字 ]。説明は、/car/l-xx.js の w
var CXW = [
  ["shakensho","doc","自動車検査証（車検証）","じどうしゃけんさしょう（しゃけんしょう）","jidōsha kensashō (shakenshō)"],
  ["denshi","doc","電子車検証","でんししゃけんしょう","denshi shakenshō"],
  ["toroku","doc","登録番号（ナンバー）","とうろくばんごう","tōroku bangō"],
  ["shodo","doc","初度登録年月","しょどとうろくねんげつ","shodo tōroku nengetsu"],
  ["shadai","doc","車台番号","しゃだいばんごう","shadai bangō"],
  ["katashiki","doc","型式","かたしき","katashiki"],
  ["gendoki","doc","原動機の型式","げんどうきのかたしき","gendōki no katashiki"],
  ["shoyusha","doc","所有者","しょゆうしゃ","shoyūsha"],
  ["shiyosha","doc","使用者","しようしゃ","shiyōsha"],
  ["honkyo","doc","使用の本拠の位置","しようのほんきょのいち","shiyō no honkyo no ichi"],
  ["manryo","doc","有効期間の満了する日","ゆうこうきかんのまんりょうするひ","yūkō kikan no manryō suru hi"],
  ["jikayo","doc","自家用・事業用の別","じかよう・じぎょうようのべつ","jikayō / jigyōyō no betsu"],
  ["haikiryo","doc","総排気量","そうはいきりょう","sōhaikiryō"],
  ["juryo","doc","車両重量","しゃりょうじゅうりょう","sharyō jūryō"],
  ["sojuryo","doc","車両総重量","しゃりょうそうじゅうりょう","sharyō sōjūryō"],
  ["teiin","doc","乗車定員","じょうしゃていいん","jōsha teiin"],
  ["sekisai","doc","最大積載量","さいだいせきさいりょう","saidai sekisairyō"],
  ["kyorikei","doc","走行距離計表示値","そうこうきょりけいひょうじち","sōkō kyorikei hyōjichi"],
  ["shuppin","auc","出品票（オークション表）","しゅっぴんひょう","shuppinhyō"],
  ["hyokaten","auc","評価点","ひょうかてん","hyōkaten"],
  ["naigai","auc","内装評価・外装評価","ないそうひょうか・がいそうひょうか","naisō hyōka / gaisō hyōka"],
  ["shufuku","auc","修復歴","しゅうふくれき","shūfukureki"],
  ["rten","auc","R点・RA点","アールてん・アールエーてん","āru-ten / āru-ē-ten"],
  ["soko","auc","走行距離","そうこうきょり","sōkō kyori"],
  ["meter","auc","メーター交換・走行不明","メーターこうかん・そうこうふめい","mētā kōkan / sōkō fumei"],
  ["kizu_a","auc","A1・A2・A3","キズ","kizu"],
  ["kizu_u","auc","U1・U2・U3","ヘコミ","hekomi"],
  ["kizu_b","auc","B1・B2・B3","キズのあるヘコミ","kizu no aru hekomi"],
  ["kizu_w","auc","W1・W2・W3","板金のあと（波）","bankin no ato (nami)"],
  ["kizu_s","auc","S・C","サビ・腐食","sabi / fushoku"],
  ["kizu_x","auc","X・XX","交換","kōkan"],
  ["kizu_y","auc","Y・G","ワレ・ガラスのキズ","ware / garasu no kizu"],
  ["oneowner","auc","ワンオーナー","ワンオーナー","wan ōnā"],
  ["kirokubo","auc","記録簿（点検整備記録簿）","きろくぼ","kirokubo"],
  ["kansui","auc","冠水車","かんすいしゃ","kansuisha"],
  ["shakenzan","auc","車検残","しゃけんざん","shaken-zan"],
  ["rakusatsu","auc","落札","らくさつ","rakusatsu"],
  ["ryusatsu","auc","流札","りゅうさつ","ryūsatsu"],
  ["shaken","fix","車検（継続検査）","しゃけん（けいぞくけんさ）","shaken (keizoku kensa)"],
  ["hotei","fix","法定点検（12か月点検）","ほうていてんけん","hōtei tenken"],
  ["bankin","fix","板金塗装","ばんきんとそう","bankin tosō"],
  ["oil","fix","オイル交換","オイルこうかん","oiru kōkan"],
  ["pad","fix","ブレーキパッド","ブレーキパッド","burēki paddo"],
  ["battery","fix","バッテリー","バッテリー","batterī"],
  ["timing","fix","タイミングベルト","タイミングベルト","taimingu beruto"],
  ["mizo","fix","タイヤの溝","タイヤのみぞ","taiya no mizo"],
  ["mitsumori","fix","見積書","みつもりしょ","mitsumorisho"],
  ["kochin","fix","工賃","こうちん","kōchin"],
  ["junsei","fix","純正部品","じゅんせいぶひん","junsei buhin"],
  ["shagai","fix","社外品","しゃがいひん","shagaihin"],
  ["rebuilt","fix","リビルト品","リビルトひん","ribiruto-hin"],
  ["meigi","proc","名義変更（移転登録）","めいぎへんこう（いてんとうろく）","meigi henkō (iten tōroku)"],
  ["ichiji","proc","一時抹消登録","いちじまっしょうとうろく","ichiji masshō tōroku"],
  ["eikyu","proc","永久抹消登録","えいきゅうまっしょうとうろく","eikyū masshō tōroku"],
  ["yushutsu","proc","輸出抹消仮登録","ゆしゅつまっしょうかりとうろく","yushutsu masshō kari-tōroku"],
  ["shako","proc","車庫証明（自動車保管場所証明書）","しゃこしょうめい","shako shōmei"],
  ["jibai","proc","自賠責保険","じばいせきほけん","jibaiseki hoken"],
  ["nini","proc","任意保険","にんいほけん","nin'i hoken"],
  ["zei","proc","自動車税（種別割）","じどうしゃぜい","jidōsha-zei"],
  ["juryozei","proc","自動車重量税","じどうしゃじゅうりょうぜい","jidōsha jūryō-zei"],
  ["recycle","proc","リサイクル券","リサイクルけん","risaikuru-ken"],
  ["joto","proc","譲渡証明書","じょうとしょうめいしょ","jōto shōmeisho"],
  ["ininjo","proc","委任状","いにんじょう","ininjō"],
  ["inkan","proc","印鑑証明書","いんかんしょうめいしょ","inkan shōmeisho"],
  ["rikuun","proc","陸運局（運輸支局）","りくうんきょく（うんゆしきょく）","rikuunkyoku (un'yu shikyoku)"],
  ["kari","proc","仮ナンバー（臨時運行許可）","かりナンバー","kari nambā"]
];
// さがす文字をそろえる（同じ字でも、打ち方で中身が2通りある字がある＝ベンガル語の য় など。normalize で、1つにそろえる）
function cxNorm(s){ s = String(s||""); try { if(s.normalize) s = s.normalize("NFC"); } catch(e){} return s; }
function cxPlain(s){ return cxNorm(s).toLowerCase().replace(/[āâ]/g,"a").replace(/[īî]/g,"i").replace(/[ūû]/g,"u").replace(/[ēê]/g,"e").replace(/[ōô]/g,"o").replace(/['’ʻʼ\s\-‐・,.()（）]/g,""); }
function cxDef(id){
  var a = CXL[lang], b = CXL.en, c = CXL.ja;
  if(a && a.w && a.w[id]) return a.w[id];
  if(b && b.w && b.w[id]) return b.w[id];
  return (c && c.w && c.w[id]) || "";
}
function cxWordsShown(w, cat, q){ return (cat==="all" || w.c===cat) && (!q || w.s.indexOf(q)>=0); }
function cxWordsHtml(){
  var cat = ui.cwCat || "all", q0 = ui.cwQ || "", q = cxPlain(q0), n = 0;
  var h = '<div class="listhead">'+esc(t("tabWords"))+'</div>';
  h += '<div class="card advlead" id="cx_cwlead">'+esc(cx("cwLead"))+'<div class="free">'+esc(cx("cwNote"))+'</div></div>';
  h += '<input type="search" id="cx_q" class="cxsearch" maxlength="40" autocomplete="off" placeholder="🔍 '+esc(cx("cwSearch"))+'" aria-label="'+esc(cx("cwSearch"))+'" value="'+esc(q0)+'" oninput="cxWordsFilter()">';
  h += '<div class="cxpills" id="cx_cats" role="group">';
  [["all","cwAll"],["doc","cwCat_doc"],["auc","cwCat_auc"],["fix","cwCat_fix"],["proc","cwCat_proc"]].forEach(function(x){
    h += '<button type="button" class="cxpill'+(cat===x[0] ? " on" : "")+'" aria-pressed="'+(cat===x[0])+'" data-c="'+x[0]+'" onclick="cxWordsCat(\''+x[0]+'\')">'+esc(cx(x[1]))+'</button>';
  });
  h += '</div>';
  var cards = "";
  CXW.forEach(function(e){
    var def = cxDef(e[0]), w = { c:e[1], s:cxPlain(e[2]+" "+e[3]+" "+e[4]+" "+def) }, show = cxWordsShown(w, cat, q);
    if(show) n++;
    cards += '<div class="vcard cxw" data-w="'+e[0]+'" data-c="'+e[1]+'" data-s="'+esc(w.s)+'"'+(show ? "" : " hidden")+'>'
      + '<span class="cxcat">'+esc(cx("cwCat_"+e[1]))+'</span>'
      + '<div class="cxjp" lang="ja" dir="ltr">'+esc(e[2])+'</div><div class="cxyomi" lang="ja" dir="ltr">'+esc(e[3])+' ／ '+esc(e[4])+'</div>'
      + '<div class="cxdef">'+esc(def)+'</div></div>';
  });
  h += '<div class="cxcount" id="cx_count">'+esc(cxFill(cx("cwCount"), { n:n }))+'</div>';
  h += '<div id="cx_words">'+cards+'</div>';
  h += '<div class="empty" id="cx_wnone"'+(n ? " hidden" : "")+'>'+esc(cx("cwNone"))+'</div>';
  return h;
}
// さがす・種類を選ぶ: ページは描き直さない（書いている途中の文字が、消えないように）
function cxWordsFilter(){
  var inp = document.getElementById("cx_q"); if(!inp) return;
  ui.cwQ = inp.value; var q = cxPlain(inp.value), cat = ui.cwCat || "all", n = 0;
  var a = document.querySelectorAll("#cx_words .cxw");
  for(var i=0;i<a.length;i++){
    var show = cxWordsShown({ c:a[i].getAttribute("data-c"), s:a[i].getAttribute("data-s")||"" }, cat, q);
    a[i].hidden = !show; if(show) n++;
  }
  var c = document.getElementById("cx_count"); if(c) c.textContent = cxFill(cx("cwCount"), { n:n });
  var e = document.getElementById("cx_wnone"); if(e) e.hidden = n>0;
}
function cxWordsCat(c){
  ui.cwCat = c;
  var b = document.querySelectorAll("#cx_cats .cxpill");
  for(var i=0;i<b.length;i++){ var on = b[i].getAttribute("data-c")===c; b[i].classList.toggle("on", on); b[i].setAttribute("aria-pressed", on ? "true" : "false"); }
  cxWordsFilter();
}
// 画面の下の「追加」ボタン（ほかのページの「＋ 仕入れを追加」と、同じ形・同じ場所。index.html の render から）
function carxFab(tab){
  if(!currentUser || isGuest || !cxReady()) return "";
  if(tab==="stock") return '<button class="addbtn dark" id="cx_addbuy" onclick="openVForm()">'+esc(cx("stAddBuy"))+'</button>';
  if(tab==="cardue") return '<button class="addbtn dark" id="cx_adddue" onclick="cxDueOpen()">'+esc(cx("duAdd"))+'</button>';
  return "";
}
window.carxPage = carxPage;
window.carxFab = carxFab;
