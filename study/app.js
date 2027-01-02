// 留学のガイド（2027-01。第3段階）。index.html の「日本留学」のページ（studyHtml）が、開いたときに読み込む。
// 言葉は /study/l-xx.js（window.__STUDYL[xx] = { ui:{…} }）。
//
// 決めごと:
//   ・数字は、JASSO（日本学生支援機構）の公式サイト「Study in Japan」で確かめたものだけ。確かめた日（CHECKED）と、出どころのページを、画面に出す。
//     数字を直すときは、公式ページを見て、下の表と CHECKED を、いっしょに直す。
//   ・作りものの学校・作りものの金額は、入れない。学校ごとの一覧は、まだない（公式の検索へ、案内する）。
//   ・計算は、利用者が入れた数字を、足すだけ。入れた数字と、進みぐあいの印は、この端末の中だけ（サーバーに送らない）。
//   ・上の半分は、画面を使わない計算だけ（tools/study-test.js で試す）。
(function(root){
"use strict";

var CHECKED = "2027-01-02";
var SITE = "https://www.studyinjapan.go.jp/";
var PAGES = { search:"search-for-schools/school_search.php", univ:"planning/learn-about-schools/universities/", senmon:"planning/learn-about-schools/vocational-schools/",
              jls:"planning/learn-about-schools/japanese-language-schools/", fee:"planning/academic-fees/", living:"life/cost-of-living/", sch:"planning/scholarships/",
              jasso:"planning/scholarships/jasso-scholarships/", mext:"planning/scholarships/mext-scholarships/", visa:"planning/immigration-procedures/",
              work:"work-in-japan/part-time-jobs/", flow:"planning/flow-chart/" };
// 1年目に払う、入学金＋授業料の平均（円）。[学校の種類, 設置者, 金額 か [下, 上]]
var FEES = [ ["grad","nat",820000], ["grad","pub",900000], ["grad","privOther",1100000], ["grad","privMed",870000],
             ["univ","nat",820000], ["univ","pub",910000], ["univ","privOther",1300000], ["univ","privMed",3800000],
             ["jc","pub",600000], ["jc","priv",1200000], ["kosen","nat",320000], ["senmon","",1300000], ["jls","",[610000,1900000]] ];
var GROUPS = ["grad","univ","jc","kosen","senmon","jls"];
var LIVING = { all:105000, rent:41000, rentTokyo:57000 };            // 1か月（学習研究費を除く）。令和5年度 私費外国人留学生生活実態調査
var JASSO = { high:48000, jls:30000 };                               // 学習奨励費（月）
var MEXT = { researchMin:143000, researchMax:145000, undergrad:117000 };   // 日本政府（文部科学省）奨学金（月）
var WORK = { week:28, day:8, share:65, avg:81000 };                  // アルバイトのきまり
var WEEKS = 4.3;                                                     // 1か月を、約4.3週で計算する
var STEPS = 7;                                                       // 公式の「まるわかりフローチャート」の7つ

function pageUrl(k, lang){ return SITE + (lang === "ja" ? "ja/" : "en/") + PAGES[k]; }   // 日本語のほかは、英語のページ（公式サイトに、ほかの言葉はない）
// 「70,000」「７万」ではなく数字だけを読む（全角・カンマ・円の記号は、取る）。読めないもの・マイナスは 0
function yenIn(v){
  var s = String(v == null ? "" : v).normalize("NFKC").replace(/[,\s円¥]/g, "");
  if(!/^\d{1,10}$/.test(s)) return 0;
  return Number(s);
}
function hoursIn(v){ var s = String(v == null ? "" : v).normalize("NFKC").trim(); return /^\d{1,3}(\.\d)?$/.test(s) ? Number(s) : 0; }
function feeOf(key){   // key: "univ:nat" など
  for(var i = 0; i < FEES.length; i++) if(FEES[i][0] + ":" + FEES[i][1] === key) return FEES[i][2];
  return null;
}
// はじめにかかるお金。d: { fee, exam, air, visa, home, months, living, other }
function initTotal(d){
  d = d || {};
  var m = Math.min(12, Math.max(0, Math.floor(Number(d.months) || 0)));
  var life = m * yenIn(d.living);
  return { life:life, total: yenIn(d.fee) + yenIn(d.exam) + yenIn(d.air) + yenIn(d.visa) + yenIn(d.home) + life + yenIn(d.other) };
}
// 毎月のお金。d: { rent, life, tuitionYear, wage, hours, sch, home }
function monthly(d){
  d = d || {};
  var h = hoursIn(d.hours), over = h > WORK.week, used = over ? WORK.week : h;
  var job = Math.round(yenIn(d.wage) * used * WEEKS);
  var tuition = Math.round(yenIn(d.tuitionYear) / 12);
  var cost = yenIn(d.rent) + yenIn(d.life) + tuition, income = job + yenIn(d.sch) + yenIn(d.home);
  return { cost:cost, income:income, balance:income - cost, job:job, tuition:tuition, over:over };
}
// 進みぐあいの印（7つ）。こわれた値は、空にする
function stepsIn(v){
  var a = []; try{ a = JSON.parse(v || "[]"); } catch(e){ a = []; }
  var out = []; for(var i = 0; i < STEPS; i++) out.push(Array.isArray(a) && a[i] ? 1 : 0);
  return out;
}
var API = { CHECKED:CHECKED, SITE:SITE, PAGES:PAGES, FEES:FEES, GROUPS:GROUPS, LIVING:LIVING, JASSO:JASSO, MEXT:MEXT, WORK:WORK, WEEKS:WEEKS, STEPS:STEPS,
            pageUrl:pageUrl, yenIn:yenIn, hoursIn:hoursIn, feeOf:feeOf, initTotal:initTotal, monthly:monthly, stepsIn:stepsIn };
if(typeof module !== "undefined" && module.exports){ module.exports = API; return; }
root.StudyX = API;

// ================= ここから下は、画面 =================
// index.html の中のものを使う: lang・ui・render・esc・t・carxLoad
var SL = root.__STUDYL = root.__STUDYL || {}, langSt = {};
var VER = 1;
function langLoad(l){
  if(SL[l]) return true;
  if(!langSt[l]){ langSt[l] = 1; carxLoad("/study/l-" + l + ".js?v=" + VER, function(ok){ langSt[l] = (ok && SL[l]) ? 2 : 3; if(ui.tab === "study") render(); }); }
  return false;
}
function T(k, v){
  var s = (SL[lang] && SL[lang].ui[k]) || (SL.en && SL.en.ui[k]) || k;
  if(v) Object.keys(v).forEach(function(n){ s = s.split("{" + n + "}").join(String(v[n])); });
  return s;
}
function yen(n){ var s = Number(n).toLocaleString("en-US"); return lang === "ja" ? s + "円" : "¥" + s; }
function ltr(s){ return '<span dir="ltr">' + esc(s) + '</span>'; }
// 文の中の {a} などに、金額を入れる（金額は、左から右の向きのまま）
function TY(k, v){ var s = esc(T(k, Object.keys(v).reduce(function(o, n){ o[n] = "@@" + n + "@@"; return o; }, {}))); Object.keys(v).forEach(function(n){ s = s.split("@@" + n + "@@").join(ltr(typeof v[n] === "number" ? yen(v[n]) : v[n])); }); return s; }
function src(page){ return '<div class="sgsrc">' + esc(T("src", { d:CHECKED })) + ' <a href="' + esc(pageUrl(page, lang)) + '" target="_blank" rel="noopener noreferrer">' + esc(T("open")) + '</a></div>'; }
function link(page, label){ return '<a class="sgbtn" href="' + esc(pageUrl(page, lang)) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' <span aria-hidden="true">↗</span></a>'; }
function li(a){ return '<ul class="sgul">' + a.map(function(s){ return '<li>' + s + '</li>'; }).join("") + '</ul>'; }

var OPEN = "";                                      // いま開いている項目
var KEY_STEPS = "car-study-steps", KEY_CALC = "car-study-calc";
function lsGet(k){ try{ return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k, v){ try{ localStorage.setItem(k, v); } catch(e){} }
function calc(){ var o = {}; try{ o = JSON.parse(lsGet(KEY_CALC) || "{}") || {}; } catch(e){ o = {}; } return (o && typeof o === "object" && !Array.isArray(o)) ? o : {}; }
function cval(k, dflt){ var o = calc(); return (k in o) ? String(o[k]).slice(0, 12) : (dflt == null ? "" : String(dflt)); }

function css(){
  if(document.getElementById("sgcss")) return;
  var s = document.createElement("style"); s.id = "sgcss";
  s.textContent = '.sg{margin:14px 0}.sgh{font-weight:800;font-size:17px;margin:18px 4px 4px;color:var(--ink)}.sglead{font-size:13.5px;line-height:1.6;color:var(--sub);margin:0 4px 10px}'
  + '.sgi{margin-bottom:8px;padding:0;overflow:hidden}.sgt{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border:0;background:none;color:var(--ink);font-weight:800;font-size:16px;text-align:start;min-height:52px}'
  + '.sgt .n{flex:none;width:28px;height:28px;border-radius:50%;background:#e8f1ee;color:#0d4d3a;display:inline-flex;align-items:center;justify-content:center;font-size:14px}.sgt .l{flex:1;min-width:0}.sgt .a{flex:none;color:var(--sub)}'
  + '.sgb{padding:0 16px 16px;font-size:14.5px;line-height:1.65;color:var(--ink)}.sgb p{margin:0 0 10px}.sgul{margin:0 0 10px;padding-inline-start:20px}.sgul li{margin:3px 0}'
  + '.sgsub{font-weight:800;margin:12px 0 4px;color:var(--emd)}.sgnote{background:#fff6dc;color:#6b4a00;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.55;margin:0 0 10px}'
  + '.sgsrc{font-size:12.5px;color:var(--sub);margin-top:10px;border-top:1px solid var(--line);padding-top:10px}.sgsrc a{color:var(--emd);display:inline-block;padding:8px 2px;margin:-8px 0;font-weight:700}'
  + '.sgbtn{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;padding:10px 14px;margin:0 0 8px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--emd);font-weight:800;font-size:14.5px;text-decoration:none;line-height:1.4}'
  + '.sgtbl{width:100%;border-collapse:collapse;margin:0 0 10px;font-size:14px}.sgtbl th,.sgtbl td{padding:7px 4px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}.sgtbl td.v{text-align:end;white-space:nowrap;font-weight:800;width:1%;padding-inline-start:10px}.sgtbl td.v.r{white-space:normal}.sgtbl th.g{font-size:14.5px;color:var(--emd);padding-top:12px;border-bottom:2px solid var(--line)}.sgtbl th{font-weight:500}'
  + '.sgf label{display:block;font-size:13.5px;font-weight:700;margin:10px 0 4px;color:var(--ink)}.sgf input,.sgf select{width:100%;box-sizing:border-box;font-size:16px;margin:0;height:48px}.sgf .h{font-size:12.5px;color:var(--sub);margin:4px 0 0;line-height:1.5}'
  + '.sgrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.sgrow button{flex:1;min-width:120px;min-height:44px;border:1.5px solid var(--line);background:var(--card);color:var(--emd);border-radius:12px;font-weight:700;font-size:13.5px;padding:8px 10px}'
  + '.sgres{background:#e8f1ee;color:#0d3b2d;border-radius:14px;padding:12px 14px;margin:14px 0 10px}.sgres div{display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:14.5px}.sgres .big{font-size:18px;font-weight:800;border-top:1.5px solid #b9d3c8;margin-top:6px;padding-top:8px}.sgres .bad{color:#9a1b1b}'
  + '.sgwarn{color:#9a1b1b;font-size:13px;font-weight:700;margin:4px 0 0}'
  + '.sgst{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line);min-height:48px}.sgst input{flex:none;width:26px;height:26px;margin:2px 0 0}.sgst b{display:block;font-size:15px}.sgst span{display:block;font-size:13px;color:var(--sub);line-height:1.5}'
  + '.sgprog{font-weight:800;margin:10px 0}.sgclr{min-height:44px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;font-weight:700;font-size:14px;padding:8px 14px}';
  document.head.appendChild(s);
}

function feeTable(){
  var h = '<table class="sgtbl">';
  GROUPS.forEach(function(g){
    var rows = FEES.filter(function(f){ return f[0] === g; });
    if(rows.length === 1 && !rows[0][1]){ var v = rows[0][2];
      h += '<tr><th class="g" scope="row">' + esc(T("g_" + g)) + '</th><td class="v g' + (Array.isArray(v) ? " r" : "") + '">' + (Array.isArray(v) ? ltr(yen(v[0]) + " – " + yen(v[1])) : TY("about", { a:v })) + '</td></tr>'; return; }
    h += '<tr><th class="g" colspan="2" scope="colgroup">' + esc(T("g_" + g)) + '</th></tr>';
    rows.forEach(function(f){ h += '<tr><th scope="row">' + esc(T("t_" + f[1])) + '</th><td class="v">' + TY("about", { a:f[2] }) + '</td></tr>'; });
  });
  return h + '</table>';
}
function inp(id, label, k, dflt, hint, ph){
  return '<label for="' + id + '">' + esc(label) + '</label><input type="text" inputmode="numeric" id="' + id + '" dir="ltr" maxlength="12" autocomplete="off" placeholder="' + esc(ph || "0") + '" value="' + esc(cval(k, dflt)) + '" oninput="sgCalc()">'
    + (hint ? '<div class="h">' + hint + '</div>' : "");
}
function bodyOf(k){
  if(k === "find") return '<p>' + esc(T("findLead")) + '</p>' + link("search", T("findUniv")) + link("senmon", T("findSenmon")) + link("jls", T("findJls"))
    + '<div class="sgnote">' + esc(T("findNote")) + '</div><p>' + esc(T("noList")) + '</p>' + src("univ");
  if(k === "fee") return '<p>' + esc(T("feeLead")) + '</p>' + feeTable() + li([esc(T("feeNote1")), esc(T("feeNote2")), esc(T("feeNote3"))]) + '<div class="sgnote">' + esc(T("feeAsk")) + '</div>' + src("fee");
  if(k === "sch") return '<div class="sgsub">' + esc(T("schJasso")) + '</div>' + li([TY("schJassoA", { a:JASSO.high }), TY("schJassoB", { a:JASSO.jls }), esc(T("schJassoNote"))]) + src("jasso")
    + '<div class="sgsub">' + esc(T("schMext")) + '</div>' + li([TY("schMextA", { a:MEXT.researchMin, b:MEXT.researchMax }), TY("schMextB", { a:MEXT.undergrad }), esc(T("schMextNote"))]) + src("mext")
    + '<div class="sgsub">' + esc(T("schOther")) + '</div><p>' + esc(T("schOtherNote")) + '</p>' + src("sch");
  if(k === "when") return li([esc(T("whenUniv")), esc(T("whenJls")), esc(T("whenBekka"))]) + '<div class="sgnote">' + esc(T("whenPlan")) + '</div>' + src("flow");
  if(k === "docs") return '<div class="sgsub">' + esc(T("g_univ")) + '</div>' + li(["d_app","d_hsGrad","d_hsTrans","d_rec","d_lang","d_other"].map(function(x){ return esc(T(x)); }))
    + '<div class="sgsub">' + esc(T("g_jls")) + '</div>' + li(["d_appCv","d_grad","d_trans","d_fund","d_other"].map(function(x){ return esc(T(x)); }))
    + '<div class="sgsub">' + esc(T("g_senmon")) + '</div>' + li(["d_app","d_hsGrad2","d_trans","d_jp","d_other"].map(function(x){ return esc(T(x)); }))
    + '<div class="sgsub">' + esc(T("docsVisa")) + '</div>' + li(["d_coe","d_bank","d_visa"].map(function(x){ return esc(T(x)); }))
    + '<div class="sgnote">' + esc(T("docsNote")) + '</div>' + src("visa");
  if(k === "work") return li([esc(T("workA")), esc(T("workB", { n:WORK.week, d:WORK.day })), esc(T("workC")), TY("workD", { n:String(WORK.share), a:WORK.avg })]) + '<div class="sgnote">' + esc(T("workE")) + '</div>' + src("work");
  if(k === "init"){
    var sel = cval("school", ""), opts = '<option value="">' + esc(T("choose")) + '</option>';
    FEES.forEach(function(f){ var key = f[0] + ":" + f[1]; opts += '<option value="' + key + '"' + (sel === key ? " selected" : "") + '>' + esc(T("g_" + f[0]) + (f[1] ? " – " + T("t_" + f[1]) : "")) + '</option>'; });
    var mo = Number(cval("months", 3)), mopts = ""; for(var i = 0; i <= 12; i++) mopts += '<option value="' + i + '"' + (mo === i ? " selected" : "") + '>' + esc(T("monthsN", { n:i })) + '</option>';
    return '<p>' + esc(T("calcLead")) + '</p><div class="sgf">'
      + '<label for="sg_school">' + esc(T("i_school")) + '</label><select id="sg_school" onchange="sgSchool()">' + opts + '</select>'
      + inp("sg_fee", T("i_fee"), "fee", "", '<span id="sg_feehint">' + feeHint(sel) + '</span>')
      + inp("sg_exam", T("i_exam"), "exam", "") + inp("sg_air", T("i_air"), "air", "") + inp("sg_visa", T("i_visa"), "visa", "") + inp("sg_home", T("i_home"), "home", "")
      + '<label for="sg_months">' + esc(T("i_months")) + '</label><select id="sg_months" onchange="sgCalc()">' + mopts + '</select>'
      + inp("sg_living", T("i_living"), "living", LIVING.all, TY("i_livingHint", { a:LIVING.all }))
      + inp("sg_other", T("i_other"), "other", "")
      + '</div><div class="sgres" id="sg_init_res" aria-live="polite"></div><div class="sgnote">' + esc(T("calcNote")) + '</div>' + src("fee");
  }
  if(k === "month"){
    return '<p>' + esc(T("calcLead")) + '</p><div class="sgf">'
      + inp("sg_rent", T("m_rent"), "rent", LIVING.rent)
      + '<div class="sgrow"><button type="button" id="sg_rent_all" onclick="sgRent(' + LIVING.rent + ')">' + TY("m_rentAvg", { a:LIVING.rent }) + '</button><button type="button" id="sg_rent_tokyo" onclick="sgRent(' + LIVING.rentTokyo + ')">' + TY("m_rentTokyo", { a:LIVING.rentTokyo }) + '</button></div>'
      + inp("sg_life", T("m_life"), "life", LIVING.all - LIVING.rent, TY("m_lifeHint", { a:LIVING.all - LIVING.rent, b:LIVING.all, c:LIVING.rent }))
      + inp("sg_tuition", T("m_tuition"), "tuitionYear", "", esc(T("m_tuitionHint")))
      + '<div class="sgsub">' + esc(T("m_inc")) + '</div>'
      + inp("sg_wage", T("m_wage"), "wage", "")
      + '<label for="sg_hours">' + esc(T("m_hours")) + '</label><input type="text" inputmode="decimal" id="sg_hours" dir="ltr" maxlength="4" autocomplete="off" placeholder="0" value="' + esc(cval("hours", "")) + '" oninput="sgCalc()"><div class="sgwarn" id="sg_over" hidden>' + esc(T("m_over", { n:WORK.week })) + '</div>'
      + inp("sg_sch", T("m_sch"), "sch", "")
      + '<div class="sgrow"><button type="button" id="sg_sch_a" onclick="sgSch(' + JASSO.high + ')">' + ltr(yen(JASSO.high)) + '</button><button type="button" id="sg_sch_b" onclick="sgSch(' + JASSO.jls + ')">' + ltr(yen(JASSO.jls)) + '</button></div><div class="h sgf" style="font-size:12.5px;color:var(--sub)">' + esc(T("m_schHint")) + '</div>'
      + inp("sg_fam", T("m_home"), "home2", "")
      + '</div><div class="sgres" id="sg_month_res" aria-live="polite"></div><div class="sgnote">' + esc(T("m_weeks")) + ' ' + esc(T("calcNote")) + '</div>' + src("living");
  }
  if(k === "steps"){
    var st = stepsIn(lsGet(KEY_STEPS)), n = st.reduce(function(a, b){ return a + b; }, 0), h = '<p>' + esc(T("stepsLead")) + '</p>';
    for(var j = 0; j < STEPS; j++) h += '<label class="sgst"><input type="checkbox" id="sg_st' + (j + 1) + '"' + (st[j] ? " checked" : "") + ' onchange="sgStep(' + j + ',this.checked)"><span style="color:inherit"><b>' + (j + 1) + '. ' + esc(T("st" + (j + 1))) + '</b><span>' + esc(T("st" + (j + 1) + "d")) + '</span></span></label>';
    return h + '<div class="sgprog" id="sg_prog">' + esc(T("stepsDone", { n:n, m:STEPS })) + '</div><button type="button" class="sgclr" id="sg_clr" onclick="sgClear()">' + esc(T("stepsReset")) + '</button>' + src("flow");
  }
  if(k === "agent") return '<p>' + esc(T("agLead")) + '</p>' + li([esc(T("ag1")), esc(T("ag2")), esc(T("ag3")), esc(T("ag4"))]) + src("flow");
  return "";
}
function feeHint(key){
  var v = key ? feeOf(key) : null;
  if(v === null) return esc(T("i_feeHint0"));
  return Array.isArray(v) ? TY("i_feeRange", { a:v[0], b:v[1] }) : TY("i_feeHint", { a:v });
}
var KEYS = ["find","fee","sch","when","docs","work","init","month","steps","agent"];
root.studyGuide = function(){
  css();
  if(!langLoad("en") | !langLoad(lang)) return '<div class="empty" id="sg_wait">' + esc(t("loading")) + '</div>';
  var h = '<div class="sg" id="sg"><div class="sgh">' + esc(T("title")) + '</div><div class="sglead">' + esc(T("lead", { d:CHECKED })) + '</div>';
  KEYS.forEach(function(k, i){
    var on = OPEN === k;
    h += '<div class="card sgi" id="sg_i_' + k + '"><button type="button" class="sgt" id="sg_t_' + k + '" aria-expanded="' + on + '" aria-controls="sg_b_' + k + '" onclick="sgOpen(\'' + k + '\')"><span class="n" aria-hidden="true">' + (i + 1) + '</span><span class="l">' + esc(T("s_" + k)) + '</span><span class="a" aria-hidden="true">' + (on ? "▲" : "▼") + '</span></button>'
      + '<div class="sgb" id="sg_b_' + k + '"' + (on ? "" : " hidden") + '>' + (on ? bodyOf(k) : "") + '</div></div>';
  });
  setTimeout(sgCalc, 0);
  return h + '</div>';
};
// 開く・閉じる（その場所だけ、描き直す。ページの上に、とばない）
root.sgOpen = function(k){
  var old = OPEN; OPEN = (OPEN === k) ? "" : k;
  [old, k].forEach(function(x){ if(!x) return;
    var b = document.getElementById("sg_b_" + x), tb = document.getElementById("sg_t_" + x); if(!b || !tb) return;
    var on = OPEN === x; b.hidden = !on; b.innerHTML = on ? bodyOf(x) : ""; tb.setAttribute("aria-expanded", String(on)); tb.querySelector(".a").textContent = on ? "▲" : "▼";
  });
  sgCalc();
  var el = document.getElementById("sg_i_" + k); if(el && OPEN === k && el.scrollIntoView){ try{ el.scrollIntoView({ block:"nearest" }); } catch(e){} }
};
function g(id){ var e = document.getElementById(id); return e ? e.value : null; }
function resRow(label, v, cls){ return '<div' + (cls ? ' class="' + cls + '"' : "") + '><span>' + esc(label) + '</span><span dir="ltr">' + esc(v) + '</span></div>'; }
// 入れた数字から、合計を出す。入力の欄は、描き直さない（打っている途中で、消えないように）。入れた数字は、この端末の中に、覚える
var sgCalc = root.sgCalc = function(){
  var o = calc(), ch = false, put = function(k, id){ var v = g(id); if(v !== null && String(o[k] == null ? "" : o[k]) !== v){ o[k] = v.slice(0, 12); ch = true; } };
  if(document.getElementById("sg_fee")){
    ["fee","exam","air","visa","home","living","other"].forEach(function(k){ put(k, "sg_" + k); }); put("months", "sg_months"); put("school", "sg_school");
    var r = initTotal({ fee:g("sg_fee"), exam:g("sg_exam"), air:g("sg_air"), visa:g("sg_visa"), home:g("sg_home"), months:g("sg_months"), living:g("sg_living"), other:g("sg_other") });
    var e = document.getElementById("sg_init_res");
    if(e) e.innerHTML = resRow(T("i_months"), yen(r.life)) + resRow(T("total"), yen(r.total), "big");
  }
  if(document.getElementById("sg_rent")){
    put("rent", "sg_rent"); put("life", "sg_life"); put("tuitionYear", "sg_tuition"); put("wage", "sg_wage"); put("hours", "sg_hours"); put("sch", "sg_sch"); put("home2", "sg_fam");
    var m = monthly({ rent:g("sg_rent"), life:g("sg_life"), tuitionYear:g("sg_tuition"), wage:g("sg_wage"), hours:g("sg_hours"), sch:g("sg_sch"), home:g("sg_fam") });
    var w = document.getElementById("sg_over"); if(w) w.hidden = !m.over;
    var e2 = document.getElementById("sg_month_res");
    if(e2) e2.innerHTML = resRow(T("m_cost"), yen(m.cost)) + resRow(T("m_income"), yen(m.income)) + (m.job ? resRow(T("m_job"), yen(m.job)) : "")
      + '<div class="big' + (m.balance < 0 ? " bad" : "") + '" id="sg_bal"><span>' + esc(T(m.balance < 0 ? "m_short" : "m_left")) + '</span><span dir="ltr">' + esc(yen(Math.abs(m.balance))) + '</span></div>';
  }
  if(ch) lsSet(KEY_CALC, JSON.stringify(o));
};
root.sgSchool = function(){
  var key = g("sg_school"), v = key ? feeOf(key) : null, f = document.getElementById("sg_fee"), hint = document.getElementById("sg_feehint");
  if(f && typeof v === "number") f.value = String(v);       // 公式の平均を、入れる（あとで、自分の学校の金額に直せる）
  if(f && Array.isArray(v)) f.value = "";                   // 幅があるもの（日本語学校）は、入れない。自分で入れる
  if(hint) hint.innerHTML = feeHint(key);
  sgCalc();
};
root.sgRent = function(n){ var e = document.getElementById("sg_rent"); if(e){ e.value = String(n); sgCalc(); } };
root.sgSch = function(n){ var e = document.getElementById("sg_sch"); if(e){ e.value = String(n); sgCalc(); } };
root.sgStep = function(i, on){
  var st = stepsIn(lsGet(KEY_STEPS)); if(i < 0 || i >= STEPS) return; st[i] = on ? 1 : 0; lsSet(KEY_STEPS, JSON.stringify(st));
  var p = document.getElementById("sg_prog"); if(p) p.textContent = T("stepsDone", { n:st.reduce(function(a, b){ return a + b; }, 0), m:STEPS });
};
root.sgClear = function(){
  if(!confirm(T("stepsAsk"))) return;
  lsSet(KEY_STEPS, "[]"); var b = document.getElementById("sg_b_steps"); if(b && OPEN === "steps") b.innerHTML = bodyOf("steps");
};
})(typeof window !== "undefined" ? window : this);
