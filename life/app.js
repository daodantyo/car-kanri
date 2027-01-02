// MUSLIM SUPPORT JAPAN — 安全・くらし（2027-01）
// index.html が、「安全・くらし」のページを開いたときに読み込む（lifePageHtml）。直したら、index.html の LIFE_VER を1つ上げる。
//
// 中身（どれも、国の公式の情報をもとにしている。出どころは、android/PLAY.md の「安全・くらし」に書いてある）:
//  1. 緊急の電話: 110・119（出入国在留管理庁「生活・就労ガイドブック」、日本政府観光局）、Japan Visitor Hotline（日本政府観光局）、171・web171（同ガイドブック）。
//  2. 地震・津波: 気象庁ホームページの発表を、/api/quake が取り出したもの。この画面は、予想・警報を作らない（気象業務法）。
//     場所と情報の名前は、気象庁の日本語・英語のまま（ほかの言葉に、訳さない）。利用者の場所は、送らない（「自分の都道府県」のしぼりこみは、この端末の中でする）。
//  3. 在留期間のお知らせ: 満了日を、この端末の中にだけ、しまう（localStorage の car-zairyu）。どこにも送らない。
//     「3か月前から」は、出入国在留管理庁のページ（在留期間更新許可申請／在留カードの有効期間の更新申請）に書いてある決まり。
//  5. 近くの避難場所（2027-01 に足した）: 国土地理院の「指定緊急避難場所」（災害の種類ごと）と「指定避難所」のデータを、スマホが、国土地理院から、じかに取る。
//     近い順に並べるのは、スマホの中。名前・住所・市町村のメモは、日本語のまま（訳さない）。えらんだ場所の一覧だけ、スマホにおぼえる（car-shelter）。「今いる場所」は、しまわない。
//     国土地理院の「ご利用上の注意」（最新は市町村に確かめる・2つの種類のちがい・データは新しくなる）を、かならず、いっしょに出す。
//  6. 外国語で受診できる病院（2027-01 に足した）: 厚生労働省・観光庁の「外国人患者を受け入れる医療機関の情報を取りまとめたリスト」を、tools/hosp-build.py で
//     /life/hosp-*.json に直したもの（位置は、厚生労働省「医療情報ネットのオープンデータ」から）。名前・住所・時間・診療科は、登録のまま（日本語）。
//     利用者の場所は、送らない（近い順は、スマホの中で計算）。何も保存しない。国の一覧が新しくなったら、道具で作り直して、HP_VER を1つ上げる。
//  7. くらしの手続き（2027-01 に足した）: 市役所（住所の届け・マイナンバーカード・健康保険と年金）・銀行口座・携帯電話。
//     出入国在留管理庁「生活・就労ガイドブック」第8版（日本語。2026年2月）に書いてあることだけを、このアプリが短く書きなおしたもの（PRL）。
//     国が作った文そのものではない、と画面に書く（公共データ利用規約 第1.0版）。何も保存しない・何も送らない。版が新しくなったら、読みなおして PR_ED・PR_YM と文を直す。
//  4. 相談できるところ・国の公式ガイド: 出入国在留管理庁・気象庁のページへのリンクと、電話番号。
// 決まり: 架空の情報を出さない。気象庁の文字を変えない。「安全です」と言わない。
(function(root){
"use strict";
var VER = 4;
var LFL = {
ja:{ lead:"日本でくらすときの、安全と手続きの情報です。国の公式の情報をもとにしています。", hEm:"緊急の電話", em110:"警察（事件・事故）", em119:"火事・救急車", emHotT:"Japan Visitor Hotline（日本政府観光局）", emHotD:"24時間・365日。英語・中国語・韓国語。病気、事故、災害のときに相談できます。", em171T:"災害用伝言ダイヤル", em171D:"大きな災害のとき、声の伝言を残したり、聞いたりできます。", web171T:"災害用伝言板（web171）", web171D:"インターネットで伝言を残せます（英語・中国語・韓国語・日本語）。",
 hQk:"地震・津波（気象庁の発表）", qkNote:"気象庁が発表した情報を、1〜2分おくれて、うつしています。このアプリは、予想や警報を出しません。避難するかどうかは、気象庁・テレビ・市区町村の情報で決めてください。", qkLoad:"読み込んでいます…", qkErr:"気象庁の情報を読み込めませんでした。下のボタンから、気象庁のページを見てください。", qkRetry:"もう一度", qkRef:"更新", qkGot:"取得: {t}（日本時間）", qkNone:"あてはまる地震の発表は、ありません。", qkAll:"すべて", qk3:"震度3以上", qkMine:"{p}でゆれた地震", qkMaxI:"最大震度", qkYou:"{p}: 震度 {i}", qkIHelp:"震度は、ゆれの強さです（気象庁の段階。0〜7。5と6は、弱と強があります）。M（マグニチュード）は、地震の大きさで、震度とは、ちがいます。時刻は、日本時間です。", qkShow:"もっと見る", qkSrc:"出典：気象庁ホームページ（{u}）を加工して作成。場所と情報の名前は、気象庁の日本語・英語のままです。", qkMore:"気象庁のページで見る（地震）", tsMore:"気象庁のページで見る（津波）",
 tsH:"津波", tsNone:"気象庁の一覧には、この24時間の、津波の発表はありません。", tsLast:"最後の発表: {t}", tsNew:"津波についての発表があります", tsSee:"くわしい内容と、いまの状態は、かならず、気象庁のページで見てください。", tsErr:"津波の情報を読み込めませんでした。気象庁のページを見てください。", tsCare:"海岸や川の近くにいる人は、すぐに、はなれてください。気象庁・テレビ・市区町村の指示にしたがってください。", oH:"そのほかの発表（この7日間）",
 hZr:"在留期間のお知らせ", zrLead:"在留カードに書いてある「満了日」を入れると、あと何日かと、いつから申請できるかを出します。日付は、この端末の中にだけ、しまいます。どこにも送りません。", zrDate:"満了日", zrSave:"保存", zrDel:"消す", zrDelQ:"入れた日付を消しますか？", zrLeft:"満了日まで、あと {n} 日", zrToday:"今日が、満了日です", zrOver:"満了日を、{n} 日すぎています", zrFrom:"申請できる日のめやす: {d} から", zrNow:"もう、申請できる時期です。", zrRule:"在留期間が6か月以上の人と、永住者（16歳以上）は、満了日の3か月前から、申請できます（出入国在留管理庁）。", zrDo:"満了日までに、出入国在留管理局で、手続きをしてください。くわしいことは、下の公式ページで、かならず確かめてください。", zrBad:"日付を、正しく入れてください。", zrSaved:"保存しました。", zrTopNote:"満了日の90日前から、ホームに、お知らせが出ます（アプリを開いたとき）。通知は、来ません。", zrL1:"在留期間の更新（出入国在留管理庁）", zrL2:"在留カードの有効期間の更新（永住者など）",
 hAsk:"相談できるところ", askIsaT:"外国人在留総合インフォメーションセンター", askIsaD:"在留の手続きの質問。平日 8:30〜17:15。日本語・英語・中国語・韓国語・スペイン語・ポルトガル語・ベトナム語・ネパール語・タイ語・ミャンマー語・シンハラ語。", askFrT:"外国人在留支援センター（FRESC）", askFrD:"仕事・住まい・在留など、くらしの困りごとの相談。平日 9:00〜17:00。",
 hGd:"国の公式ガイド", gdBookT:"生活・就労ガイドブック（出入国在留管理庁）", gdBookD:"在留・仕事・病院・税金・災害など、日本のくらしのルール。やさしい日本語・英語・インドネシア語・トルコ語など。", gdPortalT:"外国人生活支援ポータルサイト", gdJmaT:"気象庁の多言語の防災情報", gdJmaD:"天気・地震・津波・火山（英語・インドネシア語など）。", ext:"（外のサイトが開きます）" },
en:{ lead:"Safety and paperwork information for living in Japan, based on official government sources.", hEm:"Emergency calls", em110:"Police (crime, accident)", em119:"Fire / Ambulance", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 hours, 365 days. English, Chinese, Korean. Help in case of illness, accident or disaster.", em171T:"Disaster Emergency Message Dial", em171D:"In a major disaster, you can leave and listen to voice messages.", web171T:"Disaster Message Board (web171)", web171D:"Leave messages on the internet (English, Chinese, Korean, Japanese).",
 hQk:"Earthquakes and tsunami (JMA announcements)", qkNote:"This shows what the Japan Meteorological Agency (JMA) announced, with a delay of 1–2 minutes. This app does not make forecasts or warnings. To decide whether to evacuate, follow JMA, TV and your city office.", qkLoad:"Loading…", qkErr:"Could not load the JMA information. Please open the JMA page with the button below.", qkRetry:"Try again", qkRef:"Refresh", qkGot:"Fetched: {t} (Japan time)", qkNone:"No matching earthquake reports.", qkAll:"All", qk3:"Intensity 3 or more", qkMine:"Felt in {p}", qkMaxI:"Max. intensity", qkYou:"{p}: intensity {i}", qkIHelp:"Intensity (shindo) is how strong the shaking was (JMA scale, 0–7; 5 and 6 have − and +). M (magnitude) is the size of the earthquake, which is different. Times are Japan time.", qkShow:"Show more", qkSrc:"Source: Japan Meteorological Agency website ({u}), processed by this app. Place names and report names are JMA's own Japanese and English.", qkMore:"See on the JMA page (earthquakes)", tsMore:"See on the JMA page (tsunami)",
 tsH:"Tsunami", tsNone:"JMA's list has no tsunami announcement in the last 24 hours.", tsLast:"Last announcement: {t}", tsNew:"There is a tsunami announcement", tsSee:"For the details and the current status, always check the JMA page.", tsErr:"Could not load the tsunami information. Please check the JMA page.", tsCare:"If you are near the coast or a river, move away at once. Follow JMA, TV and your city office.", oH:"Other announcements (last 7 days)",
 hZr:"Period-of-stay reminder", zrLead:"Enter the expiry date written on your residence card to see how many days are left and when you can apply. The date is kept only on this device. It is not sent anywhere.", zrDate:"Expiry date", zrSave:"Save", zrDel:"Delete", zrDelQ:"Delete the saved date?", zrLeft:"{n} days left until the expiry date", zrToday:"The expiry date is today", zrOver:"{n} days past the expiry date", zrFrom:"You can apply from about: {d}", zrNow:"You can already apply.", zrRule:"People with a period of stay of 6 months or more, and permanent residents (16 or older), can apply from 3 months before the expiry date (Immigration Services Agency).", zrDo:"Complete the procedure at an immigration office before the expiry date. Always check the details on the official pages below.", zrBad:"Please enter a correct date.", zrSaved:"Saved.", zrTopNote:"From 90 days before the expiry date, a notice appears on the home screen when you open the app. No push notification is sent.", zrL1:"Extension of period of stay (Immigration Services Agency)", zrL2:"Renewal of residence card validity (permanent residents etc.)",
 hAsk:"Where to ask", askIsaT:"Immigration Information Center (Immigration Services Agency)", askIsaD:"Questions about residence procedures. Weekdays 8:30–17:15. Japanese, English, Chinese, Korean, Spanish, Portuguese, Vietnamese, Nepali, Thai, Burmese, Sinhala.", askFrT:"Foreign Residents Support Center (FRESC)", askFrD:"Advice on work, housing, residence status and daily life. Weekdays 9:00–17:00.",
 hGd:"Official government guides", gdBookT:"Guidebook on Living and Working (Immigration Services Agency)", gdBookD:"Rules for life in Japan: residence, work, hospitals, tax, disasters and more. In easy Japanese, English, Indonesian, Turkish and other languages.", gdPortalT:"Daily Life Support Portal for Foreign Nationals", gdJmaT:"JMA multilingual disaster information", gdJmaD:"Weather, earthquakes, tsunami, volcanoes (English, Indonesian and more).", ext:"(opens an outside site)" },
ar:{ lead:"معلومات عن السلامة والإجراءات للحياة في اليابان، مبنية على مصادر حكومية رسمية.", hEm:"أرقام الطوارئ", em110:"الشرطة (جريمة، حادث)", em119:"الحريق / الإسعاف", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 ساعة، 365 يومًا. الإنجليزية والصينية والكورية. للمساعدة عند المرض أو الحادث أو الكارثة.", em171T:"خط الرسائل الصوتية عند الكوارث", em171D:"عند وقوع كارثة كبيرة يمكنك ترك رسائل صوتية والاستماع إليها.", web171T:"لوحة رسائل الكوارث (web171)", web171D:"اترك رسائل عبر الإنترنت (الإنجليزية، الصينية، الكورية، اليابانية).",
 hQk:"الزلازل والتسونامي (إعلانات JMA)", qkNote:"تعرض هذه الصفحة ما أعلنته وكالة الأرصاد الجوية اليابانية (JMA) بتأخير من دقيقة إلى دقيقتين. هذا التطبيق لا يصدر توقعات ولا تحذيرات. لتقرير الإخلاء اتبع JMA والتلفزيون وبلدية مدينتك.", qkLoad:"جارٍ التحميل…", qkErr:"تعذّر تحميل معلومات JMA. يُرجى فتح صفحة JMA من الزر أدناه.", qkRetry:"إعادة المحاولة", qkRef:"تحديث", qkGot:"وقت الجلب: {t} (بتوقيت اليابان)", qkNone:"لا توجد تقارير زلازل مطابقة.", qkAll:"الكل", qk3:"شدة 3 أو أكثر", qkMine:"شُعر به في {p}", qkMaxI:"أقصى شدة", qkYou:"{p}: الشدة {i}", qkIHelp:"الشدة (شيندو) هي قوة الاهتزاز (مقياس JMA من 0 إلى 7، وللدرجتين 5 و6 علامتا − و+). أما M (المقدار) فهو حجم الزلزال وهو شيء مختلف. الأوقات بتوقيت اليابان.", qkShow:"عرض المزيد", qkSrc:"المصدر: موقع وكالة الأرصاد الجوية اليابانية ({u})، مع معالجة من هذا التطبيق. أسماء الأماكن وأسماء التقارير هي كما نشرتها JMA باليابانية والإنجليزية.", qkMore:"عرض في صفحة JMA (الزلازل)", tsMore:"عرض في صفحة JMA (التسونامي)",
 tsH:"التسونامي", tsNone:"لا يوجد في قائمة JMA إعلان عن تسونامي خلال آخر 24 ساعة.", tsLast:"آخر إعلان: {t}", tsNew:"يوجد إعلان عن تسونامي", tsSee:"للتفاصيل والحالة الحالية، راجع دائمًا صفحة JMA.", tsErr:"تعذّر تحميل معلومات التسونامي. يُرجى مراجعة صفحة JMA.", tsCare:"إذا كنت قرب الساحل أو النهر فابتعد فورًا. اتبع JMA والتلفزيون وبلدية مدينتك.", oH:"إعلانات أخرى (آخر 7 أيام)",
 hZr:"تذكير مدة الإقامة", zrLead:"أدخل تاريخ الانتهاء المكتوب على بطاقة الإقامة لترى عدد الأيام المتبقية ومتى يمكنك التقديم. يُحفظ التاريخ في هذا الجهاز فقط ولا يُرسل إلى أي مكان.", zrDate:"تاريخ الانتهاء", zrSave:"حفظ", zrDel:"حذف", zrDelQ:"هل تريد حذف التاريخ المحفوظ؟", zrLeft:"بقي {n} يومًا على تاريخ الانتهاء", zrToday:"تاريخ الانتهاء هو اليوم", zrOver:"مضى {n} يومًا على تاريخ الانتهاء", zrFrom:"يمكنك التقديم تقريبًا ابتداءً من: {d}", zrNow:"يمكنك التقديم الآن.", zrRule:"من لديهم مدة إقامة 6 أشهر أو أكثر، والمقيمون الدائمون (16 سنة فأكثر)، يمكنهم التقديم قبل تاريخ الانتهاء بـ 3 أشهر (وكالة خدمات الهجرة).", zrDo:"أكمل الإجراء في مكتب الهجرة قبل تاريخ الانتهاء. تحقق دائمًا من التفاصيل في الصفحات الرسمية أدناه.", zrBad:"يُرجى إدخال تاريخ صحيح.", zrSaved:"تم الحفظ.", zrTopNote:"قبل تاريخ الانتهاء بـ 90 يومًا يظهر تنبيه في الصفحة الرئيسية عند فتح التطبيق. لا يُرسل إشعار.", zrL1:"تمديد مدة الإقامة (وكالة خدمات الهجرة)", zrL2:"تجديد صلاحية بطاقة الإقامة (للمقيمين الدائمين وغيرهم)",
 hAsk:"أين تسأل", askIsaT:"مركز معلومات الهجرة (وكالة خدمات الهجرة)", askIsaD:"أسئلة عن إجراءات الإقامة. أيام العمل \u20668:30–17:15\u2069. اليابانية، الإنجليزية، الصينية، الكورية، الإسبانية، البرتغالية، الفيتنامية، النيبالية، التايلاندية، البورمية، السنهالية.", askFrT:"مركز دعم المقيمين الأجانب (FRESC)", askFrD:"استشارات عن العمل والسكن والإقامة والحياة اليومية. أيام العمل \u20669:00–17:00\u2069.",
 hGd:"أدلة حكومية رسمية", gdBookT:"دليل الحياة والعمل (وكالة خدمات الهجرة)", gdBookD:"قواعد الحياة في اليابان: الإقامة، العمل، المستشفيات، الضرائب، الكوارث وغيرها. باليابانية المبسطة والإنجليزية والإندونيسية والتركية ولغات أخرى.", gdPortalT:"بوابة دعم الحياة اليومية للأجانب", gdJmaT:"معلومات JMA عن الكوارث بعدة لغات", gdJmaD:"الطقس، الزلازل، التسونامي، البراكين (الإنجليزية، الإندونيسية وغيرها).", ext:"(يفتح موقعًا خارجيًا)" },
ur:{ lead:"جاپان میں رہنے کے لیے حفاظت اور کاغذی کارروائی کی معلومات، جو سرکاری ذرائع پر مبنی ہیں۔", hEm:"ہنگامی فون", em110:"پولیس (جرم، حادثہ)", em119:"آگ / ایمبولینس", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 گھنٹے، 365 دن۔ انگریزی، چینی، کوریائی۔ بیماری، حادثے یا آفت میں مدد۔", em171T:"آفت کے وقت صوتی پیغام کی لائن", em171D:"بڑی آفت میں آپ صوتی پیغام چھوڑ اور سن سکتے ہیں۔", web171T:"آفت کا پیغام بورڈ (web171)", web171D:"انٹرنیٹ پر پیغام چھوڑیں (انگریزی، چینی، کوریائی، جاپانی)۔",
 hQk:"زلزلے اور سونامی (JMA کے اعلانات)", qkNote:"یہاں جاپان کے محکمہ موسمیات (JMA) کے اعلانات 1 سے 2 منٹ کی تاخیر سے دکھائے جاتے ہیں۔ یہ ایپ خود کوئی پیش گوئی یا وارننگ جاری نہیں کرتی۔ انخلا کا فیصلہ JMA، ٹی وی اور اپنے شہر کے دفتر کی معلومات سے کریں۔", qkLoad:"لوڈ ہو رہا ہے…", qkErr:"JMA کی معلومات لوڈ نہ ہو سکیں۔ نیچے کے بٹن سے JMA کا صفحہ کھولیں۔", qkRetry:"دوبارہ کوشش کریں", qkRef:"تازہ کریں", qkGot:"حاصل کرنے کا وقت: {t} (جاپان کا وقت)", qkNone:"کوئی مطابقت رکھنے والی زلزلے کی رپورٹ نہیں۔", qkAll:"سب", qk3:"شدت 3 یا زیادہ", qkMine:"{p} میں محسوس ہوا", qkMaxI:"زیادہ سے زیادہ شدت", qkYou:"{p}: شدت {i}", qkIHelp:"شدت (شندو) جھٹکے کی طاقت ہے (JMA کا پیمانہ، 0 سے 7؛ 5 اور 6 میں − اور + ہوتے ہیں)۔ M (میگنیٹیوڈ) زلزلے کا حجم ہے جو ایک الگ چیز ہے۔ اوقات جاپان کے وقت میں ہیں۔", qkShow:"مزید دکھائیں", qkSrc:"ماخذ: جاپان کے محکمہ موسمیات کی ویب سائٹ ({u})، اس ایپ نے ترتیب دیا۔ جگہوں اور رپورٹوں کے نام JMA کے اپنے جاپانی اور انگریزی نام ہیں۔", qkMore:"JMA کے صفحے پر دیکھیں (زلزلے)", tsMore:"JMA کے صفحے پر دیکھیں (سونامی)",
 tsH:"سونامی", tsNone:"JMA کی فہرست میں پچھلے 24 گھنٹوں میں سونامی کا کوئی اعلان نہیں۔", tsLast:"آخری اعلان: {t}", tsNew:"سونامی کے بارے میں اعلان موجود ہے", tsSee:"تفصیل اور موجودہ صورتحال کے لیے ہمیشہ JMA کا صفحہ دیکھیں۔", tsErr:"سونامی کی معلومات لوڈ نہ ہو سکیں۔ JMA کا صفحہ دیکھیں۔", tsCare:"اگر آپ ساحل یا دریا کے قریب ہیں تو فوراً دور ہو جائیں۔ JMA، ٹی وی اور اپنے شہر کے دفتر کی ہدایات پر عمل کریں۔", oH:"دیگر اعلانات (پچھلے 7 دن)",
 hZr:"قیام کی مدت کی یاد دہانی", zrLead:"اپنے ریزیڈنس کارڈ پر لکھی ہوئی ختم ہونے کی تاریخ درج کریں، تاکہ معلوم ہو کہ کتنے دن باقی ہیں اور کب سے درخواست دی جا سکتی ہے۔ تاریخ صرف اسی ڈیوائس میں رکھی جاتی ہے، کہیں نہیں بھیجی جاتی۔", zrDate:"ختم ہونے کی تاریخ", zrSave:"محفوظ کریں", zrDel:"حذف کریں", zrDelQ:"محفوظ کی ہوئی تاریخ حذف کریں؟", zrLeft:"ختم ہونے کی تاریخ میں {n} دن باقی ہیں", zrToday:"ختم ہونے کی تاریخ آج ہے", zrOver:"ختم ہونے کی تاریخ کو {n} دن گزر چکے ہیں", zrFrom:"درخواست تقریباً اس تاریخ سے دی جا سکتی ہے: {d}", zrNow:"آپ ابھی درخواست دے سکتے ہیں۔", zrRule:"جن کی قیام کی مدت 6 ماہ یا زیادہ ہے، اور مستقل رہائشی (16 سال یا زیادہ)، ختم ہونے کی تاریخ سے 3 ماہ پہلے سے درخواست دے سکتے ہیں (امیگریشن سروسز ایجنسی)۔", zrDo:"ختم ہونے کی تاریخ سے پہلے امیگریشن دفتر میں کارروائی مکمل کریں۔ تفصیل ہمیشہ نیچے کے سرکاری صفحات پر دیکھیں۔", zrBad:"براہ کرم درست تاریخ درج کریں۔", zrSaved:"محفوظ ہو گیا۔", zrTopNote:"ختم ہونے کی تاریخ سے 90 دن پہلے سے، ایپ کھولنے پر ہوم اسکرین پر اطلاع دکھائی دیتی ہے۔ کوئی نوٹیفکیشن نہیں بھیجا جاتا۔", zrL1:"قیام کی مدت میں توسیع (امیگریشن سروسز ایجنسی)", zrL2:"ریزیڈنس کارڈ کی میعاد کی تجدید (مستقل رہائشی وغیرہ)",
 hAsk:"کہاں پوچھیں", askIsaT:"امیگریشن انفارمیشن سینٹر (امیگریشن سروسز ایجنسی)", askIsaD:"قیام کی کارروائی کے بارے میں سوالات۔ کام کے دن \u20668:30–17:15\u2069۔ جاپانی، انگریزی، چینی، کوریائی، ہسپانوی، پرتگالی، ویتنامی، نیپالی، تھائی، برمی، سنہالی۔", askFrT:"غیر ملکی رہائشیوں کا سپورٹ سینٹر (FRESC)", askFrD:"کام، رہائش، قیام اور روزمرہ زندگی کے مسائل پر مشورہ۔ کام کے دن \u20669:00–17:00\u2069۔",
 hGd:"سرکاری رہنما", gdBookT:"زندگی اور کام کی گائیڈ بک (امیگریشن سروسز ایجنسی)", gdBookD:"جاپان میں زندگی کے اصول: قیام، کام، ہسپتال، ٹیکس، آفات وغیرہ۔ آسان جاپانی، انگریزی، انڈونیشیائی، ترکی اور دیگر زبانوں میں۔", gdPortalT:"غیر ملکیوں کے لیے روزمرہ زندگی کا سپورٹ پورٹل", gdJmaT:"JMA کی کئی زبانوں میں آفات کی معلومات", gdJmaD:"موسم، زلزلے، سونامی، آتش فشاں (انگریزی، انڈونیشیائی وغیرہ)۔", ext:"(بیرونی سائٹ کھلتی ہے)" },
id:{ lead:"Informasi keselamatan dan urusan administrasi untuk hidup di Jepang, berdasarkan sumber resmi pemerintah.", hEm:"Telepon darurat", em110:"Polisi (kejahatan, kecelakaan)", em119:"Kebakaran / Ambulans", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 jam, 365 hari. Bahasa Inggris, Mandarin, Korea. Bantuan saat sakit, kecelakaan, atau bencana.", em171T:"Layanan Pesan Suara Bencana", em171D:"Saat bencana besar, Anda dapat meninggalkan dan mendengarkan pesan suara.", web171T:"Papan Pesan Bencana (web171)", web171D:"Tinggalkan pesan lewat internet (Inggris, Mandarin, Korea, Jepang).",
 hQk:"Gempa dan tsunami (pengumuman JMA)", qkNote:"Halaman ini menampilkan pengumuman Badan Meteorologi Jepang (JMA) dengan jeda 1–2 menit. Aplikasi ini tidak membuat prakiraan atau peringatan. Untuk memutuskan evakuasi, ikuti JMA, TV, dan kantor kota Anda.", qkLoad:"Memuat…", qkErr:"Informasi JMA tidak dapat dimuat. Silakan buka halaman JMA dengan tombol di bawah.", qkRetry:"Coba lagi", qkRef:"Perbarui", qkGot:"Diambil: {t} (waktu Jepang)", qkNone:"Tidak ada laporan gempa yang cocok.", qkAll:"Semua", qk3:"Intensitas 3 atau lebih", qkMine:"Terasa di {p}", qkMaxI:"Intensitas maks.", qkYou:"{p}: intensitas {i}", qkIHelp:"Intensitas (shindo) adalah kuatnya guncangan (skala JMA, 0–7; 5 dan 6 memiliki − dan +). M (magnitudo) adalah besarnya gempa, dan itu berbeda. Waktu adalah waktu Jepang.", qkShow:"Lihat lainnya", qkSrc:"Sumber: situs Badan Meteorologi Jepang ({u}), diolah oleh aplikasi ini. Nama tempat dan nama laporan adalah bahasa Jepang dan Inggris dari JMA.", qkMore:"Lihat di halaman JMA (gempa)", tsMore:"Lihat di halaman JMA (tsunami)",
 tsH:"Tsunami", tsNone:"Daftar JMA tidak memuat pengumuman tsunami dalam 24 jam terakhir.", tsLast:"Pengumuman terakhir: {t}", tsNew:"Ada pengumuman tentang tsunami", tsSee:"Untuk rincian dan keadaan terkini, selalu periksa halaman JMA.", tsErr:"Informasi tsunami tidak dapat dimuat. Silakan periksa halaman JMA.", tsCare:"Jika Anda berada di dekat pantai atau sungai, segera menjauh. Ikuti JMA, TV, dan kantor kota Anda.", oH:"Pengumuman lain (7 hari terakhir)",
 hZr:"Pengingat masa tinggal", zrLead:"Masukkan tanggal berakhir yang tertulis di kartu izin tinggal (zairyu card) untuk melihat sisa hari dan kapan Anda bisa mengajukan permohonan. Tanggal hanya disimpan di perangkat ini dan tidak dikirim ke mana pun.", zrDate:"Tanggal berakhir", zrSave:"Simpan", zrDel:"Hapus", zrDelQ:"Hapus tanggal yang tersimpan?", zrLeft:"{n} hari lagi sampai tanggal berakhir", zrToday:"Tanggal berakhir adalah hari ini", zrOver:"Sudah lewat {n} hari dari tanggal berakhir", zrFrom:"Perkiraan mulai bisa mengajukan: {d}", zrNow:"Anda sudah bisa mengajukan permohonan.", zrRule:"Orang dengan masa tinggal 6 bulan atau lebih, dan penduduk tetap (16 tahun ke atas), dapat mengajukan mulai 3 bulan sebelum tanggal berakhir (Badan Layanan Imigrasi).", zrDo:"Selesaikan prosedur di kantor imigrasi sebelum tanggal berakhir. Selalu periksa rinciannya di halaman resmi di bawah.", zrBad:"Masukkan tanggal yang benar.", zrSaved:"Tersimpan.", zrTopNote:"Mulai 90 hari sebelum tanggal berakhir, pemberitahuan muncul di beranda saat Anda membuka aplikasi. Tidak ada notifikasi yang dikirim.", zrL1:"Perpanjangan masa tinggal (Badan Layanan Imigrasi)", zrL2:"Pembaruan masa berlaku kartu izin tinggal (penduduk tetap, dll.)",
 hAsk:"Tempat bertanya", askIsaT:"Pusat Informasi Imigrasi (Badan Layanan Imigrasi)", askIsaD:"Pertanyaan tentang prosedur izin tinggal. Hari kerja 8:30–17:15. Jepang, Inggris, Mandarin, Korea, Spanyol, Portugis, Vietnam, Nepal, Thai, Myanmar, Sinhala.", askFrT:"Pusat Dukungan Penduduk Asing (FRESC)", askFrD:"Konsultasi tentang pekerjaan, tempat tinggal, izin tinggal, dan kehidupan sehari-hari. Hari kerja 9:00–17:00.",
 hGd:"Panduan resmi pemerintah", gdBookT:"Buku Panduan Hidup dan Bekerja (Badan Layanan Imigrasi)", gdBookD:"Aturan hidup di Jepang: izin tinggal, kerja, rumah sakit, pajak, bencana, dan lainnya. Dalam bahasa Jepang mudah, Inggris, Indonesia, Turki, dan bahasa lain.", gdPortalT:"Portal Dukungan Kehidupan Sehari-hari untuk Warga Asing", gdJmaT:"Informasi bencana multibahasa dari JMA", gdJmaD:"Cuaca, gempa, tsunami, gunung berapi (Inggris, Indonesia, dan lainnya).", ext:"(membuka situs luar)" },
bn:{ lead:"জাপানে বসবাসের জন্য নিরাপত্তা ও কাগজপত্রের তথ্য, সরকারি উৎসের ভিত্তিতে।", hEm:"জরুরি ফোন", em110:"পুলিশ (অপরাধ, দুর্ঘটনা)", em119:"আগুন / অ্যাম্বুলেন্স", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"২৪ ঘণ্টা, ৩৬৫ দিন। ইংরেজি, চীনা, কোরীয়। অসুস্থতা, দুর্ঘটনা বা দুর্যোগে সহায়তা।", em171T:"দুর্যোগকালীন ভয়েস বার্তা লাইন", em171D:"বড় দুর্যোগের সময় আপনি ভয়েস বার্তা রাখতে ও শুনতে পারেন।", web171T:"দুর্যোগ বার্তা বোর্ড (web171)", web171D:"ইন্টারনেটে বার্তা রাখুন (ইংরেজি, চীনা, কোরীয়, জাপানি)।",
 hQk:"ভূমিকম্প ও সুনামি (JMA-এর ঘোষণা)", qkNote:"এখানে জাপান আবহাওয়া সংস্থা (JMA)-এর ঘোষণা ১–২ মিনিট দেরিতে দেখানো হয়। এই অ্যাপ নিজে কোনো পূর্বাভাস বা সতর্কবার্তা দেয় না। সরে যাওয়ার সিদ্ধান্তের জন্য JMA, টিভি ও আপনার সিটি অফিসের তথ্য অনুসরণ করুন।", qkLoad:"লোড হচ্ছে…", qkErr:"JMA-এর তথ্য লোড করা যায়নি। নিচের বোতাম থেকে JMA-এর পাতা খুলুন।", qkRetry:"আবার চেষ্টা করুন", qkRef:"রিফ্রেশ", qkGot:"সংগ্রহের সময়: {t} (জাপান সময়)", qkNone:"মিলে যাওয়া কোনো ভূমিকম্পের রিপোর্ট নেই।", qkAll:"সব", qk3:"তীব্রতা ৩ বা বেশি", qkMine:"{p}-এ অনুভূত", qkMaxI:"সর্বোচ্চ তীব্রতা", qkYou:"{p}: তীব্রতা {i}", qkIHelp:"তীব্রতা (শিন্দো) হলো কাঁপুনির শক্তি (JMA স্কেল, ০–৭; ৫ ও ৬-এ − এবং + আছে)। M (ম্যাগনিটিউড) হলো ভূমিকম্পের আকার, যা আলাদা বিষয়। সময় জাপান সময়ে।", qkShow:"আরও দেখুন", qkSrc:"উৎস: জাপান আবহাওয়া সংস্থার ওয়েবসাইট ({u}), এই অ্যাপ দ্বারা সাজানো। স্থান ও রিপোর্টের নাম JMA-এর নিজস্ব জাপানি ও ইংরেজি নাম।", qkMore:"JMA-এর পাতায় দেখুন (ভূমিকম্প)", tsMore:"JMA-এর পাতায় দেখুন (সুনামি)",
 tsH:"সুনামি", tsNone:"JMA-এর তালিকায় গত ২৪ ঘণ্টায় সুনামির কোনো ঘোষণা নেই।", tsLast:"শেষ ঘোষণা: {t}", tsNew:"সুনামি সম্পর্কে ঘোষণা আছে", tsSee:"বিস্তারিত ও বর্তমান অবস্থার জন্য সবসময় JMA-এর পাতা দেখুন।", tsErr:"সুনামির তথ্য লোড করা যায়নি। JMA-এর পাতা দেখুন।", tsCare:"আপনি উপকূল বা নদীর কাছে থাকলে এখনই দূরে সরে যান। JMA, টিভি ও আপনার সিটি অফিসের নির্দেশ মেনে চলুন।", oH:"অন্যান্য ঘোষণা (গত ৭ দিন)",
 hZr:"অবস্থানের মেয়াদের অনুস্মারক", zrLead:"আপনার রেসিডেন্স কার্ডে লেখা মেয়াদ শেষের তারিখ দিন, তাহলে কত দিন বাকি এবং কবে থেকে আবেদন করা যাবে তা দেখা যাবে। তারিখটি শুধু এই ডিভাইসে রাখা হয়, কোথাও পাঠানো হয় না।", zrDate:"মেয়াদ শেষের তারিখ", zrSave:"সংরক্ষণ", zrDel:"মুছুন", zrDelQ:"সংরক্ষিত তারিখ মুছবেন?", zrLeft:"মেয়াদ শেষ হতে {n} দিন বাকি", zrToday:"আজ মেয়াদ শেষের তারিখ", zrOver:"মেয়াদ শেষের তারিখ {n} দিন পার হয়েছে", zrFrom:"আনুমানিক এই তারিখ থেকে আবেদন করা যাবে: {d}", zrNow:"আপনি এখনই আবেদন করতে পারেন।", zrRule:"যাদের অবস্থানের মেয়াদ ৬ মাস বা তার বেশি, এবং স্থায়ী বাসিন্দারা (১৬ বছর বা বেশি), মেয়াদ শেষের ৩ মাস আগে থেকে আবেদন করতে পারেন (ইমিগ্রেশন সার্ভিসেস এজেন্সি)।", zrDo:"মেয়াদ শেষের তারিখের আগে ইমিগ্রেশন অফিসে প্রক্রিয়া সম্পন্ন করুন। বিস্তারিত সবসময় নিচের সরকারি পাতায় যাচাই করুন।", zrBad:"সঠিক তারিখ দিন।", zrSaved:"সংরক্ষিত হয়েছে।", zrTopNote:"মেয়াদ শেষের ৯০ দিন আগে থেকে, অ্যাপ খুললে হোম স্ক্রিনে একটি বার্তা দেখা যায়। কোনো নোটিফিকেশন পাঠানো হয় না।", zrL1:"অবস্থানের মেয়াদ বাড়ানো (ইমিগ্রেশন সার্ভিসেস এজেন্সি)", zrL2:"রেসিডেন্স কার্ডের মেয়াদ নবায়ন (স্থায়ী বাসিন্দা ইত্যাদি)",
 hAsk:"কোথায় জিজ্ঞাসা করবেন", askIsaT:"ইমিগ্রেশন তথ্য কেন্দ্র (ইমিগ্রেশন সার্ভিসেস এজেন্সি)", askIsaD:"অবস্থান সংক্রান্ত প্রক্রিয়ার প্রশ্ন। কর্মদিবসে ৮:৩০–১৭:১৫। জাপানি, ইংরেজি, চীনা, কোরীয়, স্প্যানিশ, পর্তুগিজ, ভিয়েতনামি, নেপালি, থাই, বর্মি, সিংহলি।", askFrT:"বিদেশি বাসিন্দা সহায়তা কেন্দ্র (FRESC)", askFrD:"কাজ, বাসস্থান, অবস্থান ও দৈনন্দিন জীবনের সমস্যায় পরামর্শ। কর্মদিবসে ৯:০০–১৭:০০।",
 hGd:"সরকারি নির্দেশিকা", gdBookT:"জীবনযাপন ও কাজের গাইডবুক (ইমিগ্রেশন সার্ভিসেস এজেন্সি)", gdBookD:"জাপানে জীবনের নিয়ম: অবস্থান, কাজ, হাসপাতাল, কর, দুর্যোগ ইত্যাদি। সহজ জাপানি, ইংরেজি, ইন্দোনেশীয়, তুর্কি ও অন্যান্য ভাষায়।", gdPortalT:"বিদেশিদের জন্য দৈনন্দিন জীবন সহায়তা পোর্টাল", gdJmaT:"JMA-এর বহুভাষিক দুর্যোগ তথ্য", gdJmaD:"আবহাওয়া, ভূমিকম্প, সুনামি, আগ্নেয়গিরি (ইংরেজি, ইন্দোনেশীয় ইত্যাদি)।", ext:"(বাইরের সাইট খুলবে)" },
ms:{ lead:"Maklumat keselamatan dan urusan rasmi untuk tinggal di Jepun, berdasarkan sumber rasmi kerajaan.", hEm:"Panggilan kecemasan", em110:"Polis (jenayah, kemalangan)", em119:"Kebakaran / Ambulans", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 jam, 365 hari. Bahasa Inggeris, Cina, Korea. Bantuan semasa sakit, kemalangan atau bencana.", em171T:"Talian Mesej Suara Bencana", em171D:"Semasa bencana besar, anda boleh meninggalkan dan mendengar mesej suara.", web171T:"Papan Mesej Bencana (web171)", web171D:"Tinggalkan mesej melalui internet (Inggeris, Cina, Korea, Jepun).",
 hQk:"Gempa bumi dan tsunami (pengumuman JMA)", qkNote:"Halaman ini memaparkan pengumuman Agensi Meteorologi Jepun (JMA) dengan kelewatan 1–2 minit. Aplikasi ini tidak membuat ramalan atau amaran. Untuk memutuskan sama ada perlu berpindah, ikut JMA, TV dan pejabat bandar anda.", qkLoad:"Memuatkan…", qkErr:"Maklumat JMA tidak dapat dimuatkan. Sila buka halaman JMA dengan butang di bawah.", qkRetry:"Cuba lagi", qkRef:"Muat semula", qkGot:"Diambil: {t} (waktu Jepun)", qkNone:"Tiada laporan gempa bumi yang sepadan.", qkAll:"Semua", qk3:"Keamatan 3 atau lebih", qkMine:"Dirasai di {p}", qkMaxI:"Keamatan maks.", qkYou:"{p}: keamatan {i}", qkIHelp:"Keamatan (shindo) ialah kekuatan gegaran (skala JMA, 0–7; 5 dan 6 ada − dan +). M (magnitud) ialah saiz gempa bumi, dan ia berbeza. Waktu ialah waktu Jepun.", qkShow:"Lihat lagi", qkSrc:"Sumber: laman web Agensi Meteorologi Jepun ({u}), diproses oleh aplikasi ini. Nama tempat dan nama laporan ialah bahasa Jepun dan Inggeris daripada JMA.", qkMore:"Lihat di halaman JMA (gempa bumi)", tsMore:"Lihat di halaman JMA (tsunami)",
 tsH:"Tsunami", tsNone:"Senarai JMA tidak mempunyai pengumuman tsunami dalam 24 jam yang lalu.", tsLast:"Pengumuman terakhir: {t}", tsNew:"Ada pengumuman tentang tsunami", tsSee:"Untuk butiran dan keadaan semasa, sentiasa semak halaman JMA.", tsErr:"Maklumat tsunami tidak dapat dimuatkan. Sila semak halaman JMA.", tsCare:"Jika anda berada berhampiran pantai atau sungai, segera beredar. Ikut JMA, TV dan pejabat bandar anda.", oH:"Pengumuman lain (7 hari lalu)",
 hZr:"Peringatan tempoh tinggal", zrLead:"Masukkan tarikh tamat yang tertulis pada kad kediaman (zairyu card) anda untuk melihat baki hari dan bila anda boleh memohon. Tarikh hanya disimpan dalam peranti ini dan tidak dihantar ke mana-mana.", zrDate:"Tarikh tamat", zrSave:"Simpan", zrDel:"Padam", zrDelQ:"Padam tarikh yang disimpan?", zrLeft:"{n} hari lagi sebelum tarikh tamat", zrToday:"Tarikh tamat ialah hari ini", zrOver:"Sudah {n} hari melepasi tarikh tamat", zrFrom:"Anggaran boleh memohon mulai: {d}", zrNow:"Anda sudah boleh memohon.", zrRule:"Orang yang mempunyai tempoh tinggal 6 bulan atau lebih, dan penduduk tetap (16 tahun ke atas), boleh memohon mulai 3 bulan sebelum tarikh tamat (Agensi Perkhidmatan Imigresen).", zrDo:"Selesaikan prosedur di pejabat imigresen sebelum tarikh tamat. Sentiasa semak butiran di halaman rasmi di bawah.", zrBad:"Sila masukkan tarikh yang betul.", zrSaved:"Disimpan.", zrTopNote:"Mulai 90 hari sebelum tarikh tamat, satu notis muncul di skrin utama apabila anda membuka aplikasi. Tiada pemberitahuan dihantar.", zrL1:"Pelanjutan tempoh tinggal (Agensi Perkhidmatan Imigresen)", zrL2:"Pembaharuan tempoh sah kad kediaman (penduduk tetap dll.)",
 hAsk:"Tempat bertanya", askIsaT:"Pusat Maklumat Imigresen (Agensi Perkhidmatan Imigresen)", askIsaD:"Soalan tentang prosedur kediaman. Hari bekerja 8:30–17:15. Jepun, Inggeris, Cina, Korea, Sepanyol, Portugis, Vietnam, Nepal, Thai, Myanmar, Sinhala.", askFrT:"Pusat Sokongan Penduduk Asing (FRESC)", askFrD:"Nasihat tentang kerja, tempat tinggal, status kediaman dan kehidupan harian. Hari bekerja 9:00–17:00.",
 hGd:"Panduan rasmi kerajaan", gdBookT:"Buku Panduan Kehidupan dan Pekerjaan (Agensi Perkhidmatan Imigresen)", gdBookD:"Peraturan hidup di Jepun: kediaman, kerja, hospital, cukai, bencana dan lain-lain. Dalam bahasa Jepun mudah, Inggeris, Indonesia, Turki dan bahasa lain.", gdPortalT:"Portal Sokongan Kehidupan Harian untuk Warga Asing", gdJmaT:"Maklumat bencana pelbagai bahasa daripada JMA", gdJmaD:"Cuaca, gempa bumi, tsunami, gunung berapi (Inggeris, Indonesia dan lain-lain).", ext:"(membuka laman luar)" },
tr:{ lead:"Japonya'da yaşam için güvenlik ve resmî işlemler hakkında bilgiler. Resmî devlet kaynaklarına dayanır.", hEm:"Acil telefonlar", em110:"Polis (suç, kaza)", em119:"Yangın / Ambulans", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 saat, 365 gün. İngilizce, Çince, Korece. Hastalık, kaza veya afet durumunda yardım.", em171T:"Afet Sesli Mesaj Hattı", em171D:"Büyük bir afette sesli mesaj bırakabilir ve dinleyebilirsiniz.", web171T:"Afet Mesaj Panosu (web171)", web171D:"İnternetten mesaj bırakın (İngilizce, Çince, Korece, Japonca).",
 hQk:"Deprem ve tsunami (JMA duyuruları)", qkNote:"Bu sayfa, Japonya Meteoroloji Ajansı'nın (JMA) duyurularını 1–2 dakika gecikmeyle gösterir. Bu uygulama tahmin veya uyarı yapmaz. Tahliye kararı için JMA'yı, televizyonu ve belediyenizi izleyin.", qkLoad:"Yükleniyor…", qkErr:"JMA bilgileri yüklenemedi. Lütfen aşağıdaki düğmeyle JMA sayfasını açın.", qkRetry:"Tekrar dene", qkRef:"Yenile", qkGot:"Alındı: {t} (Japonya saati)", qkNone:"Uygun deprem raporu yok.", qkAll:"Tümü", qk3:"Şiddet 3 ve üzeri", qkMine:"{p} bölgesinde hissedilenler", qkMaxI:"En yüksek şiddet", qkYou:"{p}: şiddet {i}", qkIHelp:"Şiddet (shindo), sarsıntının ne kadar güçlü olduğudur (JMA ölçeği, 0–7; 5 ve 6'nın − ve + basamakları vardır). M (büyüklük) depremin büyüklüğüdür ve farklı bir şeydir. Saatler Japonya saatidir.", qkShow:"Daha fazla göster", qkSrc:"Kaynak: Japonya Meteoroloji Ajansı web sitesi ({u}), bu uygulama tarafından işlenmiştir. Yer adları ve rapor adları JMA'nın kendi Japonca ve İngilizce adlarıdır.", qkMore:"JMA sayfasında gör (deprem)", tsMore:"JMA sayfasında gör (tsunami)",
 tsH:"Tsunami", tsNone:"JMA listesinde son 24 saatte tsunami duyurusu yok.", tsLast:"Son duyuru: {t}", tsNew:"Tsunami ile ilgili bir duyuru var", tsSee:"Ayrıntılar ve güncel durum için mutlaka JMA sayfasına bakın.", tsErr:"Tsunami bilgileri yüklenemedi. Lütfen JMA sayfasına bakın.", tsCare:"Kıyıya veya nehre yakınsanız hemen uzaklaşın. JMA'yı, televizyonu ve belediyenizi izleyin.", oH:"Diğer duyurular (son 7 gün)",
 hZr:"Oturum süresi hatırlatıcısı", zrLead:"Kaç gün kaldığını ve ne zaman başvurabileceğinizi görmek için oturum kartınızda yazan bitiş tarihini girin. Tarih yalnızca bu cihazda saklanır, hiçbir yere gönderilmez.", zrDate:"Bitiş tarihi", zrSave:"Kaydet", zrDel:"Sil", zrDelQ:"Kayıtlı tarih silinsin mi?", zrLeft:"Bitiş tarihine {n} gün kaldı", zrToday:"Bitiş tarihi bugün", zrOver:"Bitiş tarihi {n} gün geçti", zrFrom:"Yaklaşık olarak şu tarihten itibaren başvurabilirsiniz: {d}", zrNow:"Artık başvurabilirsiniz.", zrRule:"Oturum süresi 6 ay veya daha uzun olanlar ile kalıcı oturum sahipleri (16 yaş ve üzeri), bitiş tarihinden 3 ay önce başvurmaya başlayabilir (Göç Hizmetleri Ajansı).", zrDo:"İşlemi bitiş tarihinden önce göç bürosunda tamamlayın. Ayrıntıları mutlaka aşağıdaki resmî sayfalardan kontrol edin.", zrBad:"Lütfen doğru bir tarih girin.", zrSaved:"Kaydedildi.", zrTopNote:"Bitiş tarihinden 90 gün önce başlayarak, uygulamayı açtığınızda ana ekranda bir uyarı görünür. Bildirim gönderilmez.", zrL1:"Oturum süresinin uzatılması (Göç Hizmetleri Ajansı)", zrL2:"Oturum kartı geçerlilik süresinin yenilenmesi (kalıcı oturum sahipleri vb.)",
 hAsk:"Nereye sorulur", askIsaT:"Göç Bilgi Merkezi (Göç Hizmetleri Ajansı)", askIsaD:"Oturum işlemleriyle ilgili sorular. Hafta içi 8:30–17:15. Japonca, İngilizce, Çince, Korece, İspanyolca, Portekizce, Vietnamca, Nepalce, Tayca, Burmaca, Sinhalaca.", askFrT:"Yabancı Sakinler Destek Merkezi (FRESC)", askFrD:"İş, konut, oturum ve günlük yaşam sorunları için danışma. Hafta içi 9:00–17:00.",
 hGd:"Resmî devlet rehberleri", gdBookT:"Yaşam ve Çalışma Rehberi (Göç Hizmetleri Ajansı)", gdBookD:"Japonya'da yaşam kuralları: oturum, iş, hastane, vergi, afetler ve daha fazlası. Kolay Japonca, İngilizce, Endonezce, Türkçe ve başka dillerde.", gdPortalT:"Yabancılar için Günlük Yaşam Destek Portalı", gdJmaT:"JMA'nın çok dilli afet bilgileri", gdJmaD:"Hava durumu, deprem, tsunami, yanardağ (İngilizce, Endonezce ve diğerleri).", ext:"(dış site açılır)" },
fa:{ lead:"اطلاعات ایمنی و کارهای اداری برای زندگی در ژاپن، بر پایهٔ منابع رسمی دولتی.", hEm:"تلفن‌های اضطراری", em110:"پلیس (جرم، تصادف)", em119:"آتش‌سوزی / آمبولانس", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"۲۴ ساعته، ۳۶۵ روز. انگلیسی، چینی، کره‌ای. کمک در هنگام بیماری، حادثه یا بلای طبیعی.", em171T:"خط پیام صوتی هنگام بلایا", em171D:"در بلای بزرگ می‌توانید پیام صوتی بگذارید و بشنوید.", web171T:"تابلوی پیام بلایا (web171)", web171D:"از راه اینترنت پیام بگذارید (انگلیسی، چینی، کره‌ای، ژاپنی).",
 hQk:"زلزله و سونامی (اعلام‌های JMA)", qkNote:"این صفحه اعلام‌های سازمان هواشناسی ژاپن (JMA) را با ۱ تا ۲ دقیقه تأخیر نشان می‌دهد. این برنامه خودش پیش‌بینی یا هشدار صادر نمی‌کند. برای تصمیم دربارهٔ تخلیه، از JMA، تلویزیون و شهرداری خود پیروی کنید.", qkLoad:"در حال بارگذاری…", qkErr:"اطلاعات JMA بارگذاری نشد. لطفاً با دکمهٔ زیر صفحهٔ JMA را باز کنید.", qkRetry:"تلاش دوباره", qkRef:"به‌روزرسانی", qkGot:"زمان دریافت: {t} (به وقت ژاپن)", qkNone:"گزارش زلزلهٔ مطابق وجود ندارد.", qkAll:"همه", qk3:"شدت ۳ یا بیشتر", qkMine:"حس‌شده در {p}", qkMaxI:"بیشترین شدت", qkYou:"{p}: شدت {i}", qkIHelp:"شدت (شیندو) قدرت لرزش است (مقیاس JMA، از ۰ تا ۷؛ درجه‌های ۵ و ۶ علامت − و + دارند). M (بزرگی) اندازهٔ زلزله است و چیز دیگری است. زمان‌ها به وقت ژاپن است.", qkShow:"نمایش بیشتر", qkSrc:"منبع: وب‌سایت سازمان هواشناسی ژاپن ({u})، با پردازش این برنامه. نام مکان‌ها و نام گزارش‌ها همان نام‌های ژاپنی و انگلیسی JMA است.", qkMore:"دیدن در صفحهٔ JMA (زلزله)", tsMore:"دیدن در صفحهٔ JMA (سونامی)",
 tsH:"سونامی", tsNone:"در فهرست JMA در ۲۴ ساعت گذشته اعلامی دربارهٔ سونامی نیست.", tsLast:"آخرین اعلام: {t}", tsNew:"اعلامی دربارهٔ سونامی وجود دارد", tsSee:"برای جزئیات و وضعیت کنونی، همیشه صفحهٔ JMA را ببینید.", tsErr:"اطلاعات سونامی بارگذاری نشد. لطفاً صفحهٔ JMA را ببینید.", tsCare:"اگر نزدیک ساحل یا رودخانه هستید، فوراً دور شوید. از JMA، تلویزیون و شهرداری خود پیروی کنید.", oH:"اعلام‌های دیگر (۷ روز گذشته)",
 hZr:"یادآور مدت اقامت", zrLead:"تاریخ پایانی را که روی کارت اقامت شما نوشته شده وارد کنید تا ببینید چند روز مانده و از چه زمانی می‌توانید درخواست بدهید. تاریخ فقط در همین دستگاه نگه داشته می‌شود و به جایی فرستاده نمی‌شود.", zrDate:"تاریخ پایان", zrSave:"ذخیره", zrDel:"حذف", zrDelQ:"تاریخ ذخیره‌شده حذف شود؟", zrLeft:"{n} روز تا تاریخ پایان مانده است", zrToday:"تاریخ پایان امروز است", zrOver:"{n} روز از تاریخ پایان گذشته است", zrFrom:"تقریباً از این تاریخ می‌توانید درخواست بدهید: {d}", zrNow:"اکنون می‌توانید درخواست بدهید.", zrRule:"کسانی که مدت اقامتشان ۶ ماه یا بیشتر است، و دارندگان اقامت دائم (۱۶ سال به بالا)، می‌توانند از ۳ ماه پیش از تاریخ پایان درخواست بدهند (سازمان خدمات مهاجرت).", zrDo:"پیش از تاریخ پایان، کارها را در ادارهٔ مهاجرت انجام دهید. جزئیات را همیشه در صفحه‌های رسمی زیر بررسی کنید.", zrBad:"لطفاً تاریخ درست وارد کنید.", zrSaved:"ذخیره شد.", zrTopNote:"از ۹۰ روز پیش از تاریخ پایان، هنگام باز کردن برنامه یک یادآور در صفحهٔ اصلی نشان داده می‌شود. اعلان فرستاده نمی‌شود.", zrL1:"تمدید مدت اقامت (سازمان خدمات مهاجرت)", zrL2:"تمدید اعتبار کارت اقامت (دارندگان اقامت دائم و دیگران)",
 hAsk:"از کجا بپرسیم", askIsaT:"مرکز اطلاعات مهاجرت (سازمان خدمات مهاجرت)", askIsaD:"پرسش دربارهٔ کارهای اقامت. روزهای کاری ۸:۳۰ تا ۱۷:۱۵. ژاپنی، انگلیسی، چینی، کره‌ای، اسپانیایی، پرتغالی، ویتنامی، نپالی، تایلندی، برمه‌ای، سینهالی.", askFrT:"مرکز پشتیبانی ساکنان خارجی (FRESC)", askFrD:"مشاوره دربارهٔ کار، مسکن، اقامت و زندگی روزمره. روزهای کاری ۹:۰۰ تا ۱۷:۰۰.",
 hGd:"راهنماهای رسمی دولت", gdBookT:"کتاب راهنمای زندگی و کار (سازمان خدمات مهاجرت)", gdBookD:"قواعد زندگی در ژاپن: اقامت، کار، بیمارستان، مالیات، بلایا و موارد دیگر. به ژاپنی ساده، انگلیسی، اندونزیایی، ترکی و زبان‌های دیگر.", gdPortalT:"درگاه پشتیبانی زندگی روزمره برای خارجیان", gdJmaT:"اطلاعات چندزبانهٔ JMA دربارهٔ بلایا", gdJmaD:"هوا، زلزله، سونامی، آتشفشان (انگلیسی، اندونزیایی و غیره).", ext:"(سایت بیرونی باز می‌شود)" },
uz:{ lead:"Yaponiyada yashash uchun xavfsizlik va rasmiy ishlar haqida ma'lumot. Rasmiy davlat manbalariga asoslangan.", hEm:"Favqulodda telefonlar", em110:"Politsiya (jinoyat, baxtsiz hodisa)", em119:"Yong'in / Tez yordam", emHotT:"Japan Visitor Hotline (JNTO)", emHotD:"24 soat, 365 kun. Ingliz, xitoy, koreys tillari. Kasallik, baxtsiz hodisa yoki ofat paytida yordam.", em171T:"Ofat paytidagi ovozli xabar liniyasi", em171D:"Katta ofat paytida ovozli xabar qoldirish va tinglash mumkin.", web171T:"Ofat xabarlar taxtasi (web171)", web171D:"Internet orqali xabar qoldiring (ingliz, xitoy, koreys, yapon tillari).",
 hQk:"Zilzila va sunami (JMA e'lonlari)", qkNote:"Bu sahifa Yaponiya Meteorologiya Agentligi (JMA) e'lonlarini 1–2 daqiqa kechikish bilan ko'rsatadi. Bu ilova o'zi prognoz yoki ogohlantirish bermaydi. Evakuatsiya haqida qaror qilish uchun JMA, televizor va shahar idorangiz ma'lumotlariga amal qiling.", qkLoad:"Yuklanmoqda…", qkErr:"JMA ma'lumotlarini yuklab bo'lmadi. Pastdagi tugma orqali JMA sahifasini oching.", qkRetry:"Qayta urinish", qkRef:"Yangilash", qkGot:"Olingan vaqt: {t} (Yaponiya vaqti)", qkNone:"Mos keladigan zilzila xabari yo'q.", qkAll:"Hammasi", qk3:"Kuch 3 va undan yuqori", qkMine:"{p} hududida sezilganlar", qkMaxI:"Eng yuqori kuch", qkYou:"{p}: kuch {i}", qkIHelp:"Kuch (shindo) — silkinish qanchalik kuchli bo'lgani (JMA shkalasi, 0–7; 5 va 6 da − va + bor). M (magnituda) — zilzilaning o'lchami, bu boshqa narsa. Vaqtlar Yaponiya vaqti bo'yicha.", qkShow:"Yana ko'rsatish", qkSrc:"Manba: Yaponiya Meteorologiya Agentligi sayti ({u}), ushbu ilova tomonidan qayta ishlangan. Joy nomlari va xabar nomlari JMA ning o'z yaponcha va inglizcha nomlari.", qkMore:"JMA sahifasida ko'rish (zilzila)", tsMore:"JMA sahifasida ko'rish (sunami)",
 tsH:"Sunami", tsNone:"JMA ro'yxatida so'nggi 24 soatda sunami haqida e'lon yo'q.", tsLast:"Oxirgi e'lon: {t}", tsNew:"Sunami haqida e'lon bor", tsSee:"Tafsilotlar va hozirgi holat uchun doimo JMA sahifasini tekshiring.", tsErr:"Sunami ma'lumotlarini yuklab bo'lmadi. JMA sahifasini tekshiring.", tsCare:"Agar dengiz qirg'og'i yoki daryo yaqinida bo'lsangiz, darhol uzoqlashing. JMA, televizor va shahar idorangiz ko'rsatmalariga amal qiling.", oH:"Boshqa e'lonlar (so'nggi 7 kun)",
 hZr:"Yashash muddati eslatmasi", zrLead:"Necha kun qolganini va qachondan ariza berish mumkinligini ko'rish uchun yashash kartangizda yozilgan tugash sanasini kiriting. Sana faqat shu qurilmada saqlanadi, hech qayerga yuborilmaydi.", zrDate:"Tugash sanasi", zrSave:"Saqlash", zrDel:"O'chirish", zrDelQ:"Saqlangan sana o'chirilsinmi?", zrLeft:"Tugash sanasigacha {n} kun qoldi", zrToday:"Tugash sanasi bugun", zrOver:"Tugash sanasidan {n} kun o'tdi", zrFrom:"Taxminan shu sanadan ariza berish mumkin: {d}", zrNow:"Hozir ariza berishingiz mumkin.", zrRule:"Yashash muddati 6 oy yoki undan ko'p bo'lganlar va doimiy yashovchilar (16 yosh va undan katta) tugash sanasidan 3 oy oldin ariza bera boshlashi mumkin (Immigratsiya xizmatlari agentligi).", zrDo:"Tugash sanasidan oldin immigratsiya idorasida rasmiylashtiring. Tafsilotlarni doimo pastdagi rasmiy sahifalardan tekshiring.", zrBad:"To'g'ri sana kiriting.", zrSaved:"Saqlandi.", zrTopNote:"Tugash sanasidan 90 kun oldin boshlab, ilovani ochganingizda bosh sahifada eslatma chiqadi. Bildirishnoma yuborilmaydi.", zrL1:"Yashash muddatini uzaytirish (Immigratsiya xizmatlari agentligi)", zrL2:"Yashash kartasi amal qilish muddatini yangilash (doimiy yashovchilar va boshqalar)",
 hAsk:"Qayerdan so'rash mumkin", askIsaT:"Immigratsiya axborot markazi (Immigratsiya xizmatlari agentligi)", askIsaD:"Yashash tartiblari bo'yicha savollar. Ish kunlari 8:30–17:15. Yapon, ingliz, xitoy, koreys, ispan, portugal, vyetnam, nepal, tay, myanma, singal tillari.", askFrT:"Chet ellik yashovchilarni qo'llab-quvvatlash markazi (FRESC)", askFrD:"Ish, uy-joy, yashash maqomi va kundalik hayot bo'yicha maslahat. Ish kunlari 9:00–17:00.",
 hGd:"Rasmiy davlat qo'llanmalari", gdBookT:"Yashash va ishlash bo'yicha qo'llanma (Immigratsiya xizmatlari agentligi)", gdBookD:"Yaponiyada hayot qoidalari: yashash, ish, shifoxona, soliq, ofatlar va boshqalar. Oson yapon, ingliz, indonez, turk va boshqa tillarda.", gdPortalT:"Chet elliklar uchun kundalik hayotni qo'llab-quvvatlash portali", gdJmaT:"JMA ning ko'p tilli ofat ma'lumotlari", gdJmaD:"Ob-havo, zilzila, sunami, vulqon (ingliz, indonez va boshqalar).", ext:"(tashqi sayt ochiladi)" }
};
// 「近くの避難場所」の言葉（10の言葉）。名前・住所・市町村のメモは、国土地理院のデータの日本語のまま出す（訳さない）
var SHL = {
ja:{ hSh:"近くの避難場所", shLead:"災害の種類ごとに、逃げる場所が決まっています。種類をえらんで、さがしてください。国土地理院のデータです。",
 k04:"地震", k05:"津波", k01:"洪水", k02:"崖崩れ・土石流・地滑り", k03:"高潮", k06:"大規模な火事", k07:"内水氾濫", k08:"火山現象", ksih:"避難所（生活する所）",
 shJa:"日本語の名前: {n}", shEvNote:"「指定緊急避難場所」は、災害の危険がせまったときに、命を守るために、急いで逃げる場所です。", shSihNote:"「指定避難所」は、危険がなくなるまで、または、家に戻れなくなったときに、しばらく滞在する施設です。急いで逃げる場所（指定緊急避難場所）とは、別の場所のことがあります。",
 shFrom:"「{p}」から近い順", shFromHere:"今いる場所から近い順", shUseHere:"今いる場所", shChange:"場所を変える", shPick:"場所をえらぶ", shNoPlace:"場所が、まだ決まっていません。「場所をえらぶ」か「今いる場所」を押してください。",
 shFind:"近くをさがす", shLoad:"さがしています…", shErr:"読み込めませんでした。電波を確かめて、もう一度おためしください。", shNone:"{km} km 以内に、この種類の場所は、見つかりませんでした。", shNoData:"この場所のデータは、ありません（日本の中だけです）。",
 shCount:"近い順に {n} か所", shData:"国土地理院のファイルの日付: {d}", shFor:"対象の災害:", shMemo:"市町村のメモ:", shMap:"地図で開く",
 shSaved:"{t} に取ったデータです。このスマホに保存してあるので、電波がなくても見られます。", shKept:"この一覧を、このスマホに保存しました（電波がなくても見られます）。", shNoKeep:"今いる場所でさがした一覧は、保存しません。", shDel:"保存した一覧を消す",
 shCH:"ご注意（国土地理院の注意書き）", shC1:"このデータは、市町村が指定した場所を、市町村が登録したものです。最新でないことや、のっていない場所があります。最新でくわしいことは、かならず、その市町村に確かめてください。",
 shC2:"「指定緊急避難場所」と「指定避難所」は、ちがいます。指定緊急避難場所は、災害の種類ごとに指定されています。", shC3:"データは、ときどき新しくなります。保存した一覧は、古いことがあります。ときどき「{r}」を押してください。",
 shC4:"名前と住所は、日本語のまま出します。距離は、直線の距離です（道のりでは、ありません）。",
 shPriv:"さがすとき、このスマホが、国土地理院のサーバーから、この地域（約30km×30km）のデータを取ります。くわしい場所は、どこにも送りません。「今いる場所」は、保存しません。",
 shSrc:"出典：国土地理院（地理院タイル「指定緊急避難場所・指定避難所」）{u} を加工して作成（近い順に並べました）。", shGsi:"国土地理院の説明（日本語）" },
en:{ hSh:"Evacuation sites near you", shLead:"In Japan, evacuation sites are designated for each type of disaster. Choose the type and search. Data: Geospatial Information Authority of Japan (GSI).",
 k04:"Earthquake", k05:"Tsunami", k01:"Flood", k02:"Landslide", k03:"Storm surge", k06:"Large fire", k07:"Inland flooding", k08:"Volcano", ksih:"Shelter (place to stay)",
 shJa:"Name in Japanese: {n}", shEvNote:"A “designated emergency evacuation site” is a place to go to quickly to protect your life when danger is close.", shSihNote:"A “designated shelter” is a facility where people stay until the danger has passed, or stay for a while when they cannot return home. It may be a different place from the emergency evacuation site.",
 shFrom:"Nearest to “{p}”", shFromHere:"Nearest to where you are now", shUseHere:"Where I am now", shChange:"Change place", shPick:"Choose a place", shNoPlace:"No place has been chosen yet. Tap “Choose a place” or “Where I am now”.",
 shFind:"Search nearby", shLoad:"Searching…", shErr:"Could not load. Check your connection and try again.", shNone:"No site of this type was found within {km} km.", shNoData:"There is no data for this place (Japan only).",
 shCount:"{n} sites, nearest first", shData:"GSI file date: {d}", shFor:"Designated for:", shMemo:"Note from the municipality:", shMap:"Open in map",
 shSaved:"Data fetched on {t}. It is saved on this phone, so you can see it without a connection.", shKept:"This list has been saved on this phone (you can see it without a connection).", shNoKeep:"Lists searched from where you are now are not saved.", shDel:"Delete the saved list",
 shCH:"Please note (from GSI)", shC1:"This data is what each municipality registered about the sites it designated. It may not be the latest, and some sites may be missing. Always check the latest details with your municipality (city hall).",
 shC2:"“Designated emergency evacuation sites” and “designated shelters” are different. Emergency evacuation sites are designated for each type of disaster.", shC3:"The data is updated from time to time. A saved list may be old. Tap “{r}” now and then.",
 shC4:"Names and addresses are shown in Japanese as registered. Distances are straight-line, not walking distance.",
 shPriv:"When you search, this phone downloads the data for this area (about 30 km × 30 km) from the GSI server. Your exact location is not sent anywhere. “Where I am now” is not saved.",
 shSrc:"Source: Geospatial Information Authority of Japan (GSI Tiles: designated emergency evacuation sites / designated shelters) {u}, processed by this app (sorted by distance).", shGsi:"GSI's explanation (Japanese)" },
ar:{ hSh:"أماكن الإخلاء القريبة", shLead:"في اليابان تُحدَّد أماكن الإخلاء لكل نوع من الكوارث. اختر النوع ثم ابحث. البيانات من هيئة المعلومات الجغرافية المكانية اليابانية (GSI).",
 k04:"زلزال", k05:"تسونامي", k01:"فيضان", k02:"انهيار أرضي", k03:"مدّ عاصفي", k06:"حريق كبير", k07:"غمر بمياه الأمطار", k08:"بركان", ksih:"ملجأ (مكان للإقامة)",
 shJa:"الاسم باليابانية: {n}", shEvNote:"«مكان الإخلاء الطارئ المعيَّن» هو مكان تذهب إليه بسرعة لحماية حياتك عند اقتراب الخطر.", shSihNote:"«الملجأ المعيَّن» هو منشأة يقيم فيها الناس حتى يزول الخطر، أو يقيمون فيها مؤقتًا إذا تعذّرت العودة إلى المنزل. قد يكون مكانًا مختلفًا عن مكان الإخلاء الطارئ.",
 shFrom:"الأقرب إلى «{p}»", shFromHere:"الأقرب إلى مكانك الحالي", shUseHere:"مكاني الحالي", shChange:"تغيير المكان", shPick:"اختيار مكان", shNoPlace:"لم يتم اختيار مكان بعد. اضغط «اختيار مكان» أو «مكاني الحالي».",
 shFind:"ابحث بالقرب", shLoad:"جارٍ البحث…", shErr:"تعذّر التحميل. تحقّق من الاتصال وحاول مرة أخرى.", shNone:"لم يُعثر على مكان من هذا النوع ضمن {km} كم.", shNoData:"لا توجد بيانات لهذا المكان (اليابان فقط).",
 shCount:"{n} مكانًا، الأقرب أولًا", shData:"تاريخ ملف GSI: {d}", shFor:"معيَّن لـ:", shMemo:"ملاحظة من البلدية:", shMap:"افتح في الخريطة",
 shSaved:"بيانات تم جلبها في {t}. وهي محفوظة على هذا الهاتف، فيمكنك رؤيتها بدون اتصال.", shKept:"تم حفظ هذه القائمة على هذا الهاتف (يمكنك رؤيتها بدون اتصال).", shNoKeep:"القوائم التي يُبحث عنها من مكانك الحالي لا تُحفظ.", shDel:"حذف القائمة المحفوظة",
 shCH:"تنبيهات (من GSI)", shC1:"هذه البيانات هي ما سجّلته كل بلدية عن الأماكن التي عيّنتها. قد لا تكون الأحدث، وقد تكون بعض الأماكن غير مدرجة. تأكّد دائمًا من أحدث التفاصيل من بلديتك.",
 shC2:"«أماكن الإخلاء الطارئ المعيَّنة» و«الملاجئ المعيَّنة» مختلفتان. أماكن الإخلاء الطارئ تُعيَّن لكل نوع من الكوارث.", shC3:"تُحدَّث البيانات من وقت لآخر. قد تكون القائمة المحفوظة قديمة. اضغط «{r}» بين حين وآخر.",
 shC4:"تُعرض الأسماء والعناوين باليابانية كما هي مسجّلة. المسافات بخط مستقيم وليست مسافة المشي.",
 shPriv:"عند البحث ينزّل هذا الهاتف بيانات هذه المنطقة (نحو 30 كم × 30 كم) من خادم GSI. لا يُرسَل موقعك الدقيق إلى أي مكان. «مكاني الحالي» لا يُحفظ.",
 shSrc:"المصدر: هيئة المعلومات الجغرافية المكانية اليابانية (GSI Tiles: أماكن الإخلاء الطارئ المعيَّنة / الملاجئ المعيَّنة) {u}، مع معالجة من هذا التطبيق (ترتيب حسب المسافة).", shGsi:"شرح GSI (باليابانية)" },
ur:{ hSh:"قریبی انخلا کے مقامات", shLead:"جاپان میں ہر قسم کی آفت کے لیے انخلا کے مقامات مقرر ہیں۔ آفت کی قسم منتخب کریں اور تلاش کریں۔ ڈیٹا: جاپان کی جغرافیائی معلومات اتھارٹی (GSI)۔",
 k04:"زلزلہ", k05:"سونامی", k01:"سیلاب", k02:"لینڈ سلائیڈ", k03:"طوفانی لہر", k06:"بڑی آگ", k07:"بارش کا پانی بھر جانا", k08:"آتش فشاں", ksih:"پناہ گاہ (رہنے کی جگہ)",
 shJa:"جاپانی نام: {n}", shEvNote:"”مقررہ ہنگامی انخلا کی جگہ“ وہ جگہ ہے جہاں خطرہ قریب ہونے پر جان بچانے کے لیے فوراً جایا جاتا ہے۔", shSihNote:"”مقررہ پناہ گاہ“ وہ عمارت ہے جہاں لوگ خطرہ ختم ہونے تک ٹھہرتے ہیں، یا گھر واپس نہ جا سکنے پر کچھ عرصہ رہتے ہیں۔ یہ ہنگامی انخلا کی جگہ سے مختلف ہو سکتی ہے۔",
 shFrom:"”{p}“ سے قریب ترین", shFromHere:"آپ کی موجودہ جگہ سے قریب ترین", shUseHere:"میری موجودہ جگہ", shChange:"جگہ بدلیں", shPick:"جگہ منتخب کریں", shNoPlace:"ابھی کوئی جگہ منتخب نہیں ہوئی۔ ”جگہ منتخب کریں“ یا ”میری موجودہ جگہ“ دبائیں۔",
 shFind:"قریب تلاش کریں", shLoad:"تلاش ہو رہی ہے…", shErr:"لوڈ نہیں ہو سکا۔ کنکشن چیک کریں اور دوبارہ کوشش کریں۔", shNone:"{km} کلومیٹر کے اندر اس قسم کی کوئی جگہ نہیں ملی۔", shNoData:"اس جگہ کا ڈیٹا موجود نہیں (صرف جاپان)۔",
 shCount:"{n} مقامات، قریب ترین پہلے", shData:"GSI فائل کی تاریخ: {d}", shFor:"ان آفات کے لیے مقرر:", shMemo:"بلدیہ کا نوٹ:", shMap:"نقشے میں کھولیں",
 shSaved:"یہ ڈیٹا {t} کو لیا گیا۔ یہ اس فون میں محفوظ ہے، اس لیے کنکشن کے بغیر بھی دیکھ سکتے ہیں۔", shKept:"یہ فہرست اس فون میں محفوظ کر لی گئی ہے (کنکشن کے بغیر بھی دیکھ سکتے ہیں)۔", shNoKeep:"موجودہ جگہ سے تلاش کی گئی فہرست محفوظ نہیں کی جاتی۔", shDel:"محفوظ فہرست حذف کریں",
 shCH:"توجہ فرمائیں (GSI کی طرف سے)", shC1:"یہ ڈیٹا وہ ہے جو ہر بلدیہ نے اپنے مقرر کردہ مقامات کے بارے میں درج کیا ہے۔ ممکن ہے یہ تازہ ترین نہ ہو اور کچھ مقامات درج نہ ہوں۔ تازہ ترین تفصیلات ہمیشہ اپنی بلدیہ سے معلوم کریں۔",
 shC2:"”مقررہ ہنگامی انخلا کی جگہیں“ اور ”مقررہ پناہ گاہیں“ الگ الگ ہیں۔ ہنگامی انخلا کی جگہیں ہر قسم کی آفت کے لیے الگ مقرر ہوتی ہیں۔", shC3:"ڈیٹا وقتاً فوقتاً اپ ڈیٹ ہوتا ہے۔ محفوظ فہرست پرانی ہو سکتی ہے۔ کبھی کبھی ”{r}“ دبائیں۔",
 shC4:"نام اور پتے جاپانی میں ویسے ہی دکھائے جاتے ہیں جیسے درج ہیں۔ فاصلہ سیدھی لکیر کا ہے، پیدل راستے کا نہیں۔",
 shPriv:"تلاش کرتے وقت یہ فون GSI کے سرور سے اس علاقے (تقریباً 30 کلومیٹر × 30 کلومیٹر) کا ڈیٹا ڈاؤن لوڈ کرتا ہے۔ آپ کی درست جگہ کہیں نہیں بھیجی جاتی۔ ”میری موجودہ جگہ“ محفوظ نہیں کی جاتی۔",
 shSrc:"ماخذ: جاپان کی جغرافیائی معلومات اتھارٹی (GSI Tiles: مقررہ ہنگامی انخلا کی جگہیں / مقررہ پناہ گاہیں) {u}، اس ایپ نے فاصلے کے حساب سے ترتیب دیا۔", shGsi:"GSI کی وضاحت (جاپانی)" },
id:{ hSh:"Tempat evakuasi terdekat", shLead:"Di Jepang, tempat evakuasi ditetapkan untuk tiap jenis bencana. Pilih jenis bencana lalu cari. Data: Otoritas Informasi Geospasial Jepang (GSI).",
 k04:"Gempa", k05:"Tsunami", k01:"Banjir", k02:"Tanah longsor", k03:"Gelombang badai", k06:"Kebakaran besar", k07:"Genangan air hujan", k08:"Gunung berapi", ksih:"Tempat pengungsian (untuk tinggal)",
 shJa:"Nama dalam bahasa Jepang: {n}", shEvNote:"“Tempat evakuasi darurat yang ditetapkan” adalah tempat untuk segera menyelamatkan diri saat bahaya mendekat.", shSihNote:"“Tempat pengungsian yang ditetapkan” adalah fasilitas untuk tinggal sampai bahaya berlalu, atau tinggal sementara bila tidak bisa pulang ke rumah. Tempatnya bisa berbeda dari tempat evakuasi darurat.",
 shFrom:"Terdekat dari “{p}”", shFromHere:"Terdekat dari lokasi Anda sekarang", shUseHere:"Lokasi saya sekarang", shChange:"Ganti tempat", shPick:"Pilih tempat", shNoPlace:"Tempat belum dipilih. Ketuk “Pilih tempat” atau “Lokasi saya sekarang”.",
 shFind:"Cari di sekitar", shLoad:"Mencari…", shErr:"Gagal memuat. Periksa koneksi lalu coba lagi.", shNone:"Tidak ditemukan tempat jenis ini dalam {km} km.", shNoData:"Tidak ada data untuk tempat ini (hanya Jepang).",
 shCount:"{n} tempat, dari yang terdekat", shData:"Tanggal berkas GSI: {d}", shFor:"Ditetapkan untuk:", shMemo:"Catatan dari pemerintah kota:", shMap:"Buka di peta",
 shSaved:"Data diambil pada {t}. Tersimpan di ponsel ini, jadi bisa dilihat tanpa koneksi.", shKept:"Daftar ini sudah disimpan di ponsel ini (bisa dilihat tanpa koneksi).", shNoKeep:"Daftar yang dicari dari lokasi Anda sekarang tidak disimpan.", shDel:"Hapus daftar tersimpan",
 shCH:"Perhatian (dari GSI)", shC1:"Data ini didaftarkan oleh tiap pemerintah kota tentang tempat yang mereka tetapkan. Mungkin bukan yang terbaru dan ada tempat yang belum tercantum. Selalu pastikan informasi terbaru ke pemerintah kota Anda.",
 shC2:"“Tempat evakuasi darurat yang ditetapkan” dan “tempat pengungsian yang ditetapkan” itu berbeda. Tempat evakuasi darurat ditetapkan untuk tiap jenis bencana.", shC3:"Data diperbarui dari waktu ke waktu. Daftar tersimpan mungkin sudah lama. Sesekali ketuk “{r}”.",
 shC4:"Nama dan alamat ditampilkan dalam bahasa Jepang sesuai pendaftaran. Jarak adalah garis lurus, bukan jarak berjalan.",
 shPriv:"Saat mencari, ponsel ini mengunduh data wilayah ini (sekitar 30 km × 30 km) dari server GSI. Lokasi persis Anda tidak dikirim ke mana pun. “Lokasi saya sekarang” tidak disimpan.",
 shSrc:"Sumber: Otoritas Informasi Geospasial Jepang (GSI Tiles: tempat evakuasi darurat / tempat pengungsian yang ditetapkan) {u}, diolah oleh aplikasi ini (diurutkan menurut jarak).", shGsi:"Penjelasan GSI (bahasa Jepang)" },
bn:{ hSh:"কাছের আশ্রয়স্থল", shLead:"জাপানে প্রতিটি ধরনের দুর্যোগের জন্য আশ্রয়স্থল নির্ধারিত আছে। দুর্যোগের ধরন বেছে নিয়ে খুঁজুন। তথ্য: জাপানের ভূ-স্থানিক তথ্য কর্তৃপক্ষ (GSI)।",
 k04:"ভূমিকম্প", k05:"সুনামি", k01:"বন্যা", k02:"ভূমিধস", k03:"জলোচ্ছ্বাস", k06:"বড় অগ্নিকাণ্ড", k07:"বৃষ্টির জলাবদ্ধতা", k08:"আগ্নেয়গিরি", ksih:"আশ্রয়কেন্দ্র (থাকার জায়গা)",
 shJa:"জাপানি নাম: {n}", shEvNote:"“নির্ধারিত জরুরি আশ্রয়স্থল” হলো বিপদ কাছে এলে জীবন বাঁচাতে দ্রুত যাওয়ার জায়গা।", shSihNote:"“নির্ধারিত আশ্রয়কেন্দ্র” হলো এমন স্থাপনা যেখানে বিপদ কেটে না যাওয়া পর্যন্ত, অথবা বাড়ি ফিরতে না পারলে কিছুদিন থাকা যায়। এটি জরুরি আশ্রয়স্থল থেকে আলাদা জায়গা হতে পারে।",
 shFrom:"“{p}” থেকে সবচেয়ে কাছের", shFromHere:"আপনার বর্তমান অবস্থান থেকে সবচেয়ে কাছের", shUseHere:"আমার বর্তমান অবস্থান", shChange:"জায়গা বদলান", shPick:"জায়গা বেছে নিন", shNoPlace:"এখনো কোনো জায়গা বেছে নেওয়া হয়নি। “জায়গা বেছে নিন” অথবা “আমার বর্তমান অবস্থান” চাপুন।",
 shFind:"কাছাকাছি খুঁজুন", shLoad:"খোঁজা হচ্ছে…", shErr:"লোড করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।", shNone:"{km} কিমি-র মধ্যে এই ধরনের কোনো জায়গা পাওয়া যায়নি।", shNoData:"এই জায়গার তথ্য নেই (শুধু জাপান)।",
 shCount:"{n}টি জায়গা, কাছেরটি আগে", shData:"GSI ফাইলের তারিখ: {d}", shFor:"যে দুর্যোগের জন্য নির্ধারিত:", shMemo:"পৌরসভার নোট:", shMap:"মানচিত্রে খুলুন",
 shSaved:"তথ্য নেওয়া হয়েছে {t}-এ। এটি এই ফোনে সংরক্ষিত, তাই সংযোগ ছাড়াও দেখা যাবে।", shKept:"এই তালিকা এই ফোনে সংরক্ষণ করা হয়েছে (সংযোগ ছাড়াও দেখা যাবে)।", shNoKeep:"বর্তমান অবস্থান থেকে খোঁজা তালিকা সংরক্ষণ করা হয় না।", shDel:"সংরক্ষিত তালিকা মুছুন",
 shCH:"লক্ষ্য করুন (GSI থেকে)", shC1:"এই তথ্য প্রতিটি পৌরসভা তাদের নির্ধারিত জায়গা সম্পর্কে নিবন্ধন করেছে। এটি সর্বশেষ নাও হতে পারে এবং কিছু জায়গা তালিকায় নাও থাকতে পারে। সর্বশেষ তথ্য অবশ্যই আপনার পৌরসভা থেকে জেনে নিন।",
 shC2:"“নির্ধারিত জরুরি আশ্রয়স্থল” ও “নির্ধারিত আশ্রয়কেন্দ্র” আলাদা। জরুরি আশ্রয়স্থল প্রতিটি ধরনের দুর্যোগের জন্য আলাদাভাবে নির্ধারিত।", shC3:"তথ্য মাঝে মাঝে হালনাগাদ হয়। সংরক্ষিত তালিকা পুরোনো হতে পারে। মাঝে মাঝে “{r}” চাপুন।",
 shC4:"নাম ও ঠিকানা নিবন্ধিত জাপানি ভাষাতেই দেখানো হয়। দূরত্ব সরলরেখায়, হাঁটার পথের নয়।",
 shPriv:"খোঁজার সময় এই ফোন GSI-এর সার্ভার থেকে এই এলাকার (প্রায় ৩০ কিমি × ৩০ কিমি) তথ্য ডাউনলোড করে। আপনার সঠিক অবস্থান কোথাও পাঠানো হয় না। “আমার বর্তমান অবস্থান” সংরক্ষণ করা হয় না।",
 shSrc:"উৎস: জাপানের ভূ-স্থানিক তথ্য কর্তৃপক্ষ (GSI Tiles: নির্ধারিত জরুরি আশ্রয়স্থল / নির্ধারিত আশ্রয়কেন্দ্র) {u}, এই অ্যাপ দূরত্ব অনুযায়ী সাজিয়েছে।", shGsi:"GSI-এর ব্যাখ্যা (জাপানি)" },
ms:{ hSh:"Tempat pemindahan berhampiran", shLead:"Di Jepun, tempat pemindahan ditetapkan bagi setiap jenis bencana. Pilih jenis bencana dan cari. Data: Pihak Berkuasa Maklumat Geospatial Jepun (GSI).",
 k04:"Gempa bumi", k05:"Tsunami", k01:"Banjir", k02:"Tanah runtuh", k03:"Ombak ribut", k06:"Kebakaran besar", k07:"Air hujan bertakung", k08:"Gunung berapi", ksih:"Pusat pemindahan (tempat tinggal sementara)",
 shJa:"Nama dalam bahasa Jepun: {n}", shEvNote:"“Tempat pemindahan kecemasan yang ditetapkan” ialah tempat untuk segera menyelamatkan diri apabila bahaya hampir.", shSihNote:"“Pusat pemindahan yang ditetapkan” ialah kemudahan untuk tinggal sehingga bahaya berlalu, atau tinggal sementara jika tidak dapat pulang ke rumah. Ia mungkin berbeza daripada tempat pemindahan kecemasan.",
 shFrom:"Paling hampir dengan “{p}”", shFromHere:"Paling hampir dengan lokasi anda sekarang", shUseHere:"Lokasi saya sekarang", shChange:"Tukar tempat", shPick:"Pilih tempat", shNoPlace:"Tempat belum dipilih. Ketik “Pilih tempat” atau “Lokasi saya sekarang”.",
 shFind:"Cari berhampiran", shLoad:"Sedang mencari…", shErr:"Tidak dapat dimuatkan. Semak sambungan dan cuba lagi.", shNone:"Tiada tempat jenis ini ditemui dalam lingkungan {km} km.", shNoData:"Tiada data untuk tempat ini (Jepun sahaja).",
 shCount:"{n} tempat, yang terdekat dahulu", shData:"Tarikh fail GSI: {d}", shFor:"Ditetapkan untuk:", shMemo:"Nota daripada majlis perbandaran:", shMap:"Buka dalam peta",
 shSaved:"Data diambil pada {t}. Ia disimpan dalam telefon ini, jadi boleh dilihat tanpa sambungan.", shKept:"Senarai ini telah disimpan dalam telefon ini (boleh dilihat tanpa sambungan).", shNoKeep:"Senarai yang dicari dari lokasi anda sekarang tidak disimpan.", shDel:"Padam senarai tersimpan",
 shCH:"Sila ambil perhatian (daripada GSI)", shC1:"Data ini didaftarkan oleh setiap majlis perbandaran tentang tempat yang mereka tetapkan. Ia mungkin bukan yang terkini dan ada tempat yang mungkin tidak tersenarai. Sentiasa sahkan maklumat terkini dengan majlis perbandaran anda.",
 shC2:"“Tempat pemindahan kecemasan yang ditetapkan” dan “pusat pemindahan yang ditetapkan” adalah berbeza. Tempat pemindahan kecemasan ditetapkan bagi setiap jenis bencana.", shC3:"Data dikemas kini dari semasa ke semasa. Senarai tersimpan mungkin sudah lama. Sesekali ketik “{r}”.",
 shC4:"Nama dan alamat dipaparkan dalam bahasa Jepun seperti yang didaftarkan. Jarak ialah garis lurus, bukan jarak berjalan.",
 shPriv:"Semasa mencari, telefon ini memuat turun data kawasan ini (kira-kira 30 km × 30 km) daripada pelayan GSI. Lokasi tepat anda tidak dihantar ke mana-mana. “Lokasi saya sekarang” tidak disimpan.",
 shSrc:"Sumber: Pihak Berkuasa Maklumat Geospatial Jepun (GSI Tiles: tempat pemindahan kecemasan / pusat pemindahan yang ditetapkan) {u}, diproses oleh aplikasi ini (disusun mengikut jarak).", shGsi:"Penjelasan GSI (bahasa Jepun)" },
tr:{ hSh:"Yakındaki tahliye yerleri", shLead:"Japonya'da tahliye yerleri her afet türü için ayrı belirlenir. Afet türünü seçip arayın. Veri: Japonya Coğrafi Bilgi Kurumu (GSI).",
 k04:"Deprem", k05:"Tsunami", k01:"Sel", k02:"Heyelan", k03:"Fırtına kabarması", k06:"Büyük yangın", k07:"Yağmur suyu baskını", k08:"Yanardağ", ksih:"Barınak (kalınacak yer)",
 shJa:"Japonca adı: {n}", shEvNote:"“Belirlenmiş acil tahliye yeri”, tehlike yaklaştığında canınızı korumak için hemen gidilecek yerdir.", shSihNote:"“Belirlenmiş barınak”, tehlike geçene kadar veya eve dönülemediğinde bir süre kalınan tesistir. Acil tahliye yerinden farklı bir yer olabilir.",
 shFrom:"“{p}” konumuna en yakın", shFromHere:"Şu an bulunduğunuz yere en yakın", shUseHere:"Şu anki konumum", shChange:"Yeri değiştir", shPick:"Yer seç", shNoPlace:"Henüz bir yer seçilmedi. “Yer seç” veya “Şu anki konumum” düğmesine dokunun.",
 shFind:"Yakında ara", shLoad:"Aranıyor…", shErr:"Yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.", shNone:"{km} km içinde bu türde bir yer bulunamadı.", shNoData:"Bu yer için veri yok (yalnızca Japonya).",
 shCount:"{n} yer, en yakın önce", shData:"GSI dosya tarihi: {d}", shFor:"Şunlar için belirlenmiş:", shMemo:"Belediyenin notu:", shMap:"Haritada aç",
 shSaved:"Veri {t} tarihinde alındı. Bu telefonda kayıtlı olduğu için bağlantı olmadan da görülebilir.", shKept:"Bu liste bu telefona kaydedildi (bağlantı olmadan da görülebilir).", shNoKeep:"Şu anki konumunuzdan aranan listeler kaydedilmez.", shDel:"Kayıtlı listeyi sil",
 shCH:"Lütfen dikkat (GSI'den)", shC1:"Bu veri, her belediyenin belirlediği yerler hakkında kendi kaydettiği bilgidir. En güncel olmayabilir ve bazı yerler listede olmayabilir. En güncel bilgiyi mutlaka belediyenizden öğrenin.",
 shC2:"“Belirlenmiş acil tahliye yerleri” ile “belirlenmiş barınaklar” farklıdır. Acil tahliye yerleri her afet türü için ayrı belirlenir.", shC3:"Veri zaman zaman güncellenir. Kayıtlı liste eski olabilir. Ara sıra “{r}” düğmesine dokunun.",
 shC4:"Adlar ve adresler kayıtlı olduğu gibi Japonca gösterilir. Mesafeler kuş uçuşudur, yürüme mesafesi değildir.",
 shPriv:"Arama yaparken bu telefon, bu bölgenin (yaklaşık 30 km × 30 km) verisini GSI sunucusundan indirir. Tam konumunuz hiçbir yere gönderilmez. “Şu anki konumum” kaydedilmez.",
 shSrc:"Kaynak: Japonya Coğrafi Bilgi Kurumu (GSI Tiles: belirlenmiş acil tahliye yerleri / belirlenmiş barınaklar) {u}; bu uygulama tarafından işlenmiştir (mesafeye göre sıralandı).", shGsi:"GSI'nin açıklaması (Japonca)" },
fa:{ hSh:"مکان‌های پناه‌گیری نزدیک", shLead:"در ژاپن برای هر نوع حادثه، مکان‌های پناه‌گیری جداگانه تعیین شده است. نوع حادثه را انتخاب و جستجو کنید. داده‌ها: سازمان اطلاعات مکانی ژاپن (GSI).",
 k04:"زلزله", k05:"سونامی", k01:"سیل", k02:"رانش زمین", k03:"خیزاب توفان", k06:"آتش‌سوزی بزرگ", k07:"آب‌گرفتگی باران", k08:"آتشفشان", ksih:"پناهگاه (محل اقامت)",
 shJa:"نام ژاپنی: {n}", shEvNote:"«مکان تعیین‌شدهٔ پناه‌گیری اضطراری» جایی است که هنگام نزدیک شدن خطر، برای حفظ جان، فوراً به آن می‌روید.", shSihNote:"«پناهگاه تعیین‌شده» ساختمانی است که مردم تا رفع خطر در آن می‌مانند، یا اگر نتوانند به خانه برگردند مدتی در آن اقامت می‌کنند. ممکن است با مکان پناه‌گیری اضطراری فرق داشته باشد.",
 shFrom:"نزدیک‌ترین به «{p}»", shFromHere:"نزدیک‌ترین به جای فعلی شما", shUseHere:"جای فعلی من", shChange:"تغییر مکان", shPick:"انتخاب مکان", shNoPlace:"هنوز مکانی انتخاب نشده است. «انتخاب مکان» یا «جای فعلی من» را بزنید.",
 shFind:"جستجوی اطراف", shLoad:"در حال جستجو…", shErr:"بارگیری نشد. اتصال را بررسی کنید و دوباره تلاش کنید.", shNone:"در شعاع {km} کیلومتر مکانی از این نوع پیدا نشد.", shNoData:"برای این مکان داده‌ای نیست (فقط ژاپن).",
 shCount:"{n} مکان، نزدیک‌ترین اول", shData:"تاریخ فایل GSI: {d}", shFor:"تعیین‌شده برای:", shMemo:"یادداشت شهرداری:", shMap:"باز کردن در نقشه",
 shSaved:"داده‌ها در {t} گرفته شده‌اند. در این گوشی ذخیره شده‌اند و بدون اتصال هم دیده می‌شوند.", shKept:"این فهرست در این گوشی ذخیره شد (بدون اتصال هم دیده می‌شود).", shNoKeep:"فهرستی که از جای فعلی شما جستجو می‌شود ذخیره نمی‌شود.", shDel:"حذف فهرست ذخیره‌شده",
 shCH:"توجه (از GSI)", shC1:"این داده‌ها را هر شهرداری دربارهٔ مکان‌هایی که خودش تعیین کرده ثبت کرده است. ممکن است تازه‌ترین نباشد و برخی مکان‌ها در آن نباشند. همیشه تازه‌ترین جزئیات را از شهرداری خود بپرسید.",
 shC2:"«مکان‌های تعیین‌شدهٔ پناه‌گیری اضطراری» و «پناهگاه‌های تعیین‌شده» با هم فرق دارند. مکان‌های پناه‌گیری اضطراری برای هر نوع حادثه جداگانه تعیین می‌شوند.", shC3:"داده‌ها هر از گاهی به‌روز می‌شوند. فهرست ذخیره‌شده ممکن است قدیمی باشد. گاهی «{r}» را بزنید.",
 shC4:"نام‌ها و نشانی‌ها همان‌طور که ثبت شده‌اند به ژاپنی نمایش داده می‌شوند. فاصله‌ها خط مستقیم است، نه مسیر پیاده‌روی.",
 shPriv:"هنگام جستجو، این گوشی دادهٔ این منطقه (حدود ۳۰ × ۳۰ کیلومتر) را از سرور GSI دریافت می‌کند. مکان دقیق شما به هیچ‌جا فرستاده نمی‌شود. «جای فعلی من» ذخیره نمی‌شود.",
 shSrc:"منبع: سازمان اطلاعات مکانی ژاپن (GSI Tiles: مکان‌های تعیین‌شدهٔ پناه‌گیری اضطراری / پناهگاه‌های تعیین‌شده) {u}، با پردازش این برنامه (مرتب‌سازی بر اساس فاصله).", shGsi:"توضیح GSI (ژاپنی)" },
uz:{ hSh:"Yaqin atrofdagi evakuatsiya joylari", shLead:"Yaponiyada evakuatsiya joylari har bir ofat turi uchun alohida belgilangan. Ofat turini tanlab, qidiring. Ma'lumot: Yaponiya Geofazoviy axborot boshqarmasi (GSI).",
 k04:"Zilzila", k05:"Sunami", k01:"Suv toshqini", k02:"Ko'chki", k03:"Bo'ron to'lqini", k06:"Katta yong'in", k07:"Yomg'ir suvi bosishi", k08:"Vulqon", ksih:"Boshpana (yashab turish joyi)",
 shJa:"Yaponcha nomi: {n}", shEvNote:"“Belgilangan favqulodda evakuatsiya joyi” — xavf yaqinlashganda hayotni saqlash uchun darhol boriladigan joy.", shSihNote:"“Belgilangan boshpana” — xavf o'tib ketguncha yoki uyga qaytib bo'lmaganda bir muddat yashab turiladigan bino. U favqulodda evakuatsiya joyidan boshqa joy bo'lishi mumkin.",
 shFrom:"“{p}” ga eng yaqinlari", shFromHere:"Hozir turgan joyingizga eng yaqinlari", shUseHere:"Hozirgi joyim", shChange:"Joyni o'zgartirish", shPick:"Joy tanlash", shNoPlace:"Hali joy tanlanmagan. “Joy tanlash” yoki “Hozirgi joyim” tugmasini bosing.",
 shFind:"Yaqin atrofdan qidirish", shLoad:"Qidirilmoqda…", shErr:"Yuklab bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.", shNone:"{km} km ichida bu turdagi joy topilmadi.", shNoData:"Bu joy uchun ma'lumot yo'q (faqat Yaponiya).",
 shCount:"{n} ta joy, eng yaqini birinchi", shData:"GSI fayli sanasi: {d}", shFor:"Quyidagilar uchun belgilangan:", shMemo:"Munitsipalitet izohi:", shMap:"Xaritada ochish",
 shSaved:"Ma'lumot {t} da olingan. U shu telefonda saqlangan, shuning uchun aloqasiz ham ko'rish mumkin.", shKept:"Bu ro'yxat shu telefonda saqlandi (aloqasiz ham ko'rish mumkin).", shNoKeep:"Hozirgi joyingizdan qidirilgan ro'yxat saqlanmaydi.", shDel:"Saqlangan ro'yxatni o'chirish",
 shCH:"Diqqat (GSI dan)", shC1:"Bu ma'lumotni har bir munitsipalitet o'zi belgilagan joylar haqida ro'yxatdan o'tkazgan. U eng yangi bo'lmasligi va ba'zi joylar kiritilmagan bo'lishi mumkin. Eng yangi ma'lumotni albatta o'z munitsipalitetingizdan aniqlang.",
 shC2:"“Belgilangan favqulodda evakuatsiya joylari” va “belgilangan boshpanalar” bir-biridan farq qiladi. Favqulodda evakuatsiya joylari har bir ofat turi uchun alohida belgilanadi.", shC3:"Ma'lumot vaqti-vaqti bilan yangilanadi. Saqlangan ro'yxat eskirgan bo'lishi mumkin. Ba'zan “{r}” tugmasini bosing.",
 shC4:"Nomlar va manzillar ro'yxatdan o'tgan holicha yapon tilida ko'rsatiladi. Masofa to'g'ri chiziq bo'yicha, piyoda yo'l emas.",
 shPriv:"Qidirganda bu telefon shu hudud (taxminan 30 km × 30 km) ma'lumotini GSI serveridan yuklab oladi. Aniq joylashuvingiz hech qayerga yuborilmaydi. “Hozirgi joyim” saqlanmaydi.",
 shSrc:"Manba: Yaponiya Geofazoviy axborot boshqarmasi (GSI Tiles: belgilangan favqulodda evakuatsiya joylari / belgilangan boshpanalar) {u}; ushbu ilova tomonidan qayta ishlangan (masofa bo'yicha tartiblangan).", shGsi:"GSI izohi (yaponcha)" }
};

// ---------- 計算だけ（node の試験でも使う） ----------
var LV = { "1":1, "2":2, "3":3, "4":4, "5-":5, "5+":6, "6-":7, "6+":8, "7":9 };
var URLS = {
  quakeJa:"https://www.jma.go.jp/bosai/map.html#contents=earthquake_map", tsuJa:"https://www.jma.go.jp/bosai/map.html#contents=tsunami",
  quakeM:"https://www.data.jma.go.jp/multi/quake/index.html?lang=", tsuM:"https://www.data.jma.go.jp/multi/tsunami/index.html?lang=", jmaM:"https://www.data.jma.go.jp/multi/index.html?lang=",
  jmaSrc:"https://www.jma.go.jp/bosai/map.html",
  renew:"https://www.moj.go.jp/isa/applications/procedures/16-3.html", card:"https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri10_00011.html",
  book:"https://www.moj.go.jp/isa/support/portal/guidebook_all.html", portal:"https://www.moj.go.jp/isa/support/portal/index.html",
  web171:"https://www.web171.jp/web171app/topRedirect/"
};
var TEL = { police:"110", fire:"119", dial171:"171", hot:"050-3816-2787", isa:"0570-013904", fresc:"0570-011000" };
var ZKEY = "car-zairyu", NEAR = 90, DAY = 86400000;
function pad(n){ return (n < 10 ? "0" : "") + n; }
function lvl(m){ return LV[m] || 0; }
// 震度の文字: 日本語は「5弱」、ほかは「5−」（気象庁の記号のまま）
function shTxt(m, ja){ if(!lvl(m)) return ""; return ja ? m.replace("-", "弱").replace("+", "強") : m.replace("-", "−"); }
// 日本時間の「2027-01-02 09:13」
function jst(iso){ var ms = Date.parse(iso); if(isNaN(ms)) return ""; var d = new Date(ms + 9 * 3600000); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()) + " " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function dateParts(s){ var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s == null ? "" : s)); if(!m) return null; var y = +m[1], mo = +m[2], d = +m[3]; if(y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1) return null; var t = new Date(Date.UTC(y, mo - 1, d)); if(t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null; return [y, mo, d]; }
function dateOk(s){ return !!dateParts(s); }
function dayNum(s){ var p = dateParts(s); return p ? Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / DAY) : NaN; }
function today(now){ var d = now || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }   // この端末の今日
function daysLeft(exp, td){ var a = dayNum(exp), b = dayNum(td); return isNaN(a) || isNaN(b) ? null : a - b; }
// n か月前の、同じ日（その月に、その日がなければ、月の終わりの日）
function monthsBefore(s, n){ var p = dateParts(s); if(!p) return ""; var y = p[0], m = p[1] - n; while(m < 1){ m += 12; y--; } var last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return y + "-" + pad(m) + "-" + pad(Math.min(p[2], last)); }
// 満了日 → { left: あと何日（すぎたら負）, from: 申請できる日のめやす（3か月前）, can: もう申請できる時期か, near: ホームに出す時期か }
function zrInfo(exp, td){ var left = daysLeft(exp, td); if(left === null) return null; var from = monthsBefore(exp, 3); return { left:left, from:from, can:left >= 0 && dayNum(td) >= dayNum(from), near:left <= NEAR }; }
function zrRead(raw){ try { var j = JSON.parse(raw); return j && typeof j.d === "string" && dateOk(j.d) ? j.d : ""; } catch(e){ return ""; } }
function sx(v, n){ return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").slice(0, n) : ""; }
function isoOk(v){ var s = sx(v, 32); return s && !isNaN(Date.parse(s)) ? s : ""; }
// サーバーの答えを、もう一度、形をたしかめる（形がおかしければ null）
function clean(j){
  if(!j || typeof j !== "object" || j.v !== 1 || !Array.isArray(j.q)) return null;
  var at = isoOk(j.at); if(!at) return null;
  var q = [], seen = {};
  j.q.slice(0, 60).forEach(function(x){
    if(!x || typeof x !== "object") return; var e = sx(x.e, 20), rdt = isoOk(x.rdt); if(!/^\d+$/.test(e) || !rdt || seen[e]) return; seen[e] = 1;
    var p = {}; if(x.p && typeof x.p === "object") Object.keys(x.p).slice(0, 60).forEach(function(c){ if(/^\d\d$/.test(c) && lvl(x.p[c])) p[c] = x.p[c]; });
    q.push({ e:e, rdt:rdt, at:isoOk(x.at), ttl:sx(x.ttl, 60), en:sx(x.en, 90), anm:sx(x.anm, 60), ena:sx(x.ena, 90), mag:/^\d{1,2}(\.\d)?$/.test(sx(x.mag, 8)) ? x.mag : "", maxi:lvl(x.maxi) ? x.maxi : "", p:p });
  });
  var o = []; (Array.isArray(j.o) ? j.o : []).slice(0, 8).forEach(function(x){ if(!x || typeof x !== "object") return; var rdt = isoOk(x.rdt), ttl = sx(x.ttl, 60); if(rdt && ttl) o.push({ rdt:rdt, ttl:ttl, en:sx(x.en, 90) }); });
  var t = null;
  if(Array.isArray(j.t)){ t = []; j.t.slice(0, 8).forEach(function(x){ if(!x || typeof x !== "object") return; var rdt = isoOk(x.rdt), ttl = sx(x.ttl, 60); if(!rdt || !ttl) return;
    var k = []; (Array.isArray(x.kinds) ? x.kinds : []).slice(0, 12).forEach(function(s){ s = sx(s, 40); if(s) k.push(s); });
    t.push({ rdt:rdt, at:isoOk(x.at), ttl:ttl, en:sx(x.en, 90), anm:sx(x.anm, 60), ena:sx(x.ena, 90), mag:/^\d{1,2}(\.\d)?$/.test(sx(x.mag, 8)) ? x.mag : "", kinds:k }); }); }
  return { at:at, q:q, o:o, t:t };
}
// しぼりこみ: all / i3（最大震度3以上）/ me（自分の都道府県でゆれた）
function filt(q, mode, pref){ return (q || []).filter(function(x){ if(mode === "i3") return lvl(x.maxi) >= 3; if(mode === "me") return !!(pref && x.p && x.p[pref]); return true; }); }
// 津波の発表の重さ: 3 大津波警報 / 2 津波警報 / 1 津波注意報 / 0 それ以外（予報・解除など）。気象庁の文字から、読むだけ
function tsLevel(kinds){ var lv = 0; (kinds || []).forEach(function(k){ k = String(k); if(k.indexOf("解除") >= 0) return; var v = k.indexOf("大津波警報") >= 0 ? 3 : k.indexOf("津波警報") >= 0 ? 2 : k.indexOf("津波注意報") >= 0 ? 1 : 0; if(v > lv) lv = v; }); return lv; }
// 新しい発表（hours 時間のうち）だけ。なければ null
function fresh(list, now, hours){ if(!Array.isArray(list) || !list.length) return null; var x = list[0], ms = Date.parse(x.rdt); return !isNaN(ms) && now - ms < hours * 3600000 && now - ms > -3600000 ? x : null; }
function recent(list, now, days){ return (list || []).filter(function(x){ var ms = Date.parse(x.rdt); return !isNaN(ms) && now - ms < days * DAY; }); }
function jmaLang(l){ return l === "id" ? "id" : "en"; }   // 気象庁の多言語ページにある言葉（このアプリの10の言葉のうち、インドネシア語と英語）

// ---------- 近くの避難場所（計算だけ。node の試験でも使う） ----------
// データ: 国土地理院の地理院タイル「指定緊急避難場所」（災害の種類ごと）と「指定避難所（一般）」。ズームレベル10 の GeoJSON を、スマホが、じかに取る。
// 種類の名前（日本語）は、国土地理院の一覧（https://maps.gsi.go.jp/development/ichiran.html）のまま
var SHK = ["04", "05", "01", "02", "03", "06", "07", "08", "sih"];   // ボタンの順（地震が、はじめ）
var SH_JA = { "01":"洪水", "02":"崖崩れ、土石流及び地滑り", "03":"高潮", "04":"地震", "05":"津波", "06":"大規模な火事", "07":"内水氾濫", "08":"火山現象" };
var SH_BASE = "https://cyberjapandata.gsi.go.jp/xyz/", SH_Z = 10, SH_WANT = 20, SH_FIRST = 8, SH_CAP = 10, SH_KEY = "car-shelter";
var SH_URLS = { list:"https://maps.gsi.go.jp/development/ichiran.html", about:"https://www.gsi.go.jp/bousaichiri/hinanbasho.html", map:"https://www.google.com/maps/search/?api=1&query=" };
function shKind(k){ return SHK.indexOf(k) >= 0 ? k : ""; }
function shLayer(k){ return k === "sih" ? "sih" : "skhb" + k; }
function shJaName(k){ return k === "sih" ? "指定避難所" : "指定緊急避難場所（" + SH_JA[k] + "）"; }
function shInJapan(la, lo){ return typeof la === "number" && typeof lo === "number" && isFinite(la) && isFinite(lo) && la >= 20 && la <= 46 && lo >= 122 && lo <= 154; }
function shKm(a, b, c, d){ var R = Math.PI / 180, x = (c - a) * R, y = (d - b) * R, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * R) * Math.cos(c * R) * Math.sin(y / 2) * Math.sin(y / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
// 地図のタイルの番号と、その四角（ウェブメルカトル）
function shTile(la, lo){ var n = Math.pow(2, SH_Z), r = la * Math.PI / 180; return [Math.floor((lo + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; }
function shBox(x, y){ var n = Math.pow(2, SH_Z), lat = function(v){ return Math.atan(Math.sinh(Math.PI * (1 - 2 * v / n))) * 180 / Math.PI; }; return { w:x / n * 360 - 180, e:(x + 1) / n * 360 - 180, n:lat(y), s:lat(y + 1) }; }
function shBoxKm(la, lo, b){ return shKm(la, lo, Math.min(Math.max(la, b.s), b.n), Math.min(Math.max(lo, b.w), b.e)); }   // 四角までの距離（中なら 0）
// 半径 r km の円に かかる タイル（自分のタイルが、はじめ。となりは 8つまで）
function shTiles(la, lo, r){
  var t = shTile(la, lo), out = [t];
  for(var dy = -1; dy <= 1; dy++) for(var dx = -1; dx <= 1; dx++){ if(!dx && !dy) continue; if(shBoxKm(la, lo, shBox(t[0] + dx, t[1] + dy)) <= r * 1.02 + 0.05) out.push([t[0] + dx, t[1] + dy]); }
  return out;
}
function shUrl(k, x, y){ return SH_BASE + shLayer(k) + "/" + SH_Z + "/" + x + "/" + y + ".geojson"; }
function sh1(v, n){ return sx(v, n * 3).replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, n); }
// 国土地理院の GeoJSON → [{ n 名前, a 住所, r 市町村のメモ, la, lo, f 対象の災害（1〜8 の印） }]。形がおかしければ null。名前・住所・メモの文字は、変えない（前後の空白と、見えない記号だけ取る）
function shClean(j, k){
  if(!j || typeof j !== "object" || !Array.isArray(j.features)) return null;
  var out = [], fs = j.features, n = Math.min(fs.length, 8000);
  for(var i = 0; i < n; i++){
    var f = fs[i], g = f && f.geometry, p = f && f.properties;
    if(!g || g.type !== "Point" || !Array.isArray(g.coordinates) || !p || typeof p !== "object") continue;
    var lo = g.coordinates[0], la = g.coordinates[1]; if(!shInJapan(la, lo)) continue;
    var name = sh1(p.name, 80); if(!name) continue;
    var fl = 0, r = sh1(p.remarks, 240);
    if(k === "sih"){ var ac = sh1(p.accept, 80); if(ac) r = "受入対象者: " + ac + (r ? " ／ " + r : ""); }
    else for(var b = 1; b <= 8; b++){ var v = p["disaster" + b]; if(v === 1 || v === "1") fl |= 1 << (b - 1); }
    out.push({ n:name, a:sh1(p.address, 100), r:r, la:Math.round(la * 1e6) / 1e6, lo:Math.round(lo * 1e6) / 1e6, f:fl });
  }
  return out;
}
// 近い順（同じ名前・同じ場所は、1つにする）
function shSort(items, la, lo){
  var seen = {}, out = [];
  (items || []).forEach(function(x){ var key = x.n + "|" + x.la + "|" + x.lo; if(seen[key]) return; seen[key] = 1; out.push({ n:x.n, a:x.a, r:x.r, la:x.la, lo:x.lo, f:x.f, d:shKm(la, lo, x.la, x.lo) }); });
  out.sort(function(a, b){ return a.d - b.d || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0); });
  return out;
}
// 正しく「近い順」と言える半径: SH_WANT こ目までの距離（10km まで）。この円にかかるタイルを、ぜんぶ読めば、円の中の順番は正しい
function shRadius(sorted){ return sorted.length >= SH_WANT ? Math.min(sorted[SH_WANT - 1].d, SH_CAP) : SH_CAP; }
function shPick(sorted, r){ return sorted.filter(function(x){ return x.d <= r; }).slice(0, SH_WANT); }
function shDist(km){ if(km < 0.995){ return Math.max(10, Math.round(km * 100) * 10) + " m"; } return (km < 9.95 ? km.toFixed(1) : String(Math.round(km))) + " km"; }
function shFlags(f){ var out = []; for(var b = 1; b <= 8; b++) if(f & (1 << (b - 1))) out.push("0" + b); return out; }
function shOrigin(la, lo){ return la.toFixed(4) + "," + lo.toFixed(4); }
// スマホにおぼえる一覧: { v:1, o:"緯度,経度"（さがした場所）, p:{ 種類:{ at 取った時刻, lm ファイルの日付, r 半径, list:[[n,a,r,la,lo,f,d]…] } } }。こわれていれば null
function shCacheRead(raw){
  try {
    var j = JSON.parse(raw); if(!j || j.v !== 1 || typeof j.o !== "string" || !/^-?\d+\.\d{4},-?\d+\.\d{4}$/.test(j.o) || !j.p || typeof j.p !== "object") return null;
    var p = {};
    SHK.forEach(function(k){
      var e = j.p[k]; if(!e || typeof e !== "object" || typeof e.at !== "number" || !isFinite(e.at) || !Array.isArray(e.list)) return;
      var list = [];
      e.list.slice(0, SH_WANT).forEach(function(a){
        if(!Array.isArray(a) || !shInJapan(a[3], a[4]) || typeof a[6] !== "number" || !isFinite(a[6]) || a[6] < 0) return; var n = sh1(a[0], 80); if(!n) return;
        list.push({ n:n, a:sh1(a[1], 100), r:sh1(a[2], 330), la:a[3], lo:a[4], f:typeof a[5] === "number" ? a[5] & 255 : 0, d:a[6] });
      });
      p[k] = { at:e.at, lm:typeof e.lm === "number" && isFinite(e.lm) ? e.lm : 0, r:typeof e.r === "number" && e.r > 0 && e.r <= SH_CAP ? e.r : SH_CAP, list:list };
    });
    return { v:1, o:j.o, p:p };
  } catch(e){ return null; }
}
function shCachePut(c, o, k, res){
  if(!c || c.o !== o) c = { v:1, o:o, p:{} };
  c.p[k] = { at:res.at, lm:res.lm || 0, r:Math.round(res.r * 1000) / 1000, list:res.list.map(function(x){ return [x.n, x.a, x.r, x.la, x.lo, x.f, Math.round(x.d * 1e6) / 1e6]; }) };
  return c;
}
function shCacheJson(c){ var p = {}; Object.keys(c.p).forEach(function(k){ var e = c.p[k]; p[k] = { at:e.at, lm:e.lm, r:e.r, list:e.list.map(function(x){ return Array.isArray(x) ? x : [x.n, x.a, x.r, x.la, x.lo, x.f, Math.round(x.d * 1e6) / 1e6]; }) }; }); return JSON.stringify({ v:1, o:c.o, p:p }); }
function shDay(ms){ return ms ? jst(new Date(ms).toISOString()).slice(0, 10) : ""; }

// ---- 外国語で受診できる病院（10の言葉）。出どころの名前（「 」の中の日本語）は、正式な名前なので、どの言葉でも、そのまま出す
var HPL = {
ja:{ hHp:"外国語で受診できる病院", hpLead:"国の一覧にのっている、外国人の患者を受け入れる病院・診療所・歯科です。行く前に、電話で確かめてください。", hpLang:"言葉でしぼる", hpAny:"すべての言葉", hpK0:"病院", hpK1:"診療所（クリニック）", hpK2:"歯科", hp24:"24時間・365日",
 hpCount:"近い順に {n} か所", hpLangs:"言葉:", hpNoLang:"「くわしく」を見てください", hpHours:"受付:", hpCall:"電話する", hpWeb:"ホームページ", hpMore:"くわしく（登録のままの日本語）", hpDept:"診療科と、話せる言葉",
 hpS0:"外国人の患者のための部署", hpS1:"外国人向けの医療コーディネーター", hpS2:"医療通訳者", hpS3:"電話・ビデオの通訳", hpS4:"そのほかの言葉のサポート", hpCards:"使えるカード:", hpPay:"そのほかの支払い方法:", hpEm:"救急:",
 hpNoPos:"位置が分からないため、近い順に入れていないもの（この都道府県）", hpFarHint:"この言葉の所は、近くに少ないようです。「すべての言葉」や English でも、さがしてください。", hpNone:"見つかりませんでした。しぼりこみを、ゆるめてください。", hpOutJp:"日本の中の場所を、えらんでください。",
 hpCH:"ご注意", hpC1:"国（厚生労働省・観光庁）の「外国人患者を受け入れる医療機関の情報を取りまとめたリスト」です。都道府県がえらんだ医療機関が、のっています。のっていない病院でも、受診できます。",
 hpC2:"行く前に、かならず電話で、言葉・時間・予約を確かめてください。内容が古いことや、変わっていることがあります。", hpC3:"言葉は、通訳の機械や、電話の通訳のこともあります。名前・住所・時間・診療科は、登録のまま（日本語）出します。",
 hpC4:"距離は、直線の距離です。「≈」は、町や市のまん中から はかった、おおよその距離です。", hpC5:"命にかかわる急な病気・大けがは、119（救急車）へ。",
 hpPriv:"あなたの場所（緯度・経度）は、どこにも送りません。全国の一覧と、近くの都道府県のデータを、このアプリから取り、スマホの中で、近い順にならべます。",
 hpSrc:"出典：「外国人患者を受け入れる医療機関の情報を取りまとめたリスト」（厚生労働省ホームページ）{u1}、位置は「医療情報ネットのオープンデータ」（厚生労働省ホームページ）{u2} を加工して作成。",
 hpOfficial:"厚生労働省の元の一覧（日本語）", hpJnto:"日本政府観光局（JNTO）の医療機関さがし", hpData:"一覧の公開日: {d} ・ 位置のデータ: {o} 時点" },
en:{ hHp:"Hospitals that accept foreign patients", hpLead:"Hospitals, clinics and dentists on Japan's official list of medical institutions that accept foreign patients. Please call before you go.", hpLang:"Filter by language", hpAny:"All languages", hpK0:"Hospital", hpK1:"Clinic", hpK2:"Dentist", hp24:"24 hours, 365 days",
 hpCount:"{n} places, nearest first", hpLangs:"Languages:", hpNoLang:"see “Details”", hpHours:"Reception:", hpCall:"Call", hpWeb:"Website", hpMore:"Details (in Japanese, as registered)", hpDept:"Departments and languages",
 hpS0:"Office for foreign patients", hpS1:"Medical coordinator for foreign patients", hpS2:"Medical interpreter", hpS3:"Phone / video interpreting", hpS4:"Other language support", hpCards:"Cards accepted:", hpPay:"Other ways to pay:", hpEm:"Emergency care:",
 hpNoPos:"Not sorted by distance because the location is unknown (this prefecture)", hpFarHint:"There seem to be few places nearby for this language. Try “All languages” or English too.", hpNone:"Nothing found. Please loosen the filters.", hpOutJp:"Please choose a place in Japan.",
 hpCH:"Please note", hpC1:"This is the “List of medical institutions that accept foreign patients” by Japan's Ministry of Health, Labour and Welfare and the Japan Tourism Agency. The institutions are chosen by each prefecture. You can also visit hospitals that are not on the list.",
 hpC2:"Before you go, always call to check the language, the hours and whether you need an appointment. The information may be old or may have changed.", hpC3:"Language support may be by a translation device or a phone interpreter. Names, addresses, hours and departments are shown in Japanese, as registered.",
 hpC4:"Distances are straight-line. “≈” means an approximate distance measured from the middle of the town or city.", hpC5:"For a life-threatening illness or a serious injury, call 119 (ambulance).",
 hpPriv:"Your location (latitude and longitude) is not sent anywhere. The app loads the nationwide index and the data for nearby prefectures from this app's own server, and sorts them by distance on your phone.",
 hpSrc:"Source: “外国人患者を受け入れる医療機関の情報を取りまとめたリスト” (Ministry of Health, Labour and Welfare website) {u1}; locations from “医療情報ネットのオープンデータ” (Ministry of Health, Labour and Welfare website) {u2}. Edited and processed by this app.",
 hpOfficial:"The Ministry's original list (Japanese)", hpJnto:"JNTO search for medical institutions", hpData:"List published: {d} · Location data as of: {o}" },
ar:{ hHp:"مستشفيات تستقبل المرضى الأجانب", hpLead:"مستشفيات وعيادات وأطباء أسنان مدرجون في القائمة الرسمية اليابانية للمؤسسات الطبية التي تستقبل المرضى الأجانب. يُرجى الاتصال هاتفيًا قبل الذهاب.", hpLang:"التصفية حسب اللغة", hpAny:"كل اللغات", hpK0:"مستشفى", hpK1:"عيادة", hpK2:"طب الأسنان", hp24:"24 ساعة، 365 يومًا",
 hpCount:"{n} مكانًا، الأقرب أولًا", hpLangs:"اللغات:", hpNoLang:"انظر «التفاصيل»", hpHours:"الاستقبال:", hpCall:"اتصال", hpWeb:"الموقع الإلكتروني", hpMore:"التفاصيل (باليابانية كما هي مسجّلة)", hpDept:"الأقسام واللغات",
 hpS0:"قسم خاص بالمرضى الأجانب", hpS1:"منسّق طبي للأجانب", hpS2:"مترجم طبي", hpS3:"ترجمة عبر الهاتف أو الفيديو", hpS4:"دعم لغوي آخر", hpCards:"البطاقات المقبولة:", hpPay:"طرق دفع أخرى:", hpEm:"الطوارئ:",
 hpNoPos:"غير مرتّبة حسب المسافة لأن الموقع غير معروف (هذه المحافظة)", hpFarHint:"يبدو أن الأماكن القريبة لهذه اللغة قليلة. جرّب «كل اللغات» أو English أيضًا.", hpNone:"لم يُعثر على شيء. يُرجى تخفيف شروط التصفية.", hpOutJp:"يُرجى اختيار مكان داخل اليابان.",
 hpCH:"تنبيه", hpC1:"هذه «قائمة المؤسسات الطبية التي تستقبل المرضى الأجانب» الصادرة عن وزارة الصحة والعمل والرعاية الاجتماعية ووكالة السياحة اليابانية. تختار كل محافظة المؤسسات المدرجة. يمكنك أيضًا زيارة مستشفيات غير مدرجة في القائمة.",
 hpC2:"قبل الذهاب، اتصل دائمًا للتأكد من اللغة وأوقات العمل وهل يلزم حجز موعد. قد تكون المعلومات قديمة أو تغيّرت.", hpC3:"قد يكون الدعم اللغوي عبر جهاز ترجمة أو مترجم هاتفي. تُعرض الأسماء والعناوين والأوقات والأقسام باليابانية كما هي مسجّلة.",
 hpC4:"المسافات بخط مستقيم. الرمز «≈» يعني مسافة تقريبية محسوبة من وسط الحي أو المدينة.", hpC5:"في حالات المرض أو الإصابة التي تهدد الحياة، اتصل بالرقم 119 (الإسعاف).",
 hpPriv:"لا يُرسَل موقعك (خط العرض وخط الطول) إلى أي جهة. يحمّل التطبيق الفهرس الوطني وبيانات المحافظات القريبة من خادم هذا التطبيق، ثم يرتّبها حسب المسافة داخل هاتفك.",
 hpSrc:"المصدر: «外国人患者を受け入れる医療機関の情報を取りまとめたリスト» (موقع وزارة الصحة والعمل والرعاية الاجتماعية) {u1}، والمواقع من «医療情報ネットのオープンデータ» (موقع الوزارة نفسها) {u2}. تم تحريرها ومعالجتها في هذا التطبيق.",
 hpOfficial:"القائمة الأصلية من الوزارة (باليابانية)", hpJnto:"بحث JNTO عن المؤسسات الطبية", hpData:"تاريخ نشر القائمة: {d} · بيانات المواقع حتى: {o}" },
ur:{ hHp:"غیر ملکی مریضوں کے لیے ہسپتال", hpLead:"ہسپتال، کلینک اور دانتوں کے ڈاکٹر جو جاپان کی سرکاری فہرست میں شامل ہیں اور غیر ملکی مریضوں کو دیکھتے ہیں۔ جانے سے پہلے فون کر کے تصدیق کریں۔", hpLang:"زبان کے لحاظ سے چھانٹیں", hpAny:"تمام زبانیں", hpK0:"ہسپتال", hpK1:"کلینک", hpK2:"دانتوں کا ڈاکٹر", hp24:"24 گھنٹے، 365 دن",
 hpCount:"{n} جگہیں، قریب ترین پہلے", hpLangs:"زبانیں:", hpNoLang:"«تفصیل» دیکھیں", hpHours:"استقبالیہ:", hpCall:"فون کریں", hpWeb:"ویب سائٹ", hpMore:"تفصیل (جاپانی میں، جیسا درج ہے)", hpDept:"شعبے اور زبانیں",
 hpS0:"غیر ملکی مریضوں کا شعبہ", hpS1:"غیر ملکیوں کے لیے طبی کوآرڈینیٹر", hpS2:"طبی مترجم", hpS3:"فون یا ویڈیو پر ترجمانی", hpS4:"زبان کی دیگر سہولت", hpCards:"قابلِ قبول کارڈ:", hpPay:"ادائیگی کے دیگر طریقے:", hpEm:"ایمرجنسی:",
 hpNoPos:"مقام معلوم نہ ہونے کی وجہ سے فاصلے کی ترتیب میں شامل نہیں (یہ پریفیکچر)", hpFarHint:"لگتا ہے اس زبان کے لیے قریب میں کم جگہیں ہیں۔ «تمام زبانیں» یا English بھی آزمائیں۔", hpNone:"کچھ نہیں ملا۔ براہِ کرم فلٹر نرم کریں۔", hpOutJp:"براہِ کرم جاپان کے اندر کوئی جگہ منتخب کریں۔",
 hpCH:"توجہ فرمائیں", hpC1:"یہ جاپان کی وزارتِ صحت، محنت و بہبود اور جاپان ٹورازم ایجنسی کی «غیر ملکی مریضوں کو قبول کرنے والے طبی اداروں کی فہرست» ہے۔ ادارے ہر پریفیکچر منتخب کرتا ہے۔ آپ فہرست سے باہر کے ہسپتالوں میں بھی جا سکتے ہیں۔",
 hpC2:"جانے سے پہلے ہمیشہ فون کر کے زبان، اوقات اور اپائنٹمنٹ کی ضرورت کی تصدیق کریں۔ معلومات پرانی ہو سکتی ہیں یا بدل چکی ہو سکتی ہیں۔", hpC3:"زبان کی سہولت ترجمہ مشین یا فون مترجم کے ذریعے بھی ہو سکتی ہے۔ نام، پتے، اوقات اور شعبے جاپانی میں ویسے ہی دکھائے جاتے ہیں جیسے درج ہیں۔",
 hpC4:"فاصلے سیدھی لکیر کے ہیں۔ «≈» کا مطلب ہے قصبے یا شہر کے وسط سے ناپا گیا اندازاً فاصلہ۔", hpC5:"جان لیوا بیماری یا شدید چوٹ کی صورت میں 119 (ایمبولینس) پر کال کریں۔",
 hpPriv:"آپ کا مقام (عرض بلد اور طول بلد) کہیں نہیں بھیجا جاتا۔ ایپ پورے ملک کی فہرست اور قریبی پریفیکچرز کا ڈیٹا اسی ایپ کے سرور سے لیتی ہے اور آپ کے فون کے اندر فاصلے کے لحاظ سے ترتیب دیتی ہے۔",
 hpSrc:"ماخذ: «外国人患者を受け入れる医療機関の情報を取りまとめたリスト» (وزارتِ صحت، محنت و بہبود کی ویب سائٹ) {u1}، اور مقامات «医療情報ネットのオープンデータ» (اسی وزارت کی ویب سائٹ) {u2} سے۔ اس ایپ نے ترمیم اور پروسیسنگ کی ہے۔",
 hpOfficial:"وزارت کی اصل فہرست (جاپانی)", hpJnto:"JNTO کی طبی اداروں کی تلاش", hpData:"فہرست کی اشاعت: {d} · مقام کا ڈیٹا: {o} تک" },
id:{ hHp:"Rumah sakit yang menerima pasien asing", hpLead:"Rumah sakit, klinik, dan dokter gigi yang ada di daftar resmi Jepang tentang institusi medis yang menerima pasien asing. Harap telepon dulu sebelum datang.", hpLang:"Saring menurut bahasa", hpAny:"Semua bahasa", hpK0:"Rumah sakit", hpK1:"Klinik", hpK2:"Dokter gigi", hp24:"24 jam, 365 hari",
 hpCount:"{n} tempat, terdekat dulu", hpLangs:"Bahasa:", hpNoLang:"lihat “Rincian”", hpHours:"Pendaftaran:", hpCall:"Telepon", hpWeb:"Situs web", hpMore:"Rincian (dalam bahasa Jepang, sesuai yang terdaftar)", hpDept:"Poli dan bahasa",
 hpS0:"Bagian khusus pasien asing", hpS1:"Koordinator medis untuk orang asing", hpS2:"Penerjemah medis", hpS3:"Penerjemahan lewat telepon/video", hpS4:"Dukungan bahasa lainnya", hpCards:"Kartu yang diterima:", hpPay:"Cara bayar lainnya:", hpEm:"Gawat darurat:",
 hpNoPos:"Tidak diurutkan menurut jarak karena lokasinya tidak diketahui (prefektur ini)", hpFarHint:"Sepertinya hanya sedikit tempat di dekat Anda untuk bahasa ini. Coba juga “Semua bahasa” atau English.", hpNone:"Tidak ditemukan. Harap longgarkan saringan.", hpOutJp:"Harap pilih tempat di dalam Jepang.",
 hpCH:"Harap diperhatikan", hpC1:"Ini adalah “Daftar institusi medis yang menerima pasien asing” dari Kementerian Kesehatan, Tenaga Kerja, dan Kesejahteraan Jepang serta Badan Pariwisata Jepang. Institusinya dipilih oleh tiap prefektur. Anda juga boleh berobat ke rumah sakit yang tidak ada di daftar.",
 hpC2:"Sebelum datang, selalu telepon untuk memastikan bahasa, jam buka, dan perlu tidaknya janji temu. Informasinya bisa sudah lama atau sudah berubah.", hpC3:"Dukungan bahasa bisa berupa alat penerjemah atau penerjemah lewat telepon. Nama, alamat, jam, dan poli ditampilkan dalam bahasa Jepang sesuai yang terdaftar.",
 hpC4:"Jarak adalah jarak garis lurus. “≈” berarti jarak perkiraan yang diukur dari tengah kota atau kelurahan.", hpC5:"Untuk penyakit atau cedera yang mengancam nyawa, telepon 119 (ambulans).",
 hpPriv:"Lokasi Anda (lintang dan bujur) tidak dikirim ke mana pun. Aplikasi mengambil indeks seluruh Jepang dan data prefektur terdekat dari server aplikasi ini, lalu mengurutkannya menurut jarak di dalam ponsel Anda.",
 hpSrc:"Sumber: “外国人患者を受け入れる医療機関の情報を取りまとめたリスト” (situs Kementerian Kesehatan, Tenaga Kerja, dan Kesejahteraan) {u1}; lokasi dari “医療情報ネットのオープンデータ” (situs kementerian yang sama) {u2}. Telah disunting dan diolah oleh aplikasi ini.",
 hpOfficial:"Daftar asli dari Kementerian (bahasa Jepang)", hpJnto:"Pencarian institusi medis JNTO", hpData:"Daftar diterbitkan: {d} · Data lokasi per: {o}" },
bn:{ hHp:"বিদেশি রোগী গ্রহণকারী হাসপাতাল", hpLead:"জাপানের সরকারি তালিকায় থাকা হাসপাতাল, ক্লিনিক ও দন্তচিকিৎসক, যারা বিদেশি রোগী গ্রহণ করে। যাওয়ার আগে অনুগ্রহ করে ফোন করে নিশ্চিত হোন।", hpLang:"ভাষা অনুযায়ী বাছাই", hpAny:"সব ভাষা", hpK0:"হাসপাতাল", hpK1:"ক্লিনিক", hpK2:"দন্তচিকিৎসক", hp24:"২৪ ঘণ্টা, ৩৬৫ দিন",
 hpCount:"{n}টি জায়গা, কাছেরটি আগে", hpLangs:"ভাষা:", hpNoLang:"«বিস্তারিত» দেখুন", hpHours:"অভ্যর্থনা:", hpCall:"ফোন করুন", hpWeb:"ওয়েবসাইট", hpMore:"বিস্তারিত (জাপানি ভাষায়, যেমন নিবন্ধিত)", hpDept:"বিভাগ ও ভাষা",
 hpS0:"বিদেশি রোগীদের জন্য বিভাগ", hpS1:"বিদেশিদের জন্য মেডিকেল কোঅর্ডিনেটর", hpS2:"মেডিকেল দোভাষী", hpS3:"ফোন/ভিডিওতে দোভাষী", hpS4:"অন্যান্য ভাষা সহায়তা", hpCards:"গ্রহণযোগ্য কার্ড:", hpPay:"অন্যান্য পেমেন্ট পদ্ধতি:", hpEm:"জরুরি সেবা:",
 hpNoPos:"অবস্থান জানা না থাকায় দূরত্ব অনুযায়ী সাজানো হয়নি (এই প্রিফেকচার)", hpFarHint:"এই ভাষার জন্য কাছাকাছি জায়গা কম বলে মনে হচ্ছে। «সব ভাষা» বা English দিয়েও খুঁজে দেখুন।", hpNone:"কিছু পাওয়া যায়নি। অনুগ্রহ করে বাছাই শিথিল করুন।", hpOutJp:"অনুগ্রহ করে জাপানের ভেতরের একটি জায়গা বেছে নিন।",
 hpCH:"লক্ষ্য করুন", hpC1:"এটি জাপানের স্বাস্থ্য, শ্রম ও কল্যাণ মন্ত্রণালয় এবং জাপান পর্যটন সংস্থার «বিদেশি রোগী গ্রহণকারী চিকিৎসা প্রতিষ্ঠানের তালিকা»। প্রতিষ্ঠানগুলো প্রতিটি প্রিফেকচার বাছাই করে। তালিকায় নেই এমন হাসপাতালেও আপনি যেতে পারেন।",
 hpC2:"যাওয়ার আগে সবসময় ফোন করে ভাষা, সময় ও অ্যাপয়েন্টমেন্ট লাগবে কি না জেনে নিন। তথ্য পুরোনো হতে পারে বা বদলে যেতে পারে।", hpC3:"ভাষা সহায়তা অনুবাদ যন্ত্র বা ফোনের দোভাষীর মাধ্যমেও হতে পারে। নাম, ঠিকানা, সময় ও বিভাগ জাপানি ভাষায় যেমন নিবন্ধিত তেমনই দেখানো হয়।",
 hpC4:"দূরত্ব সরলরেখার। «≈» মানে শহর বা এলাকার মাঝখান থেকে মাপা আনুমানিক দূরত্ব।", hpC5:"জীবন-সংকটাপন্ন অসুস্থতা বা গুরুতর আঘাতে 119 (অ্যাম্বুলেন্স)-এ ফোন করুন।",
 hpPriv:"আপনার অবস্থান (অক্ষাংশ ও দ্রাঘিমাংশ) কোথাও পাঠানো হয় না। অ্যাপটি সারা দেশের সূচি এবং কাছের প্রিফেকচারগুলোর ডেটা এই অ্যাপের সার্ভার থেকে নেয় এবং আপনার ফোনের ভেতরেই দূরত্ব অনুযায়ী সাজায়।",
 hpSrc:"সূত্র: «外国人患者を受け入れる医療機関の情報を取りまとめたリスト» (স্বাস্থ্য, শ্রম ও কল্যাণ মন্ত্রণালয়ের ওয়েবসাইট) {u1}; অবস্থান «医療情報ネットのオープンデータ» (একই মন্ত্রণালয়ের ওয়েবসাইট) {u2} থেকে। এই অ্যাপ সম্পাদনা ও প্রক্রিয়া করেছে।",
 hpOfficial:"মন্ত্রণালয়ের মূল তালিকা (জাপানি)", hpJnto:"JNTO-র চিকিৎসা প্রতিষ্ঠান অনুসন্ধান", hpData:"তালিকা প্রকাশ: {d} · অবস্থানের ডেটা: {o} পর্যন্ত" },
ms:{ hHp:"Hospital yang menerima pesakit asing", hpLead:"Hospital, klinik dan doktor gigi dalam senarai rasmi Jepun bagi institusi perubatan yang menerima pesakit asing. Sila telefon dahulu sebelum pergi.", hpLang:"Tapis mengikut bahasa", hpAny:"Semua bahasa", hpK0:"Hospital", hpK1:"Klinik", hpK2:"Doktor gigi", hp24:"24 jam, 365 hari",
 hpCount:"{n} tempat, paling dekat dahulu", hpLangs:"Bahasa:", hpNoLang:"lihat “Butiran”", hpHours:"Pendaftaran:", hpCall:"Telefon", hpWeb:"Laman web", hpMore:"Butiran (dalam bahasa Jepun, seperti yang didaftarkan)", hpDept:"Jabatan dan bahasa",
 hpS0:"Bahagian khas pesakit asing", hpS1:"Penyelaras perubatan untuk warga asing", hpS2:"Jurubahasa perubatan", hpS3:"Jurubahasa melalui telefon/video", hpS4:"Sokongan bahasa lain", hpCards:"Kad yang diterima:", hpPay:"Cara bayaran lain:", hpEm:"Kecemasan:",
 hpNoPos:"Tidak disusun mengikut jarak kerana lokasinya tidak diketahui (wilayah ini)", hpFarHint:"Nampaknya tidak banyak tempat berdekatan untuk bahasa ini. Cuba juga “Semua bahasa” atau English.", hpNone:"Tiada yang ditemui. Sila longgarkan tapisan.", hpOutJp:"Sila pilih tempat di dalam Jepun.",
 hpCH:"Sila ambil perhatian", hpC1:"Ini ialah “Senarai institusi perubatan yang menerima pesakit asing” oleh Kementerian Kesihatan, Buruh dan Kebajikan Jepun serta Agensi Pelancongan Jepun. Institusi dipilih oleh setiap wilayah. Anda juga boleh pergi ke hospital yang tiada dalam senarai.",
 hpC2:"Sebelum pergi, sentiasa telefon untuk memastikan bahasa, waktu operasi dan sama ada perlu temu janji. Maklumat mungkin sudah lama atau telah berubah.", hpC3:"Sokongan bahasa mungkin melalui alat terjemahan atau jurubahasa telefon. Nama, alamat, waktu dan jabatan dipaparkan dalam bahasa Jepun seperti yang didaftarkan.",
 hpC4:"Jarak ialah jarak garis lurus. “≈” bermaksud jarak anggaran yang diukur dari tengah bandar atau pekan.", hpC5:"Untuk penyakit atau kecederaan yang mengancam nyawa, telefon 119 (ambulans).",
 hpPriv:"Lokasi anda (latitud dan longitud) tidak dihantar ke mana-mana. Aplikasi memuat indeks seluruh Jepun dan data wilayah berdekatan dari pelayan aplikasi ini, lalu menyusunnya mengikut jarak di dalam telefon anda.",
 hpSrc:"Sumber: “外国人患者を受け入れる医療機関の情報を取りまとめたリスト” (laman web Kementerian Kesihatan, Buruh dan Kebajikan) {u1}; lokasi daripada “医療情報ネットのオープンデータ” (laman web kementerian yang sama) {u2}. Disunting dan diproses oleh aplikasi ini.",
 hpOfficial:"Senarai asal Kementerian (bahasa Jepun)", hpJnto:"Carian institusi perubatan JNTO", hpData:"Senarai diterbitkan: {d} · Data lokasi setakat: {o}" },
tr:{ hHp:"Yabancı hasta kabul eden hastaneler", hpLead:"Japonya'nın yabancı hasta kabul eden sağlık kuruluşları resmî listesinde yer alan hastaneler, klinikler ve diş hekimleri. Gitmeden önce lütfen telefonla arayın.", hpLang:"Dile göre süz", hpAny:"Tüm diller", hpK0:"Hastane", hpK1:"Klinik", hpK2:"Diş hekimi", hp24:"24 saat, 365 gün",
 hpCount:"{n} yer, en yakın önce", hpLangs:"Diller:", hpNoLang:"“Ayrıntılar”a bakın", hpHours:"Kabul saatleri:", hpCall:"Ara", hpWeb:"Web sitesi", hpMore:"Ayrıntılar (Japonca, kayıtlı olduğu gibi)", hpDept:"Bölümler ve diller",
 hpS0:"Yabancı hastalar birimi", hpS1:"Yabancılar için tıbbi koordinatör", hpS2:"Tıbbi tercüman", hpS3:"Telefon/görüntülü tercümanlık", hpS4:"Diğer dil desteği", hpCards:"Geçerli kartlar:", hpPay:"Diğer ödeme yolları:", hpEm:"Acil servis:",
 hpNoPos:"Konumu bilinmediği için uzaklığa göre sıralanmayanlar (bu il)", hpFarHint:"Bu dil için yakınlarda az yer var gibi görünüyor. “Tüm diller” veya English ile de arayın.", hpNone:"Bulunamadı. Lütfen süzgeçleri gevşetin.", hpOutJp:"Lütfen Japonya içinde bir yer seçin.",
 hpCH:"Lütfen dikkat", hpC1:"Bu, Japonya Sağlık, Çalışma ve Refah Bakanlığı ile Japonya Turizm Ajansı'nın “Yabancı hasta kabul eden sağlık kuruluşları listesi”dir. Kuruluşları her il seçer. Listede olmayan hastanelere de gidebilirsiniz.",
 hpC2:"Gitmeden önce mutlaka arayıp dili, saatleri ve randevu gerekip gerekmediğini öğrenin. Bilgiler eski olabilir veya değişmiş olabilir.", hpC3:"Dil desteği çeviri cihazı veya telefonla tercüman yoluyla olabilir. Adlar, adresler, saatler ve bölümler Japonca olarak, kayıtlı olduğu gibi gösterilir.",
 hpC4:"Uzaklıklar kuş uçuşudur. “≈”, ilçe veya şehrin ortasından ölçülen yaklaşık uzaklık demektir.", hpC5:"Hayatı tehdit eden hastalık veya ağır yaralanmada 119'u (ambulans) arayın.",
 hpPriv:"Konumunuz (enlem ve boylam) hiçbir yere gönderilmez. Uygulama, ülke geneli dizini ve yakındaki illerin verisini bu uygulamanın sunucusundan yükler ve telefonunuzun içinde uzaklığa göre sıralar.",
 hpSrc:"Kaynak: “外国人患者を受け入れる医療機関の情報を取りまとめたリスト” (Sağlık, Çalışma ve Refah Bakanlığı web sitesi) {u1}; konumlar “医療情報ネットのオープンデータ” (aynı bakanlığın web sitesi) {u2}. Bu uygulama tarafından düzenlenip işlenmiştir.",
 hpOfficial:"Bakanlığın özgün listesi (Japonca)", hpJnto:"JNTO sağlık kuruluşu arama", hpData:"Liste yayın tarihi: {d} · Konum verisi: {o} itibarıyla" },
fa:{ hHp:"بیمارستان‌های پذیرای بیماران خارجی", hpLead:"بیمارستان‌ها، درمانگاه‌ها و دندان‌پزشکانی که در فهرست رسمی ژاپن برای مراکز درمانی پذیرای بیماران خارجی آمده‌اند. لطفاً پیش از رفتن تلفنی تماس بگیرید.", hpLang:"پالایش بر اساس زبان", hpAny:"همهٔ زبان‌ها", hpK0:"بیمارستان", hpK1:"درمانگاه", hpK2:"دندان‌پزشکی", hp24:"۲۴ ساعته، ۳۶۵ روز",
 hpCount:"{n} مکان، نزدیک‌ترین اول", hpLangs:"زبان‌ها:", hpNoLang:"«جزئیات» را ببینید", hpHours:"پذیرش:", hpCall:"تماس", hpWeb:"وب‌سایت", hpMore:"جزئیات (به ژاپنی، همان‌گونه که ثبت شده)", hpDept:"بخش‌ها و زبان‌ها",
 hpS0:"واحد ویژهٔ بیماران خارجی", hpS1:"هماهنگ‌کنندهٔ پزشکی برای خارجیان", hpS2:"مترجم پزشکی", hpS3:"ترجمهٔ تلفنی یا تصویری", hpS4:"پشتیبانی زبانی دیگر", hpCards:"کارت‌های قابل‌قبول:", hpPay:"روش‌های دیگر پرداخت:", hpEm:"اورژانس:",
 hpNoPos:"به‌دلیل نامعلوم‌بودن مکان، بر اساس فاصله مرتب نشده‌اند (این استان)", hpFarHint:"به نظر می‌رسد برای این زبان، مکان‌های نزدیک کم است. «همهٔ زبان‌ها» یا English را هم امتحان کنید.", hpNone:"چیزی پیدا نشد. لطفاً شرط‌های پالایش را کمتر کنید.", hpOutJp:"لطفاً مکانی در داخل ژاپن انتخاب کنید.",
 hpCH:"توجه", hpC1:"این «فهرست مراکز درمانی پذیرای بیماران خارجی» از وزارت بهداشت، کار و رفاه ژاپن و سازمان گردشگری ژاپن است. مراکز را هر استان انتخاب می‌کند. به بیمارستان‌هایی که در فهرست نیستند هم می‌توانید بروید.",
 hpC2:"پیش از رفتن، حتماً تماس بگیرید و زبان، ساعت کار و نیاز به نوبت قبلی را بپرسید. ممکن است اطلاعات قدیمی باشد یا تغییر کرده باشد.", hpC3:"پشتیبانی زبانی ممکن است با دستگاه ترجمه یا مترجم تلفنی باشد. نام‌ها، نشانی‌ها، ساعت‌ها و بخش‌ها به ژاپنی و همان‌گونه که ثبت شده نشان داده می‌شوند.",
 hpC4:"فاصله‌ها به خط مستقیم است. «≈» یعنی فاصلهٔ تقریبی که از میانهٔ شهر یا محله اندازه‌گیری شده است.", hpC5:"در بیماری یا آسیب تهدیدکنندهٔ جان، با 119 (آمبولانس) تماس بگیرید.",
 hpPriv:"مکان شما (عرض و طول جغرافیایی) به هیچ‌جا فرستاده نمی‌شود. برنامه فهرست سراسری و دادهٔ استان‌های نزدیک را از سرور همین برنامه بارگیری می‌کند و درون گوشی شما بر اساس فاصله مرتب می‌کند.",
 hpSrc:"منبع: «外国人患者を受け入れる医療機関の情報を取りまとめたリスト» (وب‌سایت وزارت بهداشت، کار و رفاه) {u1}؛ مکان‌ها از «医療情報ネットのオープンデータ» (وب‌سایت همان وزارت) {u2}. در این برنامه ویرایش و پردازش شده است.",
 hpOfficial:"فهرست اصلی وزارت (ژاپنی)", hpJnto:"جست‌وجوی مراکز درمانی JNTO", hpData:"تاریخ انتشار فهرست: {d} · دادهٔ مکان تا: {o}" },
uz:{ hHp:"Chet ellik bemorlarni qabul qiladigan shifoxonalar", hpLead:"Yaponiyaning chet ellik bemorlarni qabul qiladigan tibbiyot muassasalari rasmiy ro'yxatidagi shifoxonalar, klinikalar va stomatologlar. Borishdan oldin, iltimos, telefon qiling.", hpLang:"Til bo'yicha saralash", hpAny:"Barcha tillar", hpK0:"Shifoxona", hpK1:"Klinika", hpK2:"Stomatolog", hp24:"24 soat, 365 kun",
 hpCount:"{n} ta joy, eng yaqini birinchi", hpLangs:"Tillar:", hpNoLang:"“Batafsil”ga qarang", hpHours:"Qabul vaqti:", hpCall:"Qo'ng'iroq qilish", hpWeb:"Veb-sayt", hpMore:"Batafsil (yapon tilida, ro'yxatdagidek)", hpDept:"Bo'limlar va tillar",
 hpS0:"Chet ellik bemorlar bo'limi", hpS1:"Chet elliklar uchun tibbiy koordinator", hpS2:"Tibbiy tarjimon", hpS3:"Telefon/video orqali tarjima", hpS4:"Boshqa til yordami", hpCards:"Qabul qilinadigan kartalar:", hpPay:"Boshqa to'lov usullari:", hpEm:"Tez yordam:",
 hpNoPos:"Joylashuvi noma'lum bo'lgani uchun masofa bo'yicha tartiblanmagan (shu prefektura)", hpFarHint:"Bu til uchun yaqin atrofda joy kam ko'rinadi. “Barcha tillar” yoki English bilan ham qidirib ko'ring.", hpNone:"Hech narsa topilmadi. Iltimos, saralashni yumshating.", hpOutJp:"Iltimos, Yaponiya ichidagi joyni tanlang.",
 hpCH:"E'tibor bering", hpC1:"Bu Yaponiya Sog'liqni saqlash, mehnat va farovonlik vazirligi hamda Yaponiya turizm agentligining “Chet ellik bemorlarni qabul qiladigan tibbiyot muassasalari ro'yxati”dir. Muassasalarni har bir prefektura tanlaydi. Ro'yxatda yo'q shifoxonalarga ham borishingiz mumkin.",
 hpC2:"Borishdan oldin har doim telefon qilib, til, ish vaqti va oldindan yozilish kerakligini aniqlang. Ma'lumot eskirgan yoki o'zgargan bo'lishi mumkin.", hpC3:"Til yordami tarjima qurilmasi yoki telefon tarjimoni orqali bo'lishi mumkin. Nomlar, manzillar, vaqtlar va bo'limlar yapon tilida, ro'yxatdagidek ko'rsatiladi.",
 hpC4:"Masofalar to'g'ri chiziq bo'yicha. “≈” shahar yoki mahalla o'rtasidan o'lchangan taxminiy masofani bildiradi.", hpC5:"Hayotga xavf soladigan kasallik yoki og'ir jarohatda 119 (tez yordam)ga qo'ng'iroq qiling.",
 hpPriv:"Joylashuvingiz (kenglik va uzunlik) hech qayerga yuborilmaydi. Ilova butun mamlakat ro'yxati va yaqin prefekturalar ma'lumotini shu ilova serveridan yuklaydi hamda telefoningiz ichida masofa bo'yicha tartiblaydi.",
 hpSrc:"Manba: “外国人患者を受け入れる医療機関の情報を取りまとめたリスト” (Sog'liqni saqlash, mehnat va farovonlik vazirligi veb-sayti) {u1}; joylashuvlar “医療情報ネットのオープンデータ” (shu vazirlik veb-sayti) {u2}dan. Ushbu ilova tomonidan tahrirlangan va qayta ishlangan.",
 hpOfficial:"Vazirlikning asl ro'yxati (yapon tilida)", hpJnto:"JNTO tibbiyot muassasalari qidiruvi", hpData:"Ro'yxat e'lon qilingan: {d} · Joylashuv ma'lumoti: {o} holatiga" }
};

// ---- くらしの手続き（2027-01）の言葉。もとは、出入国在留管理庁「生活・就労ガイドブック」第8版（日本語。2026年2月）。
//      書いてあることだけを、短く書きなおした（足していない）。（転入届）などの日本語は、窓口で通じるように、そのまま入れてある ----
var PRL = {
ja:{ hPr:"くらしの手続き", prLead:"市役所・銀行・携帯電話の手続きを、国のガイドブックをもとに、短くまとめました。押すと、開きます。", 
 prA:"市役所（市区町村）の手続き", prA1H:"住所の届け（転入届）", prA1a:"在留カードを持っている人などは、住む所を決めた日から14日以内に、その市区町村の役所に「転入届」を出します。", prA1b:"持っていくもの: 在留カード（あとで交付される人は、パスポート）。", prA1c:"家族といっしょに住むときは、結婚や出生の証明書など、家族の関係が分かる公的な文書も要ります。", prA1d:"届けを出すと、在留カードの住所も同時に登録され、住民票が作られます。あとで、マイナンバー（12けたの番号）が知らされます。", 
 prA2H:"引っ越すとき", prA2a:"別の市区町村へ: 引っ越す前に、今の役所に「転出届」。引っ越してから14日以内に、新しい役所に「転入届」。", prA2b:"同じ市区町村の中で: 引っ越してから14日以内に「転居届」。", prA2c:"外国へ: 引っ越す前に「転出届」。", prA3H:"マイナンバーカード", prA3a:"転入届を出すときに、申し込めます（できない役所もあります）。はじめての申し込みは、無料です。", prA3b:"本人を確かめる書類として使えます。登録をすれば、健康保険証としても使えます。", 
 prA4H:"健康保険と年金", prA4a:"職場の健康保険に入らない75歳未満の人は、国民健康保険に入ります（在留期間が3か月以下の人などを除きます）。手続きは、住んでいる市区町村でします。", prA4b:"日本に住む20歳以上60歳未満の人は、みんな、公的年金に入ります。会社で働く人は、会社が手続きをします。自営業・学生などの人は、住んでいる市区町村で手続きをします。", prA5:"在留期間の更新などをしないで期限がすぎて、在留資格がなくなると、住民票もなくなります。", 
 prB:"銀行口座", prB1H:"口座を開く", prB1a:"銀行の店で、口座を開けます。銀行によっては、郵便・スマホのアプリ・パソコンでもできます。キャッシュカードは、ふつう、あとで家に郵便で届きます。", prB1b:"持っていくもの: ① 本人を確かめる書類（例: 在留カード） ② 印鑑（サインでよい銀行もあります） ③ 社員証か学生証（ないときは、会社や学校の人に、いっしょに来てもらいます）。", prB1c:"日本語が心配なときは、職場や学校で、いつも助けてくれる人に、通訳をたのんでください。", prB2H:"変わったら、すぐ銀行に知らせる", prB2a:"住所・在留期限・在留資格・仕事先が変わったとき、在留期間の更新や在留資格の変更を申請したときは、すぐ、銀行に知らせてください。", prB2b:"知らせなかったり、銀行からの確認に答えなかったりすると、口座が使えなくなることがあります。", 
 prB3H:"使わなくなったら、解約する", prB3a:"帰国などで口座を使わなくなるときは、銀行の店で解約してください。", prB3b:"口座（キャッシュカード・通帳・ログインIDやパスワードなど）を、売る・ゆずる・もらうことは、犯罪です。1年以下の懲役、または100万円以下の罰金になります。", prB4H:"違法な銀行を使わない", prB4a:"銀行の仕事には、国の免許が要ります。違法な銀行や、国にみとめられていない人にお金をはらって、外国への送金をたのむことは、できません。分からないときは、会社などに相談してください。", 
 prC:"携帯電話", prC1H:"契約するとき", prC1a:"契約のときに、本人であることの確認があります。", prC1b:"本人を確かめる書類の例: 在留カード・運転免許証・マイナンバーカード。パスポートが要る会社もあります。", prC1c:"未成年の人は、本人を確かめる書類と、親権者の同意書の、両方が要ります。", prC1d:"料金をはらうために、次のどれかが要ります: クレジットカード、日本の銀行のキャッシュカード、日本の銀行の通帳。", prC1e:"外国語で案内している会社もあります。要る書類は、先に確かめられます。", 
 prC2H:"気をつけること", prC2a:"「代わりに契約してあげる」と言って近づき、あなたの書類を勝手に使って契約し、犯罪に使う、悪いブローカーがいます。", prC2b:"契約を人にたのむときも、中身を自分で確かめてください。", prC2c:"契約した携帯電話を、携帯電話会社の承諾なしに人にゆずることは、法律違反で、罰を受けます。", prC2d:"帰国などで使わなくなるときは、携帯電話会社に連絡して、解約などの手続きをしてください。", 
 prShow:"窓口で、この日本語を見せてください", prSayA:"", prSayB:"", prSayC:"", 
 prNote:"くわしい決まりや、要るものは、市区町村・銀行・携帯電話会社で、ちがうことがあります。行く前に、確かめてください。", prSrc:"出どころ: 出入国在留管理庁「生活・就労ガイドブック」第8版（2026年2月）。このアプリが、短く書きなおしました。国が作った文そのものでは、ありません。", 
 prBookT:"公式のガイドブックを読む（英語・インドネシア語・トルコ語など）", prSoumuT:"総務省: 外国人住民の、住所の届け", prMynaT:"マイナンバーカードの申し込み（公式サイト）", prFsaT:"金融庁: 日本でくらすための、銀行口座や送金の使い方" },
en:{ hPr:"Everyday procedures", prLead:"A short summary of procedures at the city office, the bank and the mobile phone shop, based on the government's guidebook. Tap to open.", 
 prA:"City office (municipality)", prA1H:"Registering your address (moving-in notification)", prA1a:"If you have a residence card (and in some other cases), you must file a moving-in notification (転入届) at the city office of the place where you live, within 14 days after your address is decided.", prA1b:"Bring: your residence card (or your passport, if your card will be issued later).", prA1c:"If you live with your family, you also need official documents that prove the family relationship, such as a marriage certificate or a birth certificate.", prA1d:"When you file it, the address on your residence card is registered at the same time, and a resident record (住民票) is made. Later, you are told your My Number (a 12-digit number).", 
 prA2H:"When you move", prA2a:"To another municipality: before moving, file a moving-out notification (転出届) at your current city office. Within 14 days after moving, file a moving-in notification (転入届) at the new one.", prA2b:"Inside the same municipality: file a change-of-address notification (転居届) within 14 days after moving.", prA2c:"To another country: file a moving-out notification (転出届) before you move.", prA3H:"My Number Card", prA3a:"You can apply when you file the moving-in notification (not at every office). The first application is free.", prA3b:"It can be used as official ID. After registration, it can also be used as your health insurance card.", 
 prA4H:"Health insurance and pension", prA4a:"People under 75 who are not covered by health insurance at work join National Health Insurance (except people whose period of stay is 3 months or less, and some other cases). The procedure is done at the city office where you live.", prA4b:"Everyone who lives in Japan and is 20 or older and under 60 joins the public pension system. If you work for a company, the company does the procedure. Self-employed people, students and others do it at the city office where they live.", prA5:"If you lose your status of residence — for example, your period of stay ends without applying for an extension — your resident record is removed.", 
 prB:"Bank account", prB1H:"Opening an account", prB1a:"You can open an account at a bank branch. Some banks also accept applications by mail, smartphone app or computer. The cash card is usually sent to your home by mail later.", prB1b:"Bring: (1) an identity document (for example, your residence card); (2) a personal seal (印鑑, inkan) — some banks accept a signature; (3) your employee ID or student ID (if you have neither, ask someone from your workplace or school to come with you).", prB1c:"If you are worried about your Japanese, ask someone at your workplace or school who regularly supports you to interpret.", prB2H:"Tell your bank at once when something changes", prB2a:"Tell your bank at once if your address, period of stay, status of residence or workplace changes, or if you apply to extend your period of stay or to change your status of residence.", prB2b:"If you do not tell the bank, or do not answer when the bank asks, you may become unable to use your account.", 
 prB3H:"Close the account when you stop using it", prB3a:"If you stop using your account, for example because you leave Japan, close it at a bank branch.", prB3b:"Selling, giving away or receiving a bank account (cash card, bankbook, login ID, password and so on) is a crime. The penalty is imprisonment for up to 1 year or a fine of up to 1 million yen.", prB4H:"Do not use illegal banks", prB4a:"A national licence is required to do banking business. You must not pay an illegal bank, or a person not approved by the government, to send money abroad. If you are not sure, ask your company, for example.", 
 prC:"Mobile phone", prC1H:"Making a contract", prC1a:"Your identity is checked when you make a contract.", prC1b:"Examples of identity documents: residence card, driver's licence, My Number Card. Some companies also ask for your passport.", prC1c:"If you are a minor, you need both your identity document and a consent form from your parent or guardian.", prC1d:"To pay the bill, you need one of these: a credit card, the cash card of a bank account in Japan, or the bankbook of a bank account in Japan.", prC1e:"Some companies give information in foreign languages. You can check the required documents in advance.", 
 prC2H:"Be careful", prC2a:"There are dishonest brokers who say “I will make the contract for you”, then use your identity documents without permission to make a contract and use it for crime.", prC2b:"Even if you ask someone else to make the contract, check the contents yourself.", prC2c:"Giving your contracted mobile phone to another person without the phone company's consent is against the law, and you will be punished.", prC2d:"If you stop using the phone, for example because you leave Japan, contact the phone company to cancel the contract or do the other necessary procedure.", 
 prShow:"Show this Japanese at the counter", prSayA:"I would like to file a moving-in notification.", prSayB:"I would like to open a bank account.", prSayC:"I would like to make a mobile phone contract.", 
 prNote:"Detailed rules and required items can differ by city office, bank and phone company. Please check before you go.", prSrc:"Source: “Guidebook on Living and Working”, 8th edition (February 2026), Immigration Services Agency of Japan. This app shortened and reworded it; it is not the government's own text.", 
 prBookT:"Read the official guidebook (English, Indonesian, Turkish and more)", prSoumuT:"Ministry of Internal Affairs and Communications: address notifications for foreign residents", prMynaT:"Applying for a My Number Card (official site)", prFsaT:"Financial Services Agency: using bank accounts and sending money while living in Japan" },
ar:{ hPr:"إجراءات الحياة اليومية", prLead:"ملخص قصير لإجراءات البلدية والبنك والهاتف المحمول، مأخوذ من دليل الحكومة اليابانية. اضغط للفتح.", 
 prA:"مكتب البلدية", prA1H:"تسجيل العنوان (إشعار القدوم)", prA1a:"إذا كانت لديك بطاقة إقامة (وفي بعض الحالات الأخرى)، يجب أن تقدّم «إشعار القدوم» (転入届) في مكتب بلدية المكان الذي تسكن فيه خلال 14 يومًا من تحديد عنوانك.", prA1b:"أحضر معك: بطاقة الإقامة (أو جواز السفر إذا كانت البطاقة ستصدر لاحقًا).", prA1c:"إذا كنت تسكن مع أسرتك، فتلزم أيضًا وثائق رسمية تثبت صلة القرابة، مثل شهادة الزواج أو شهادة الميلاد.", prA1d:"عند تقديم الإشعار يُسجَّل عنوانك في بطاقة الإقامة في الوقت نفسه، ويُنشأ لك سجل السكن (住民票). وبعد ذلك تُبلَّغ برقمك الشخصي «ماي نمبر» (رقم من 12 خانة).", 
 prA2H:"عند الانتقال إلى سكن آخر", prA2a:"إلى بلدية أخرى: قبل الانتقال قدّم «إشعار المغادرة» (転出届) في مكتب بلديتك الحالية. وخلال 14 يومًا بعد الانتقال قدّم «إشعار القدوم» (転入届) في البلدية الجديدة.", prA2b:"داخل البلدية نفسها: قدّم «إشعار تغيير العنوان» (転居届) خلال 14 يومًا بعد الانتقال.", prA2c:"إلى خارج اليابان: قدّم «إشعار المغادرة» (転出届) قبل الانتقال.", prA3H:"بطاقة ماي نمبر", prA3a:"يمكنك طلبها عند تقديم إشعار القدوم (ليس في كل المكاتب). الطلب الأول مجاني.", prA3b:"تُستخدم وثيقةً رسمية لإثبات الهوية. وبعد التسجيل يمكن استخدامها أيضًا بطاقةَ تأمين صحي.", 
 prA4H:"التأمين الصحي والتقاعد", prA4a:"من هو دون 75 عامًا وغير مشمول بالتأمين الصحي في العمل ينضم إلى التأمين الصحي الوطني (ما عدا من مدة إقامته 3 أشهر أو أقل وبعض الحالات الأخرى). يتم الإجراء في مكتب بلدية سكنك.", prA4b:"كل من يسكن في اليابان وعمره 20 عامًا أو أكثر وأقل من 60 عامًا ينضم إلى نظام التقاعد العام. إذا كنت تعمل في شركة فالشركة تقوم بالإجراء. أما أصحاب الأعمال الحرة والطلاب وغيرهم فيقومون به في مكتب بلدية سكنهم.", prA5:"إذا فقدت صفة الإقامة — مثلًا انتهت مدة إقامتك دون تقديم طلب التمديد — يُلغى سجل سكنك.", 
 prB:"الحساب البنكي", prB1H:"فتح حساب", prB1a:"يمكنك فتح حساب في فرع البنك. وبعض البنوك تقبل الطلب بالبريد أو بتطبيق الهاتف أو بالحاسوب. تُرسل بطاقة الصراف عادةً إلى منزلك بالبريد لاحقًا.", prB1b:"أحضر معك: (1) وثيقة إثبات الهوية (مثل بطاقة الإقامة). (2) الختم الشخصي (印鑑) — بعض البنوك تقبل التوقيع. (3) بطاقة الموظف أو بطاقة الطالب (إن لم تكن لديك فاطلب من شخص من عملك أو مدرستك أن يأتي معك).", prB1c:"إذا كنت قلقًا من لغتك اليابانية، فاطلب الترجمة من شخص في عملك أو مدرستك يساعدك باستمرار.", prB2H:"أبلغ البنك فورًا عند أي تغيير", prB2a:"أبلغ البنك فورًا إذا تغيّر عنوانك أو مدة إقامتك أو صفة إقامتك أو مكان عملك، أو إذا قدّمت طلب تمديد مدة الإقامة أو تغيير صفة الإقامة.", prB2b:"إذا لم تبلغ البنك أو لم تردّ على استفساره، فقد لا تستطيع استخدام حسابك.", 
 prB3H:"أغلق الحساب إذا لم تعد تستخدمه", prB3a:"إذا لم تعد تستخدم الحساب، مثلًا بسبب العودة إلى بلدك، فأغلقه في فرع البنك.", prB3b:"بيع الحساب البنكي (بطاقة الصراف، دفتر الحساب، اسم الدخول، كلمة المرور وغيرها) أو إعطاؤه لغيرك أو أخذه من غيرك جريمة. العقوبة السجن مدة تصل إلى 1 سنة أو غرامة تصل إلى 1 مليون ين.", prB4H:"لا تستخدم البنوك غير القانونية", prB4a:"العمل المصرفي يحتاج إلى ترخيص من الدولة. لا يجوز أن تدفع مالًا لبنك غير قانوني أو لشخص غير معتمد من الدولة ليحوّل المال إلى الخارج. إذا لم تكن متأكدًا فاسأل شركتك مثلًا.", 
 prC:"الهاتف المحمول", prC1H:"عند التعاقد", prC1a:"يتم التحقق من هويتك عند التعاقد.", prC1b:"أمثلة على وثائق إثبات الهوية: بطاقة الإقامة، رخصة القيادة، بطاقة ماي نمبر. وبعض الشركات تطلب جواز السفر أيضًا.", prC1c:"إذا كنت قاصرًا، فتلزم وثيقة إثبات هويتك وموافقة خطية من وليّ أمرك معًا.", prC1d:"لدفع الفاتورة يلزم واحد مما يلي: بطاقة ائتمان، أو بطاقة صراف لحساب بنكي في اليابان، أو دفتر حساب بنكي في اليابان.", prC1e:"بعض الشركات تقدّم معلومات بلغات أجنبية. يمكنك التأكد من الوثائق المطلوبة مسبقًا.", 
 prC2H:"انتبه", prC2a:"هناك وسطاء سيئون يقولون «سأتعاقد بدلًا منك»، ثم يستخدمون وثائق هويتك دون إذنك للتعاقد ويستعملون العقد في الجرائم.", prC2b:"حتى إذا طلبت من شخص آخر أن يتعاقد لك، فتأكد من محتوى العقد بنفسك.", prC2c:"إعطاء الهاتف المتعاقد عليه لشخص آخر دون موافقة شركة الهاتف مخالف للقانون ويُعاقَب عليه.", prC2d:"إذا لم تعد تستخدم الهاتف، مثلًا بسبب العودة إلى بلدك، فاتصل بشركة الهاتف لإلغاء العقد أو إجراء ما يلزم.", 
 prShow:"اعرض هذه الجملة اليابانية على الموظف", prSayA:"أريد تقديم إشعار القدوم.", prSayB:"أريد فتح حساب بنكي.", prSayC:"أريد التعاقد على هاتف محمول.", 
 prNote:"قد تختلف القواعد التفصيلية والأشياء المطلوبة حسب البلدية والبنك وشركة الهاتف. تأكد قبل الذهاب.", prSrc:"المصدر: «دليل الحياة والعمل»، الطبعة 8 (فبراير 2026)، وكالة خدمات الهجرة اليابانية. هذا التطبيق اختصره وأعاد صياغته، وليس هو نص الحكومة نفسه.", 
 prBookT:"اقرأ الدليل الرسمي (بالإنجليزية والإندونيسية والتركية وغيرها)", prSoumuT:"وزارة الشؤون الداخلية والاتصالات: إشعارات العنوان للمقيمين الأجانب", prMynaT:"طلب بطاقة ماي نمبر (الموقع الرسمي)", prFsaT:"وكالة الخدمات المالية: استخدام الحساب البنكي وتحويل الأموال للمقيمين في اليابان" },
ur:{ hPr:"روزمرہ زندگی کے طریقۂ کار", prLead:"سٹی آفس، بینک اور موبائل فون کے طریقۂ کار کا مختصر خلاصہ، جو جاپانی حکومت کی گائیڈ بک پر مبنی ہے۔ کھولنے کے لیے دبائیں۔", 
 prA:"سٹی آفس (بلدیہ کا دفتر)", prA1H:"پتے کا اندراج (آمد کی اطلاع)", prA1a:"اگر آپ کے پاس ریزیڈنس کارڈ ہے (اور بعض دوسری صورتوں میں)، تو پتہ طے ہونے کے دن سے 14 دن کے اندر اپنے رہائشی علاقے کے سٹی آفس میں «آمد کی اطلاع» (転入届) جمع کرانا ضروری ہے۔", prA1b:"ساتھ لائیں: ریزیڈنس کارڈ (اگر کارڈ بعد میں جاری ہوگا تو پاسپورٹ)۔", prA1c:"اگر آپ خاندان کے ساتھ رہتے ہیں تو خاندانی رشتہ ثابت کرنے والی سرکاری دستاویزات بھی چاہییں، جیسے شادی کا سرٹیفکیٹ یا پیدائش کا سرٹیفکیٹ۔", prA1d:"اطلاع جمع کراتے ہی ریزیڈنس کارڈ پر آپ کا پتہ بھی ساتھ ہی درج ہو جاتا ہے اور رہائشی ریکارڈ (住民票) بن جاتا ہے۔ بعد میں آپ کو مائی نمبر (12 ہندسوں کا نمبر) بتایا جاتا ہے۔", 
 prA2H:"گھر بدلتے وقت", prA2a:"دوسری بلدیہ میں: منتقلی سے پہلے موجودہ سٹی آفس میں «روانگی کی اطلاع» (転出届) دیں۔ منتقلی کے بعد 14 دن کے اندر نئے سٹی آفس میں «آمد کی اطلاع» (転入届) دیں۔", prA2b:"اسی بلدیہ کے اندر: منتقلی کے بعد 14 دن کے اندر «پتہ بدلنے کی اطلاع» (転居届) دیں۔", prA2c:"بیرونِ ملک: منتقلی سے پہلے «روانگی کی اطلاع» (転出届) دیں۔", prA3H:"مائی نمبر کارڈ", prA3a:"آمد کی اطلاع دیتے وقت اس کی درخواست دی جا سکتی ہے (ہر دفتر میں نہیں)۔ پہلی درخواست مفت ہے۔", prA3b:"یہ سرکاری شناختی دستاویز کے طور پر استعمال ہوتا ہے۔ رجسٹریشن کے بعد اسے ہیلتھ انشورنس کارڈ کے طور پر بھی استعمال کیا جا سکتا ہے۔", 
 prA4H:"صحت کا بیمہ اور پنشن", prA4a:"75 سال سے کم عمر کے وہ لوگ جو کام کی جگہ کے صحت بیمے میں شامل نہیں، قومی صحت بیمے (نیشنل ہیلتھ انشورنس) میں شامل ہوتے ہیں (سوائے ان کے جن کی مدتِ قیام 3 ماہ یا اس سے کم ہے اور چند دوسری صورتوں کے)۔ کارروائی آپ کے رہائشی سٹی آفس میں ہوتی ہے۔", prA4b:"جاپان میں رہنے والا ہر شخص جس کی عمر 20 سال یا زیادہ اور 60 سال سے کم ہے، سرکاری پنشن نظام میں شامل ہوتا ہے۔ اگر آپ کسی کمپنی میں کام کرتے ہیں تو کارروائی کمپنی کرتی ہے۔ ذاتی کاروبار والے، طلبہ وغیرہ اپنے رہائشی سٹی آفس میں کارروائی کرتے ہیں۔", prA5:"اگر آپ کی رہائشی حیثیت ختم ہو جائے — مثلاً توسیع کی درخواست دیے بغیر مدتِ قیام گزر جائے — تو آپ کا رہائشی ریکارڈ ختم ہو جاتا ہے۔", 
 prB:"بینک اکاؤنٹ", prB1H:"اکاؤنٹ کھولنا", prB1a:"آپ بینک کی شاخ میں اکاؤنٹ کھول سکتے ہیں۔ بعض بینکوں میں ڈاک، اسمارٹ فون ایپ یا کمپیوٹر سے بھی ممکن ہے۔ کیش کارڈ عام طور پر بعد میں ڈاک سے گھر بھیجا جاتا ہے۔", prB1b:"ساتھ لائیں: (1) شناختی دستاویز (مثلاً ریزیڈنس کارڈ)۔ (2) ذاتی مہر (印鑑) — بعض بینک دستخط بھی قبول کرتے ہیں۔ (3) ملازمت کا کارڈ یا طالب علم کا کارڈ (اگر نہ ہو تو اپنے دفتر یا اسکول کے کسی فرد کو ساتھ لائیں)۔", prB1c:"اگر جاپانی زبان میں بات چیت کی فکر ہو تو اپنے دفتر یا اسکول کے اس شخص سے ترجمانی کی درخواست کریں جو آپ کی مستقل مدد کرتا ہے۔", prB2H:"کوئی تبدیلی ہو تو فوراً بینک کو بتائیں", prB2a:"اگر آپ کا پتہ، مدتِ قیام، رہائشی حیثیت یا کام کی جگہ بدل جائے، یا آپ مدتِ قیام کی توسیع یا رہائشی حیثیت کی تبدیلی کی درخواست دیں، تو فوراً بینک کو بتائیں۔", prB2b:"اگر آپ بینک کو نہ بتائیں یا بینک کے پوچھنے پر جواب نہ دیں تو ممکن ہے آپ اکاؤنٹ استعمال نہ کر سکیں۔", 
 prB3H:"استعمال نہ ہو تو اکاؤنٹ بند کریں", prB3a:"اگر آپ اکاؤنٹ استعمال نہیں کریں گے، مثلاً وطن واپسی کی وجہ سے، تو بینک کی شاخ میں اسے بند کرا دیں۔", prB3b:"بینک اکاؤنٹ (کیش کارڈ، پاس بک، لاگ اِن آئی ڈی، پاس ورڈ وغیرہ) بیچنا، کسی کو دینا یا کسی سے لینا جرم ہے۔ سزا 1 سال تک قید یا 10 لاکھ ین تک جرمانہ ہے۔", prB4H:"غیر قانونی بینک استعمال نہ کریں", prB4a:"بینکاری کے کام کے لیے حکومت کا لائسنس ضروری ہے۔ کسی غیر قانونی بینک یا حکومت سے غیر منظور شدہ شخص کو رقم دے کر بیرونِ ملک رقم بھجوانا منع ہے۔ اگر یقین نہ ہو تو اپنی کمپنی وغیرہ سے مشورہ کریں۔", 
 prC:"موبائل فون", prC1H:"معاہدہ کرتے وقت", prC1a:"معاہدے کے وقت آپ کی شناخت کی تصدیق کی جاتی ہے۔", prC1b:"شناختی دستاویزات کی مثالیں: ریزیڈنس کارڈ، ڈرائیونگ لائسنس، مائی نمبر کارڈ۔ بعض کمپنیاں پاسپورٹ بھی مانگتی ہیں۔", prC1c:"اگر آپ نابالغ ہیں تو آپ کی شناختی دستاویز اور سرپرست کا رضامندی نامہ، دونوں ضروری ہیں۔", prC1d:"بل کی ادائیگی کے لیے ان میں سے ایک چیز ضروری ہے: کریڈٹ کارڈ، جاپان کے بینک اکاؤنٹ کا کیش کارڈ، یا جاپان کے بینک اکاؤنٹ کی پاس بک۔", prC1e:"بعض کمپنیاں غیر ملکی زبانوں میں رہنمائی دیتی ہیں۔ ضروری دستاویزات پہلے سے معلوم کی جا سکتی ہیں۔", 
 prC2H:"احتیاط کریں", prC2a:"کچھ بدنیت دلال «میں آپ کی جگہ معاہدہ کر دوں گا» کہہ کر قریب آتے ہیں، پھر آپ کی شناختی دستاویزات بغیر اجازت استعمال کر کے معاہدہ کرتے ہیں اور اسے جرم میں استعمال کرتے ہیں۔", prC2b:"اگر کسی اور سے معاہدہ کروائیں تب بھی اس کی تفصیل خود دیکھ لیں۔", prC2c:"معاہدے والا موبائل فون، فون کمپنی کی اجازت کے بغیر کسی اور کو دینا قانون کی خلاف ورزی ہے اور اس پر سزا ملتی ہے۔", prC2d:"اگر آپ فون استعمال نہیں کریں گے، مثلاً وطن واپسی کی وجہ سے، تو فون کمپنی سے رابطہ کر کے معاہدہ ختم کرنے وغیرہ کی کارروائی کریں۔", 
 prShow:"کاؤنٹر پر یہ جاپانی جملہ دکھائیں", prSayA:"میں آمد کی اطلاع جمع کرانا چاہتا/چاہتی ہوں۔", prSayB:"میں بینک اکاؤنٹ کھولنا چاہتا/چاہتی ہوں۔", prSayC:"میں موبائل فون کا معاہدہ کرنا چاہتا/چاہتی ہوں۔", 
 prNote:"تفصیلی قواعد اور ضروری چیزیں سٹی آفس، بینک اور فون کمپنی کے لحاظ سے مختلف ہو سکتی ہیں۔ جانے سے پہلے معلوم کر لیں۔", prSrc:"ماخذ: «رہن سہن اور کام کی گائیڈ بک»، ایڈیشن 8 (فروری 2026)، امیگریشن سروسز ایجنسی، جاپان۔ اس ایپ نے اسے مختصر کر کے اپنے الفاظ میں لکھا ہے؛ یہ حکومت کا اپنا متن نہیں ہے۔", 
 prBookT:"سرکاری گائیڈ بک پڑھیں (انگریزی، انڈونیشی، ترکی وغیرہ)", prSoumuT:"وزارتِ داخلہ و مواصلات: غیر ملکی رہائشیوں کے لیے پتے کی اطلاعات", prMynaT:"مائی نمبر کارڈ کی درخواست (سرکاری سائٹ)", prFsaT:"فنانشل سروسز ایجنسی: جاپان میں رہتے ہوئے بینک اکاؤنٹ اور رقم بھیجنے کا استعمال" },
id:{ hPr:"Prosedur sehari-hari", prLead:"Ringkasan singkat prosedur di kantor kota, bank, dan telepon seluler, berdasarkan buku panduan pemerintah Jepang. Ketuk untuk membuka.", 
 prA:"Kantor kota (pemerintah daerah)", prA1H:"Mendaftarkan alamat (lapor pindah masuk)", prA1a:"Jika Anda memiliki kartu izin tinggal (zairyu card) (dan dalam beberapa keadaan lain), Anda wajib menyerahkan lapor pindah masuk (転入届) ke kantor kota tempat Anda tinggal dalam waktu 14 hari sejak alamat Anda ditetapkan.", prA1b:"Bawa: kartu izin tinggal (atau paspor, jika kartu Anda baru akan diterbitkan kemudian).", prA1c:"Jika tinggal bersama keluarga, diperlukan juga dokumen resmi yang membuktikan hubungan keluarga, seperti akta nikah atau akta kelahiran.", prA1d:"Saat Anda melapor, alamat pada kartu izin tinggal ikut terdaftar dan catatan penduduk (住民票) dibuat. Setelah itu, Anda diberi tahu My Number Anda (nomor 12 digit).", 
 prA2H:"Saat pindah rumah", prA2a:"Ke kota/daerah lain: sebelum pindah, serahkan lapor pindah keluar (転出届) ke kantor kota yang sekarang. Dalam waktu 14 hari setelah pindah, serahkan lapor pindah masuk (転入届) ke kantor kota yang baru.", prA2b:"Di dalam kota/daerah yang sama: serahkan lapor perubahan alamat (転居届) dalam waktu 14 hari setelah pindah.", prA2c:"Ke luar negeri: serahkan lapor pindah keluar (転出届) sebelum pindah.", prA3H:"Kartu My Number", prA3a:"Anda dapat mengajukannya saat menyerahkan lapor pindah masuk (tidak di semua kantor). Pengajuan pertama gratis.", prA3b:"Kartu ini dapat dipakai sebagai identitas resmi. Setelah didaftarkan, kartu ini juga dapat dipakai sebagai kartu asuransi kesehatan.", 
 prA4H:"Asuransi kesehatan dan pensiun", prA4a:"Orang berusia di bawah 75 tahun yang tidak ikut asuransi kesehatan di tempat kerja masuk Asuransi Kesehatan Nasional (kecuali orang dengan masa tinggal 3 bulan atau kurang, dan beberapa keadaan lain). Prosedurnya dilakukan di kantor kota tempat Anda tinggal.", prA4b:"Setiap orang yang tinggal di Jepang dan berusia 20 tahun atau lebih tetapi di bawah 60 tahun masuk sistem pensiun publik. Jika Anda bekerja di perusahaan, perusahaan yang mengurus prosedurnya. Wiraswasta, pelajar, dan lainnya mengurusnya di kantor kota tempat tinggal.", prA5:"Jika status izin tinggal Anda hilang — misalnya masa tinggal berakhir tanpa mengajukan perpanjangan — catatan penduduk Anda dihapus.", 
 prB:"Rekening bank", prB1H:"Membuka rekening", prB1a:"Anda dapat membuka rekening di kantor cabang bank. Sebagian bank juga menerima lewat pos, aplikasi ponsel, atau komputer. Kartu ATM biasanya dikirim ke rumah lewat pos kemudian.", prB1b:"Bawa: (1) dokumen identitas (misalnya kartu izin tinggal); (2) stempel pribadi (印鑑, inkan) — sebagian bank menerima tanda tangan; (3) kartu karyawan atau kartu pelajar (jika tidak punya, mintalah orang dari tempat kerja atau sekolah untuk ikut).", prB1c:"Jika khawatir dengan bahasa Jepang, mintalah orang di tempat kerja atau sekolah yang biasa membantu Anda untuk menerjemahkan.", prB2H:"Segera beri tahu bank jika ada perubahan", prB2a:"Segera beri tahu bank jika alamat, masa tinggal, status izin tinggal, atau tempat kerja Anda berubah, atau jika Anda mengajukan perpanjangan masa tinggal atau perubahan status izin tinggal.", prB2b:"Jika Anda tidak memberi tahu bank, atau tidak menjawab saat bank bertanya, rekening Anda bisa tidak dapat digunakan.", 
 prB3H:"Tutup rekening jika tidak dipakai lagi", prB3a:"Jika rekening tidak dipakai lagi, misalnya karena pulang ke negara asal, tutuplah di kantor cabang bank.", prB3b:"Menjual, memberikan, atau menerima rekening bank (kartu ATM, buku tabungan, ID login, kata sandi, dan sebagainya) adalah tindak pidana. Hukumannya penjara paling lama 1 tahun atau denda paling banyak 1 juta yen.", prB4H:"Jangan memakai bank ilegal", prB4a:"Usaha perbankan memerlukan izin dari negara. Anda tidak boleh membayar bank ilegal atau orang yang tidak diakui negara untuk mengirim uang ke luar negeri. Jika ragu, tanyakan kepada perusahaan Anda, misalnya.", 
 prC:"Telepon seluler", prC1H:"Saat membuat kontrak", prC1a:"Identitas Anda diperiksa saat membuat kontrak.", prC1b:"Contoh dokumen identitas: kartu izin tinggal, SIM, Kartu My Number. Sebagian perusahaan juga meminta paspor.", prC1c:"Jika Anda di bawah umur, diperlukan dokumen identitas Anda dan surat persetujuan orang tua/wali, keduanya.", prC1d:"Untuk membayar tagihan, diperlukan salah satu dari: kartu kredit, kartu ATM rekening bank di Jepang, atau buku tabungan rekening bank di Jepang.", prC1e:"Sebagian perusahaan memberi informasi dalam bahasa asing. Anda dapat memeriksa dokumen yang diperlukan lebih dahulu.", 
 prC2H:"Hati-hati", prC2a:"Ada calo jahat yang berkata “saya buatkan kontraknya untuk Anda”, lalu memakai dokumen identitas Anda tanpa izin untuk membuat kontrak dan menggunakannya untuk kejahatan.", prC2b:"Walaupun meminta orang lain membuatkan kontrak, periksalah isinya sendiri.", prC2c:"Memberikan telepon seluler yang Anda kontrak kepada orang lain tanpa persetujuan perusahaan telepon melanggar hukum dan dapat dihukum.", prC2d:"Jika telepon tidak dipakai lagi, misalnya karena pulang ke negara asal, hubungi perusahaan telepon untuk membatalkan kontrak atau mengurus prosedur lain yang diperlukan.", 
 prShow:"Tunjukkan kalimat bahasa Jepang ini di loket", prSayA:"Saya ingin menyerahkan lapor pindah masuk.", prSayB:"Saya ingin membuka rekening bank.", prSayC:"Saya ingin membuat kontrak telepon seluler.", 
 prNote:"Aturan rinci dan barang yang diperlukan bisa berbeda menurut kantor kota, bank, dan perusahaan telepon. Periksalah sebelum pergi.", prSrc:"Sumber: “Buku Panduan Kehidupan dan Pekerjaan”, edisi ke-8 (Februari 2026), Badan Layanan Imigrasi Jepang. Aplikasi ini meringkas dan menulis ulang; ini bukan teks asli pemerintah.", 
 prBookT:"Baca buku panduan resmi (Inggris, Indonesia, Turki, dan lainnya)", prSoumuT:"Kementerian Dalam Negeri dan Komunikasi: lapor alamat bagi penduduk asing", prMynaT:"Mengajukan Kartu My Number (situs resmi)", prFsaT:"Badan Layanan Keuangan: cara memakai rekening bank dan mengirim uang selama tinggal di Jepang" },
bn:{ hPr:"দৈনন্দিন জীবনের প্রক্রিয়া", prLead:"সিটি অফিস, ব্যাংক ও মোবাইল ফোনের প্রক্রিয়ার সংক্ষিপ্ত সারাংশ, জাপান সরকারের গাইডবুকের ভিত্তিতে। খুলতে চাপুন।", 
 prA:"সিটি অফিস (পৌর কার্যালয়)", prA1H:"ঠিকানা নিবন্ধন (আগমন বিজ্ঞপ্তি)", prA1a:"আপনার রেসিডেন্স কার্ড থাকলে (এবং আরও কিছু ক্ষেত্রে), ঠিকানা ঠিক হওয়ার দিন থেকে ১৪ দিনের মধ্যে আপনার বসবাসের এলাকার সিটি অফিসে «আগমন বিজ্ঞপ্তি» (転入届) জমা দিতে হবে।", prA1b:"সঙ্গে আনুন: রেসিডেন্স কার্ড (কার্ড পরে দেওয়া হলে পাসপোর্ট)।", prA1c:"পরিবারের সঙ্গে থাকলে পারিবারিক সম্পর্ক প্রমাণের সরকারি কাগজও লাগবে, যেমন বিবাহ সনদ বা জন্ম সনদ।", prA1d:"বিজ্ঞপ্তি জমা দিলে রেসিডেন্স কার্ডের ঠিকানাও একই সঙ্গে নিবন্ধিত হয় এবং বাসিন্দা রেকর্ড (住民票) তৈরি হয়। পরে আপনাকে মাই নাম্বার (১২ অঙ্কের নম্বর) জানানো হয়।", 
 prA2H:"বাসা বদলালে", prA2a:"অন্য পৌর এলাকায়: বদলানোর আগে বর্তমান সিটি অফিসে «প্রস্থান বিজ্ঞপ্তি» (転出届) দিন। বদলানোর পর ১৪ দিনের মধ্যে নতুন সিটি অফিসে «আগমন বিজ্ঞপ্তি» (転入届) দিন।", prA2b:"একই পৌর এলাকার ভেতরে: বদলানোর পর ১৪ দিনের মধ্যে «ঠিকানা পরিবর্তন বিজ্ঞপ্তি» (転居届) দিন।", prA2c:"বিদেশে: বদলানোর আগে «প্রস্থান বিজ্ঞপ্তি» (転出届) দিন।", prA3H:"মাই নাম্বার কার্ড", prA3a:"আগমন বিজ্ঞপ্তি দেওয়ার সময় এর আবেদন করা যায় (সব অফিসে নয়)। প্রথম আবেদন বিনামূল্যে।", prA3b:"এটি সরকারি পরিচয়পত্র হিসেবে ব্যবহার করা যায়। নিবন্ধন করলে স্বাস্থ্য বিমা কার্ড হিসেবেও ব্যবহার করা যায়।", 
 prA4H:"স্বাস্থ্য বিমা ও পেনশন", prA4a:"৭৫ বছরের কম বয়সী যাঁরা কর্মস্থলের স্বাস্থ্য বিমার আওতায় নেই, তাঁরা জাতীয় স্বাস্থ্য বিমায় যোগ দেন (যাঁদের অবস্থানের মেয়াদ ৩ মাস বা তার কম, এবং আরও কিছু ক্ষেত্র বাদে)। প্রক্রিয়াটি আপনার বসবাসের এলাকার সিটি অফিসে হয়।", prA4b:"জাপানে বসবাসকারী ২০ বছর বা তার বেশি এবং ৬০ বছরের কম বয়সী সবাই সরকারি পেনশন ব্যবস্থায় যোগ দেন। কোম্পানিতে কাজ করলে কোম্পানি প্রক্রিয়াটি করে। স্বনিযুক্ত ব্যক্তি, শিক্ষার্থী ও অন্যরা নিজের বসবাসের এলাকার সিটি অফিসে করেন।", prA5:"আপনার অবস্থানের মর্যাদা (স্ট্যাটাস) হারালে — যেমন মেয়াদ বাড়ানোর আবেদন না করে অবস্থানের মেয়াদ শেষ হলে — আপনার বাসিন্দা রেকর্ড বাতিল হয়।", 
 prB:"ব্যাংক অ্যাকাউন্ট", prB1H:"অ্যাকাউন্ট খোলা", prB1a:"ব্যাংকের শাখায় অ্যাকাউন্ট খোলা যায়। কিছু ব্যাংকে ডাক, স্মার্টফোন অ্যাপ বা কম্পিউটার দিয়েও করা যায়। ক্যাশ কার্ড সাধারণত পরে ডাকে বাসায় পাঠানো হয়।", prB1b:"সঙ্গে আনুন: (১) পরিচয়পত্র (যেমন রেসিডেন্স কার্ড); (২) ব্যক্তিগত সিল (印鑑) — কিছু ব্যাংক স্বাক্ষরও গ্রহণ করে; (৩) কর্মচারী পরিচয়পত্র বা শিক্ষার্থী পরিচয়পত্র (না থাকলে কর্মস্থল বা স্কুলের কাউকে সঙ্গে আনুন)।", prB1c:"জাপানি ভাষা নিয়ে দুশ্চিন্তা থাকলে, কর্মস্থল বা স্কুলে যিনি আপনাকে নিয়মিত সাহায্য করেন তাঁকে দোভাষীর কাজ করতে বলুন।", prB2H:"কিছু বদলালে সঙ্গে সঙ্গে ব্যাংককে জানান", prB2a:"আপনার ঠিকানা, অবস্থানের মেয়াদ, অবস্থানের মর্যাদা বা কর্মস্থল বদলালে, অথবা অবস্থানের মেয়াদ বাড়ানো বা মর্যাদা পরিবর্তনের আবেদন করলে, সঙ্গে সঙ্গে ব্যাংককে জানান।", prB2b:"ব্যাংককে না জানালে বা ব্যাংকের প্রশ্নের উত্তর না দিলে আপনি অ্যাকাউন্ট ব্যবহার করতে না-ও পারেন।", 
 prB3H:"ব্যবহার না করলে অ্যাকাউন্ট বন্ধ করুন", prB3a:"দেশে ফিরে যাওয়া ইত্যাদি কারণে অ্যাকাউন্ট আর ব্যবহার না করলে ব্যাংকের শাখায় তা বন্ধ করুন।", prB3b:"ব্যাংক অ্যাকাউন্ট (ক্যাশ কার্ড, পাসবই, লগইন আইডি, পাসওয়ার্ড ইত্যাদি) বিক্রি করা, কাউকে দেওয়া বা কারও কাছ থেকে নেওয়া অপরাধ। শাস্তি ১ বছর পর্যন্ত কারাদণ্ড অথবা ১০ লাখ ইয়েন পর্যন্ত জরিমানা।", prB4H:"অবৈধ ব্যাংক ব্যবহার করবেন না", prB4a:"ব্যাংকিং ব্যবসার জন্য সরকারের লাইসেন্স লাগে। অবৈধ ব্যাংক বা সরকার-অনুমোদিত নয় এমন ব্যক্তিকে টাকা দিয়ে বিদেশে টাকা পাঠাতে বলা যাবে না। নিশ্চিত না হলে আপনার কোম্পানি ইত্যাদির সঙ্গে পরামর্শ করুন।", 
 prC:"মোবাইল ফোন", prC1H:"চুক্তি করার সময়", prC1a:"চুক্তির সময় আপনার পরিচয় যাচাই করা হয়।", prC1b:"পরিচয়পত্রের উদাহরণ: রেসিডেন্স কার্ড, ড্রাইভিং লাইসেন্স, মাই নাম্বার কার্ড। কিছু কোম্পানি পাসপোর্টও চায়।", prC1c:"আপনি অপ্রাপ্তবয়স্ক হলে আপনার পরিচয়পত্র এবং অভিভাবকের সম্মতিপত্র, দুটোই লাগবে।", prC1d:"বিল পরিশোধের জন্য এগুলোর একটি লাগবে: ক্রেডিট কার্ড, জাপানের ব্যাংক অ্যাকাউন্টের ক্যাশ কার্ড, অথবা জাপানের ব্যাংক অ্যাকাউন্টের পাসবই।", prC1e:"কিছু কোম্পানি বিদেশি ভাষায় তথ্য দেয়। প্রয়োজনীয় কাগজপত্র আগে থেকে জেনে নেওয়া যায়।", 
 prC2H:"সাবধান থাকুন", prC2a:"কিছু অসৎ দালাল «আপনার হয়ে চুক্তি করে দেব» বলে কাছে আসে, তারপর অনুমতি ছাড়া আপনার পরিচয়পত্র ব্যবহার করে চুক্তি করে এবং তা অপরাধে ব্যবহার করে।", prC2b:"অন্য কাউকে দিয়ে চুক্তি করালেও বিষয়বস্তু নিজে দেখে নিন।", prC2c:"চুক্তি করা মোবাইল ফোন, ফোন কোম্পানির সম্মতি ছাড়া অন্য কাউকে দিয়ে দেওয়া আইনবিরোধী এবং এর জন্য শাস্তি হয়।", prC2d:"দেশে ফিরে যাওয়া ইত্যাদি কারণে ফোন আর ব্যবহার না করলে ফোন কোম্পানির সঙ্গে যোগাযোগ করে চুক্তি বাতিল ইত্যাদি প্রক্রিয়া করুন।", 
 prShow:"কাউন্টারে এই জাপানি বাক্যটি দেখান", prSayA:"আমি আগমন বিজ্ঞপ্তি জমা দিতে চাই।", prSayB:"আমি ব্যাংক অ্যাকাউন্ট খুলতে চাই।", prSayC:"আমি মোবাইল ফোনের চুক্তি করতে চাই।", 
 prNote:"বিস্তারিত নিয়ম ও প্রয়োজনীয় জিনিস সিটি অফিস, ব্যাংক ও ফোন কোম্পানি ভেদে আলাদা হতে পারে। যাওয়ার আগে জেনে নিন।", prSrc:"উৎস: «জীবনযাপন ও কাজের গাইডবুক», সংস্করণ ৮ (ফেব্রুয়ারি ২০২৬), জাপানের ইমিগ্রেশন সার্ভিসেস এজেন্সি। এই অ্যাপ তা সংক্ষিপ্ত করে নিজের ভাষায় লিখেছে; এটি সরকারের নিজস্ব লেখা নয়।", 
 prBookT:"সরকারি গাইডবুক পড়ুন (ইংরেজি, ইন্দোনেশীয়, তুর্কি ইত্যাদি)", prSoumuT:"অভ্যন্তরীণ বিষয় ও যোগাযোগ মন্ত্রণালয়: বিদেশি বাসিন্দাদের ঠিকানার বিজ্ঞপ্তি", prMynaT:"মাই নাম্বার কার্ডের আবেদন (সরকারি সাইট)", prFsaT:"ফিনান্সিয়াল সার্ভিসেস এজেন্সি: জাপানে থাকাকালে ব্যাংক অ্যাকাউন্ট ব্যবহার ও টাকা পাঠানো" },
ms:{ hPr:"Urusan harian", prLead:"Ringkasan pendek urusan di pejabat bandar, bank dan telefon bimbit, berdasarkan buku panduan kerajaan Jepun. Ketik untuk buka.", 
 prA:"Pejabat bandar (pihak berkuasa tempatan)", prA1H:"Mendaftar alamat (notis pindah masuk)", prA1a:"Jika anda mempunyai kad kediaman (zairyu card) (dan dalam beberapa keadaan lain), anda mesti menyerahkan notis pindah masuk (転入届) di pejabat bandar tempat anda tinggal dalam masa 14 hari selepas alamat anda ditetapkan.", prA1b:"Bawa: kad kediaman (atau pasport, jika kad anda akan dikeluarkan kemudian).", prA1c:"Jika tinggal bersama keluarga, dokumen rasmi yang membuktikan hubungan keluarga juga diperlukan, seperti sijil nikah atau sijil kelahiran.", prA1d:"Apabila anda menyerahkannya, alamat pada kad kediaman didaftarkan serentak dan rekod pemastautin (住民票) dibuat. Kemudian, anda dimaklumkan My Number anda (nombor 12 digit).", 
 prA2H:"Apabila berpindah", prA2a:"Ke bandar/daerah lain: sebelum berpindah, serahkan notis pindah keluar (転出届) di pejabat bandar sekarang. Dalam masa 14 hari selepas berpindah, serahkan notis pindah masuk (転入届) di pejabat bandar baharu.", prA2b:"Dalam bandar/daerah yang sama: serahkan notis tukar alamat (転居届) dalam masa 14 hari selepas berpindah.", prA2c:"Ke luar negara: serahkan notis pindah keluar (転出届) sebelum berpindah.", prA3H:"Kad My Number", prA3a:"Anda boleh memohonnya semasa menyerahkan notis pindah masuk (bukan di semua pejabat). Permohonan pertama adalah percuma.", prA3b:"Kad ini boleh digunakan sebagai pengenalan rasmi. Selepas didaftarkan, ia juga boleh digunakan sebagai kad insurans kesihatan.", 
 prA4H:"Insurans kesihatan dan pencen", prA4a:"Orang berumur bawah 75 tahun yang tidak dilindungi insurans kesihatan di tempat kerja menyertai Insurans Kesihatan Kebangsaan (kecuali orang yang tempoh tinggalnya 3 bulan atau kurang, dan beberapa keadaan lain). Urusannya dibuat di pejabat bandar tempat anda tinggal.", prA4b:"Setiap orang yang tinggal di Jepun dan berumur 20 tahun ke atas tetapi bawah 60 tahun menyertai sistem pencen awam. Jika anda bekerja di syarikat, syarikat yang menguruskannya. Orang yang bekerja sendiri, pelajar dan lain-lain menguruskannya di pejabat bandar tempat tinggal.", prA5:"Jika anda hilang status kediaman — contohnya tempoh tinggal tamat tanpa memohon lanjutan — rekod pemastautin anda dibatalkan.", 
 prB:"Akaun bank", prB1H:"Membuka akaun", prB1a:"Anda boleh membuka akaun di cawangan bank. Sesetengah bank juga menerima permohonan melalui pos, aplikasi telefon pintar atau komputer. Kad ATM biasanya dihantar ke rumah melalui pos kemudian.", prB1b:"Bawa: (1) dokumen pengenalan (contohnya kad kediaman); (2) cap peribadi (印鑑, inkan) — sesetengah bank menerima tandatangan; (3) kad pekerja atau kad pelajar (jika tiada, minta seseorang dari tempat kerja atau sekolah datang bersama).", prB1c:"Jika bimbang tentang bahasa Jepun, minta orang di tempat kerja atau sekolah yang selalu membantu anda untuk menterjemah.", prB2H:"Maklumkan bank segera jika ada perubahan", prB2a:"Maklumkan bank segera jika alamat, tempoh tinggal, status kediaman atau tempat kerja anda berubah, atau jika anda memohon lanjutan tempoh tinggal atau pertukaran status kediaman.", prB2b:"Jika anda tidak memaklumkan bank, atau tidak menjawab apabila bank bertanya, akaun anda mungkin tidak boleh digunakan.", 
 prB3H:"Tutup akaun jika tidak digunakan lagi", prB3a:"Jika akaun tidak digunakan lagi, contohnya kerana pulang ke negara asal, tutuplah di cawangan bank.", prB3b:"Menjual, memberi atau menerima akaun bank (kad ATM, buku bank, ID log masuk, kata laluan dan sebagainya) ialah jenayah. Hukumannya penjara sehingga 1 tahun atau denda sehingga 1 juta yen.", prB4H:"Jangan guna bank yang tidak sah", prB4a:"Perniagaan perbankan memerlukan lesen negara. Anda tidak boleh membayar bank yang tidak sah atau orang yang tidak diiktiraf oleh negara untuk menghantar wang ke luar negara. Jika tidak pasti, tanyalah syarikat anda, contohnya.", 
 prC:"Telefon bimbit", prC1H:"Semasa membuat kontrak", prC1a:"Identiti anda disemak semasa membuat kontrak.", prC1b:"Contoh dokumen pengenalan: kad kediaman, lesen memandu, Kad My Number. Sesetengah syarikat juga meminta pasport.", prC1c:"Jika anda bawah umur, dokumen pengenalan anda dan surat persetujuan ibu bapa/penjaga, kedua-duanya diperlukan.", prC1d:"Untuk membayar bil, salah satu daripada ini diperlukan: kad kredit, kad ATM akaun bank di Jepun, atau buku bank akaun bank di Jepun.", prC1e:"Sesetengah syarikat memberi maklumat dalam bahasa asing. Anda boleh menyemak dokumen yang diperlukan terlebih dahulu.", 
 prC2H:"Berhati-hati", prC2a:"Ada broker jahat yang berkata “saya buatkan kontrak untuk anda”, kemudian menggunakan dokumen pengenalan anda tanpa izin untuk membuat kontrak dan menggunakannya untuk jenayah.", prC2b:"Walaupun meminta orang lain membuat kontrak, semaklah kandungannya sendiri.", prC2c:"Memberi telefon bimbit yang anda kontrak kepada orang lain tanpa persetujuan syarikat telefon melanggar undang-undang dan boleh dihukum.", prC2d:"Jika telefon tidak digunakan lagi, contohnya kerana pulang ke negara asal, hubungi syarikat telefon untuk membatalkan kontrak atau membuat urusan lain yang perlu.", 
 prShow:"Tunjukkan ayat bahasa Jepun ini di kaunter", prSayA:"Saya ingin menyerahkan notis pindah masuk.", prSayB:"Saya ingin membuka akaun bank.", prSayC:"Saya ingin membuat kontrak telefon bimbit.", 
 prNote:"Peraturan terperinci dan barang yang diperlukan mungkin berbeza mengikut pejabat bandar, bank dan syarikat telefon. Sila semak sebelum pergi.", prSrc:"Sumber: “Buku Panduan Kehidupan dan Pekerjaan”, edisi ke-8 (Februari 2026), Agensi Perkhidmatan Imigresen Jepun. Aplikasi ini meringkaskan dan menulis semula; ini bukan teks asal kerajaan.", 
 prBookT:"Baca buku panduan rasmi (Inggeris, Indonesia, Turki dan lain-lain)", prSoumuT:"Kementerian Hal Ehwal Dalam Negeri dan Komunikasi: notis alamat untuk penduduk asing", prMynaT:"Memohon Kad My Number (laman rasmi)", prFsaT:"Agensi Perkhidmatan Kewangan: cara menggunakan akaun bank dan menghantar wang semasa tinggal di Jepun" },
tr:{ hPr:"Günlük işlemler", prLead:"Belediye, banka ve cep telefonu işlemlerinin, Japon hükümetinin rehber kitabına dayanan kısa özeti. Açmak için dokunun.", 
 prA:"Belediye", prA1H:"Adres kaydı (giriş bildirimi)", prA1a:"Oturum kartınız varsa (ve bazı başka durumlarda), adresinizin belli olduğu günden itibaren 14 gün içinde, yaşadığınız yerin belediyesine giriş bildirimi (転入届) vermeniz gerekir.", prA1b:"Yanınızda getirin: oturum kartı (kartınız sonradan verilecekse pasaport).", prA1c:"Ailenizle birlikte yaşıyorsanız, evlilik belgesi veya doğum belgesi gibi aile bağını gösteren resmî belgeler de gerekir.", prA1d:"Bildirimi verdiğinizde oturum kartınızdaki adres de aynı anda kaydedilir ve ikamet kaydı (住民票) oluşturulur. Daha sonra My Number'ınız (12 haneli numara) size bildirilir.", 
 prA2H:"Taşınırken", prA2a:"Başka bir belediyeye: taşınmadan önce şimdiki belediyenize ayrılış bildirimi (転出届) verin. Taşındıktan sonra 14 gün içinde yeni belediyenize giriş bildirimi (転入届) verin.", prA2b:"Aynı belediye içinde: taşındıktan sonra 14 gün içinde adres değişikliği bildirimi (転居届) verin.", prA2c:"Yurt dışına: taşınmadan önce ayrılış bildirimi (転出届) verin.", prA3H:"My Number Kartı", prA3a:"Giriş bildirimini verirken başvurabilirsiniz (her belediyede değil). İlk başvuru ücretsizdir.", prA3b:"Resmî kimlik belgesi olarak kullanılabilir. Kayıt yaptırdıktan sonra sağlık sigortası kartı olarak da kullanılabilir.", 
 prA4H:"Sağlık sigortası ve emeklilik", prA4a:"İş yerindeki sağlık sigortasına dahil olmayan 75 yaşından küçük kişiler Ulusal Sağlık Sigortası'na girer (kalış süresi 3 ay veya daha kısa olanlar ve bazı başka durumlar hariç). İşlem, yaşadığınız yerin belediyesinde yapılır.", prA4b:"Japonya'da yaşayan, 20 yaşında veya daha büyük ve 60 yaşından küçük herkes kamu emeklilik sistemine girer. Bir şirkette çalışıyorsanız işlemi şirket yapar. Serbest çalışanlar, öğrenciler ve diğerleri işlemi yaşadıkları yerin belediyesinde yapar.", prA5:"Oturum statünüzü kaybederseniz — örneğin uzatma başvurusu yapmadan kalış süreniz biterse — ikamet kaydınız silinir.", 
 prB:"Banka hesabı", prB1H:"Hesap açma", prB1a:"Banka şubesinde hesap açabilirsiniz. Bazı bankalar posta, akıllı telefon uygulaması veya bilgisayar üzerinden de başvuru kabul eder. Banka kartı genellikle daha sonra posta ile evinize gönderilir.", prB1b:"Yanınızda getirin: (1) kimlik belgesi (örneğin oturum kartı); (2) kişisel mühür (印鑑, inkan) — bazı bankalar imzayı kabul eder; (3) çalışan kimlik kartı veya öğrenci kimlik kartı (yoksa iş yerinizden veya okulunuzdan birinin sizinle gelmesini isteyin).", prB1c:"Japonca konusunda endişeniz varsa, iş yerinizde veya okulunuzda size sürekli destek olan birinden tercümanlık yapmasını isteyin.", prB2H:"Bir değişiklik olursa hemen bankaya bildirin", prB2a:"Adresiniz, kalış süreniz, oturum statünüz veya iş yeriniz değişirse ya da kalış süresini uzatma veya oturum statüsünü değiştirme başvurusu yaparsanız hemen bankaya bildirin.", prB2b:"Bankaya bildirmezseniz veya bankanın sorularına yanıt vermezseniz hesabınızı kullanamayabilirsiniz.", 
 prB3H:"Kullanmayacaksanız hesabı kapatın", prB3a:"Örneğin ülkenize döndüğünüz için hesabı artık kullanmayacaksanız, banka şubesinde kapatın.", prB3b:"Banka hesabını (banka kartı, hesap cüzdanı, giriş kimliği, şifre vb.) satmak, başkasına vermek veya başkasından almak suçtur. Cezası 1 yıla kadar hapis veya 1 milyon yene kadar para cezasıdır.", prB4H:"Yasa dışı bankaları kullanmayın", prB4a:"Bankacılık yapmak için devlet lisansı gerekir. Yasa dışı bir bankaya veya devletçe tanınmayan bir kişiye para ödeyerek yurt dışına para göndertemezsiniz. Emin değilseniz, örneğin şirketinize danışın.", 
 prC:"Cep telefonu", prC1H:"Sözleşme yaparken", prC1a:"Sözleşme yaparken kimliğiniz doğrulanır.", prC1b:"Kimlik belgesi örnekleri: oturum kartı, ehliyet, My Number Kartı. Bazı şirketler pasaport da ister.", prC1c:"Reşit değilseniz hem kimlik belgeniz hem de velinizin onay yazısı gerekir.", prC1d:"Faturayı ödemek için şunlardan biri gerekir: kredi kartı, Japonya'daki bir banka hesabının banka kartı veya Japonya'daki bir banka hesabının hesap cüzdanı.", prC1e:"Bazı şirketler yabancı dillerde bilgi verir. Gerekli belgeleri önceden öğrenebilirsiniz.", 
 prC2H:"Dikkat edin", prC2a:"“Sizin yerinize sözleşme yaparım” diyerek yaklaşan, sonra kimlik belgelerinizi izinsiz kullanarak sözleşme yapan ve bunu suçta kullanan kötü niyetli aracılar vardır.", prC2b:"Sözleşmeyi başkasına yaptırsanız bile içeriğini kendiniz kontrol edin.", prC2c:"Sözleşmeli cep telefonunuzu telefon şirketinin onayı olmadan başkasına devretmek yasaya aykırıdır ve cezalandırılır.", prC2d:"Örneğin ülkenize döndüğünüz için telefonu artık kullanmayacaksanız, telefon şirketiyle iletişime geçip sözleşmeyi iptal edin veya gereken işlemi yapın.", 
 prShow:"Bu Japonca cümleyi gişede gösterin", prSayA:"Giriş bildirimi vermek istiyorum.", prSayB:"Banka hesabı açmak istiyorum.", prSayC:"Cep telefonu sözleşmesi yapmak istiyorum.", 
 prNote:"Ayrıntılı kurallar ve gerekenler belediyeye, bankaya ve telefon şirketine göre değişebilir. Gitmeden önce kontrol edin.", prSrc:"Kaynak: “Yaşam ve Çalışma Rehberi”, 8. baskı (Şubat 2026), Japonya Göç Hizmetleri Ajansı. Bu uygulama metni kısaltıp yeniden yazmıştır; devletin kendi metni değildir.", 
 prBookT:"Resmî rehber kitabı okuyun (İngilizce, Endonezce, Türkçe ve diğerleri)", prSoumuT:"İçişleri ve İletişim Bakanlığı: yabancı sakinler için adres bildirimleri", prMynaT:"My Number Kartı başvurusu (resmî site)", prFsaT:"Finansal Hizmetler Ajansı: Japonya'da yaşarken banka hesabı kullanma ve para gönderme" },
fa:{ hPr:"کارهای اداری زندگی روزمره", prLead:"خلاصهٔ کوتاه کارهای شهرداری، بانک و تلفن همراه، بر پایهٔ کتاب راهنمای دولت ژاپن. برای باز کردن لمس کنید.", 
 prA:"شهرداری (دفتر شهر)", prA1H:"ثبت نشانی (اعلام ورود)", prA1a:"اگر کارت اقامت دارید (و در چند حالت دیگر)، باید ظرف ۱۴ روز از روزی که نشانی‌تان مشخص شد، در شهرداری محل زندگی خود «اعلام ورود» (転入届) را تحویل دهید.", prA1b:"همراه بیاورید: کارت اقامت (اگر کارت بعداً صادر می‌شود، گذرنامه).", prA1c:"اگر با خانواده زندگی می‌کنید، مدارک رسمی اثبات نسبت خانوادگی هم لازم است، مانند سند ازدواج یا گواهی تولد.", prA1d:"با تحویل این اعلام، نشانی روی کارت اقامت هم هم‌زمان ثبت می‌شود و «پروندهٔ سکونت» (住民票) ساخته می‌شود. سپس «مای‌نامبر» شما (شماره‌ای ۱۲ رقمی) به شما اعلام می‌شود.", 
 prA2H:"هنگام جابه‌جایی", prA2a:"به شهر/منطقهٔ دیگر: پیش از جابه‌جایی، در شهرداری فعلی «اعلام خروج» (転出届) بدهید. ظرف ۱۴ روز پس از جابه‌جایی، در شهرداری جدید «اعلام ورود» (転入届) بدهید.", prA2b:"در همان شهر/منطقه: ظرف ۱۴ روز پس از جابه‌جایی «اعلام تغییر نشانی» (転居届) بدهید.", prA2c:"به خارج از ژاپن: پیش از جابه‌جایی «اعلام خروج» (転出届) بدهید.", prA3H:"کارت مای‌نامبر", prA3a:"هنگام تحویل اعلام ورود می‌توانید برای آن درخواست بدهید (نه در همهٔ دفترها). نخستین درخواست رایگان است.", prA3b:"می‌توان از آن به‌عنوان مدرک رسمی شناسایی استفاده کرد. پس از ثبت، به‌عنوان کارت بیمهٔ درمانی هم قابل استفاده است.", 
 prA4H:"بیمهٔ درمانی و بازنشستگی", prA4a:"افراد زیر ۷۵ سال که زیر پوشش بیمهٔ درمانی محل کار نیستند، عضو «بیمهٔ درمانی ملی» می‌شوند (به‌جز کسانی که مدت اقامتشان ۳ ماه یا کمتر است و چند حالت دیگر). این کار در شهرداری محل زندگی شما انجام می‌شود.", prA4b:"هر کسی که در ژاپن زندگی می‌کند و ۲۰ سال یا بیشتر و کمتر از ۶۰ سال دارد، عضو نظام بازنشستگی همگانی می‌شود. اگر در شرکت کار می‌کنید، شرکت این کار را انجام می‌دهد. افراد خویش‌فرما، دانشجویان و دیگران آن را در شهرداری محل زندگی خود انجام می‌دهند.", prA5:"اگر وضعیت اقامت خود را از دست بدهید — مثلاً مدت اقامت بدون درخواست تمدید تمام شود — پروندهٔ سکونت شما حذف می‌شود.", 
 prB:"حساب بانکی", prB1H:"باز کردن حساب", prB1a:"می‌توانید در شعبهٔ بانک حساب باز کنید. در برخی بانک‌ها از راه پست، اپلیکیشن گوشی یا رایانه هم ممکن است. کارت بانکی معمولاً بعداً با پست به خانهٔ شما فرستاده می‌شود.", prB1b:"همراه بیاورید: (۱) مدرک شناسایی (مثلاً کارت اقامت)؛ (۲) مُهر شخصی (印鑑) — برخی بانک‌ها امضا را هم می‌پذیرند؛ (۳) کارت کارمندی یا کارت دانشجویی (اگر ندارید، از کسی در محل کار یا مدرسه بخواهید همراهتان بیاید).", prB1c:"اگر نگران زبان ژاپنی هستید، از کسی در محل کار یا مدرسه که همیشه به شما کمک می‌کند بخواهید برایتان ترجمه کند.", prB2H:"هر تغییری را فوراً به بانک خبر دهید", prB2a:"اگر نشانی، مدت اقامت، وضعیت اقامت یا محل کارتان تغییر کرد، یا برای تمدید مدت اقامت یا تغییر وضعیت اقامت درخواست دادید، فوراً به بانک خبر دهید.", prB2b:"اگر به بانک خبر ندهید یا به پرسش بانک پاسخ ندهید، ممکن است نتوانید از حساب خود استفاده کنید.", 
 prB3H:"اگر دیگر استفاده نمی‌کنید، حساب را ببندید", prB3a:"اگر دیگر از حساب استفاده نمی‌کنید، مثلاً به‌خاطر بازگشت به کشورتان، آن را در شعبهٔ بانک ببندید.", prB3b:"فروختن، واگذار کردن یا گرفتن حساب بانکی (کارت بانکی، دفترچهٔ حساب، شناسهٔ ورود، رمز عبور و مانند آن) جرم است. مجازات آن تا ۱ سال زندان یا تا ۱ میلیون ین جریمه است.", prB4H:"از بانک‌های غیرقانونی استفاده نکنید", prB4a:"کار بانکداری به مجوز دولت نیاز دارد. نباید به بانک غیرقانونی یا کسی که دولت او را به رسمیت نمی‌شناسد پول بدهید تا به خارج پول بفرستد. اگر مطمئن نیستید، مثلاً با شرکت خود مشورت کنید.", 
 prC:"تلفن همراه", prC1H:"هنگام بستن قرارداد", prC1a:"هنگام بستن قرارداد، هویت شما بررسی می‌شود.", prC1b:"نمونهٔ مدارک شناسایی: کارت اقامت، گواهینامهٔ رانندگی، کارت مای‌نامبر. برخی شرکت‌ها گذرنامه هم می‌خواهند.", prC1c:"اگر زیر سن قانونی هستید، هم مدرک شناسایی شما و هم رضایت‌نامهٔ ولی لازم است.", prC1d:"برای پرداخت صورت‌حساب یکی از این‌ها لازم است: کارت اعتباری، کارت بانکیِ حساب بانکی در ژاپن، یا دفترچهٔ حساب بانکی در ژاپن.", prC1e:"برخی شرکت‌ها به زبان‌های خارجی راهنمایی می‌کنند. می‌توانید مدارک لازم را از پیش بپرسید.", 
 prC2H:"مراقب باشید", prC2a:"دلال‌های بدی هستند که می‌گویند «به‌جای شما قرارداد می‌بندم»، سپس بدون اجازه از مدارک شناسایی شما برای بستن قرارداد استفاده می‌کنند و آن را در جرم به کار می‌برند.", prC2b:"حتی اگر بستن قرارداد را به دیگری می‌سپارید، خودتان هم محتوای آن را بررسی کنید.", prC2c:"واگذار کردن تلفن همراهِ قراردادی به دیگری بدون موافقت شرکت تلفن، خلاف قانون است و مجازات دارد.", prC2d:"اگر دیگر از تلفن استفاده نمی‌کنید، مثلاً به‌خاطر بازگشت به کشورتان، با شرکت تلفن تماس بگیرید و کارهایی مانند لغو قرارداد را انجام دهید.", 
 prShow:"این جملهٔ ژاپنی را در باجه نشان دهید", prSayA:"می‌خواهم اعلام ورود تحویل بدهم.", prSayB:"می‌خواهم حساب بانکی باز کنم.", prSayC:"می‌خواهم قرارداد تلفن همراه ببندم.", 
 prNote:"قواعد دقیق و چیزهای لازم ممکن است در شهرداری‌ها، بانک‌ها و شرکت‌های تلفن متفاوت باشد. پیش از رفتن بپرسید.", prSrc:"منبع: «کتاب راهنمای زندگی و کار»، ویرایش ۸ (فوریهٔ ۲۰۲۶)، ادارهٔ خدمات مهاجرت ژاپن. این برنامه آن را خلاصه و بازنویسی کرده است؛ متنِ خودِ دولت نیست.", 
 prBookT:"کتاب راهنمای رسمی را بخوانید (انگلیسی، اندونزیایی، ترکی و …)", prSoumuT:"وزارت امور داخلی و ارتباطات: اعلام نشانی برای ساکنان خارجی", prMynaT:"درخواست کارت مای‌نامبر (سایت رسمی)", prFsaT:"آژانس خدمات مالی: استفاده از حساب بانکی و فرستادن پول هنگام زندگی در ژاپن" },
uz:{ hPr:"Kundalik hayot tartiblari", prLead:"Shahar idorasi, bank va mobil telefon bo'yicha tartiblarning Yaponiya hukumati qo'llanmasiga asoslangan qisqa xulosasi. Ochish uchun bosing.", 
 prA:"Shahar idorasi (munitsipalitet)", prA1H:"Manzilni ro'yxatdan o'tkazish (ko'chib kelish xabarnomasi)", prA1a:"Yashash kartangiz bo'lsa (va ayrim boshqa hollarda), manzilingiz aniq bo'lgan kundan boshlab 14 kun ichida yashaydigan joyingizdagi shahar idorasiga ko'chib kelish xabarnomasini (転入届) topshirishingiz kerak.", prA1b:"O'zingiz bilan olib keling: yashash kartasi (karta keyinroq beriladigan bo'lsa, pasport).", prA1c:"Oilangiz bilan yashasangiz, oilaviy aloqani tasdiqlovchi rasmiy hujjatlar ham kerak, masalan, nikoh guvohnomasi yoki tug'ilganlik guvohnomasi.", prA1d:"Xabarnomani topshirganingizda yashash kartasidagi manzil ham bir vaqtda ro'yxatga olinadi va yashovchi yozuvi (住民票) tuziladi. Keyin sizga My Number (12 xonali raqam) ma'lum qilinadi.", 
 prA2H:"Ko'chganda", prA2a:"Boshqa shahar/tumanga: ko'chishdan oldin hozirgi shahar idorasiga ko'chib ketish xabarnomasini (転出届) topshiring. Ko'chgandan keyin 14 kun ichida yangi shahar idorasiga ko'chib kelish xabarnomasini (転入届) topshiring.", prA2b:"Shu shahar/tuman ichida: ko'chgandan keyin 14 kun ichida manzil o'zgarishi xabarnomasini (転居届) topshiring.", prA2c:"Chet elga: ko'chishdan oldin ko'chib ketish xabarnomasini (転出届) topshiring.", prA3H:"My Number kartasi", prA3a:"Ko'chib kelish xabarnomasini topshirayotganda unga ariza berishingiz mumkin (hamma idorada emas). Birinchi ariza bepul.", prA3b:"Undan rasmiy shaxsni tasdiqlovchi hujjat sifatida foydalanish mumkin. Ro'yxatdan o'tkazilgach, tibbiy sug'urta kartasi sifatida ham ishlatiladi.", 
 prA4H:"Tibbiy sug'urta va pensiya", prA4a:"Ish joyidagi tibbiy sug'urtaga kirmagan 75 yoshdan kichik kishilar Milliy tibbiy sug'urtaga a'zo bo'ladi (yashash muddati 3 oy yoki undan kam bo'lganlar va ayrim boshqa hollar bundan mustasno). Tartib yashaydigan joyingizdagi shahar idorasida bajariladi.", prA4b:"Yaponiyada yashaydigan, 20 yosh yoki undan katta va 60 yoshdan kichik har bir kishi davlat pensiya tizimiga a'zo bo'ladi. Kompaniyada ishlasangiz, tartibni kompaniya bajaradi. Yakka tadbirkorlar, talabalar va boshqalar uni yashaydigan joyidagi shahar idorasida bajaradi.", prA5:"Yashash maqomingizni yo'qotsangiz — masalan, uzaytirish uchun ariza bermasdan yashash muddati tugasa — yashovchi yozuvingiz bekor qilinadi.", 
 prB:"Bank hisobi", prB1H:"Hisob ochish", prB1a:"Bank filialida hisob ochishingiz mumkin. Ayrim banklarda pochta, smartfon ilovasi yoki kompyuter orqali ham mumkin. Bank kartasi odatda keyinroq pochta orqali uyingizga yuboriladi.", prB1b:"O'zingiz bilan olib keling: (1) shaxsni tasdiqlovchi hujjat (masalan, yashash kartasi); (2) shaxsiy muhr (印鑑, inkan) — ayrim banklar imzoni ham qabul qiladi; (3) xodim guvohnomasi yoki talaba guvohnomasi (bo'lmasa, ish joyingiz yoki maktabingizdan kimdir siz bilan kelsin).", prB1c:"Yapon tilidan xavotir olsangiz, ish joyingiz yoki maktabingizda sizga doimiy yordam beradigan kishidan tarjimonlik qilishni so'rang.", prB2H:"O'zgarish bo'lsa, darhol bankka xabar bering", prB2a:"Manzilingiz, yashash muddatingiz, yashash maqomingiz yoki ish joyingiz o'zgarsa, yoxud yashash muddatini uzaytirish yoki yashash maqomini o'zgartirish uchun ariza bersangiz, darhol bankka xabar bering.", prB2b:"Bankka xabar bermasangiz yoki bank so'roviga javob bermasangiz, hisobingizdan foydalana olmay qolishingiz mumkin.", 
 prB3H:"Ishlatmasangiz, hisobni yoping", prB3a:"Masalan, vataningizga qaytganingiz sababli hisobdan boshqa foydalanmasangiz, uni bank filialida yoping.", prB3b:"Bank hisobini (bank kartasi, hisob daftarchasi, login ID, parol va boshqalar) sotish, birovga berish yoki birovdan olish jinoyatdir. Jazosi 1 yilgacha qamoq yoki 1 million iyengacha jarima.", prB4H:"Noqonuniy banklardan foydalanmang", prB4a:"Bank faoliyati uchun davlat litsenziyasi kerak. Noqonuniy bankka yoki davlat tan olmagan shaxsga pul to'lab, chet elga pul yuborishni so'rash mumkin emas. Ishonchingiz komil bo'lmasa, masalan, kompaniyangiz bilan maslahatlashing.", 
 prC:"Mobil telefon", prC1H:"Shartnoma tuzishda", prC1a:"Shartnoma tuzishda shaxsingiz tekshiriladi.", prC1b:"Shaxsni tasdiqlovchi hujjatlarga misollar: yashash kartasi, haydovchilik guvohnomasi, My Number kartasi. Ayrim kompaniyalar pasport ham so'raydi.", prC1c:"Voyaga yetmagan bo'lsangiz, shaxsni tasdiqlovchi hujjatingiz ham, ota-onangiz yoki vasiyingizning rozilik xati ham kerak.", prC1d:"To'lov uchun quyidagilardan biri kerak: kredit karta, Yaponiyadagi bank hisobining bank kartasi yoki Yaponiyadagi bank hisobining daftarchasi.", prC1e:"Ayrim kompaniyalar chet tillarida ma'lumot beradi. Kerakli hujjatlarni oldindan bilib olishingiz mumkin.", 
 prC2H:"Ehtiyot bo'ling", prC2a:"“Sizning o'rningizga shartnoma tuzib beraman” deb yaqinlashib, keyin hujjatlaringizdan ruxsatsiz foydalanib shartnoma tuzadigan va uni jinoyatda ishlatadigan yomon vositachilar bor.", prC2b:"Shartnomani boshqa kishiga tuzdirsangiz ham, mazmunini o'zingiz tekshiring.", prC2c:"Shartnoma qilingan mobil telefonni telefon kompaniyasining roziligisiz boshqa kishiga berish qonunga zid va jazolanadi.", prC2d:"Masalan, vataningizga qaytganingiz sababli telefondan boshqa foydalanmasangiz, telefon kompaniyasiga murojaat qilib, shartnomani bekor qilish kabi tartiblarni bajaring.", 
 prShow:"Bu yaponcha gapni xodimga ko'rsating", prSayA:"Men ko'chib kelish xabarnomasini topshirmoqchiman.", prSayB:"Men bank hisobi ochmoqchiman.", prSayC:"Men mobil telefon shartnomasini tuzmoqchiman.", 
 prNote:"Batafsil qoidalar va kerakli narsalar shahar idorasi, bank va telefon kompaniyasiga qarab farq qilishi mumkin. Borishdan oldin aniqlab oling.", prSrc:"Manba: “Yashash va ishlash bo'yicha qo'llanma”, 8-nashr (2026-yil fevral), Yaponiya Immigratsiya xizmatlari agentligi. Bu ilova uni qisqartirib, o'z so'zlari bilan yozgan; bu hukumatning o'z matni emas.", 
 prBookT:"Rasmiy qo'llanmani o'qing (ingliz, indonez, turk va boshqa tillarda)", prSoumuT:"Ichki ishlar va aloqa vazirligi: chet ellik yashovchilar uchun manzil xabarnomalari", prMynaT:"My Number kartasiga ariza berish (rasmiy sayt)", prFsaT:"Moliyaviy xizmatlar agentligi: Yaponiyada yashaganda bank hisobidan foydalanish va pul yuborish" }
};

// ---- 外国語で受診できる病院（画面がなくても、動く部分）。データの作り方は tools/hosp-build.py ----
var HP_VER = 1, HP_BASE = "/life/hosp-", HP_WANT = 20, HP_FIRST = 5, HP_FAR = 50;
var HP_URLS = { list:"https://www.mhlw.go.jp/stf/newpage_05774.html", open:"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html", jnto:"https://www.jnto.go.jp/emergency/jpn/mi_guide.html", map:"https://www.google.com/maps/search/?api=1&query=" };
// 言葉の記号（ISO 639-1）と、その言葉での名前。はじめの9つは、このアプリの言葉
var HP_LANGS = [["EN","English"],["AR","العربية"],["UR","اردو"],["ID","Bahasa Indonesia"],["BN","বাংলা"],["MS","Bahasa Melayu"],["TR","Türkçe"],["FA","فارسی"],["UZ","O'zbekcha"],["ZH","中文"],["KO","한국어"],["PT","Português"],["ES","Español"],["VI","Tiếng Việt"],["FR","Français"],["RU","Русский"],["TH","ไทย"],["TL","Tagalog"],["NE","नेपाली"],["DE","Deutsch"],["IT","Italiano"],["HI","हिन्दी"],["KM","ខ្មែរ"],["MN","Монгол"],["MY","မြန်မာ"],["SI","සිංහල"],["UK","Українська"],["LO","ລາວ"],["TA","தமிழ்"]];
var HP_NAME = {}; HP_LANGS.forEach(function(x){ HP_NAME[x[0]] = x[1]; });
function hpLang(c){ return typeof c === "string" && Object.prototype.hasOwnProperty.call(HP_NAME, c) ? c : ""; }
function hpLangName(c){ return hpLang(c) ? HP_NAME[c] : ""; }
function hpCodes(g){ var out = [], s = typeof g === "string" ? g : ""; for(var i = 0; i + 2 <= s.length && i < 120; i += 2){ var c = hpLang(s.slice(i, i + 2)); if(c && out.indexOf(c) < 0) out.push(c); } return out; }
function hpDay(s){ return typeof s === "string" && dateOk(s) ? s : ""; }
// 文は、書きかえない（全角の空白も、そのまま）。見えない記号（向きを変える記号など）だけ取る。hpT は、改行をのこす。hpT1 は、改行を空白にする
function hpT(v, n){ return typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").slice(0, n) : ""; }
function hpT1(v, n){ return hpT(v, n).replace(/\n+/g, " "); }
function hpUrl(u){ u = typeof u === "string" ? u.trim() : ""; return u.length <= 300 && /^https?:\/\/[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)+(:\d+)?([\/?#][A-Za-z0-9._~:\/?#\[\]@!$&'*+,;=%\-]*)?$/.test(u) ? u : ""; }
// 電話のボタン用: 文の中の、はじめの電話番号（0 で始まる 10〜11けた、または +81 で始まる番号）。読み取れなければ ""（ボタンにしない。番号は、推しはからない）
function hpTel(t){
  var s = (typeof t === "string" ? t : "").replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[‐‑‒–—―−－ーｰ]/g, "-").replace(/（/g, "(").replace(/）/g, ")").replace(/＋/g, "+").replace(/[ \u3000]*-[ \u3000]*/g, "-");
  var re = /(?:^|[^\d+])(0\d{1,4}[-( ]?\d{1,4}[-) ]?\d{3,4})(?!\d)|\+81[- ]?\(?0?\)?[- ]?(\d{1,4}[- ]?\d{1,4}[- ]?\d{3,4})(?!\d)/g, m;
  while((m = re.exec(s))){
    if(m[1]){ var d = m[1].replace(/\D/g, ""); if(d.length === 10 || d.length === 11) return d; }
    else { var e = m[2].replace(/\D/g, ""); if(e.length === 9 || e.length === 10) return "+81" + e; }
  }
  return "";
}
// b = 「同じ回に作ったデータ」の印。全国の一覧と、都道府県のファイルで、同じでないと、使わない（古いファイルを、まぜない）
function hpStamp(b){ return typeof b === "string" && /^[0-9a-f]{12}$/.test(b); }
function hpIndex(j){
  if(!j || typeof j !== "object" || j.v !== 1 || !hpStamp(j.b) || !Array.isArray(j.cnt) || j.cnt.length !== 47 || !Array.isArray(j.list)) return null;
  var off = [0], n = 0, i;
  for(i = 0; i < 47; i++){ var c = j.cnt[i]; if(typeof c !== "number" || !(c >= 0 && c <= 5000) || c !== Math.floor(c)) return null; n += c; off.push(n); }
  if(n !== j.list.length || n > 30000) return null;
  var list = [];
  for(i = 0; i < n; i++){
    var e = j.list[i]; if(!Array.isArray(e) || e.length < 6) return null;
    var ap = e[2] === 0 || e[2] === 1 || e[2] === 2 ? e[2] : 3, la = e[0], lo = e[1];
    if(ap < 3 && !shInJapan(la, lo)) ap = 3;
    list.push({ la:ap < 3 ? la : 0, lo:ap < 3 ? lo : 0, ap:ap, k:e[3] === 0 || e[3] === 1 || e[3] === 2 ? e[3] : 9, h:e[4] === 1 ? 1 : 0, g:hpCodes(e[5]) });
  }
  return { b:j.b, pub:hpDay(j.pub), od:hpDay(j.od), cnt:j.cnt.slice(), off:off, list:list };
}
function hpWhere(ix, i){ if(i >= 0 && i === Math.floor(i)) for(var p = 0; p < 47; p++) if(i < ix.off[p + 1]) return [p + 1, i - ix.off[p]]; return [0, -1]; }
function hpMatch(e, f){ return (!f.lg || e.g.indexOf(f.lg) >= 0) && (!(f.kd >= 0) || e.k === f.kd) && (!f.h24 || e.h === 1); }
// 近い順（位置が分かるもの）と、位置が分からないもの
function hpNear(ix, la, lo, f){
  var near = [], nopos = [];
  ix.list.forEach(function(e, i){ if(!hpMatch(e, f)) return; if(e.ap === 3){ nopos.push(i); return; } near.push({ i:i, d:hpApprox(shKm(la, lo, e.la, e.lo), e.ap), ap:e.ap }); });
  near.sort(function(a, b){ return a.d - b.d || a.i - b.i; });
  return { near:near.slice(0, HP_WANT), nopos:nopos, total:near.length };
}
function hpPref(j, p, want, b){
  if(!j || typeof j !== "object" || j.v !== 1 || j.p !== p || !hpStamp(b) || j.b !== b || !Array.isArray(j.list) || j.list.length !== want) return null;
  return j.list.map(function(r){
    r = r && typeof r === "object" ? r : {};
    var w = Array.isArray(r.w) ? r.w : [], s = Array.isArray(r.s) ? r.s : [], c = Array.isArray(r.c) ? r.c : [];
    return { n:hpT1(r.n, 200), e:hpT1(r.e, 300), a:hpT1(r.a, 300), b:hpT1(r.b, 400), t:hpT1(r.t, 200), o:hpT(r.o, 1000), w:[hpUrl(w[0]), hpUrl(w[1]), hpUrl(w[2])], d:hpT(r.d, 6000),
      c:c.slice(0, 6).map(function(x){ return hpT1(x, 20); }).filter(Boolean), cx:hpT1(r.cx, 200), q:hpT1(r.q, 600), h:r.h === 1 ? 1 : 0, hx:hpT(r.hx, 600), k:r.k === 0 || r.k === 1 || r.k === 2 ? r.k : 9, em:hpT1(r.em, 120), g:hpCodes(r.g).join(""),
      s:s.slice(0, 5).filter(function(x){ return Array.isArray(x) && (x[0] === 0 || x[0] === 1 || x[0] === 2 || x[0] === 3 || x[0] === 4); }).map(function(x){ return [x[0], hpT(x[1], 1500)]; }) };
  });
}
function hpWeb(r, isJa){ var w = r && Array.isArray(r.w) ? r.w : []; return isJa ? (w[0] || w[1] || w[2] || "") : (w[1] || w[0] || w[2] || ""); }
function hpMapUrl(r){ return HP_URLS.map + encodeURIComponent((r.n + " " + r.a).slice(0, 200)); }
// おおよその位置（町・市のまん中）は、距離を切り上げる（町 = 0.5km きざみ、市 = 1km きざみ）。近い順も、その数で並べる（画面の数字と、順番が、くいちがわないように）
function hpApprox(d, ap){ return ap === 1 && d < 10 ? Math.max(0.5, Math.ceil(d * 2) / 2) : ap ? Math.max(1, Math.ceil(d)) : d; }
function hpDistText(d, ap){ return ap ? "≈ " + (d % 1 ? d.toFixed(1) : String(d)) + " km" : shDist(d); }
function hpCard(x){ return x === "GINREI" ? "UnionPay（銀聯）" : x === "MASTER" ? "Mastercard" : x; }

// ---- くらしの手続き（画面がなくても、動く部分） ----
var PR_ED = 8, PR_YM = "2026-02";   // もとにした版: 日本語版・第8版・2026年2月（2025年8月1日時点の制度）
var PR_URLS = {
  book:"https://www.moj.go.jp/isa/support/portal/guidebook_all.html",
  soumu:{ ja:"https://www.soumu.go.jp/main_sosiki/jichi_gyousei/c-gyousei/zairyu/move-in_move-out.html", en:"https://www.soumu.go.jp/main_sosiki/jichi_gyousei/c-gyousei/zairyu/english/move-in_move-out.html", id:"https://www.soumu.go.jp/main_sosiki/jichi_gyousei/c-gyousei/zairyu/indonesia/move-in_move-out.html" },
  myna:"https://www.kojinbango-card.go.jp/en-kofushinse/",
  fsa:{ ja:"https://www.fsa.go.jp/user/livinginjapan.html", en:"https://www.fsa.go.jp/en/user/livinginjapan.html" }
};
// 窓口で見せる日本語（このアプリが書いた、かんたんな文。ガイドブックの文ではない）
var PR_SAY = { a:"転入届を出したいです。", b:"銀行口座を開きたいです。", c:"携帯電話を契約したいです。" };
// 章の形: k = 章の印、t = 見出しの鍵、say = 「窓口で見せる日本語」の意味の鍵、parts = [小見出しの鍵, [文の鍵…]]、links = [PR_URLS の名前, 文の鍵]
var PR_PLAN = [
  { k:"a", t:"prA", say:"prSayA", parts:[["prA1H", ["prA1a", "prA1b", "prA1c", "prA1d", "prA5"]], ["prA2H", ["prA2a", "prA2b", "prA2c"]], ["prA3H", ["prA3a", "prA3b"]], ["prA4H", ["prA4a", "prA4b"]]], links:[["soumu", "prSoumuT"], ["myna", "prMynaT"]] },
  { k:"b", t:"prB", say:"prSayB", parts:[["prB1H", ["prB1a", "prB1b", "prB1c"]], ["prB2H", ["prB2a", "prB2b"]], ["prB3H", ["prB3a", "prB3b"]], ["prB4H", ["prB4a"]]], links:[["fsa", "prFsaT"]] },
  { k:"c", t:"prC", say:"prSayC", parts:[["prC1H", ["prC1a", "prC1b", "prC1c", "prC1d", "prC1e"]], ["prC2H", ["prC2a", "prC2b", "prC2c", "prC2d"]]], links:[] }
];
var PR_WARN = { prA5:1, prB2b:1, prB3b:1, prC2a:1, prC2c:1 };   // 目立たせる文（こまること・罰があること）
function prUrl(name, lg){ var u = PR_URLS[name]; if(!u) return ""; if(typeof u === "string") return u; return u[lg] || u.en; }

var API = { VER:VER, PR_WORDS:PRL, PR_ED:PR_ED, PR_YM:PR_YM, PR_URLS:PR_URLS, PR_SAY:PR_SAY, PR_PLAN:PR_PLAN, PR_WARN:PR_WARN, prUrl:prUrl, HP_WORDS:HPL, HP_VER:HP_VER, HP_BASE:HP_BASE, HP_WANT:HP_WANT, HP_FIRST:HP_FIRST, HP_FAR:HP_FAR, HP_URLS:HP_URLS, HP_LANGS:HP_LANGS, hpLang:hpLang, hpLangName:hpLangName, hpCodes:hpCodes, hpDay:hpDay, hpT:hpT, hpT1:hpT1, hpUrl:hpUrl, hpTel:hpTel, hpIndex:hpIndex, hpStamp:hpStamp, hpWhere:hpWhere, hpMatch:hpMatch, hpNear:hpNear, hpPref:hpPref, hpWeb:hpWeb, hpMapUrl:hpMapUrl, hpDistText:hpDistText, hpApprox:hpApprox, hpCard:hpCard, WORDS:LFL, SH_WORDS:SHL, SHK:SHK, SH_JA:SH_JA, SH_BASE:SH_BASE, SH_Z:SH_Z, SH_WANT:SH_WANT, SH_FIRST:SH_FIRST, SH_CAP:SH_CAP, SH_KEY:SH_KEY, SH_URLS:SH_URLS, shKind:shKind, shLayer:shLayer, shJaName:shJaName, shInJapan:shInJapan, shKm:shKm, shTile:shTile, shBox:shBox, shBoxKm:shBoxKm, shTiles:shTiles, shUrl:shUrl, shClean:shClean, shSort:shSort, shRadius:shRadius, shPick:shPick, shDist:shDist, shFlags:shFlags, shOrigin:shOrigin, shCacheRead:shCacheRead, shCachePut:shCachePut, shCacheJson:shCacheJson, shDay:shDay, URLS:URLS, TEL:TEL, ZKEY:ZKEY, NEAR:NEAR, lvl:lvl, shTxt:shTxt, jst:jst, dateOk:dateOk, dayNum:dayNum, today:today, daysLeft:daysLeft, monthsBefore:monthsBefore, zrInfo:zrInfo, zrRead:zrRead, clean:clean, filt:filt, tsLevel:tsLevel, fresh:fresh, recent:recent, jmaLang:jmaLang };
if(typeof module !== "undefined" && module.exports){ module.exports = API; return; }

// ---------- 画面 ----------
var css = ''
+ '.lfc{padding:14px 12px 12px;margin-bottom:14px}'
+ '.lfp{font-size:13.5px;line-height:1.75;color:var(--sub);margin:0 0 10px;overflow-wrap:anywhere}'
+ '.lfh{font-size:16px;font-weight:800;color:var(--emd);margin:0 0 10px;line-height:1.4;overflow-wrap:anywhere}'
+ '.lftel{display:flex;align-items:center;gap:12px;min-height:60px;padding:9px 12px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--ink);text-decoration:none;margin-bottom:8px}'
+ '.lftel:active{opacity:.8}.lftel b{flex:none;min-width:62px;text-align:center;font-size:24px;font-weight:800;line-height:1.1;color:#b3261e}'
+ '.lftel.s b{min-width:0;font-size:15.5px;color:var(--emd);white-space:nowrap}'
+ '.lftel span{flex:1 1 0;min-width:0;font-size:14.5px;font-weight:700;line-height:1.5;overflow-wrap:anywhere}.lftel small{display:block;font-size:12.5px;font-weight:400;color:var(--sub);line-height:1.6}'
+ '.lftel.s{flex-wrap:wrap}.lftel.s span{flex:1 1 170px}'
+ '.lflink{display:flex;align-items:center;gap:10px;min-height:52px;padding:9px 12px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:var(--ink);text-decoration:none;margin-bottom:8px}'
+ '.lflink span{flex:1 1 0;min-width:0;font-size:14.5px;font-weight:700;line-height:1.5;overflow-wrap:anywhere}.lflink small{display:block;font-size:12.5px;font-weight:400;color:var(--sub);line-height:1.6}.lflink i{flex:none;font-style:normal;color:var(--sub);font-size:16px}'
+ '.lfsr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}'
+ '.lfbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0 6px}'
+ '.lfchip{min-height:40px;padding:6px 13px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink);font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}'
+ '.lfchip[aria-pressed="true"]{background:var(--emd);border-color:var(--emd);color:#fff}'
+ '.lfref{margin-inline-start:auto}'
+ '.lfgot{font-size:12.5px;color:var(--sub);margin:0 0 4px;line-height:1.6}'
+ '.lfst{padding:14px 4px;font-size:14px;color:var(--sub);line-height:1.7}.lfst.err{color:#b3261e;font-weight:700}'
+ '.lfq{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line)}'
+ '.lfi{flex:none;width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#fff;background:#546e7a}'
+ '.lfi.i2{background:#1565c0}.lfi.i3{background:#1b6b5a}.lfi.i4{background:#8a6500}.lfi.i5{background:#b84a00}.lfi.i6{background:#a03000}.lfi.i7{background:#b71c1c}.lfi.i8{background:#7f0000}.lfi.i9{background:#6a1b9a}'
+ '.lfqx{flex:1 1 0;min-width:0}.lfqp{display:block;font-size:15px;font-weight:800;color:var(--ink);line-height:1.45;overflow-wrap:anywhere}'
+ '.lfqm{display:block;font-size:13px;color:var(--sub);line-height:1.7;overflow-wrap:anywhere}.lfqy{display:inline-block;margin-top:3px;padding:2px 9px;border-radius:999px;background:var(--emd);color:#fff;font-size:12.5px;font-weight:700;line-height:1.6}'
+ '.lfts{border:1px solid var(--line);border-radius:14px;padding:11px 12px;margin:0 0 10px;background:var(--bg);font-size:13.5px;line-height:1.75;color:var(--ink);overflow-wrap:anywhere}'
+ '.lfts h3{margin:0 0 4px;font-size:14.5px;font-weight:800;color:var(--emd)}.lfts p{margin:0 0 6px}.lfts ul{margin:4px 0 6px;padding-inline-start:20px}'
+ '.lfts.on{border:2px solid #b84a00;background:#fff7ed;color:#3b1d00}.lfts.on h3{color:#8a3600}.lfts.w{border-color:#b71c1c;background:#fef2f2;color:#450a0a}.lfts.w h3{color:#991b1b}'
+ '.lftm{white-space:nowrap}.lfl{display:block;text-align:-webkit-match-parent;text-align:match-parent}'
+ '.lfts b.big{display:block;font-size:16px;font-weight:800;line-height:1.5}'
+ '.lfmore{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 12px;border:2px solid var(--emd);border-radius:14px;background:transparent;color:var(--emd);font-family:inherit;font-size:14px;font-weight:700;text-decoration:none;text-align:center;line-height:1.4;cursor:pointer;margin:8px 0 0;width:100%;box-sizing:border-box}'
+ '.lfsrc{font-size:12px;color:var(--sub);line-height:1.7;margin:10px 0 0;overflow-wrap:anywhere}.lfsrc a{color:inherit;display:inline-block;min-height:34px;line-height:34px}'
+ '.lflb{display:block;font-size:13.5px;font-weight:700;color:var(--ink);margin:0 0 5px}'
+ '.lfrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}'
+ '.lfin{flex:1 1 160px;min-width:0;min-height:46px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font-family:inherit;font-size:16px;box-sizing:border-box}'
+ '.lfbtn{min-height:46px;padding:8px 18px;border:0;border-radius:12px;background:var(--emd);color:#fff;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}'
+ '.lfbtn.g{background:transparent;border:1px solid var(--line);color:var(--ink)}'
+ '.lfmsg{min-height:20px;font-size:13px;font-weight:700;color:var(--emd);line-height:1.6}.lfmsg.err{color:#b3261e}'
+ '.lfres{border:2px solid var(--emd);border-radius:14px;padding:11px 12px;margin:4px 0 10px;font-size:13.5px;line-height:1.75;color:var(--ink);overflow-wrap:anywhere}'
+ '.lfres b{display:block;font-size:18px;font-weight:800;color:var(--emd);line-height:1.5}.lfres.near{border-color:#b84a00}.lfres.near b{color:#b84a00}.lfres.over{border-color:#b71c1c}.lfres.over b{color:#b71c1c}.lfres p{margin:4px 0 0}'
+ '.lfsh{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--line)}'
+ '.lfshd{flex:none;min-width:60px;padding:6px 6px;border-radius:10px;background:var(--emd);color:#fff;font-size:13.5px;font-weight:800;text-align:center;line-height:1.4;white-space:nowrap}'
+ '.lfja{text-align:-webkit-match-parent;text-align:match-parent}.lfshf,.lfshr{font-size:12.5px}.lfshr b{font-weight:700;color:var(--ink)}'
+ '.lfshmap{display:inline-flex;align-items:center;gap:5px;min-height:40px;margin-top:5px;padding:4px 13px;border:1px solid var(--emd);border-radius:999px;color:var(--emd);font-size:13.5px;font-weight:700;text-decoration:none;line-height:1.3}'
+ '.lfshfrom{margin:10px 0 4px}.lfshfrom .lflb{margin-bottom:7px;overflow-wrap:anywhere}.lfshfrom .lfrow{margin-bottom:2px}.lfshfrom .lfbtn{min-height:44px;padding:6px 14px;font-size:14px;overflow-wrap:anywhere}.lfshfrom .lfmsg{min-height:0}'
+ '.lfbtn.g[aria-pressed="true"]{border:2px solid var(--emd);color:var(--emd)}.lfbtn:disabled,.lfchip:disabled,.lfchip[aria-disabled="true"]{opacity:.6;cursor:default}'
+ '.lfshgo{display:block;width:100%;margin:8px 0 10px}.lfshcount{font-size:13.5px;font-weight:700;color:var(--ink);line-height:1.5}'
+ '.lfshdel{display:block;min-height:40px;font-size:13px;padding:6px 12px;margin:10px 0 12px}'
+ '.lfhp .lfshd{min-width:64px}.lfshd.np{background:transparent;color:var(--sub);border:1px solid var(--line)}'
+ '.lfhptags{margin:3px 0 2px}.lfhptag{display:inline-block;margin-inline-end:6px;padding:1px 9px;border:1px solid var(--line);border-radius:999px;font-size:12.5px;font-weight:700;color:var(--ink);line-height:1.7}.lfhptag.on{border-color:var(--emd);color:var(--emd)}'
+ '.lfhplg b,.lfhp .lfqm>b{font-weight:700;color:var(--ink)}.lfhppre{white-space:pre-line;white-space:break-spaces;overflow-wrap:anywhere}'
+ '.lfhpbtn{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin-top:2px}.lfhpcall{background:var(--emd);color:#fff}'
+ '.lfhpd{margin-top:6px}.lfhpd summary{display:flex;align-items:center;gap:6px;min-height:44px;list-style:none;cursor:pointer;color:var(--emd);font-size:13.5px;font-weight:700;line-height:1.4}.lfhpd summary::-webkit-details-marker{display:none}'
+ '.lfhpd summary::before{content:"＋";flex:none;font-weight:800}.lfhpd[open] summary::before{content:"－"}'
+ '.lfhpd p{margin:0 0 8px;font-size:13px;line-height:1.7;color:var(--ink);overflow-wrap:anywhere}.lfhpd p b{display:block;font-size:12.5px;color:var(--sub)}.lfhpd .lfhppre{display:block;text-align:-webkit-match-parent;text-align:match-parent}'
+ '.lfprd{border:1px solid var(--line);border-radius:14px;background:var(--bg);margin-bottom:8px}'
+ '.lfprd summary{display:flex;align-items:center;gap:8px;min-height:52px;padding:8px 12px;list-style:none;cursor:pointer;color:var(--ink);font-size:15px;font-weight:800;line-height:1.45;overflow-wrap:anywhere;border-radius:14px}.lfprd summary::-webkit-details-marker{display:none}'
+ '.lfprd summary::after{content:"＋";margin-inline-start:auto;flex:none;color:var(--emd);font-weight:800}.lfprd[open] summary::after{content:"－"}'
+ '.lfprb{padding:0 12px 12px}.lfprh{font-size:14px;font-weight:800;color:var(--emd);margin:12px 0 6px;line-height:1.5;overflow-wrap:anywhere}.lfprb .lfprh:first-child{margin-top:2px}'
+ '.lfprl{margin:0;padding:0;padding-inline-start:20px;font-size:13.5px;line-height:1.8;color:var(--ink);overflow-wrap:anywhere}.lfprl li{margin:0 0 4px}.lfprl li.w{font-weight:700;color:#8a3600}'
+ '.lfprsay{margin:14px 0 4px;padding:10px 12px;border:1px dashed var(--emd);border-radius:12px;background:var(--card)}.lfprsl{display:block;font-size:12.5px;color:var(--sub);line-height:1.6}'
+ '.lfprsj{display:block;font-size:20px;font-weight:800;color:var(--ink);line-height:1.5;text-align:-webkit-match-parent;text-align:match-parent;overflow-wrap:anywhere}.lfprsm{display:block;font-size:13px;color:var(--sub);line-height:1.6;overflow-wrap:anywhere}'
+ 'html[data-theme=dark] .lfprl li.w{color:#ffb77a}'
+ 'html[data-theme=dark] .lfhpcall{color:var(--bg)}html[data-theme=dark] .lfshd.np{color:var(--sub)}'
+ 'html[data-theme=dark] .lfchip[aria-pressed="true"],html[data-theme=dark] .lfbtn:not(.g),html[data-theme=dark] .lfqy,html[data-theme=dark] .lfshd{color:var(--bg)}';
var st = document.createElement("style"); st.id = "lfcss"; st.textContent = css; document.head.appendChild(st);

var S = { st:0, d:null, got:0, f:"all", seq:0, all:false, msg:"", err:false };   // st: 0 まだ / 1 読み込み中 / 2 できた / 3 だめ
function L(k){ var d = LFL[lang] || LFL.en; return d[k] != null ? d[k] : LFL.en[k]; }
function E(s){ return esc(s); }
function put(s, o){ Object.keys(o).forEach(function(k){ s = s.split("{" + k + "}").join(o[k]); }); return s; }
function ja(){ return lang === "ja"; }
function myPref(){ try { var j = prayerLoc && prayerLoc.jc; if(!j) return null; var n = Number(j[0]); if(!(n >= 1 && n <= 47)) return null; var name = prefT(prefOf(j[0])); return name ? { c:pad(n), name:name } : null; } catch(e){ return null; } }
function tel(id, num, title, desc, small){ return '<a class="lftel' + (small ? ' s' : '') + '" id="' + id + '" href="tel:' + num.replace(/-/g, "") + '"><b dir="ltr">' + E(num) + '</b><span>' + E(title) + (desc ? '<small>' + E(desc) + '</small>' : '') + '</span></a>'; }
function link(id, href, title, desc){ return '<a class="lflink" id="' + id + '" href="' + E(href) + '" target="_blank" rel="noopener noreferrer"><span>' + E(title) + (desc ? '<small>' + E(desc) + '</small>' : '') + '</span><i aria-hidden="true">↗</i><span class="lfsr">' + E(L("ext")) + '</span></a>'; }
function more(id, href, text){ return '<a class="lfmore" id="' + id + '" href="' + E(href) + '" target="_blank" rel="noopener noreferrer">' + E(text) + ' <span aria-hidden="true">↗</span><span class="lfsr">' + E(L("ext")) + '</span></a>'; }
function quakeUrl(){ return ja() ? URLS.quakeJa : URLS.quakeM + jmaLang(lang); }
function tsuUrl(){ return ja() ? URLS.tsuJa : URLS.tsuM + jmaLang(lang); }
// 気象庁の文字（情報の名前・場所）: 日本語の画面は日本語、ほかは気象庁の英語（なければ日本語）。訳さない
function jmaTxt(jaTxt, enTxt){ return ja() || !enTxt ? '<span lang="ja">' + E(jaTxt) + '</span>' : '<span lang="en" dir="ltr">' + E(enTxt) + '</span>'; }
function tm(iso){ return '<span class="lftm" dir="ltr">' + E(jst(iso)) + '</span>'; }
function ln(h){ return '<span class="lfl">' + h + '</span>'; }   // 1行

function tsBox(d, now){
  var h = '<h3>' + E(L("tsH")) + '</h3>';
  if(d.t === null) return '<div class="lfts" id="lf_ts"><h3>' + E(L("tsH")) + '</h3><p id="lf_tserr">' + E(L("tsErr")) + '</p>' + more("lf_tsmore", tsuUrl(), L("tsMore")) + '</div>';
  var f = fresh(d.t, now, 24);
  if(!f){
    h += '<p id="lf_tsnone">' + E(L("tsNone")) + '</p>';
    if(d.t[0]) h += '<p id="lf_tslast">' + put(E(L("tsLast")), { t:tm(d.t[0].rdt) }) + ln(jmaTxt(d.t[0].ttl, d.t[0].en)) + '</p>';
    return '<div class="lfts" id="lf_ts">' + h + more("lf_tsmore", tsuUrl(), L("tsMore")) + '</div>';
  }
  var lv = tsLevel(f.kinds);
  h += '<p><b class="big" id="lf_tsnew">' + E(L("tsNew")) + '</b></p><p id="lf_tsttl">' + ln(jmaTxt(f.ttl, f.en)) + ln(tm(f.rdt)) + (f.anm ? ln(jmaTxt(f.anm, f.ena) + (f.mag ? ' ・ <span dir="ltr">M ' + E(f.mag) + '</span>' : '')) : '') + '</p>';
  if(f.kinds.length) h += '<ul id="lf_tskinds" lang="ja">' + f.kinds.map(function(k){ return '<li>' + E(k) + '</li>'; }).join("") + '</ul>';
  if(lv) h += '<p id="lf_tscare"><b>' + E(L("tsCare")) + '</b></p>';
  h += '<p id="lf_tssee">' + E(L("tsSee")) + '</p>';
  return '<div class="lfts on' + (lv ? ' w' : '') + '" id="lf_ts" data-lv="' + lv + '">' + h + more("lf_tsmore", tsuUrl(), L("tsMore")) + '</div>';
}
function row(x, me){
  var lv = lvl(x.maxi), t = x.at || x.rdt;
  var m = tm(t) + (x.mag ? ' ・ <span dir="ltr">M ' + E(x.mag) + '</span>' : '') + (lv ? ' ・ ' + E(L("qkMaxI")) + ' <span dir="ltr">' + E(shTxt(x.maxi, ja())) + '</span>' : '');
  var y = me && x.p[me.c] ? '<span class="lfqy" id="lf_y_' + x.e + '">' + put(E(L("qkYou")), { p:E(me.name), i:'<span dir="ltr">' + E(shTxt(x.p[me.c], ja())) + '</span>' }) + '</span>' : '';
  return '<div class="lfq" id="lf_q_' + x.e + '"><span class="lfi i' + lv + '" aria-hidden="true">' + (lv ? E(shTxt(x.maxi, ja())) : '–') + '</span><div class="lfqx"><span class="lfqp">' + (x.anm ? jmaTxt(x.anm, x.ena) : jmaTxt(x.ttl, x.en)) + '</span><span class="lfqm">' + m + '</span>' + y + '</div></div>';
}
function qkBody(){
  var now = Date.now(), me = myPref(), foot = more("lf_qkmore", quakeUrl(), L("qkMore")) + '<p class="lfsrc" id="lf_src">' + put(E(L("qkSrc")), { u:'<a href="' + URLS.jmaSrc + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + URLS.jmaSrc + '</a>' }) + '</p>';
  if(!S.d){
    if(S.st === 3) return '<div class="lfst err" id="lf_st" role="status">' + E(L("qkErr")) + '</div><button type="button" class="lfbtn" id="lf_retry" onclick="lfLoad()">' + E(L("qkRetry")) + '</button>' + more("lf_tsmore", tsuUrl(), L("tsMore")) + foot;
    return '<div class="lfst" id="lf_st" role="status">' + E(L("qkLoad")) + '</div>' + foot;
  }
  var d = S.d, h = tsBox(d, now), o = recent(d.o, now, 7);
  if(o.length) h += '<div class="lfts" id="lf_o"><h3>' + E(L("oH")) + '</h3><ul>' + o.map(function(x){ return '<li>' + ln(jmaTxt(x.ttl, x.en)) + ln(tm(x.rdt)) + '</li>'; }).join("") + '</ul></div>';
  if(S.f === "me" && !me) S.f = "all";
  var chip = function(k, text){ return '<button type="button" class="lfchip" id="lf_f_' + k + '" aria-pressed="' + (S.f === k) + '" onclick="lfFilter(\'' + k + '\')">' + text + '</button>'; };
  h += '<div class="lfbar" id="lf_bar">' + chip("all", E(L("qkAll"))) + chip("i3", E(L("qk3"))) + (me ? chip("me", put(E(L("qkMine")), { p:E(me.name) })) : '') + '<button type="button" class="lfchip lfref" id="lf_ref" onclick="lfLoad()"' + (S.st === 1 ? ' disabled' : '') + '>' + E(L(S.st === 1 ? "qkLoad" : "qkRef")) + '</button></div>';
  h += '<p class="lfgot" id="lf_got" role="status">' + put(E(L("qkGot")), { t:tm(d.at) }) + (S.st === 3 ? ' <b class="lfst err" id="lf_old" style="padding:0">' + E(L("qkErr")) + '</b>' : '') + '</p>';
  var list = filt(d.q, S.f, me && me.c), n = S.all ? list.length : Math.min(list.length, 10);
  h += '<div id="lf_list">' + (list.length ? list.slice(0, n).map(function(x){ return row(x, me); }).join("") : '<div class="lfst" id="lf_none">' + E(L("qkNone")) + '</div>') + '</div>';
  if(list.length > n) h += '<button type="button" class="lfmore" id="lf_show" onclick="lfShowAll()">' + E(L("qkShow")) + '</button>';
  return h + '<p class="lfp" id="lf_ihelp" style="margin-top:10px">' + E(L("qkIHelp")) + '</p>' + foot;
}
function zrGet(){ try { return zrRead(localStorage.getItem(ZKEY)); } catch(e){ return ""; } }
function zrBody(){
  var d = zrGet(), i = d ? zrInfo(d, today()) : null, h = '';
  h += '<label class="lflb" for="lf_zd">' + E(L("zrDate")) + '</label><div class="lfrow"><input type="date" class="lfin" id="lf_zd" min="2000-01-01" max="2100-12-31" value="' + E(d) + '"><button type="button" class="lfbtn" id="lf_zsave" onclick="lfZrSave()">' + E(L("zrSave")) + '</button>' + (d ? '<button type="button" class="lfbtn g" id="lf_zdel" onclick="lfZrDel()">' + E(L("zrDel")) + '</button>' : '') + '</div>';
  h += '<div class="lfmsg' + (S.err ? ' err' : '') + '" id="lf_zmsg" role="status">' + E(S.msg) + '</div>';
  if(i){
    var big = i.left < 0 ? put(L("zrOver"), { n:String(-i.left) }) : i.left === 0 ? L("zrToday") : put(L("zrLeft"), { n:String(i.left) });
    h += '<div class="lfres' + (i.left < 0 ? ' over' : i.near ? ' near' : '') + '" id="lf_zres" data-left="' + i.left + '"><b id="lf_zbig">' + E(big) + '</b>'
      + (i.left >= 0 ? '<p id="lf_zfrom">' + (i.can ? E(L("zrNow")) : put(E(L("zrFrom")), { d:'<span dir="ltr">' + E(i.from) + '</span>' })) + '</p>' : '')
      + '<p id="lf_zdo">' + E(L("zrDo")) + '</p></div>';
  }
  return h + '<p class="lfp" id="lf_zrule">' + E(L("zrRule")) + '</p><p class="lfp" id="lf_ztop">' + E(L("zrTopNote")) + '</p>' + link("lf_zl1", URLS.renew, L("zrL1")) + link("lf_zl2", URLS.card, L("zrL2"));
}
// ---------- 近くの避難場所（画面） ----------
// H.st: 0 まだ / 1 さがしている / 2 できた / 3 だめ / 4 データのない場所。H.gps は、この画面を開いている間だけ（どこにも、しまわない）
var H = { k:"04", st:0, skey:"", want:null, who:"", seq:0, res:null, on:false, all:false, gps:null, gb:false, gseq:0, gmsg:"", gwho:"", kept:false, tiles:{}, order:[] };   // who・gwho: "hp" = 病院のカードから
function LS(k){ var d = SHL[lang] || SHL.en; return d[k] != null ? d[k] : SHL.en[k]; }
function shPlace(){ try { return prayerLoc && typeof prayerLoc.lat === "number" && typeof prayerLoc.lng === "number" && isFinite(prayerLoc.lat) && isFinite(prayerLoc.lng) ? { la:prayerLoc.lat, lo:prayerLoc.lng, name:String(prayerLocName() || "") } : null; } catch(e){ return null; } }
function shFromNow(){ return H.gps ? { la:H.gps.la, lo:H.gps.lo, here:true } : shPlace(); }
function shStore(){ try { return shCacheRead(localStorage.getItem(SH_KEY)); } catch(e){ return null; } }
function shItem(x, i){
  var fl = shFlags(x.f), h = '<div class="lfsh" id="lf_sh_' + i + '"><span class="lfshd" dir="ltr">' + E(shDist(x.d)) + '</span><div class="lfqx"><span class="lfqp lfja" lang="ja" dir="ltr">' + E(x.n) + '</span>';
  if(x.a) h += '<span class="lfqm lfja" lang="ja" dir="ltr">' + E(x.a) + '</span>';
  if(fl.length) h += '<span class="lfqm lfshf">' + E(LS("shFor")) + ' ' + fl.map(function(k){ return E(LS("k" + k)); }).join(" ・ ") + '</span>';
  if(x.r) h += '<span class="lfqm lfshr"><b>' + E(LS("shMemo")) + '</b> <span lang="ja" dir="ltr">' + E(x.r) + '</span></span>';
  return h + '<a class="lfshmap" id="lf_shm_' + i + '" href="' + SH_URLS.map + x.la + '%2C' + x.lo + '" target="_blank" rel="noopener noreferrer">' + E(LS("shMap")) + ' <span aria-hidden="true">↗</span><span class="lfsr">' + E(L("ext")) + '</span></a></div></div>';
}
function shBody(){
  var o = shFromNow(), pl = shPlace(), key = o ? shOrigin(o.la, o.lo) : "", c = shStore(), saved = c && !H.gps && c.o === key ? c.p[H.k] : null;
  var live = H.res && H.res.k === H.k && H.res.o === key ? H.res : null, res = live || saved || null, st = H.skey === key + "|" + H.k ? H.st : 0, busy = st === 1;
  var h = '<div class="lfbar" id="lf_shk" role="group" aria-label="' + E(LS("hSh")) + '">' + SHK.map(function(k){ return '<button type="button" class="lfchip" id="lf_shk_' + k + '" aria-pressed="' + (H.k === k) + '" onclick="lfShKind(\'' + k + '\')">' + E(LS("k" + k)) + '</button>'; }).join("") + '</div>';
  h += '<p class="lfgot" id="lf_shja">' + put(E(LS("shJa")), { n:'<b lang="ja">' + E(shJaName(H.k)) + '</b>' }) + '<span class="lfl" id="lf_shdef">' + E(LS(H.k === "sih" ? "shSihNote" : "shEvNote")) + '</span></p>';
  // どこから
  h += '<div class="lfshfrom">';
  if(o) h += '<p class="lflb" id="lf_shfrom">' + (o.here ? E(LS("shFromHere")) : put(E(LS("shFrom")), { p:E(o.name) })) + '</p>';
  else h += '<p class="lfp" id="lf_shnoplace">' + E(LS("shNoPlace")) + '</p>';
  h += '<div class="lfrow"><button type="button" class="lfbtn g" id="lf_shhere" aria-pressed="' + !!H.gps + '" onclick="lfShHere()"' + (H.gb ? ' disabled' : '') + '>' + E(H.gb ? LS("shLoad") : LS("shUseHere")) + '</button>'
    + (H.gps && pl ? '<button type="button" class="lfbtn g" id="lf_shback" onclick="lfShBack()">' + E(pl.name) + '</button>' : '')
    + '<button type="button" class="lfbtn g" id="lf_shplace" onclick="lfShPlace()">' + E(LS(pl ? "shChange" : "shPick")) + '</button></div>';
  h += '<div class="lfmsg err" id="lf_shgmsg" role="status">' + E(H.gwho === "hp" ? "" : H.gmsg) + '</div></div>';
  // さがす・ようす
  if(o && !res && st !== 1 && st !== 3 && st !== 4) h += '<button type="button" class="lfbtn lfshgo" id="lf_shfind" onclick="lfShFind()">' + E(LS("shFind")) + '</button>';
  if(busy) h += '<div class="lfst" id="lf_shst" role="status">' + E(LS("shLoad")) + '</div>';
  if(st === 4) h += '<div class="lfst" id="lf_shnodata" role="status">' + E(LS("shNoData")) + '</div>';
  if(st === 3) h += '<div class="lfst err" id="lf_sherr" role="status">' + E(LS("shErr")) + '</div>' + (res ? '' : '<button type="button" class="lfbtn" id="lf_shretry" onclick="lfShFind(1)">' + E(L("qkRetry")) + '</button>');
  if(res){
    if(!live || (st === 3 && !live.here)) h += '<p class="lfgot" id="lf_shsaved">' + put(E(LS("shSaved")), { t:tm(new Date(res.at).toISOString()) }) + '</p>';
    var n = H.all ? res.list.length : Math.min(res.list.length, SH_FIRST), lm = shDay(res.lm);
    h += '<div class="lfbar" id="lf_shbar"><span class="lfshcount" id="lf_shcount" role="status">' + (res.list.length ? put(E(LS("shCount")), { n:String(res.list.length) }) : '') + '</span><button type="button" class="lfchip lfref" id="lf_shref" onclick="lfShFind(1)"' + (busy ? ' aria-disabled="true"' : '') + '>' + E(L("qkRef")) + '</button></div>';
    h += '<div id="lf_shlist">' + (res.list.length ? res.list.slice(0, n).map(shItem).join("") : '<div class="lfst" id="lf_shnone">' + put(E(LS("shNone")), { km:String(SH_CAP) }) + '</div>') + '</div>';
    if(res.list.length > n) h += '<button type="button" class="lfmore" id="lf_shmore" onclick="lfShAll()">' + E(L("qkShow")) + '</button>';
    if(lm) h += '<p class="lfgot" id="lf_shdata" style="margin-top:8px">' + put(E(LS("shData")), { d:'<span dir="ltr">' + E(lm) + '</span>' }) + '</p>';
    if(live && st !== 3 && (live.here || H.kept)) h += '<p class="lfgot" id="lf_shkeep">' + E(LS(live.here ? "shNoKeep" : "shKept")) + '</p>';
  }
  if(c) h += '<button type="button" class="lfbtn g lfshdel" id="lf_shdel" onclick="lfShDel()">' + E(LS("shDel")) + '</button>';
  h += '<div class="lfts" id="lf_shc"><h3>' + E(LS("shCH")) + '</h3><ul><li id="lf_shc1">' + E(LS("shC1")) + '</li><li id="lf_shc2">' + E(LS("shC2")) + '</li><li id="lf_shc3">' + put(E(LS("shC3")), { r:E(L("qkRef")) }) + '</li><li id="lf_shc4">' + E(LS("shC4")) + '</li></ul></div>';
  h += '<p class="lfp" id="lf_shpriv">' + E(LS("shPriv")) + '</p>' + more("lf_shgsi", SH_URLS.about, LS("shGsi"));
  h += '<p class="lfsrc" id="lf_shsrc">' + put(E(LS("shSrc")), { u:'<a href="' + SH_URLS.list + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + SH_URLS.list + '</a>' }) + '</p>';
  return h;
}
function shFocusId(focus){ var b = document.getElementById("lf_shbody"), cur = document.activeElement, inside = !!(b && cur && b.contains(cur)), lost = !cur || cur === document.body; return focus && (inside || lost) ? focus : inside && cur.id ? cur.id : ""; }
// 描き直しても、フォーカス（キーボード・読み上げの位置）を、なくさない。押したボタンが なくなったら、「更新」→「もう一度」→「近くをさがす」の順で、あるものへ。ほかの所を さわっている人からは、うばわない
function drawSh(focus){
  var b = document.getElementById("lf_shbody"); if(!b) return;
  var keep = shFocusId(focus); b.innerHTML = shBody(); if(!keep) return;
  var ids = [keep, "lf_shref", "lf_shretry", "lf_shfind"];
  for(var i = 0; i < ids.length; i++){ var el = document.getElementById(ids[i]); if(el && !el.disabled){ try { el.focus({ preventScroll:true }); } catch(e){ el.focus(); } return; } }
}
// 1つのタイルを読む（404 = その地域に、データがない）。同じタイルは、この画面を開いている間、おぼえておく（6こまで）
function shGet(k, x, y){
  var u = shUrl(k, x, y); if(H.tiles[u]) return Promise.resolve(H.tiles[u]);
  var ctl = typeof AbortController === "function" ? new AbortController() : null, timer = setTimeout(function(){ if(ctl) ctl.abort(); }, 40000);
  return fetch(u, { credentials:"omit", cache:"no-cache", signal:ctl ? ctl.signal : undefined }).then(function(r){
    if(r.status === 404) return { lm:0, j:{ features:[] } };
    if(!r.ok) throw new Error("status");
    var lm = Date.parse(r.headers.get("last-modified") || ""); return r.json().then(function(j){ return { lm:isNaN(lm) ? 0 : lm, j:j }; });
  }).then(function(v){
    clearTimeout(timer); var a = shClean(v.j, k); if(!a) throw new Error("shape");
    var tile = { lm:v.lm, a:a }; H.tiles[u] = tile; H.order.push(u); while(H.order.length > 6) delete H.tiles[H.order.shift()];
    return tile;
  }, function(e){ clearTimeout(timer); throw e; });
}
function shFind(focus, again){
  var o = shFromNow(); if(!o) { drawSh(focus); return; }
  if(again){ H.tiles = {}; H.order = []; }
  var k = H.k, seq = ++H.seq, key = shOrigin(o.la, o.lo), foc = shFocusId(focus); H.on = true; H.all = false; H.skey = key + "|" + k;
  if(!shInJapan(o.la, o.lo)){ H.st = 4; H.res = null; drawSh(foc); return; }
  H.st = 1; drawSh(foc);
  var t0 = shTile(o.la, o.lo);
  shGet(k, t0[0], t0[1]).then(function(home){
    var r = shRadius(shSort(home.a, o.la, o.lo)), rest = shTiles(o.la, o.lo, r).slice(1);
    return Promise.all(rest.map(function(q){ return shGet(k, q[0], q[1]); })).then(function(more){
      var all = home.a; more.forEach(function(m){ all = all.concat(m.a); });
      var sorted = shSort(all, o.la, o.lo), r2 = Math.min(r, shRadius(sorted));
      return { k:k, o:key, here:!!o.here, at:Date.now(), lm:home.lm, r:r2, list:shPick(sorted, r2) };
    });
  }).then(function(res){
    if(seq !== H.seq) return;
    H.res = res; H.st = 2; H.kept = false;
    if(!res.here){ try { localStorage.setItem(SH_KEY, shCacheJson(shCachePut(shStore(), res.o, res.k, res))); H.kept = true; } catch(e){} }
    drawSh(foc);
  }, function(){ if(seq !== H.seq) return; H.st = 3; drawSh(foc); });
}
// 「今いる場所」「場所を変える」は、2つのカード（避難場所・病院）で同じ場所を使う。who = "hp" は、病院のカードから押したとき。
// 病院のカードから場所を変えたときは、国土地理院へは、何も取りに行かない（避難場所は、そのカードのボタンを押したときだけ さがす）。
function both(who, id){ if(who === "hp"){ drawSh(); drawHp(id); } else { drawHp(); drawSh(id); } }
function fromGo(who, fs, fh){
  if(who === "hp"){ drawSh(); if(shFromNow()) hpFind(fh); else drawHp(fh); return; }
  if(P.on && shFromNow()) hpFind(""); else drawHp();
  if(fs === "lf_shhere" || (H.on && shFromNow())) shFind(fs); else drawSh(fs);
}
function shHere(who){
  who = who === "hp" ? "hp" : ""; var id = who ? "lf_hphere" : "lf_shhere";
  if(H.gb) return;
  H.gwho = who;
  if(typeof navigator === "undefined" || !navigator.geolocation){ H.gmsg = t("locFail"); both(who, id); return; }
  H.gb = true; H.gmsg = ""; both(who); var seq = ++H.gseq, done = false;
  var end = function(pos, denied){
    if(done || seq !== H.gseq) return; done = true; clearTimeout(guard); H.gb = false;
    var la = pos && pos.coords ? Number(pos.coords.latitude) : NaN, lo = pos && pos.coords ? Number(pos.coords.longitude) : NaN;
    if(isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180){ H.gps = { la:Math.round(la * 1e5) / 1e5, lo:Math.round(lo * 1e5) / 1e5 }; H.seq++; P.seq++; fromGo(who, id, id); }
    else { H.gmsg = t(denied ? "locDenied" : "locFail"); both(who, id); }
  };
  var guard = setTimeout(function(){ end(null, false); }, 30000);
  try { navigator.geolocation.getCurrentPosition(function(p){ end(p, false); }, function(e){ end(null, !!e && e.code === 1); }, { enableHighAccuracy:true, timeout:20000, maximumAge:60000 }); } catch(e){ end(null, false); }
}
function fromReset(){ H.gps = null; H.gseq++; H.gb = false; H.gmsg = ""; H.seq++; H.skey = ""; H.res = null; P.seq++; }
function backGo(who){ who = who === "hp" ? "hp" : ""; fromReset(); fromGo(who, "lf_shplace", "lf_hpplace"); }
function placeGo(who){ fromReset(); var o = shPlace(); H.want = o ? shOrigin(o.la, o.lo) : ""; H.who = who === "hp" ? "hp" : ""; placeOpen(); }
root.lfShKind = function(k){ if(!shKind(k) || H.k === k) return; H.k = k; H.all = false; H.seq++; if(H.on && shFromNow()) shFind("lf_shk_" + k); else drawSh("lf_shk_" + k); };
root.lfShFind = function(again){ var o = shFromNow(); if(o && H.st === 1 && H.skey === shOrigin(o.la, o.lo) + "|" + H.k) return; shFind("", !!again); };
root.lfShAll = function(){ H.all = true; drawSh(); var el = document.getElementById("lf_sh_" + SH_FIRST); if(el){ el.setAttribute("tabindex", "-1"); el.focus(); } };
root.lfShHere = function(){ shHere(""); };
root.lfShBack = function(){ backGo(""); };
root.lfShPlace = function(){ placeGo(""); };
root.lfShDel = function(){ try { localStorage.removeItem(SH_KEY); } catch(e){} H.kept = false; drawSh("lf_shplace"); };
root.lifeShState = function(){ var o = shFromNow(); return { k:H.k, st:o && H.skey === shOrigin(o.la, o.lo) + "|" + H.k ? H.st : 0, on:H.on, all:H.all, gps:!!H.gps, n:H.res ? H.res.list.length : -1, r:H.res ? H.res.r : 0, here:!!(H.res && H.res.here), kept:H.kept, tiles:H.order.slice() }; };
// ---------- 外国語で受診できる病院 ----------
// データは、このアプリの /life/hosp-index.json（全国の位置と、しぼりこみ用の印）と /life/hosp-NN.json（都道府県ごとの中身）。
// 利用者の場所は、どこにも送らない（近い順は、スマホの中で計算する）。場所は、「近くの避難場所」と同じもの（礼拝の場所か、1回だけの「今いる場所」）。何も保存しない。
var P = { on:false, st:0, seq:0, key:"", lg:"", kd:-1, h24:false, all:false, res:null, ix:null, ixp:null, pf:{}, pfp:{} };   // st: 0 まだ / 1 さがしている / 2 できた / 3 だめ / 4 日本の外
function LP(k){ var d = HPL[lang] || HPL.en; return d[k] != null ? d[k] : HPL.en[k]; }
function hpKey(o){ return shOrigin(o.la, o.lo) + "|" + P.lg + "|" + P.kd + "|" + (P.h24 ? 1 : 0); }
function hpMyPref(){ try { var j = !H.gps && prayerLoc && prayerLoc.jc, n = j ? Number(j[0]) : 0; return n >= 1 && n <= 47 && n === Math.floor(n) ? n : 0; } catch(e){ return 0; } }
function hpJson(u){
  var ctl = typeof AbortController === "function" ? new AbortController() : null, timer = setTimeout(function(){ if(ctl) ctl.abort(); }, 25000);
  return fetch(u, { signal:ctl ? ctl.signal : undefined }).then(function(r){ if(!r.ok) throw new Error("status"); return r.json(); }).then(function(j){ clearTimeout(timer); return j; }, function(e){ clearTimeout(timer); throw e; });
}
function hpLoadIx(){
  if(P.ix) return Promise.resolve(P.ix);
  if(!P.ixp) P.ixp = hpJson(HP_BASE + "index.json?v=" + HP_VER).then(function(j){ var ix = hpIndex(j); if(!ix) throw new Error("shape"); P.ix = ix; return ix; }).catch(function(e){ P.ixp = null; throw e; });
  return P.ixp;
}
function hpLoadPref(ix, p){
  if(P.pf[p]) return Promise.resolve(P.pf[p]);
  if(!P.pfp[p]) P.pfp[p] = hpJson(HP_BASE + pad(p) + ".json?v=" + HP_VER).then(function(j){ var l = hpPref(j, p, ix.cnt[p - 1], ix.b); if(!l){ if(P.ix === ix){ P.ix = null; P.ixp = null; P.pf = {}; P.pfp = {}; } throw new Error("shape"); } if(P.ix === ix) P.pf[p] = l; return l; }).catch(function(e){ P.pfp[p] = null; throw e; });
  return P.pfp[p];
}
function hpFind(focus){
  var o = shFromNow(); if(!o){ drawHp(focus); return; }
  var seq = ++P.seq, key = hpKey(o), foc = hpFocusId(focus); P.on = true; P.all = false; P.key = key;
  if(!shInJapan(o.la, o.lo)){ P.st = 4; P.res = null; drawHp(foc); return; }
  P.st = 1; drawHp(foc);
  var f = { lg:P.lg, kd:P.kd, h24:P.h24 }, me = hpMyPref();
  hpLoadIx().then(function(ix){
    var r = hpNear(ix, o.la, o.lo, f), need = {}, extra = me ? r.nopos.filter(function(i){ return hpWhere(ix, i)[0] === me; }) : [];
    r.near.forEach(function(x){ need[hpWhere(ix, x.i)[0]] = 1; }); extra.forEach(function(i){ need[hpWhere(ix, i)[0]] = 1; });
    var ps = Object.keys(need).map(Number);
    return Promise.all(ps.map(function(q){ return hpLoadPref(ix, q); })).then(function(ls){
      var by = {}; ps.forEach(function(q, k){ by[q] = ls[k]; });
      var get = function(i){ var w = hpWhere(ix, i); return (by[w[0]] || [])[w[1]] || null; };
      return { key:key, pub:ix.pub, od:ix.od, list:r.near.map(function(x){ return { r:get(x.i), d:x.d, ap:x.ap }; }).filter(function(x){ return x.r; }), nopos:extra.map(get).filter(Boolean) };
    });
  }).then(function(res){ if(seq !== P.seq) return; P.res = res; P.st = 2; drawHp(foc); }, function(){ if(seq !== P.seq) return; P.st = 3; drawHp(foc); });
}
function hpItem(x, i, np){
  var r = x.r, tel = hpTel(r.t), web = hpWeb(r, ja()), lg = hpCodes(r.g), ext = ' <span aria-hidden="true">↗</span><span class="lfsr">' + E(L("ext")) + '</span>', jp = function(s, pre){ return '<span' + (pre ? ' class="lfhppre"' : '') + ' lang="ja" dir="ltr">' + E(s) + '</span>'; };
  var h = '<div class="lfsh lfhp" id="' + (np ? "lf_hpn_" : "lf_hp_") + i + '"><span class="lfshd' + (np ? ' np' : '') + '" dir="ltr">' + (np ? '—' : E(hpDistText(x.d, x.ap))) + '</span><div class="lfqx"><span class="lfqp lfja" lang="ja" dir="ltr">' + E(r.n) + '</span>';
  if(r.e) h += '<span class="lfqm lfja lfhpe" lang="en" dir="ltr">' + E(r.e) + '</span>';
  h += '<span class="lfqm lfhptags">' + (r.k <= 2 ? '<span class="lfhptag">' + E(LP("hpK" + r.k)) + '</span>' : '') + (r.h ? '<span class="lfhptag on">' + E(LP("hp24")) + '</span>' : '') + '</span>';
  h += '<span class="lfqm lfhplg"><b>' + E(LP("hpLangs")) + '</b> ' + (lg.length ? lg.map(function(c){ return '<span lang="' + c.toLowerCase() + '">' + E(hpLangName(c)) + '</span>'; }).join(" ・ ") : E(LP("hpNoLang"))) + '</span>';
  if(r.a) h += '<span class="lfqm lfja lfhpa" lang="ja" dir="ltr">' + E(r.a) + '</span>';
  if(r.b && !ja()) h += '<span class="lfqm lfja lfhpb" lang="en" dir="ltr">' + E(r.b) + '</span>';
  if(r.o) h += '<span class="lfqm lfhpo"><b>' + E(LP("hpHours")) + '</b> ' + jp(r.o, 1) + '</span>';
  h += '<div class="lfhpbtn">';
  if(tel) h += '<a class="lfshmap lfhpcall" id="' + (np ? "lf_hpnt_" : "lf_hpt_") + i + '" href="tel:' + tel + '" aria-label="' + E(LP("hpCall") + " " + r.t) + '"><span aria-hidden="true">☎</span> <span dir="ltr">' + E(r.t) + '</span></a>';
  else if(r.t) h += '<span class="lfqm lfhpt" dir="ltr">☎ ' + E(r.t) + '</span>';
  h += '<a class="lfshmap" id="' + (np ? "lf_hpnm_" : "lf_hpm_") + i + '" href="' + E(hpMapUrl(r)) + '" target="_blank" rel="noopener noreferrer">' + E(LS("shMap")) + ext + '</a>';
  if(web) h += '<a class="lfshmap" id="' + (np ? "lf_hpnw_" : "lf_hpw_") + i + '" href="' + E(web) + '" target="_blank" rel="noopener noreferrer">' + E(LP("hpWeb")) + ext + '</a>';
  h += '</div>';
  var d = '', cards = r.c.map(hpCard); if(r.cx && r.cx !== "○") cards.push(r.cx);
  if(r.hx) d += '<p><b>' + E(LP("hp24")) + '</b>' + jp(r.hx, 1) + '</p>';
  if(r.d) d += '<p><b>' + E(LP("hpDept")) + '</b>' + jp(r.d, 1) + '</p>';
  r.s.forEach(function(s){ d += '<p><b>' + E(LP("hpS" + s[0])) + '</b>' + (s[1] ? jp(s[1], 1) : '') + '</p>'; });
  if(r.em) d += '<p><b>' + E(LP("hpEm")) + '</b>' + jp(r.em, 1) + '</p>';
  if(cards.length) d += '<p><b>' + E(LP("hpCards")) + '</b>' + jp(cards.join(" ・ "), 1) + '</p>';
  if(r.q) d += '<p><b>' + E(LP("hpPay")) + '</b>' + jp(r.q, 1) + '</p>';
  if(d) h += '<details class="lfhpd" id="' + (np ? "lf_hpnd_" : "lf_hpd_") + i + '"><summary>' + E(LP("hpMore")) + '</summary>' + d + '</details>';
  return h + '</div></div>';
}
function hpBody(){
  var o = shFromNow(), pl = shPlace(), key = o ? hpKey(o) : "", res = P.res && P.res.key === key ? P.res : null, st = o && P.key === key ? P.st : 0;
  var h = '<label class="lflb" for="lf_hplg">' + E(LP("hpLang")) + '</label><div class="lfrow"><select class="lfin" id="lf_hplg" onchange="lfHpLang(this.value)"><option value="">' + E(LP("hpAny")) + '</option>'
    + HP_LANGS.map(function(x){ return '<option value="' + x[0] + '" lang="' + x[0].toLowerCase() + '"' + (P.lg === x[0] ? ' selected' : '') + '>' + E(x[1]) + '</option>'; }).join("") + '</select></div>';
  var chip = function(id, on, call, text){ return '<button type="button" class="lfchip" id="' + id + '" aria-pressed="' + on + '" onclick="' + call + '">' + E(text) + '</button>'; };
  h += '<div class="lfbar" id="lf_hpk" role="group" aria-label="' + E(LP("hHp")) + '">' + chip("lf_hpk_a", P.kd < 0, "lfHpKind(-1)", L("qkAll")) + chip("lf_hpk_0", P.kd === 0, "lfHpKind(0)", LP("hpK0")) + chip("lf_hpk_1", P.kd === 1, "lfHpKind(1)", LP("hpK1")) + chip("lf_hpk_2", P.kd === 2, "lfHpKind(2)", LP("hpK2")) + chip("lf_hp24", P.h24, "lfHp24()", LP("hp24")) + '</div>';
  // どこから（「近くの避難場所」と、同じ場所）
  h += '<div class="lfshfrom">';
  if(o) h += '<p class="lflb" id="lf_hpfrom">' + (o.here ? E(LS("shFromHere")) : put(E(LS("shFrom")), { p:E(o.name) })) + '</p>';
  else h += '<p class="lfp" id="lf_hpnoplace">' + E(LS("shNoPlace")) + '</p>';
  h += '<div class="lfrow"><button type="button" class="lfbtn g" id="lf_hphere" aria-pressed="' + !!H.gps + '" onclick="lfHpHere()"' + (H.gb ? ' disabled' : '') + '>' + E(H.gb ? LS("shLoad") : LS("shUseHere")) + '</button>'
    + (H.gps && pl ? '<button type="button" class="lfbtn g" id="lf_hpback" onclick="lfHpBack()">' + E(pl.name) + '</button>' : '')
    + '<button type="button" class="lfbtn g" id="lf_hpplace" onclick="lfHpPlace()">' + E(LS(pl ? "shChange" : "shPick")) + '</button></div>';
  h += '<div class="lfmsg err" id="lf_hpgmsg" role="status">' + E(H.gwho === "hp" ? H.gmsg : "") + '</div></div>';
  if(o && st === 0) h += '<button type="button" class="lfbtn lfshgo" id="lf_hpfind" onclick="lfHpFind()">' + E(LS("shFind")) + '</button>';
  if(st === 1) h += '<div class="lfst" id="lf_hpst" role="status">' + E(LS("shLoad")) + '</div>';
  if(st === 4) h += '<div class="lfst" id="lf_hpout" role="status" tabindex="-1">' + E(LP("hpOutJp")) + '</div>';
  if(st === 3) h += '<div class="lfst err" id="lf_hperr" role="status">' + E(LS("shErr")) + '</div><button type="button" class="lfbtn" id="lf_hpretry" onclick="lfHpFind()">' + E(L("qkRetry")) + '</button>';
  if(st === 2 && res){
    var n = P.all ? res.list.length : Math.min(res.list.length, HP_FIRST);
    h += '<div class="lfbar" id="lf_hpbar"><span class="lfshcount" id="lf_hpcount" role="status" tabindex="-1">' + (res.list.length ? put(E(LP("hpCount")), { n:String(res.list.length) }) : '') + '</span></div>';
    if(P.lg && (!res.list.length || res.list[0].d > HP_FAR)) h += '<p class="lfgot" id="lf_hphint">' + E(LP("hpFarHint")) + '</p>';
    h += '<div id="lf_hplist">' + (res.list.length ? res.list.slice(0, n).map(function(x, i){ return hpItem(x, i, false); }).join("") : '<div class="lfst" id="lf_hpnone" tabindex="-1">' + E(LP("hpNone")) + '</div>') + '</div>';
    if(res.list.length > n) h += '<button type="button" class="lfmore" id="lf_hpmore" onclick="lfHpAll()">' + E(L("qkShow")) + '</button>';
    if(res.nopos.length) h += '<p class="lflb" id="lf_hpnp" style="margin-top:14px">' + E(LP("hpNoPos")) + '</p><div id="lf_hpnplist">' + res.nopos.map(function(r, i){ return hpItem({ r:r }, i, true); }).join("") + '</div>';
    if(res.pub && res.od) h += '<p class="lfgot" id="lf_hpdata" style="margin-top:8px">' + put(E(LP("hpData")), { d:'<span dir="ltr">' + E(res.pub) + '</span>', o:'<span dir="ltr">' + E(res.od) + '</span>' }) + '</p>';
  }
  h += '<div class="lfts" id="lf_hpc"><h3>' + E(LP("hpCH")) + '</h3><ul>' + [1, 2, 3, 4, 5].map(function(i){ return '<li id="lf_hpc' + i + '">' + E(LP("hpC" + i)) + '</li>'; }).join("") + '</ul></div>';
  h += '<p class="lfp" id="lf_hppriv">' + E(LP("hpPriv")) + '</p>' + more("lf_hpgo", HP_URLS.list, LP("hpOfficial")) + more("lf_hpjnto", HP_URLS.jnto, LP("hpJnto"));
  var a = function(u){ return '<a href="' + u + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + u + '</a>'; };
  return h + '<p class="lfsrc" id="lf_hpsrc">' + put(E(LP("hpSrc")), { u1:a(HP_URLS.list), u2:a(HP_URLS.open) }) + '</p>';
}
function hpFocusId(focus){ var b = document.getElementById("lf_hpbody"), cur = document.activeElement, inside = !!(b && cur && b.contains(cur)), lost = !cur || cur === document.body; return focus && (inside || lost) ? focus : inside && cur.id ? cur.id : ""; }
// 描き直しても、フォーカスを、なくさない（「近くの避難場所」と同じ考え方）。ほかの所を さわっている人からは、うばわない
function drawHp(focus){
  var b = document.getElementById("lf_hpbody"); if(!b) return;
  var keep = hpFocusId(focus); b.innerHTML = hpBody(); if(!keep) return;
  var ids = [keep, "lf_hpretry", "lf_hpfind"].concat(P.res && P.res.list.length ? ["lf_hpcount"] : ["lf_hpnone", "lf_hpout"], ["lf_hplg"]);
  for(var i = 0; i < ids.length; i++){ var el = document.getElementById(ids[i]); if(el && !el.disabled){ try { el.focus({ preventScroll:true }); } catch(e){ el.focus(); } return; } }
}
function hpAgain(focus){ P.seq++; P.all = false; if(P.on && shFromNow()) hpFind(focus); else drawHp(focus); }
root.lfHpFind = function(){ var o = shFromNow(); if(o && P.st === 1 && P.key === hpKey(o)) return; hpFind(""); };
root.lfHpLang = function(v){ v = hpLang(String(v == null ? "" : v)); if(P.lg === v) return; P.lg = v; hpAgain("lf_hplg"); };
root.lfHpKind = function(k){ k = k === 0 || k === 1 || k === 2 ? k : -1; if(P.kd === k) return; P.kd = k; hpAgain("lf_hpk_" + (k < 0 ? "a" : k)); };
root.lfHp24 = function(){ P.h24 = !P.h24; hpAgain("lf_hp24"); };
root.lfHpAll = function(){ P.all = true; drawHp(); var el = document.getElementById("lf_hp_" + HP_FIRST); if(el){ el.setAttribute("tabindex", "-1"); el.focus(); } };
root.lfHpHere = function(){ shHere("hp"); };
root.lfHpBack = function(){ backGo("hp"); };
root.lfHpPlace = function(){ placeGo("hp"); };
root.lifeHpState = function(){ var o = shFromNow(); return { st:o && P.key === hpKey(o) ? P.st : 0, on:P.on, lg:P.lg, kd:P.kd, h24:P.h24, all:P.all, n:P.res ? P.res.list.length : -1, np:P.res ? P.res.nopos.length : -1, ix:!!P.ix, pf:Object.keys(P.pf).map(Number).sort(function(a, b){ return a - b; }) }; };
// ---------- くらしの手続き ----------
// 出入国在留管理庁「生活・就労ガイドブック」をもとにした、短い案内。読むだけ（何も保存しない・何も送らない）。開いた章は、アプリを開きなおすまでの間だけ、おぼえる。
var R = { open:{} };
function LR(k){ var d = PRL[lang] || PRL.en; return d[k] != null ? d[k] : PRL.en[k]; }
function prSec(s){
  var h = '<details class="lfprd" id="lf_pr_' + s.k + '"' + (R.open[s.k] ? ' open' : '') + ' ontoggle="lfPrTog(\'' + s.k + '\',this.open)"><summary id="lf_prs_' + s.k + '">' + E(LR(s.t)) + '</summary><div class="lfprb">';
  s.parts.forEach(function(p, i){
    h += '<h3 class="lfprh" id="lf_prh_' + s.k + i + '">' + E(LR(p[0])) + '</h3><ul class="lfprl">';
    p[1].forEach(function(k){ h += '<li' + (PR_WARN[k] ? ' class="w"' : '') + ' id="lf_' + k + '">' + E(LR(k)) + '</li>'; });
    h += '</ul>';
  });
  h += '<div class="lfprsay" id="lf_prsay_' + s.k + '"><span class="lfprsl">' + E(LR("prShow")) + '</span><span class="lfprsj" lang="ja" dir="ltr">' + E(PR_SAY[s.k]) + '</span>' + (LR(s.say) ? '<span class="lfprsm">' + E(LR(s.say)) + '</span>' : '') + '</div>';
  s.links.forEach(function(l){ h += more("lf_prl_" + l[0], prUrl(l[0], lang), LR(l[1])); });
  return h + '</div></details>';
}
function prBody(){
  return PR_PLAN.map(prSec).join("") + '<p class="lfgot" id="lf_prnote" style="margin-top:10px">' + E(LR("prNote")) + '</p>' + more("lf_prbook", PR_URLS.book, LR("prBookT"))
    + '<p class="lfgot" id="lf_prsrc" style="margin-top:10px">' + E(LR("prSrc")) + '</p>';
}
root.lfPrTog = function(k, on){ if(k === "a" || k === "b" || k === "c") R.open[k] = !!on; };
root.lifePrState = function(){ return { a:!!R.open.a, b:!!R.open.b, c:!!R.open.c }; };
function page(){
  if(H.want !== null){ var o = shPlace(), key = o ? shOrigin(o.la, o.lo) : ""; if(key !== H.want){ var who = H.who; H.want = null; H.who = ""; if(o){ if(H.on && who !== "hp") setTimeout(function(){ shFind(); }, 0); if(P.on) setTimeout(function(){ hpFind(); }, 0); } } }
  if(S.st === 0 || (S.st !== 1 && Date.now() - S.got > 60000)) setTimeout(function(){ if(S.st !== 1) load(); }, 0);
  var h = '<div class="hh" id="lifehead">' + E(pageText("life", "tabLife")) + '</div><p class="lfp" id="lf_lead" style="padding:0 4px">' + E(L("lead")) + '</p>';
  h += '<div class="card lfc" id="lf_em"><h2 class="lfh">' + E(L("hEm")) + '</h2>' + tel("lf_t110", TEL.police, L("em110")) + tel("lf_t119", TEL.fire, L("em119"))
    + tel("lf_thot", TEL.hot, L("emHotT"), L("emHotD"), 1) + tel("lf_t171", TEL.dial171, L("em171T"), L("em171D")) + link("lf_w171", URLS.web171, L("web171T"), L("web171D")) + '</div>';
  h += '<div class="card lfc" id="lf_qk"><h2 class="lfh">' + E(L("hQk")) + '</h2><p class="lfp" id="lf_qknote">' + E(L("qkNote")) + '</p><div id="lf_qkbody">' + qkBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_sh"><h2 class="lfh">' + E(LS("hSh")) + '</h2><p class="lfp" id="lf_shlead">' + E(LS("shLead")) + '</p><div id="lf_shbody">' + shBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_hp"><h2 class="lfh">' + E(LP("hHp")) + '</h2><p class="lfp" id="lf_hplead">' + E(LP("hpLead")) + '</p><div id="lf_hpbody">' + hpBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_zr"><h2 class="lfh">' + E(L("hZr")) + '</h2><p class="lfp" id="lf_zrlead">' + E(L("zrLead")) + '</p><div id="lf_zrbody">' + zrBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_pr"><h2 class="lfh">' + E(LR("hPr")) + '</h2><p class="lfp" id="lf_prlead">' + E(LR("prLead")) + '</p><div id="lf_prbody">' + prBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_ask"><h2 class="lfh">' + E(L("hAsk")) + '</h2>' + tel("lf_tisa", TEL.isa, L("askIsaT"), L("askIsaD"), 1) + tel("lf_tfresc", TEL.fresc, L("askFrT"), L("askFrD"), 1) + '</div>';
  h += '<div class="card lfc" id="lf_gd"><h2 class="lfh">' + E(L("hGd")) + '</h2>' + link("lf_gbook", URLS.book, L("gdBookT"), L("gdBookD")) + link("lf_gportal", URLS.portal, L("gdPortalT")) + link("lf_gjma", URLS.jmaM + jmaLang(lang), L("gdJmaT"), L("gdJmaD")) + '</div>';
  return h;
}
function drawQk(){ var b = document.getElementById("lf_qkbody"); if(b) b.innerHTML = qkBody(); }
function drawZr(){ var b = document.getElementById("lf_zrbody"); if(b) b.innerHTML = zrBody(); }
function load(){
  if(S.st === 1) return;
  S.st = 1; var seq = ++S.seq; drawQk();
  var ctl = typeof AbortController === "function" ? new AbortController() : null, timer = setTimeout(function(){ if(ctl) ctl.abort(); }, 15000);
  var done = function(ok, d){ clearTimeout(timer); if(seq !== S.seq) return; if(ok){ S.d = d; S.st = 2; } else S.st = 3; S.got = Date.now(); drawQk(); };
  fetch("/api/quake", { cache:"no-store", signal:ctl ? ctl.signal : undefined })
    .then(function(r){ if(!r.ok) throw new Error("status"); return r.json(); })
    .then(function(j){ var d = clean(j); if(!d) throw new Error("shape"); done(true, d); })
    .catch(function(){ done(false); });
}
root.lifePage = page;
root.lfLoad = load;
root.lfFilter = function(k){ if(k !== "all" && k !== "i3" && k !== "me") return; S.f = k; S.all = false; drawQk(); var b = document.getElementById("lf_f_" + k); if(b) b.focus(); };
root.lfShowAll = function(){ S.all = true; drawQk(); };
root.lfZrSave = function(){
  var el = document.getElementById("lf_zd"), v = el ? String(el.value || "") : "";
  if(!dateOk(v)){ S.msg = L("zrBad"); S.err = true; drawZr(); var e2 = document.getElementById("lf_zd"); if(e2) e2.focus(); return; }
  try { localStorage.setItem(ZKEY, JSON.stringify({ d:v })); S.msg = L("zrSaved"); S.err = false; } catch(e){ S.msg = L("zrBad"); S.err = true; }
  drawZr();
};
root.lfZrDel = function(){ if(!confirm(L("zrDelQ"))) return; try { localStorage.removeItem(ZKEY); } catch(e){} S.msg = ""; S.err = false; drawZr(); };
root.lifeState = function(){ return { st:S.st, f:S.f, n:S.d ? S.d.q.length : 0, at:S.d ? S.d.at : "", all:S.all }; };
})(typeof window !== "undefined" ? window : this);
