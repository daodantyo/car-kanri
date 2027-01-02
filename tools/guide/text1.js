// くらしの読みもの: 本文（1/2）。食べもの・お祈り・メッカの方角・ラマダン。
// 書き方: [日本語, English]。D は build.js が渡す道具（表や計算）。事実を直すときは、下の「参考」のページで確かめる。
module.exports = [
{ slug:"food-labels", ico:"n-halal", src:["caaAllergy","caaAdditive"],
  t:["日本の食品の袋の見方：豚・お酒・動物の言葉 29","How to read Japanese food labels: 29 words for pork, alcohol and animal ingredients"],
  s:["日本の食品の袋の見方","Reading Japanese food labels"], k:["豚・お酒・動物の言葉 29","29 words: pork, alcohol, animal"], c:["食べもの","Food"],
  d:["日本のスーパーやコンビニの食品の袋で、豚・お酒・動物から作る原材料を見つける方法。言葉29の一覧と、お店で聞くときの日本語。","Find pork, alcohol and animal ingredients on Japanese supermarket and convenience-store labels: 29 words with readings, and what to say to shop staff."],
  b:D=>[`
<div class="box"><p>日本のスーパーやコンビニの食品には、うらに「<b>原材料名（げんざいりょうめい）</b>」という欄があります。ここに、使ったものが書いてあります。日本語が読めなくても、いくつかの言葉の形をおぼえると、避けたいものを見つけやすくなります。</p></div>
<h2>1. 「原材料名」を、前から読む</h2>
<p>原材料は、<b>重さの多いものから順</b>に書きます。はじめのほうにあるものほど、たくさん入っています。たとえば、クッキーの袋には、こう書いてあります。</p>
<div class="lab">原材料名：小麦粉（国内製造）、砂糖、<mark>ショートニング</mark>、卵、<mark>洋酒</mark> ／ <mark>乳化剤</mark>、香料</div>
<p>「<b>／</b>」のうしろは、食品添加物です。上の例では、黄色の3つが、確かめたい言葉です。「ショートニング」と「乳化剤」は、植物から作ることも、動物から作ることもあります。「洋酒」は、お酒です。</p>
<h2>2. 豚から作るもの</h2><p>「豚」という漢字と、カタカナの「ポーク」は、いちばん先におぼえたい言葉です。</p>${D.words("a")}
<h2>3. お酒（アルコール）</h2><p>料理に使うお酒のほかに、しょうゆ・みそ・めんなどに、長持ちさせるための「酒精」が入っていることがあります。お菓子の「洋酒」も、見落としやすい言葉です。</p>${D.words("b")}
<h2>4. 動物から作ることがあるもの</h2><p>何から作ったか、袋に書いていないことが多い言葉です。「植物由来」「大豆由来」と書いてあれば、植物から作ったものです。わからないときは、作った会社に聞きます。会社の電話番号は、同じ袋に書いてあります。</p>${D.words("c")}
<h2>5. 書いていなくても、安心とはかぎりません</h2>
<ul><li>アレルギーの表示で、「豚肉」と「ゼラチン」は、書くことが<b>すすめられている</b>ものです。かならず書く決まりではありません。</li><li>作るとちゅうで使っただけの添加物（加工助剤）は、書かなくてよいことがあります。</li><li>同じ名前の商品でも、中身が変わることがあります。いつも買うものでも、ときどき見直してください。</li></ul>
<h2>6. お店で聞くときの日本語</h2>
${D.table(["日本語","読み方"],[["これに、豚は入っていますか？","Kore ni, buta wa haitte imasu ka?"],["お酒は入っていますか？","Osake wa haitte imasu ka?"],["ゼラチンは、何から作っていますか？","Zerachin wa, nani kara tsukutte imasu ka?"],["ハラールの食品はありますか？","Harāru no shokuhin wa arimasu ka?"],["豚肉と、お酒は、食べられません。","Butaniku to, osake wa, taberaremasen."]])}
<p>外で食べるときは、スープ・ソース・だしも聞いてください。「肉は入っていません」と言われても、豚の骨や脂で味をつけていることがあります。</p>
<h2>7. アプリで、さがす</h2><p>このサイトのアプリには、袋の文を貼りつけると、上の言葉をさがしてくれるページがあります（「ハラールの店」→「原材料の言葉」）。10の言葉で使えます。</p>
<div class="note">⚠️ この一覧は、目安です。ハラールかどうかを、このサイトが決めることはありません。わからないときは、作った会社に聞くか、ハラールの認証マークを確かめてください。</div>`,`
<div class="box"><p>Packaged food sold in Japanese supermarkets and convenience stores has a box on the back called <b lang="ja">原材料名</b> (<i>genzairyōmei</i>, “ingredients”). Even if you cannot read Japanese, learning the shape of a few words makes it much easier to spot what you want to avoid.</p></div>
<h2>1. Read the ingredients from the beginning</h2>
<p>Ingredients are listed <b>in order of weight, heaviest first</b>. A packet of cookies might say:</p>
<div class="lab" lang="ja">原材料名：小麦粉（国内製造）、砂糖、<mark>ショートニング</mark>、卵、<mark>洋酒</mark> ／ <mark>乳化剤</mark>、香料</div>
<p>Everything after the slash “<b>／</b>” is a food additive. In this example the three yellow words are worth checking: shortening and emulsifier can come from plants or from animals, and <span lang="ja">洋酒</span> is liquor.</p>
<h2>2. Made from pork</h2><p>The character <b lang="ja">豚</b> (pig) and the word <b lang="ja">ポーク</b> (pork) are the first two to remember.</p>${D.words("a")}
<h2>3. Alcohol</h2><p>Besides cooking wine, soy sauce, miso and noodles sometimes contain a little <span lang="ja">酒精</span> (alcohol) to keep them fresh. <span lang="ja">洋酒</span> (liquor) in cakes and sweets is easy to miss.</p>${D.words("b")}
<h2>4. May be made from animals</h2><p>For these words the label often does not say what the ingredient was made from. If you see <span lang="ja">植物由来</span> (from plants) or <span lang="ja">大豆由来</span> (from soy), it is plant-based. If you are not sure, ask the maker; the phone number is printed on the same package.</p>${D.words("c")}
<h2>5. “Not written” does not always mean “not inside”</h2>
<ul><li>In Japan’s allergy labelling, pork and gelatin are items makers are <b>encouraged</b> to show. It is not compulsory.</li><li>Additives used only during processing (processing aids) may be left off the label.</li><li>A recipe can change while the product name stays the same, so look again from time to time, even at things you buy every week.</li></ul>
<h2>6. What to say in a shop</h2>
${D.table(["Japanese","How to say it","Meaning"],[["これに、豚は入っていますか？","Kore ni, buta wa haitte imasu ka?","Is there pork in this?"],["お酒は入っていますか？","Osake wa haitte imasu ka?","Is there alcohol in it?"],["ゼラチンは、何から作っていますか？","Zerachin wa, nani kara tsukutte imasu ka?","What is the gelatin made from?"],["ハラールの食品はありますか？","Harāru no shokuhin wa arimasu ka?","Do you have halal food?"],["豚肉と、お酒は、食べられません。","Butaniku to, osake wa, taberaremasen.","I cannot have pork or alcohol."]],1)}
<p>When you eat out, ask about the soup, the sauce and the stock too. A dish described as having “no meat” may still be flavoured with pork bones or lard.</p>
<h2>7. Search with the app</h2><p>Our app has a page where you can paste the text of a label and it looks for all the words above (“Halal food” → “Ingredient words”). It works in 10 languages.</p>
<div class="note">⚠️ This list is only a guide. This site does not decide whether something is halal. If you are not sure, ask the maker or look for a halal certification mark.</div>`] },

{ slug:"prayer-times", ico:"n-salah", src:[],
  t:["日本のお祈りの時間 2027年：8つの都市の月ごとの表","Prayer times in Japan 2027: monthly tables for 8 cities"],
  s:["日本のお祈りの時間","Prayer times in Japan"], k:["2027年。8つの都市の、月ごとの表","2027 tables for 8 cities"], c:["お祈り","Prayer"],
  d:["札幌・仙台・東京・名古屋・大阪・広島・福岡・那覇の、2027年のお祈りの時間（ファジュル・ズフル・アスル・マグリブ・イシャー）を、月ごとの表にしました。","Fajr, Dhuhr, Asr, Maghrib and Isha times for Sapporo, Sendai, Tokyo, Nagoya, Osaka, Hiroshima, Fukuoka and Naha in 2027, month by month."],
  b:D=>[`
<div class="box"><p>日本は、南北にも東西にも長い国です。季節と、住んでいる町で、お祈りの時間が大きく変わります。東京のファジュルは、6月は${D.pt("東京",6,"fajr")}ごろ、1月は${D.pt("東京",1,"fajr")}ごろ。同じ日でも、福岡のズフルは、東京より${D.diff("福岡","東京")}分ほどおそくなります。</p></div>
<h2>表の見方</h2><ul><li>それぞれの月の<b>15日</b>の時刻です。月のはじめと終わりでは、10分から20分くらいちがうことがあります。</li><li>ファジュルは、「日の出」の前までです。</li><li>日本には、夏時間（サマータイム）はありません。1年中、同じ時計で見られます。</li></ul>
${D.cities.map(c=>`<h2>${c.ja}</h2>${D.pray(c)}`).join("")}
<h2>計算のしかた</h2><p>太陽の位置から計算しています。ファジュルは太陽が地平線の下18度、イシャーは17度のときです（ムスリム世界連盟の方法と同じ角度）。アスルは、ものの影の長さが、「そのものの高さ＋正午の影」と同じになる時刻です。ハナフィー派の計算では、アスルは、これよりおそくなります。モスクの表とは、数分ちがうことがあります。モスクに行くときは、そのモスクの時間に合わせてください。</p>
<h2>仕事や学校の日に、時間を見つける</h2><ul><li><b>ズフル</b>は、町と月によって、11時20分ごろから12時45分ごろに始まります。昼休みに、お祈りしやすい時間です。</li><li><b>冬のアスル</b>は、始まるのが早く、マグリブまでが短いです。12月の東京では、${D.pt("東京",12,"asr")}から${D.pt("東京",12,"maghrib")}までです。午後の休けいの時間を、先に相談しておくと安心です。</li><li><b>夏のイシャー</b>は、20時半をすぎる所があります。次の日のファジュルも早いので、寝る時間を考えてください。</li></ul>
<p>会社や学校で、場所を借りたいときは、「<b>5分だけ、静かな場所を借りてもいいですか？ お祈りをします。</b>」と聞くと、伝わりやすいです。空港や大きな駅、商業施設には、祈祷室（きとうしつ）がある所もあります。</p>
<div class="note">今日の、あなたの町の時刻は、アプリの「お祈り」で見られます。時間になると、通知で知らせることもできます。</div>`,`
<div class="box"><p>Japan is long both north–south and east–west, so prayer times change a lot with the season and the city. In Tokyo, Fajr begins around ${D.pt("東京",6,"fajr")} in June and around ${D.pt("東京",1,"fajr")} in January. On the same day, Dhuhr in Fukuoka is about ${D.diff("福岡","東京")} minutes later than in Tokyo.</p></div>
<h2>How to read the tables</h2><ul><li>Times are for the <b>15th</b> of each month. At the start or end of a month they can differ by 10 to 20 minutes.</li><li>Fajr ends at sunrise.</li><li>Japan has no daylight saving time, so the same clock applies all year.</li></ul>
${D.cities.map(c=>`<h2>${c.en}</h2>${D.pray(c)}`).join("")}
<h2>How the times are calculated</h2><p>They are worked out from the position of the sun. Fajr is when the sun is 18° below the horizon and Isha when it is 17° below (the same angles as the Muslim World League method). Asr begins when an object’s shadow equals its own height plus its noon shadow; in the Hanafi calculation Asr begins later. Mosque timetables may differ by a few minutes. When you pray at a mosque, follow that mosque’s times.</p>
<h2>Finding time on work and school days</h2><ul><li><b>Dhuhr</b> starts between about 11:20 and 12:45, depending on the city and month, so it usually fits into a lunch break.</li><li><b>Asr in winter</b> comes early and is short: in Tokyo in December it lasts from ${D.pt("東京",12,"asr")} to ${D.pt("東京",12,"maghrib")}. It helps to agree on an afternoon break in advance.</li><li><b>Isha in summer</b> can be after 20:30, and the next Fajr is early, so plan your sleep.</li></ul>
<p>To ask for a place at work or school, you can say: <b lang="ja">「5分だけ、静かな場所を借りてもいいですか？ お祈りをします。」</b> (<i>Gofun dake, shizuka na basho o karite mo ii desu ka? Oinori o shimasu.</i> — “May I use a quiet place for just five minutes? I would like to pray.”) Some airports, large stations and shopping centres have a prayer room, <span lang="ja">祈祷室</span> (<i>kitōshitsu</i>).</p>
<div class="note">For today’s times in your own city, open “Prayer” in the app. It can also send a notification when the time comes.</div>`] },

{ slug:"qibla", ico:"n-qibla", src:[],
  t:["日本からメッカの方角（キブラ）：都市ごとの角度と、3つの調べ方","Qibla direction from Japan: angles for 8 cities and 3 ways to find it"],
  s:["日本からメッカの方角","Qibla direction from Japan"], k:["都市ごとの角度と、3つの調べ方","Angles by city, 3 ways to find it"], c:["お祈り","Prayer"],
  d:["日本からメッカは、西北西の方角です。札幌から那覇まで、8つの都市の角度と距離。方位磁石・太陽・アプリで調べる方法。","From Japan, Mecca is to the west-northwest. Angles and distances for 8 cities, and how to find the qibla with a compass, the sun or an app."],
  b:D=>[`
<div class="box"><p>日本からメッカのカアバは、<b>西より少し北（西北西）</b>の方角です。まっすぐ西ではありません。地球は丸いので、いちばん近い道は、中国や中央アジアのほうを通るからです。</p></div>
<h2>都市ごとの角度</h2><p>角度は、真北を0度として、右回り（東が90度、南が180度、西が270度）に数えます。</p>${D.qibla()}
<h2>調べ方 1：方位磁石</h2><p>方位磁石の「北」は、本当の北と、少しちがいます。日本では、<b>西へ数度から10度ほど</b>ずれています。そのため、方位磁石で見るときは、上の表の角度に、ずれの分を足します。たとえば東京では、ずれが約8度なので、${Math.round(D.qb("東京"))}＋8＝<b>約${Math.round(D.qb("東京"))+8}度</b>です。</p><ul><li>スマホの方位磁石は、設定で「真北」を選べるものがあります。そのときは、足さずに、表の角度をそのまま使います。</li><li>鉄の机・パソコン・車の中では、針がくるいます。はなれた所で、2回見てください。</li></ul>
<h2>調べ方 2：太陽</h2><p>太陽は、ズフルのはじまりのころ、真南にあります。南を向いて立つと、<b>右手が西</b>です。そこから、北のほうへ、東京では約${Math.round(D.qb("東京")-270)}度、福岡では約${Math.round(D.qb("福岡")-270)}度、向きを変えると、メッカの方角です。にぎりこぶしを、まっすぐ前にのばした幅が、およそ10度です。</p>
<p>もっと正確に分かる日が、1年に2回あります。太陽が、カアバのちょうど真上に来る日です。そのとき、<b>太陽の見える方角が、そのままメッカの方角</b>です。</p>${D.table(["日にち（2027年）","日本の時刻"],[["5月27日・28日","18時18分ごろ"],["7月15日・16日","18時27分ごろ"]])}<p>日本では夕方で、太陽は低い所にあります。西がひらけた場所で見てください。太陽を、じかに見つめるのは、目にあぶないので、棒や、建物のかげを使います。<b>影ののびる方向の、ちょうど反対側</b>がメッカです。</p>
<h2>調べ方 3：アプリ</h2><p>このサイトのアプリの「キブラ」では、都市をえらぶか、現在地を使うと、角度と距離が出ます。方位磁石があるスマホでは、向きを合わせると、知らせてくれます。</p>
<h2>部屋で、おぼえておく</h2><p>引っ越したら、一度だけ正確に調べて、窓や本だなを目じるしにしておくと、毎日らくです。地図のアプリで自分の家を出して、上を北にすると、窓の向きが分かります。ホテルでは、フロントに「<b>西は、どちらですか？</b>（Nishi wa, dochira desu ka?）」と聞くのも、よい方法です。</p>
<div class="note">角度と距離は、地球を球として計算した目安です。モスクでは、そのモスクの向きに合わせてください。</div>`,`
<div class="box"><p>From Japan, the Kaaba in Mecca lies <b>a little north of west (west-northwest)</b>, not due west. The Earth is round, and the shortest path runs over China and Central Asia.</p></div>
<h2>Angles by city</h2><p>Angles are measured clockwise from true north (east is 90°, south 180°, west 270°).</p>${D.qibla()}
<h2>Method 1: a compass</h2><p>A magnetic compass does not point exactly to true north. In Japan it points <b>several degrees, up to about 10°, to the west</b>. So when you use a compass, add that difference to the angle in the table. In Tokyo the difference is about 8°, so look for ${Math.round(D.qb("東京"))} + 8 = <b>about ${Math.round(D.qb("東京"))+8}°</b>.</p><ul><li>Some phone compasses let you choose “true north” in the settings. In that case use the table as it is, without adding anything.</li><li>Steel desks, computers and cars disturb the needle. Move away from them and check twice.</li></ul>
<h2>Method 2: the sun</h2><p>Around the beginning of Dhuhr the sun is due south. Stand facing south and your <b>right hand points west</b>. From there turn towards the north by about ${Math.round(D.qb("東京")-270)}° in Tokyo, or about ${Math.round(D.qb("福岡")-270)}° in Fukuoka. A fist held at arm’s length covers roughly 10°.</p>
<p>Twice a year there is an even more exact way: the sun passes directly over the Kaaba. At that moment <b>the direction of the sun is the direction of Mecca</b>.</p>${D.table(["Date (2027)","Time in Japan"],[["27–28 May","about 18:18"],["15–16 July","about 18:27"]])}<p>In Japan it is evening and the sun is low, so choose a place with an open view to the west. Do not stare at the sun; use the shadow of a pole or a building instead. Mecca is <b>exactly opposite to the direction in which the shadow falls</b>.</p>
<h2>Method 3: the app</h2><p>“Qibla” in our app shows the angle and distance for your city or your current location. On phones with a compass sensor it tells you when you are facing the right way.</p>
<h2>Remember it for your room</h2><p>When you move, check once carefully and then use a window or a bookshelf as your landmark. In a map app with north at the top you can see which way your windows face. In a hotel, you can ask the front desk <b lang="ja">「西は、どちらですか？」</b> (<i>Nishi wa, dochira desu ka?</i> — “Which way is west?”).</p>
<div class="note">Angles and distances are guides calculated on a spherical Earth. In a mosque, follow the direction used there.</div>`] },

{ slug:"ramadan-eid", ico:"n-hcal", src:["mhlwLeave"],
  t:["2027年のラマダンとイード：日本での予定と、すごし方","Ramadan and Eid 2027 in Japan: dates, fasting hours and daily life"],
  s:["ラマダンとイードの予定","Ramadan and Eid in Japan"], k:["2027年。日本でのすごし方","2027 dates and daily life"], c:["お祈り","Prayer"],
  d:["2027年のラマダン・イードの日にちの見込みと、東京での断食の時間。職場や学校での伝え方、イードの礼拝の準備。","Expected dates for Ramadan and Eid in 2027, fasting hours in Tokyo, how to tell your workplace or school, and getting ready for Eid prayer."],
  b:D=>[`
<div class="box"><p>2027年のラマダンは、<b>${D.day("ramadan",0)}ごろ</b>に始まる見込みです。日本の冬の終わりなので、昼が短く、断食の時間も、夏より短くなります。</p></div>
<h2>2027年の大事な日（見込み）</h2>${D.hijri(0)}<p>サウジアラビアの暦（ウンム・アル＝クラー暦）で計算した日にちです。<b>本当の日は、月が見えたかどうかで、1日ほど前後します</b>。日本では、モスクやイスラム団体の発表を確かめてください。モスクによって、日がちがうこともあります。</p>
<h2>断食の時間（東京）</h2>${D.fast(0)}<p>「始まり」はファジュル、「終わり」はマグリブの時刻です。ラマダンのはじめと終わりで、およそ1時間、長くなります。西の町ほど、始まりも終わりも、おそくなります。</p>
<h2>職場や学校での伝え方</h2><p>日本では、断食を知らない人も、たくさんいます。始まる前に、短く伝えておくと、心配されません。</p>
<div class="lab">来月から約1か月、ラマダン（断食）です。夜明け前から日没まで、水も食べものもとりません。仕事（勉強）は、いつもどおりできます。</div>
<ul><li>昼ごはんの時間を、休けいやお祈りに使えるか、聞いてみましょう。</li><li>日没のときに、水とデーツを口にする時間を、もらえるか相談しましょう。夕方から働く人は、とくに大事です。</li><li>飲み会や会食にさそわれたら、「ラマダンのあとに、行きましょう」と言えば、失礼になりません。</li><li>重いものを運ぶ仕事や、暑い所の仕事では、体調を先に考えてください。病気の人・薬を飲む人・妊娠している人は、始まる前に、医師と、信頼できる学者に相談してください。</li></ul>
<h2>食べものの準備</h2><ul><li>朝の食事（サフール）は、コンビニが24時間あいている町でも、中身を確かめるのがたいへんです。前の日に、用意しておくと安心です。</li><li>デーツは、ハラールの店のほか、スーパーのドライフルーツの売り場や、ネットの店にもあります。</li><li>ラマダンのあいだ、イフタール（日没の食事）を出すモスクもあります。人数や時間を、先に確かめてください。</li></ul>
<h2>イードの日</h2><p>イード・アル＝フィトルは、<b>${D.day("fitr",0)}</b>の見込みです。平日なので、休みがほしい人は、早めに会社に言いましょう。年次有給休暇がある人は、それを使えます。日にちが1日ずれることも、いっしょに伝えておくと安心です。</p><ul><li>イードの礼拝は、朝に行います。人が多いモスクでは、何回かに分けたり、広い会場を借りたりします。時間と場所を、前の日に確かめてください。</li><li>ザカート・アル＝フィトルは、イードの礼拝の前に出します。金額は、モスクの案内に合わせてください。</li><li>駅から歩くか、電車やバスを使いましょう。モスクのまわりの道に車をとめると、近所の人が困ります。</li></ul>
<h2>イード・アル＝アドハー（犠牲祭）</h2><p><b>${D.day("adha",0)}</b>の見込みです。日本では、動物の処理に、きびしい法律の決まりがあります。牛や羊などを、家や公園で、自由に処理することはできません。クルバーン（犠牲）をしたい人は、モスクやハラールの店、海外の団体に頼むのが、ふつうです。申し込みは早くしめ切られるので、1か月前には聞いておきましょう。</p>
<div class="note">今日のイスラム暦の日にちと、ラマダンまでの日数は、アプリの「イスラム暦」で見られます。</div>`,`
<div class="box"><p>Ramadan 2027 is expected to begin around <b>${D.day("ramadan",1)}</b>. It falls at the end of the Japanese winter, so the days are short and so are the fasts.</p></div>
<h2>Important dates in 2027 (expected)</h2>${D.hijri(1)}<p>These dates are calculated with the Umm al-Qura calendar of Saudi Arabia. <b>The actual day can move by about one day, depending on the sighting of the moon.</b> In Japan, follow the announcement of your mosque or an Islamic organisation. Different mosques may choose different days.</p>
<h2>Fasting hours (Tokyo)</h2>${D.fast(1)}<p>“Start” is Fajr and “End” is Maghrib. The fast becomes about one hour longer from the beginning to the end of the month. In western Japan it starts and ends later.</p>
<h2>Telling your workplace or school</h2><p>Many people in Japan have never met someone who fasts. A short explanation before the month begins prevents worry.</p>
<div class="lab"><span lang="ja">来月から約1か月、ラマダン（断食）です。夜明け前から日没まで、水も食べものもとりません。仕事（勉強）は、いつもどおりできます。</span><br><small>“From next month I will be fasting for about a month for Ramadan. I do not eat or drink, even water, from before dawn until sunset. I can work (study) as usual.”</small></div>
<ul><li>Ask whether you can use the lunch break for rest or prayer.</li><li>Ask for a few minutes at sunset for water and dates. This matters most if you work in the evening.</li><li>If you are invited to a dinner or drinking party, “Let’s go after Ramadan” is a perfectly polite answer.</li><li>If your job is heavy or hot, put your health first. If you are ill, take medicine or are pregnant, talk to a doctor and a scholar you trust before the month begins.</li></ul>
<h2>Preparing food</h2><ul><li>Even where convenience stores are open 24 hours, checking labels before dawn is hard work. Prepare your suhur the day before.</li><li>Dates are sold at halal shops, in the dried-fruit section of many supermarkets, and online.</li><li>Some mosques serve iftar during Ramadan. Check the time and whether you need to register.</li></ul>
<h2>Eid al-Fitr</h2><p>It is expected on <b>${D.day("fitr",1)}</b>. That is a weekday, so ask for the day off early. If you have annual paid leave, you can use it. Tell your workplace that the date may move by one day.</p><ul><li>Eid prayer is held in the morning. Busy mosques hold several sessions or rent a large hall. Check the time and place the day before.</li><li>Zakat al-Fitr is given before the Eid prayer. Follow your mosque for the amount.</li><li>Walk from the station or use public transport. Cars parked on the streets around a mosque cause trouble for the neighbours.</li></ul>
<h2>Eid al-Adha</h2><p>It is expected on <b>${D.day("adha",1)}</b>. Strict laws apply to slaughter in Japan: you are not free to do it yourself at home or in a park. People who want to offer qurbani usually arrange it through a mosque, a halal shop or an organisation abroad. Orders close early, so ask at least a month before.</p>
<div class="note">“Hijri calendar” in the app shows today’s Islamic date and the number of days until Ramadan.</div>`] },
];
