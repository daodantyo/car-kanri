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
//  4. 相談できるところ・国の公式ガイド: 出入国在留管理庁・気象庁のページへのリンクと、電話番号。
// 決まり: 架空の情報を出さない。気象庁の文字を変えない。「安全です」と言わない。
(function(root){
"use strict";
var VER = 2;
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

var API = { VER:VER, WORDS:LFL, SH_WORDS:SHL, SHK:SHK, SH_JA:SH_JA, SH_BASE:SH_BASE, SH_Z:SH_Z, SH_WANT:SH_WANT, SH_FIRST:SH_FIRST, SH_CAP:SH_CAP, SH_KEY:SH_KEY, SH_URLS:SH_URLS, shKind:shKind, shLayer:shLayer, shJaName:shJaName, shInJapan:shInJapan, shKm:shKm, shTile:shTile, shBox:shBox, shBoxKm:shBoxKm, shTiles:shTiles, shUrl:shUrl, shClean:shClean, shSort:shSort, shRadius:shRadius, shPick:shPick, shDist:shDist, shFlags:shFlags, shOrigin:shOrigin, shCacheRead:shCacheRead, shCachePut:shCachePut, shCacheJson:shCacheJson, shDay:shDay, URLS:URLS, TEL:TEL, ZKEY:ZKEY, NEAR:NEAR, lvl:lvl, shTxt:shTxt, jst:jst, dateOk:dateOk, dayNum:dayNum, today:today, daysLeft:daysLeft, monthsBefore:monthsBefore, zrInfo:zrInfo, zrRead:zrRead, clean:clean, filt:filt, tsLevel:tsLevel, fresh:fresh, recent:recent, jmaLang:jmaLang };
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
var H = { k:"04", st:0, skey:"", want:null, seq:0, res:null, on:false, all:false, gps:null, gb:false, gseq:0, gmsg:"", kept:false, tiles:{}, order:[] };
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
  h += '<div class="lfmsg err" id="lf_shgmsg" role="status">' + E(H.gmsg) + '</div></div>';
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
function shHere(){
  if(H.gb) return;
  if(typeof navigator === "undefined" || !navigator.geolocation){ H.gmsg = t("locFail"); drawSh("lf_shhere"); return; }
  H.gb = true; H.gmsg = ""; drawSh(); var seq = ++H.gseq, done = false;
  var end = function(pos, denied){
    if(done || seq !== H.gseq) return; done = true; clearTimeout(guard); H.gb = false;
    var la = pos && pos.coords ? Number(pos.coords.latitude) : NaN, lo = pos && pos.coords ? Number(pos.coords.longitude) : NaN;
    if(isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180){ H.gps = { la:Math.round(la * 1e5) / 1e5, lo:Math.round(lo * 1e5) / 1e5 }; shFind("lf_shhere"); }
    else { H.gmsg = t(denied ? "locDenied" : "locFail"); drawSh("lf_shhere"); }
  };
  var guard = setTimeout(function(){ end(null, false); }, 30000);
  try { navigator.geolocation.getCurrentPosition(function(p){ end(p, false); }, function(e){ end(null, !!e && e.code === 1); }, { enableHighAccuracy:true, timeout:20000, maximumAge:60000 }); } catch(e){ end(null, false); }
}
root.lfShKind = function(k){ if(!shKind(k) || H.k === k) return; H.k = k; H.all = false; H.seq++; if(H.on && shFromNow()) shFind("lf_shk_" + k); else drawSh("lf_shk_" + k); };
root.lfShFind = function(again){ var o = shFromNow(); if(o && H.st === 1 && H.skey === shOrigin(o.la, o.lo) + "|" + H.k) return; shFind("", !!again); };
root.lfShAll = function(){ H.all = true; drawSh(); var el = document.getElementById("lf_sh_" + SH_FIRST); if(el){ el.setAttribute("tabindex", "-1"); el.focus(); } };
root.lfShHere = shHere;
root.lfShBack = function(){ H.gps = null; H.gseq++; H.gb = false; H.gmsg = ""; H.seq++; H.skey = ""; H.res = null; if(H.on && shFromNow()) shFind("lf_shplace"); else drawSh("lf_shplace"); };
root.lfShPlace = function(){ H.gps = null; H.gseq++; H.gb = false; H.gmsg = ""; H.seq++; H.skey = ""; H.res = null; var o = shPlace(); H.want = o ? shOrigin(o.la, o.lo) : ""; placeOpen(); };
root.lfShDel = function(){ try { localStorage.removeItem(SH_KEY); } catch(e){} H.kept = false; drawSh("lf_shplace"); };
root.lifeShState = function(){ var o = shFromNow(); return { k:H.k, st:o && H.skey === shOrigin(o.la, o.lo) + "|" + H.k ? H.st : 0, on:H.on, all:H.all, gps:!!H.gps, n:H.res ? H.res.list.length : -1, r:H.res ? H.res.r : 0, here:!!(H.res && H.res.here), kept:H.kept, tiles:H.order.slice() }; };
function page(){
  if(H.want !== null){ var o = shPlace(), key = o ? shOrigin(o.la, o.lo) : ""; if(key !== H.want){ H.want = null; if(H.on && o) setTimeout(function(){ shFind(); }, 0); } }
  if(S.st === 0 || (S.st !== 1 && Date.now() - S.got > 60000)) setTimeout(function(){ if(S.st !== 1) load(); }, 0);
  var h = '<div class="hh" id="lifehead">' + E(pageText("life", "tabLife")) + '</div><p class="lfp" id="lf_lead" style="padding:0 4px">' + E(L("lead")) + '</p>';
  h += '<div class="card lfc" id="lf_em"><h2 class="lfh">' + E(L("hEm")) + '</h2>' + tel("lf_t110", TEL.police, L("em110")) + tel("lf_t119", TEL.fire, L("em119"))
    + tel("lf_thot", TEL.hot, L("emHotT"), L("emHotD"), 1) + tel("lf_t171", TEL.dial171, L("em171T"), L("em171D")) + link("lf_w171", URLS.web171, L("web171T"), L("web171D")) + '</div>';
  h += '<div class="card lfc" id="lf_qk"><h2 class="lfh">' + E(L("hQk")) + '</h2><p class="lfp" id="lf_qknote">' + E(L("qkNote")) + '</p><div id="lf_qkbody">' + qkBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_sh"><h2 class="lfh">' + E(LS("hSh")) + '</h2><p class="lfp" id="lf_shlead">' + E(LS("shLead")) + '</p><div id="lf_shbody">' + shBody() + '</div></div>';
  h += '<div class="card lfc" id="lf_zr"><h2 class="lfh">' + E(L("hZr")) + '</h2><p class="lfp" id="lf_zrlead">' + E(L("zrLead")) + '</p><div id="lf_zrbody">' + zrBody() + '</div></div>';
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
