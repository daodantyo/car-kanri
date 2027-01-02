# Google Play に出すときのメモ

Play Console（<https://play.google.com/console>）の画面は、持ち主が入れる。ここは、その答えの控え。**合言葉・鍵・審査用のパスワードは、ここに書かない**（だれでも見られるため）。

画面の言葉や質問は、Google が変えることがある。ちがっていたら、画面のほうに合わせる。

## 住所

- サイトの住所は `https://muslimsupportjapan.com`（2026-12-25 から）。前の住所 `https://car-kanri-sigma.vercel.app` も、残す（いま Google Play に出ているアプリが、開くため。消さない）。
- 新しいアプリは、はじめて開いたときに、前の住所の、スマホの中だけにあるもの（写真・都市・メモなど）を、新しい住所へ運ぶ（`move.html`）。ログインは、1回、やり直しになる。

## 順番

1. サイト（main）を新しくする。
2. ためしのアプリ（`tameshi`）で、アザーンの音が、時刻に、最後まで鳴ることを、本物のスマホで確かめる（ほかの通知が来ても、消えないことも）。
3. `gradle :app:bundlePlayRelease` で、`app-play-release.aab` を作る（署名なし。`versionCode` は、前に出した数字より大きくする）。
4. 持ち主のパソコンで、持ち主の鍵（いま出ているアプリと同じ鍵）で署名する。`bash android/kagi/make.sh 出す場所` で「鍵をかける道具」（`MuslimJapan-kagi.jar`）を作って渡し、持ち主がダブルクリックする。道具が、パソコンの中で鍵をさがして、署名したファイルを作る（鍵とパスワードは、どこにも出さない。ちがう鍵では、署名しない）。
5. Play Console の「アプリのコンテンツ」を、下の答えで入れる。
6. 新しい版を、まず「内部テスト」に出して、スマホで確かめてから、「製品版」に出す。

## アプリのコンテンツ

| 項目 | 答え |
| --- | --- |
| プライバシーポリシー | `https://muslimsupportjapan.com/privacy.html` |
| 広告 | ない |
| アプリへのアクセス | 一部は、ログインが要る。審査用のアカウント（メールとパスワード）を、持ち主が作って、Play Console にだけ入れる。英語の説明は、下の「審査の人への説明」 |
| コンテンツのレーティング | ゲームではない。利用者どうしのやりとり・投稿が **ある**。通報とブロックが **ある**。位置を、ほかの利用者に見せることは **ない**。アプリの中の課金は **ない** |
| ターゲットユーザー | 18歳以上（利用規約は13歳以上。車・仕事・部屋の内容なので、大人向けにする） |
| ニュースアプリ | いいえ |
| データセーフティ | 下の表 |
| 政府のアプリ | いいえ |
| 金融の機能 | ない（経費や見積の記録だけ。お金を貸す・送る・ためる機能はない） |
| 健康の機能 | ない |
| 広告ID | 使わない |
| カテゴリ | ライフスタイル |
| アカウントの削除のページ | `https://muslimsupportjapan.com/delete-account.html` |

## 許可の説明（目ざまし）

Play Console が「使う理由」を聞いてきたら、これを入れる。聞かれないこともある。**通るかどうかは、Google が決める**（約束はできない）。

- 正確な目ざまし（`SCHEDULE_EXACT_ALARM`）: 使う人が、スマホの設定で許可したときだけ使う。`USE_EXACT_ALARM`（許可を聞かない形）は、目ざまし時計とカレンダーのアプリだけのものなので、使わない。
- フォアグラウンドサービス（`systemExempted`）: 目ざましの時刻に、アザーンを最後まで流すためだけに使う（約1分半）。動画を求められたら、「アザーンを ON → 時刻に鳴る → 止めるを押す」を、スマホで写す。

```
The user turns on "Adhan" and "Notify me even when the app is closed", and allows "Alarms & reminders" in the phone settings.
At each prayer time the app plays the adhan (about 90 seconds) as an alarm, with a notification that has a Stop button.
The exact alarm is needed because a prayer time is an exact time chosen by the user's location.
The foreground service runs only while the adhan is playing. It stays silent in silent mode, Do Not Disturb and during calls.
```

## データセーフティ

- 送るときの暗号化: **はい**。消すことをたのめるか: **はい**（アプリの中と、上のページ）。
- アカウントの作り方: メールとパスワード／Google でログイン。
- 集めるもの（どれも「任意」。使いみちは「アプリの機能」。メールとユーザーIDは「アカウント管理」も）:

| Play の言葉 | 中身 | ほかの会社に渡すか |
| --- | --- | --- |
| 名前 | 留学の応募・お問い合わせ・専門家の登録 | 渡す（留学の応募を、代理店へ） |
| メールアドレス | ログイン・連絡先 | 渡す（応募の連絡先に書いたとき） |
| ユーザーID | アカウントの番号 | 渡さない |
| 電話番号 | 連絡先に書いたとき | 渡す（応募の連絡先に書いたとき） |
| その他の個人情報 | 国籍・日本語のレベル・LINE ID・登録番号 | 渡す（留学の応募を、代理店へ） |
| その他の財務情報 | 経費・見積・仕入れ・売上の記録 | 渡さない |
| 購入履歴 | 仕入れの記録 | 渡さない |
| おおよその位置情報 | お祈りの時間の通知のため（丸めた場所） | 渡さない |
| 写真 | マーケットの写真 | 渡さない |
| カレンダーの予定 | アプリの中の予定 | 渡さない |
| その他のアプリ内メッセージ | お問い合わせ | 渡さない |
| その他のユーザー作成コンテンツ | 掲示板・マーケット・店・求人・賃貸 | 渡す（応募の文を、代理店へ） |
| デバイスまたはその他のID | 通知の宛先 | 渡さない |

- 集めないもの: 正確な位置情報・健康・連絡先（電話帳）・音声・ファイル・見たサイトの記録・こわれた記録（クラッシュ）・広告のための情報。

中身を変えたら、`privacy.html` と、この表と、Play Console の3つを、同じにする。

### 食品チェック（2027-01 に足した）と、データセーフティ

- **写真・原材料の文**: スマホの中で調べる。サーバーに送らない・保存しない。だから、表の「写真」は、今までどおり「マーケットの写真」だけ。
- **バーコードの数字**: さがしたときだけ、当社のサーバーに送り、サーバーが Open Food Facts に聞く。数字は、その場の答えを作るためだけに使い、当社の入れ物には保存しない（置き場所の Vercel の技術的な記録には、しばらく残ることがある）。商品の数字で、人の情報ではないので、表は変えていない。Google が「アプリ内の検索履歴」に入れるように言ってきたら、「任意・アプリの機能・渡す（Open Food Facts へ、数字だけ）」で足す。
- **わたしの基準**（何をさけるか）: スマホの中だけ。送らない。宗教の考え方にかかわる設定なので、サーバーには、置かない。広告にも、使わない。
- **カメラ**: アプリ（Android）は、カメラの許可（`CAMERA`）を持っていない。バーコードの読み取りは、ウェブの画面（Chrome）が、その場で「カメラを使ってよいか」を聞く。写真を撮るボタンは、スマホのカメラアプリを開く。**本物のスマホのアプリの中で、カメラの読み取りが動くかは、まだ確かめていない**（確かめるまでは、数字を手で入れる方法と、写真の方法が使える）。
- お店のページの「健康の機能」は、今までどおり「ない」（食品の栄養・病気・アレルギーの判定は、していない。宗教上の理由で気をつける言葉に、しるしを付けるだけ）。

### ハラールマップ（2027-01 に足した）と、データセーフティ

- **場所の一覧**: だれにでも同じもの（運営が確かめた場所・利用者の投稿・OpenStreetMap の写し）。サーバーは、利用者ごとの情報を、受け取らない
- **位置情報**: 今までどおり「集めていない」。距離は、礼拝の時間のために決めた場所から、スマホの中で計算する。しぼりこみ・さがした名前も、スマホの中だけ
- **Google マップ**: 「Google マップでさがす」「地図で開く」を押したときだけ、さがす言葉と、だいたいの地域（約1km に丸める）か、えらんだ場所の位置を、Google マップに渡す（今までの「近くのモスク」と同じあつかい）
- **OpenStreetMap**: サーバーが、週に1回ほど、決まった問い合わせで取りに行く（Overpass API）。利用者の情報は、送らない。画面に「© OpenStreetMap contributors (ODbL)」と、データの日付を出している
- **確かさの印**: ① 運営が認証を確かめた ② お店の自己申告 ③ 利用者の投稿 ④ 未確認（OpenStreetMap）。Google マップや OpenStreetMap に出ているだけの店を、「認証済み」とは出さない。店・口コミ・点数は、作っていない
- **運営の登録**（①②）は、管理者だけ。認証の団体・範囲・確かめた日・情報源を、かならず入れる。はじめは、0件
- 新しい許可（permission）は、ない

### 求人・賃貸の新しい画面と、日本留学のガイド（2027-01 に足した）と、データセーフティ

- **求人・賃貸の投稿**: 今までどおり「その他のユーザー作成コンテンツ」。足した項目（都道府県・働き方・日本語のレベル・給与・法人番号／家賃・初期費用・間取り・駅・距離・免許番号）は、投稿した人が、入れたいときだけ入れる。出したあとは、みんなに見える
- **求職者の情報は、集めない**: アプリに、応募フォームは、ない。連絡は、利用者が、会社・大家さんに、直接する（電話・ホームページ）。当社は、だれが連絡したかを、知らない。表に足すものは、ない
- **お気に入り**（求人・賃貸）: スマホの中だけ。サーバーに送らない
- **「運営が確認」の印**: 管理者が、国税庁の法人番号公表サイト、または国土交通省の宅建業者の検索で、番号と会社の名前を確かめたときだけ、付ける。番号が入っているだけでは、付けない。会社や条件の保証ではない（利用規約にも書いた）
- このアプリは、仕事の紹介・あっせん（職業紹介）も、不動産の仲介も、しない。画面と利用規約に、書いてある。**許認可・届出がいるかどうかの最後の判断は、労働局・都道府県に聞く**（持ち主がすること）
- **日本留学のガイド**: 数字は、JASSO「Study in Japan」で確かめたもの（確かめた日を、画面に出す）。計算に入れた数字と、進みぐあいの印は、スマホの中だけ。サーバーに送らない。学校ごとの一覧・学校ごとの学費の比較は、まだ、ない（公式の検索へ案内する）
- 数字を新しくするとき: 公式ページを見て、`study/app.js` の表と `CHECKED`（確かめた日）を直し、`tools/study-test.js` の数字も直す。`index.html` の `STUDY_VER` を1つ上げる
- 新しい許可（permission）は、ない

### ラマダンのページ・共有・掲示板の新しい所（2027-01 に足した）と、データセーフティ

- **ラマダン**: 日にちと時刻は、計算（ウンム・アル＝クラー暦と、礼拝の時刻と同じ計算）。「日付の直し」（−2〜+2日）を、ページの上で変えられる。30日目は、月の見え方で決まる、と書いてある。
- 断食の記録は、スマホの中だけ（`car-fast-<利用者>-<年>`）。ザカートの計算に入れた数字は、保存しない・送らない。金・銀の値段は、利用者が入れる（アプリは、値段を持たない）。
- イフタール・タラウィーフ・イード礼拝: **運営が確かめた会場の一覧は、ない**（画面にも、そう書いてある）。掲示板の話題と、モスクのページへ案内するだけ。
- **共有**: 画像（礼拝の時刻・ラマダンの時刻表・イードのカード）は、スマホの中で作る。サーバーには送らない。WhatsApp・LINE・Telegram・Facebook は、リンクを開くだけ（押したときに、その会社へ文が渡る）。「友達にすすめる」のリンクに、人を見分ける印は、ない。だれが誘ったかは、数えない。順位・競争は、作っていない。
- **掲示板**: 話題・地域・言葉は、書きこみの文の1行目に、印として入る（データベースの形とルールは、前と同じ）。「翻訳」は、Google 翻訳を開くリンク（押したときだけ）。通報の理由は、通報の `itemName` のはじめに入る。
- 作っていないもの: 女性だけの場所（性別を確かめる方法がないため）、国ごとの部屋（言葉でしぼる形にした）、書きこみの前の審査（いまは、通報 → 運営が消す）、自動の翻訳（ボタンで Google 翻訳を開く形）。
- データセーフティ: 新しく集める情報は、ない（掲示板の書きこみは、前から「ユーザーが作ったコンテンツ」）。新しい許可（permission）も、ない。
- 数字を直すとき: ニサーブのグラム（85 / 87.48、595 / 612.36）と 2.5% は `ramadan/app.js`。直したら `tools/ramadan-test.js` と、`index.html` の `RMD_VER`。言葉は `soc/l-xx.js`（直したら `SOC_VER`）。

### 速さ・安全・使いやすさの直し（2027-01 に足した。第5段階）と、データセーフティ

- **速さ**: 上のアイコン（60KB → 6KB）・ログインの絵（135KB → 58KB）を小さい WebP に。ホームの下のほうの絵は、近づいたときに読む（`loading="lazy"`）。`/lib` `/ico` `/fonts` `/audio` は、ブラウザが覚えておく（`vercel.json` の Cache-Control）。電波が弱くて5秒たっても返事がないときは、前に開いたときの写しを出す（`sw.js` の `SLOW_MS`。ページだけ。部品は、いつも新しいものを待つ）。
- **安全**: ヘッダーを足した（`Content-Security-Policy: object-src 'none'; base-uri 'self'; frame-ancestors 'self'`、`Permissions-Policy` でマイク・支払い・USB などを切る）。サーバーの部品（通知を送る所が使うもの）の、既知の弱い所を、`package.json` の `overrides`（zod・minimatch）で直した（`npm audit --omit=dev` が 0）。
- **アカウントの削除**: スマホの中の写しも消す（断食の記録・食品チェックの基準・掲示板の二重送信よけ・留学ガイドの進みぐあい・求人と賃貸のお気に入り）。`delete-account.html` にも書いた。
- **読み上げ・色**: 入力欄とラベルを結びつけた。うすい灰色の文字を少し濃く（#64748b → #5b6a80）。断食の記録のボタンは、見えない文（`.rmsr`）で「3日目 (2/10): 断食した」と読ませる。
- **ご意見**: マイページ →「ご意見・ご感想を送る」→ お問い合わせのページ。話題（礼拝の時刻・ことば・お店の情報・使いにくい所）を押すと、書きはじめが入る。**送り先・保存の形は、お問い合わせと同じ**（新しく集める情報は、ない）。点数・星・利用者数は、出さない。
- データセーフティ: 変わらない。新しい許可（permission）も、ない。
- 言葉を直したら `SOC_VER`。`talk/app.js` を直したら `TALK_VER`、`ramadan/app.js` は `RMD_VER`、`car/app.js` は `CARX_VER`。

### コーランを読む画面（2027-01 に足した）と、データセーフティ

- **何を足したか**: 「コーラン」のページで、章を押すと、アプリの中で、アラビア語の本文を読める（前は、Quran.com を開くだけだった。右の ↗ で、今も開ける）。しおり・前回の続き・文字の大きさ・節の番号へ行く・「全部の章を、このスマホに保存する」（電波がなくても読める。約1.6MB。送られてくる量は、約0.4MB）。
- **本文の出どころ**: Tanzil Quran Text（Uthmani, Version 1.1）。tanzil.net から受け取ったファイル（`tools/quran/quran-uthmani.txt`。SHA-256 は `tools/quran/build.js`）を、`tools/quran/build.js` が、章ごとのファイル（`/quran/s001.js` … `s114.js`）に分けただけ。**本文は、1文字も変えない**（Tanzil の決まり: 変えない・出どころを書く・tanzil.net へのリンクを置く・著作権の知らせを入れる。仕様書の決まり: 検証ずみのデータだけ。AI が書かない・直さない）。**`/quran/s*.js` を、手で直さない**。
- **確かめ方**: `node tools/quran-test.js`（もとの文と、章ごとのファイルを、6,236節ぜんぶ、1文字ずつ比べる）。新しい版の本文に替えるときは、もとのファイルと `SHA` を替えて、`node tools/quran/build.js` → `node tools/quran-test.js` → `index.html` の `QTXT_VER` を1つ上げる。読む画面（`quran/app.js`）を直したら `QRX_VER`。
- **文字**: Amiri Quran（`fonts/amiri-quran.woff2`。SIL Open Font License 1.1。`fonts/OFL-AmiriQuran.txt`）。
- **データセーフティ**: 変わらない。しおり・最後に読んだ所・文字の大きさは、スマホの中だけ（`car-qbm-<利用者>`・`car-qlast-<利用者>`・`car-qfs`）。サーバーには送らない。何を読んだかは、記録しない。アカウントの削除で、しおりと最後に読んだ所も消える。新しい許可（permission）も、ない。
- **まだ、ないもの**（このとき）: 朗読の音声・ドゥアー。どちらも、あとで足した（下の「コーランの朗読」「ドゥアーのページ」）。

### コーランの朗読（2027-01 に足した）と、データセーフティ

- **何を足したか**: 読む画面の「朗読を聞く」（いま見えている節から）と、節の番号（押すと、そこから）で、朗読が、節ごとに流れる。流れている節に色がつく。下の帯で、前の節・一時停止・次の節・止める。読み手は5人（`quran/app.js` の `RCS`）。章の終わりで止まる。章を閉じる・ほかのページへ行くと止まる。アザーンが流れるときは、一時停止になる。
- **音声の出どころ**: EveryAyah（https://everyayah.com）。Quran Foundation（Quran.com の団体）が動かしている。音声は、**▶ を押したときに、利用者の端末が、そのサイトから、直接、取りに行く**。このアプリのサーバーにも、端末にも、写しは置かない（`sw.js` は、よそのサイトのファイルを、しまわない）。
- **決まり**（Quran Foundation Developer Terms, 2026-12-28 版 https://api-docs.quran.foundation/legal/developer-terms/ と、よくある質問 https://api-docs.quran.foundation/docs/tutorials/faq/ ）:
  - 「Recordings streamed or downloaded directly from our audio hosts, such as … everyayah.com … are covered by the Developer Terms whether or not you use the API. Credit Quran Foundation and the reciter, keep downloaded files no longer than 1 week …, and do not rehost them.」
  - 広告つき・会社のアプリでも、使える（「A Developer may … display advertising …」）。ただし、コーランの内容や利用者の情報を、広告のための情報に使わない。
  - このアプリがしていること: ① 読む画面の下に「朗読: 読み手の名前。音声は、Quran Foundation（EveryAyah）…」と書く ② 写しを置かない ③ 保存の機能は、作っていない ④ コーランのページには、広告を出さない（持ち主の決まり）。
  - 使うと、会社として、この決まりに同意したことになる（持ち主が、2027-01 に OK した）。Quran Foundation は、いつでも止めることができる。登録・お金は、いらない。**決まりが変わっていないかを、ときどき、上のページで見る。**
- **ファイルがそろっているかの確かめ**: `node tools/quran/au-check.js`（EveryAyah のフォルダの一覧を読んで、5人ぶん × 6,236 節が、あるかを数える）。試験は `node tools/quran-au-test.js`。
- **データセーフティ（Google Play）**: 当社が集める情報は、増えない。▶ を押したとき、利用者の端末から everyayah.com に、IP アドレスと、どの音声のファイルかが伝わる（どのサイトを開いても伝わるもの）。アカウントの情報は、送らない。えらんだ読み手（`car-qrc`）は、端末の中だけ。プライバシーの文（privacy.html）に書いた。
- **審査の人への説明（英語）**: "Quran recitation: when the user presses Listen, verse audio is streamed directly from everyayah.com (operated by Quran Foundation) under the Quran Foundation Developer Terms. The app does not download, store or re-host the audio, and credits Quran Foundation and the reciter on the reading screen."

### コーランの訳（2027-01 に足した）と、データセーフティ

- **何を足したか**: 読む画面で、節の下に、訳（意味）を出す。上の「訳」の欄で、言葉をえらぶ（訳なし・日本語・English・Bahasa Indonesia・اردو・বাংলা・Türkçe・فارسی・Ўзбекча）。はじめは、アプリの言葉の訳（アラビア語・マレー語の人は、訳なし）。脚注は、「注」を押すと開く。
- **訳の出どころ**: QuranEnc.com（https://quranenc.com）。8つの訳の名前と版は、`quran/app.js` の `TRS` と、`tools/quran/tr-build.js` の `TR`（同じでないと、試験が落ちる）。**マレー語の訳は、QuranEnc.com に、ない。ウズベク語の訳は、キリル文字**。
- **決まり（QuranEnc.com）**: ① 訳を変えない・足さない・消さない ② 出した所と QuranEnc.com を書く ③ 版の番号を書く ④ 訳について気づいたことは、QuranEnc.com に知らせる ⑤ 新しい版が出たら、入れかえる。①〜③は、読む画面と、各ファイルのはじめの知らせで守っている。④は、読む画面の下に、QuranEnc.com へのリンクと、お願いの文。**⑤は、人がする**: ときどき `node tools/quran/tr-check.js` を動かす（QuranEnc.com の一覧を見て、新しい版があるかを言う）。あれば、`tools/quran/tr-build.js` のはじめに書いた手順で入れかえる。
- **使っているのは、ダウンロードの CSV**（`tools/quran/tr/<名前>.csv.gz`。受け取ったものを、gzip でたたんだだけ）。QuranEnc.com の API（章ごとに返すもの）と比べると、空白の数が違う節が、少しある（調べた 3,040 節のうち 4 節。どれも、空白が2つか1つかの違いだけ）。このアプリは、CSV のほうを、そのまま出している。
- **Tanzil の訳は、使っていない**（tanzil.net の訳は「商用でない使い方だけ」と書いてあるため）。
- **確かめ方**: `node tools/quran-tr-test.js`（受け取ったファイルと、章ごとのファイルを、8つの言葉 × 6,236節、訳も脚注も、1文字ずつ比べる）。
- **データセーフティ**: 変わらない。えらんだ訳は、スマホの中だけ（`car-qtr`）。訳のファイルは、自分のサイトから読む。QuranEnc.com には、アプリからは何も送らない（リンクを押したときだけ、そのサイトが開く）。

## 審査の人への説明（英語。Play Console の「アプリへのアクセス」）

```
Most pages (prayer times, mosque map, Quran reading, halal words, official links) open without an account.
An account is needed to save records and to post. Please use the test account entered here:
Tap "My page" (the last button at the bottom) > "Log in / Sign up" > e-mail and password.
User posts: "Community" at the bottom, and "Market" on the home screen. Each post has "Report" and "Block this user".
Posting rules are shown and must be accepted before the first post.
Terms: https://muslimsupportjapan.com/terms.html
Delete the account: My page > Account > Delete my account.
```

## お店のページの文

名前（30文字まで）: `Muslim Support Japan`（お店のページ）。スマホのアイコンの下に出る名前は `Muslim Japan`（2026-12-30 に、持ち主が決めた。`play/res/values/strings.xml`）

短い説明（80文字まで）

- English: `Prayer times, mosques, halal words, study and car-work tools for life in Japan.`
- 日本語: `お祈りの時間・モスク・ハラール・留学・車の仕事。日本でくらすムスリムのためのアプリ。`

長い説明（English）

```
Muslim Support Japan helps Muslims who live in Japan.

• Prayer times, adhan notifications, Qibla, tasbih and Hijri calendar
• Halal map: find halal food, mosques and prayer rooms near you, each marked by how reliable the information is (certification confirmed, declared by the shop, posted by a user, or not verified)
• Food check: scan a barcode or take a photo of the ingredients, and the app marks caution words such as pork, gelatin and alcohol (this is not a halal certificate)
• Japanese cards to show to shop staff, and Japanese words for ingredients on food labels
• Market, message board, jobs and rental homes posted by users and companies
• Links to official pages about visa, tax, company registration and study in Japan
• Tools for car businesses: expenses, estimates, purchases, stock and inspection dates
• 10 languages: English, Japanese, Arabic, Urdu, Indonesian, Bengali, Malay, Turkish, Persian, Uzbek

Prayer times and Hijri dates are calculated. Please check with your local mosque.

IMPORTANT: This app is NOT a government app. It does not represent and is not affiliated with any government or public office. It is provided by SHEER LLC, a private company. Official sources of the information linked in the app:
• Immigration Services Agency of Japan: https://www.moj.go.jp/isa/
• National Tax Agency: https://www.nta.go.jp/
• Legal Affairs Bureau: https://houmukyoku.moj.go.jp/
• JETRO: https://www.jetro.go.jp/en/invest/setting_up/guide.html
• Study in Japan: https://www.studyinjapan.go.jp/en/
• Vehicle inspection booking: https://www.reserve.naltec.go.jp/
• Light Motor Vehicle Inspection Organization: https://www.keikenkyo.or.jp/

The app does not introduce or arrange jobs. Please contact the company directly.
Terms: https://muslimsupportjapan.com/terms.html
Privacy: https://muslimsupportjapan.com/privacy.html
```

長い説明（日本語）

```
Muslim Support Japan は、日本でくらすムスリムの方のためのアプリです。

・お祈りの時間、アザーンのお知らせ、キブラ、タスビーフ、イスラム暦
・ハラールマップ：ハラールの店・モスク・礼拝室を、近い順に探す。情報の確かさ（認証を確かめた・お店の申告・利用者の投稿・未確認）を、印で分けて表示
・食品チェック：バーコードを読むか、原材料の写真を撮ると、豚・ゼラチン・お酒などの注意する言葉に、しるしが付く（ハラール認証では、ありません）
・お店の人に見せる日本語カードと、原材料の言葉の一覧
・マーケット、掲示板、求人、賃貸（利用者や会社の投稿）
・ビザ、税金、会社づくり、留学の、公式ページへのリンク
・車の仕事の道具（経費、見積、仕入れ、在庫、車検の期限）
・10の言葉（日本語・英語・アラビア語・ウルドゥー語・インドネシア語・ベンガル語・マレー語・トルコ語・ペルシャ語・ウズベク語）

お祈りの時間とイスラム暦は、計算です。近くのモスクで、確かめてください。

【大切】このアプリは、政府・役所のアプリではありません。どの役所とも関係ありません。合同会社SHEER（民間の会社）が出しています。アプリの中のリンク先（公式の情報）:
・出入国在留管理庁 https://www.moj.go.jp/isa/
・国税庁 https://www.nta.go.jp/
・法務局 https://houmukyoku.moj.go.jp/
・ジェトロ https://www.jetro.go.jp/
・日本留学（Study in Japan） https://www.studyinjapan.go.jp/ja/
・自動車検査の予約 https://www.reserve.naltec.go.jp/
・軽自動車検査協会 https://www.keikenkyo.or.jp/

このアプリは、仕事の紹介（あっせん）はしていません。応募は、会社に直接してください。
利用規約 https://muslimsupportjapan.com/terms.html
プライバシーポリシー https://muslimsupportjapan.com/privacy.html
```

### ドゥアーのページ（2027-01 に足した）と、データセーフティ

- **何を足したか**: 「イスラム生活」の中に、「ドゥアー」のページ。コーランの中にある祈りの言葉（42こ・71節）を、9つの話題に分けて出す。アラビア語の本文・訳（読む画面と同じ8つの言葉・脚注）・「朗読を聞く」（その節だけを流す）・「読む画面で開く」。コーランの一覧の上にも、入口がある。
- **出どころ**: 新しく取り寄せたものは、ない。本文は、読む画面と同じ Tanzil Quran Text（`tools/quran/quran-uthmani.txt`）、訳は、同じ QuranEnc.com の訳（`tools/quran/tr/*.csv.gz`）。`tools/dua/build.js` が、使う節だけを、**まるごと、1文字も変えずに**、`/dua/q.js`（本文）と `/dua/t-<言葉>.js`（訳と脚注）に写す。節は、切らない（祈りの言葉が、節の一部だけのときも、節ぜんぶを出す）。著作権の知らせ（Tanzil）と、訳の知らせ・決まり（QuranEnc）は、各ファイルの頭に入っている。
- **どの節をのせるか・どう分けるか**: このアプリが決めた（`quran/app.js` の `DUAS`）。ページにも「このアプリがえらびました」と書いてある。**ハディースの祈りの言葉（食事の前・旅・朝と夕など）は、まだ、ない**（使ってよい、確かめられた出どころを、さがしているところ）。AI が書いた祈りの言葉・AI が直した文は、1つもない。
- **確かめ方**: `node tools/dua-test.js`（のせる節の本文・訳・脚注を、もとのファイルと、1文字ずつ比べる。`/dua/` のファイルが、道具が作るものと同じかも見る）。節を足したり変えたりしたら、`node tools/dua/build.js` → `node tools/dua-test.js` → `quran/app.js` の `DUA_VER` と `index.html` の `QRX_VER` を、1つ上げる。訳の版を上げたときも、`node tools/dua/build.js` を動かす。
- **朗読**: 読む画面と同じ（Quran Foundation の EveryAyah から、▶ を押したときだけ、流す。写しは置かない。読み手の名前と Quran Foundation を書く）。
- **データセーフティ**: 変わらない。新しく集めるもの・送るものは、ない。訳の言葉・文字の大きさ・読み手の えらびは、読む画面と同じもの（スマホの中だけ）。
- **審査の人への説明（英語）**: "Duas page: shows supplications that are verses of the Qur'an, using the same verified Arabic text (Tanzil) and the same translations (QuranEnc.com) already in the app, unchanged and as whole verses. No text is written or altered by the app or by AI. Audio works as on the Quran page."

### 「安全・くらし」のページ（2027-01 に足した）と、データセーフティ

- **何を足したか**: ホームの「生活支援」の上に「安全・くらし」のカード。中は5つ: ① 緊急の電話（110・119・Japan Visitor Hotline・171・web171）② 地震・津波（気象庁の発表）③ 在留期間のお知らせ ④ 相談できるところ ⑤ 国の公式ガイド。10の言葉。
- **出どころ（どれも、公式のページで確かめた。2027-01-02）**:
  - 110（警察）・119（火事・救急車）・171（災害用伝言ダイヤル）・web171: 出入国在留管理庁「生活・就労ガイドブック」（第8版）。110・119 と Japan Visitor Hotline（050-3816-2787。24時間・365日。英語・中国語・韓国語）: 日本政府観光局 `https://www.japan.travel/en/plan/hotline/`。
  - 外国人在留総合インフォメーションセンター 0570-013904（平日 8:30〜17:15。11の言葉）: `https://www.moj.go.jp/isa/consultation/center/index.html`。外国人在留支援センター（FRESC）0570-011000（9:00〜17:00。土日・祝日・年末年始は休み）: `https://www.moj.go.jp/isa/support/fresc/fresc01.html`。
  - 「満了日の3か月前から申請できる」: 在留期間更新許可申請 `https://www.moj.go.jp/isa/applications/procedures/16-3.html`（6か月以上の在留期間を有する者）と、在留カードの有効期間の更新申請 `https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri10_00011.html`（永住者（16歳以上）・高度専門職2号）。**古い案内（東京局のチラシ）には「2か月前」と書いてあるものがある。いまの庁のページは「3か月前」。決まりが変わったら、`life/app.js` の `zrInfo`（3）と、10の言葉の `zrRule` を直す。**
  - 地震・津波: 気象庁ホームページ `https://www.jma.go.jp/bosai/quake/data/list.json`・`…/tsunami/data/list.json`。利用の決まりは「公共データ利用規約（第1.0版）」（`https://www.jma.go.jp/jma/kishou/info/coment.html`）: 出典を書く・加工したらそう書く・国が作ったように見せない。画面に「出典：気象庁ホームページ（…）を加工して作成」と出している。
- **気象業務法（大事）**: 気象庁のほかは、警報をしてはならない（第23条）。予報の仕事には許可がいる（第17条）。→ このアプリは、気象庁の発表を、うつすだけ。**自分で、予想・警報・「安全です」を作らない。気象庁の情報の名前・場所の名前は、気象庁の日本語と英語のまま出す（ほかの言葉に訳さない）。** 津波の発表が24時間より古いときは「気象庁の一覧には、この24時間の発表はありません」とだけ言う（「津波は来ません」とは言わない）。直すときも、ここを変えない。
- **しくみ**: `api/quake.js`（Vercel の関数）が、気象庁の2つの一覧を取り、要るものだけにして返す（60秒おぼえる。利用者の場所は受け取らない。`?` の付いたアドレスは断る）。画面は `life/app.js`。「自分の都道府県でゆれた地震」は、礼拝の場所で選んだ都道府県を使って、スマホの中でしぼる。
- **在留期間の日付**: スマホの中だけ（`localStorage` の `car-zairyu`）。どこにも送らない。アカウントを削除すると、いっしょに消える。満了日の90日前から、ホームに帯が出る（プッシュ通知では、ない）。
- **まだ、入れていないもの**（仕様【13】のうち。避難場所は、下の「近くの避難場所」で、外国語対応病院は、その下の「外国語で受診できる病院」で、市役所の手続き・銀行口座・携帯電話は、その下の「くらしの手続き」で足した）: ゴミ出し・電車・日本語学習・為替・家計簿。公式の情報を確かめてから、足す。
- **広告**: このページには、広告を出さない（安全の情報のため）。
- **確かめ方**: `node tools/life-test.js`（言葉・日付の計算・サーバーの取り出し方・だめなデータ）。
- **データセーフティ**: 変わらない。新しく集めるもの・送るものは、ない（地震の一覧は、だれにも同じもの。日付は、スマホの中だけ）。
- **審査の人への説明（英語）**: "Safety & Living page: shows emergency numbers and official consultation numbers of Japan, a list of earthquake/tsunami announcements relayed from the Japan Meteorological Agency website (with credit; the app does not issue its own forecasts or warnings), and a period-of-stay reminder whose date is stored only on the device. No location is sent for this page."

### 「近くの避難場所」（2027-01 に足した。「安全・くらし」のページの中）と、データセーフティ

- **何を足したか**: 「地震・津波」の下に「近くの避難場所」。災害の種類（地震・津波・洪水・崖崩れ、土石流及び地滑り・高潮・大規模な火事・内水氾濫・火山現象）か「避難所（生活する所）」をえらぶと、近い順に、20か所まで出る（名前・住所・対象の災害・市町村のメモ・距離・「地図で開く」）。10の言葉。
- **データ**: 国土地理院の地理院タイル「指定緊急避難場所」（`skhb01`〜`skhb08`）と「指定避難所（一般）」（`sih`）。`https://cyberjapandata.gsi.go.jp/xyz/<名前>/10/<x>/<y>.geojson`。ズームレベル10 だけ。福祉避難所（`sfh`）は、入れていない（受け入れる人が決まっているため）。
- **使ってよい条件（公式のページで確かめた。2027-01-02）**: 地理院タイル一覧 `https://maps.gsi.go.jp/development/ichiran.html`。「国土地理院コンテンツ利用規約」にしたがう。アプリがリアルタイムに読み込んで使うときは、出典の明示だけで、申請はいらない。出典は「国土地理院」または「地理院タイル」と書いて、一覧ページへのリンクを付ける。このデータには「ご利用上の注意」があり、第三者に出すときは、次の3つを正しく伝えること:
  1. 市町村長が指定したものを、市町村が登録したデータ。最新でない場合や未掲載の場合がある。最新かつ詳細の状況は、必ず当該市町村に確認する。
  2. 「指定緊急避難場所」と「指定避難所」の違い、指定緊急避難場所が災害種別ごとに指定されていることを、理解して使う。
  3. データは随時更新される。ダウンロードして使うときは注意。
  → 画面に、この3つを、いつも出している（10の言葉）。出典と「加工して作成（近い順に並べました）」も出している。**国土地理院コンテンツ利用規約の本文（www.gsi.go.jp）は、作業場から開けなかった（通信の方式が合わない）。一覧ページに書いてある条件で作った。**
- **2つのちがい（内閣府の資料で確かめた）**: 指定緊急避難場所 = 災害から命を守るために、緊急的に避難する施設・場所（災害の種類ごと。災害対策基本法 第49条の4）。指定避難所 = 危険がなくなるまで一定期間滞在し、または、自宅へ戻れなくなったときに、一時的に滞在する施設（第49条の7）。出どころ: 内閣府「指定緊急避難場所の指定に関する手引き」（令和8年1月改定）`https://www.bousai.go.jp/oukyu/hinankankoku/pdf/shiteitebiki.pdf`、令和3年版 防災白書 `https://www.bousai.go.jp/kaigirep/hakusho/r03/honbun/1b_1s_02_03.html`。
- **しくみ**: サーバーは使わない。スマホが、国土地理院から、じかに、その地域（約30km×30km の1ます）のファイルを取る（1つ 数KB〜約730KB。大阪がいちばん大きい）。近い順は、スマホの中で計算する。20こ目までの距離（10km まで）の円が、となりのますに かかるときだけ、となりも取る（多くて4つ）。名前・住所・メモは、日本語のまま（訳さない。見えない記号と、前後の空白だけ取る）。
- **場所**: はじめは、礼拝の時間のために決めた場所から。「今いる場所」を押すと、位置情報を1回だけ読んで、スマホの中で使う（しまわない。プログラムの変数だけ）。
- **スマホにしまうもの**: えらんだ場所からの一覧（種類ごとに20か所まで。`localStorage` の `car-shelter`）。電波がなくても見られるようにするため。「保存した一覧を消す」か、アカウントの削除で消える。「今いる場所」の一覧は、しまわない。
- **データセーフティ**: 変えなくてよい、と考えている（持ち主と Google が決めること）。理由: 当社のサーバーには、何も送らない。国土地理院に伝わるのは、IP アドレスと、どの地域（約30km×30km）のファイルかだけで、利用者が「近くをさがす」を押したときだけ（画面に、そう書いてある）。「おおよその位置情報」は、礼拝の通知のために、もう申告してある。
- **広告**: 出さない。
- **確かめ方**: `node tools/life-test.js`（タイルの番号・距離・近い順・だめなデータ・おぼえた一覧）。
- **審査の人への説明（英語）**: "Nearby evacuation sites: after the user taps Search, the device downloads the official public data tile (about 30 km square) of designated emergency evacuation sites from the Geospatial Information Authority of Japan and sorts it by distance on the device. The location is not sent to our servers. The official cautions (check with the municipality; sites are designated per disaster type; data is updated) are always shown, with the source credit."

### 「外国語で受診できる病院」（2027-01 に足した。「安全・くらし」のページの中）と、データセーフティ

- **何を足したか**: 「近くの避難場所」の下に「外国語で受診できる病院」。言葉（29）・種類（病院／診療所／歯科）・「24時間・365日」でしぼって、「近くをさがす」を押すと、近い順に 20か所まで出る（名前〔日本語と英語〕・種類・言葉・住所・受付の時間・電話のボタン・「地図で開く」・ホームページ・「くわしく」）。10の言葉。
- **データ（国の公式。2027-01-02 に取った）**:
  1. 厚生労働省・観光庁「外国人患者を受け入れる医療機関の情報を取りまとめたリスト」。ページ `https://www.mhlw.go.jp/stf/newpage_05774.html`（公開日 2026-12-24）。Excel `https://www.mhlw.go.jp/content/10800000/001785135.xlsx`（1,938,179 バイト、sha256 `ef5388f359480988bec38ad0a50495d1bc159f473866b9f8b3acfaf1d66d09d0`）。47 都道府県のシート、2,681 件（病院 1,005・診療所 1,103・歯科診療所 573）。緯度・経度は、入っていない。
  2. 厚生労働省「医療情報ネットのオープンデータ」（2026-12-01 時点）。ページ `https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html`。病院・診療所・歯科診療所の「施設票」（`01-1_hospital_facility_info_20261201.zip`・`02-1_clinic_…`・`03-1_dental_…`）。位置（緯度・経度）を、ここから取った。
- **使ってよい条件（公式のページで確かめた）**: `https://www.mhlw.go.jp/chosakuken/index.html`。公共データ利用規約（第1.0版）。出典を書く。編集・加工したときは、そのことを書く。国が作ったかのように見せない。→ 画面の下に、いつも「出典：…（厚生労働省ホームページ）URL、…を加工して作成」と出している（10の言葉。一覧の名前は、日本語の正式な名前のまま）。
- **一覧の注意（国の説明資料 `https://www.mhlw.go.jp/content/10800000/000957980.pdf`）**: 都道府県がえらんだ医療機関の一覧。「医療機関リストに掲載されていない医療機関における外国人患者の診療を妨げるもの・抑制するものではありません」。→ 画面に、いつも出している（のっていない病院でも受診できる・行く前に電話で確かめる・言葉は機械や電話の通訳のこともある・距離は直線・≈ はおおよそ・命にかかわるときは 119）。
- **データの作り方（国の一覧が新しくなったら、手で作り直す。自動では、新しくならない）**: ①上の Excel と、3つの zip を、空のフォルダーに取る。②`python3 -I -B tools/hosp-build.py <Excel> <一覧の公開日> <病院.zip> <診療所.zip> <歯科.zip> <位置のデータの日付>`（openpyxl が要る。ネットには、つながない）→ `life/hosp-index.json`（全国の位置と、しぼりこみ用の印）・`life/hosp-01.json`〜`hosp-47.json`（都道府県ごとの中身）・`life/hosp-meta.json`（件数・出どころのファイルの sha256）ができる。③`life/app.js` の `HP_VER` と、`index.html` の `LIFE_VER` を、1つ上げる。④`node tools/life-test.js`。国の Excel の形（見出し）が変わると、道具が止まる（まちがったまま作らない）。文が上限より長いときも、止まる（切らない）。
- **文の扱い**: 名前・住所・電話・時間・診療科と言葉・サポートの内容は、Excel のまま出す（訳さない・書きかえない）。取るのは、見えない記号と、前後の空白だけ。セルの中の改行は、名前・住所・電話では空白1つに、ほかは改行のまま。つづく半角の空白は、1つにする。
- **位置の付け方**（`hosp-meta.json` の `how`）: 一覧には位置がないので、オープンデータの施設と、名前と住所で つき合わせた。施設そのものの位置 2,343件（約87%）。町のまん中 239件・市区町村のまん中 89件（この2つは、画面で「≈」を付けて、切り上げた距離を出す。町 = 0.5km きざみ、市 = 1km きざみ）。位置なし 10件（その都道府県をえらんでいるときだけ、一覧の下に「—」で出す）。オープンデータの位置が、その市区町村から大きく外れているもの（まちがい）は、使わない。**「地図で開く」は、位置ではなく、名前と住所で、Google マップを開く**（位置がずれていても、地図は正しく開く）。
- **言葉のしぼりこみ**: 「対応診療科と対応外国語」と、サポートの欄に書いてある、2文字の記号（EN・ZH など。ISO 639-1 と読んだ。**Excel の中に、記号の説明は、ない**）と、日本語の言葉の名前（英語・中国語 など）から、29の言葉を拾った。言葉が読み取れなかったものが 117件ある（翻訳機だけ、など。「すべての言葉」では出る）。診療科ごとに話せる言葉がちがうことがあるので、「くわしく」に、登録のままの文を出している。
- **ホームページのアドレス（国の Excel の中で、こわれているものが多い）**: Excel のホームページの列は、多くの行で、アドレスの「/」が「.」に変わっている（例: `https://example.jp.hospital.` ← もとは `https://example.jp/hospital/`）。そのまま出すと、開けない。そこで（`hosp-meta.json` の `web`）: ①そのまま使えるもの 1,306。②終わりの「.」や、後ろの日本語のメモを取っただけのもの 979。③「http://」がなく、ホスト名だけのもの 8（`http://` を付けた）。④こわれているもの 486 は、**サイトのトップ（ホスト名まで）だけ**にして、**同じ施設の、オープンデータのホームページと、ホスト名が同じときだけ**出す（332）。確かめられないもの 154 と、アドレスの形でないもの 14 は、出さない。1つのセルに、いくつも書いてあるときは、はじめの1つ。
- **丸印の列に、文が書いてあるもの**: 「24時間365日」の列に、丸印でなく「1（救急搬送のみ）」「救急外来は可」などと書いてあるもの 31件は、**「24時間・365日」の印にしない**で、「くわしく」の中に、文のまま出す。言葉のサポートの「あり・なし」の列に、文が書いてあるもの 19件も、文のまま出す。「そのほかのカード」の列が数字だけのもの（1件）は、意味が分からないので、出さない。
- **電話のボタン**: 文の中の、はじめの電話番号（0 で始まる 10〜11けた、または +81）を読んで、`tel:` にする。読み取れない 11件（けたが足りない・文字がまざっている など）は、ボタンにせず、文のまま出す（番号を、推しはからない）。
- **しくみ**: サーバーのプログラムは、使わない（置いてあるファイルを取るだけ）。「近くをさがす」を押したときに、全国の一覧（約96KB）を取り、スマホの中で近い順を計算して、要る都道府県のファイル（1つ 約10〜290KB）だけ取る。場所は、どこにも送らない。何も保存しない（さがした結果も、えらんだ言葉も、しまわない）。取ったファイルは、サービスワーカーのキャッシュ（`msj-shell-1`）に入るので、**1回さがした地域は、電波がなくても出る**（試験 `hp5`: さがす前は、病院のファイルは1つも入っていない → 1回さがすと、全国の一覧と、その都道府県のファイルだけが入る → 電波を切って開き直しても、同じ一覧が出る。まだ取っていない都道府県が要るときは、「読みこめませんでした」と「もう一度」）。**同じ回に作ったデータの印**（`b`。12文字。中身から作る）: 全国の一覧と、都道府県のファイルで、印が同じでないと、使わない。データを作り直したあと、スマホに古いファイルが残っていても、新しいものと、まぜない（ちがったら、「読みこめませんでした」→「もう一度」で、全国の一覧から取り直す）。
- **場所**: 「近くの避難場所」と同じ（礼拝の時間のために決めた場所か、1回だけの「今いる場所」）。**病院のカードで場所を変えたときは、国土地理院へは、何も取りに行かない**（避難場所は、そのカードのボタンを押したときだけ）。
- **データセーフティ**: 変えなくてよい、と考えている（持ち主と Google が決めること）。理由: 位置は、送らない。取るのは、だれにも同じ公開データのファイルだけ。
- **広告**: 出さない。
- **外へのリンク**: 厚生労働省の元の一覧、日本政府観光局（JNTO）の医療機関さがし（`https://www.jnto.go.jp/emergency/jpn/mi_guide.html`。厚生労働省のページに のっているリンク。2027-01-02 に、作業場から開けた＝200。題名「日本を安心して旅していただくために―具合が悪くなったときに役立つガイド」）、Google マップ、各医療機関のホームページ（一覧に書いてあるアドレス。`http(s)://` の形のものだけ）。
- **まだ、していないこと**: 本物のスマホでの確かめ（電話のボタン・位置情報の許可）。10の言葉の文の、その言葉を話す人による見直し。
- **確かめ方**: `node tools/life-test.js`（言葉・データの形・全件が画面の決まりに入るか・近い順・だめなデータ）。
- **審査の人への説明（英語）**: "Hospitals that accept foreign patients: shows institutions from the official list published by Japan's Ministry of Health, Labour and Welfare and the Japan Tourism Agency (with source credit and a note that the data was edited). The list files are static files on our own host; the user's location is not sent and the nearest institutions are calculated on the device. Cautions are always shown (call before visiting; unlisted hospitals can also be visited; call 119 in an emergency)."

### 「くらしの手続き」（2027-01 に足した。「安全・くらし」のページの中）と、データセーフティ

- **何を足したか**: 「在留期間のお知らせ」の下に「くらしの手続き」。3つの章（押すと開く）: ① 市役所（市区町村）の手続き（住所の届け＝転入届・引っ越すとき・マイナンバーカード・健康保険と年金）② 銀行口座（開く・変わったら銀行に知らせる・使わなくなったら解約・違法な銀行を使わない）③ 携帯電話（契約するとき・気をつけること）。章ごとに「窓口で、この日本語を見せてください」の枠（「転入届を出したいです。」「銀行口座を開きたいです。」「携帯電話を契約したいです。」＝このアプリが書いた、かんたんな文）。10の言葉。`life/app.js` の `PRL`・`PR_PLAN`・`PR_URLS`・`PR_SAY`。
- **出どころ**: 出入国在留管理庁「生活・就労ガイドブック」**日本語版・第8版**（2026年2月。2025年8月1日時点の制度）。ページ `https://www.moj.go.jp/isa/support/portal/guidebook_all.html`、PDF `https://www.moj.go.jp/isa/content/930004717.pdf`（2027-01-02 に取った。11,827,560 バイト。sha256 `0f0c1aeb1e7f4b4a55ff5e90a9a1397386cdb1763f8598a0fa937362b184e407`）。使った所: 第2章 1-1（住所の届出）・2（マイナンバー制度）、第6章 2-2（国民健康保険）、第7章 1-1（国民年金）、第12章 3-4（携帯電話）・3-5（銀行口座）。
- **使ってよい条件（公式のページで確かめた。2027-01-02）**: 出入国在留管理庁のサイトの内容は「公共データ利用規約（第1.0版）」（`https://www.moj.go.jp/isa/copyright/index2.html`）。出典を書く。編集・加工したときは、そのことを書き、国が作ったように見せない。別の決まりがあるもの（別紙）は、富士山・桜の画像だけ。リンクは自由（`https://www.moj.go.jp/isa/copyright/index.html`）。ガイドブックのページに「各言語版のガイドブック及びチラシについては、利用規約の範囲内における利用であれば当庁への申請は不要です。」とある。→ 画面の下に、出どころ・「このアプリが、短く書きなおしました。国が作った文そのものでは、ありません。」を、10の言葉で出している（`prSrc`）。
- **文の作り方**: ガイドブックに書いてあることだけを、短く書きなおした（足していない）。10の言葉の文は、**このアプリが書いたもの**（公式の訳ではない）。公式の外国語版（英語・インドネシア語・トルコ語など。どれも第7版・2025年3月）は、言葉の選び方の参考に読んだ（英語 sha256 `74d53bc26706168a0f94527fc9aaae3b686ce35ed02073559d0a15327e7a0a02`、インドネシア語 `83ddc690f20dbd51821506bd3fdcb546fe4a6e653fcbf04e4d0ae61da3f53482`、トルコ語 `6a91e923626a5fd5e43ca4f82eece0ce82ac6b70db6f1f5245f523bc7e552431`）。アラビア語・ウルドゥー語・ベンガル語・マレー語・ペルシア語・ウズベク語の公式版は、ない。「転入届」「転出届」「転居届」「住民票」「印鑑」は、窓口で通じるように、日本語のまま、どの言葉の文にも入れた。
- **数字**（公式と同じ。試験で、10の言葉とも確かめる）: 14日以内（転入届・転居届）、12けた（マイナンバー）、75歳未満・3か月以下（国民健康保険）、20歳以上60歳未満（年金）、1年以下の懲役または100万円以下の罰金（口座の売り買い）。
- **版が新しくなったとき**: 日本語版の PDF を取り、`pdftotext -layout` で文字にして、`python3 -I -B tools/guide-check.py guide-ja.txt`。アプリの文のもとになった48の文が、ガイドブックに今もあるかを見る（ネットは使わない）。「ない」と出た文は、読みなおして、`PRL`（10の言葉）・道具の `FACTS`・`PR_ED`・`PR_YM` を直す。2027-01-02: 第8版で、48の文・ない 0。
- **しくみ**: 読むだけ。**何も保存しない・何も送らない**（開いた章は、アプリを開きなおすまでの間だけ、おぼえる。`localStorage` も通信も使わない）。文は、アプリの中（`/life/app.js`）に入っているので、1回開けば、電波がなくても読める。
- **外へのリンク**（どれも国の公式のページ。新しいタブ）: ガイドブックのページ（出入国在留管理庁）、総務省「外国人住民の、住所の届け」（日本語・英語・インドネシア語のページ。ほかの言葉は英語）、マイナンバーカードの申し込み（`https://www.kojinbango-card.go.jp/en-kofushinse/`）、金融庁「日本でくらすための銀行口座や送金の使い方」（日本語・英語）。総務省・マイナンバーカード・金融庁のアドレスは、ガイドブックに書いてあるもの。 **開くかの確かめ（2027-01-02）**: ガイドブックのページ・総務省の3つのページ（題名「転入・転出」「Move in / Move out」「Mutasi Masuk dan Mutasi Keluar」）・金融庁の2つのページ（題名「外国人の受入れ・共生に関する金融関連施策について」「Living in Japan: How to Open a Bank Account and Send Money」）は、200 で開いた。**マイナンバーカードのサイトだけは、サイト側が自動のアクセスを断る（403）ので、ここからは、開いて確かめていない**（アドレスは、ガイドブックの日本語版・英語版・インドネシア語版・トルコ語版に書いてあるものと、同じ）。本物のスマホで、押して確かめること。
- **気をつけること（画面にも書いてある）**: くわしい決まり・要るものは、市区町村・銀行・携帯電話会社で、ちがうことがある。行く前に、確かめる。
- **データセーフティ**: 変わらない。新しく集めるもの・送るものは、ない。
- **広告**: 出さない。
- **まだ、していないこと**: 10の言葉の文の、その言葉を話す人による見直し。本物のスマホでの確かめ（マイナンバーカードのサイトのリンクも）。
- **確かめ方**: `node tools/life-test.js`（言葉・数字・出どころの文・リンク・保存も通信もしないこと）、`tools/guide-check.py`（上のとおり）。
- **審査の人への説明（英語）**: "Everyday procedures: a short, read-only summary of city-office, bank-account and mobile-phone procedures, reworded by us from the official 'Guidebook on Living and Working' (8th edition) of the Immigration Services Agency of Japan, with credit and links to the official pages. It collects nothing, stores nothing and sends nothing."

### アーチ形のアイコン（2027-01 に、新しい絵に変えた）

- **何を変えたか**: 持ち主が用意した2まいの絵（アーチ形の絵が 3×3 に並んだもの。9個ずつ）から、18個を切り出して、アプリの絵を入れかえた。ファイルは `/ico/n-<名前>.webp`（192×192・まわりは透明・18個で約226KB）。
  - 1まい目（ホームの9つ）: `salah`（礼拝の時間）・`qibla`（キブラ）・`mosque`（近くのモスク）・`halal`（ハラール飲食店）・`food`（食品チェック）・`card`（日本語カード）・`quran`（コーラン）・`tasbih`（タスビーフ）・`hcal`（イスラム暦）。
  - 2まい目（ほかの9つ）: `jobs`（求人）・`rent`（賃貸）・`japan`（留学）・`market`（マーケット）・`schedule`（予定）・`money`（経費・仕入れ・見積）・`car`（自動車）・`advisors`（法人・税務・ビザ）・`talk`（お問い合わせ・掲示板）。
- **変わる画面**: ホーム（「すぐに使える」の6つ・「生活支援」の4つ・「イスラム生活」の3つ）、マイページの一覧、読みもの（`/guide/`）の一覧。大きさ・並び・押したときの動きは、前と同じ。
- **変えていないもの**: ページの上の小さい絵（キブラ・タスビーフ・イスラム暦・モスク・コーラン）と、キブラの針の先のカアバの絵（`/ico/salah.webp` など。背景が透明の絵）。「安全・くらし」の盾の絵。アプリそのもののアイコン（`/icon-192.png` など）・Google Play の絵。
- **名前を新しくした理由**: `/ico/` の絵は、ブラウザが30日おぼえる（`vercel.json`）。同じ名前で上書きすると、前の絵が残る。絵を差しかえるときは、`index.html` の `SUP_ICO_VER` を1つ上げる（今は 3）。
- **前の絵（`/ico/m-*.webp`・`arch.svg`・`a-*.svg`）**: もう、どこからも使っていない。前の画面を開いたままの人のために、ファイルは、しばらく残してある（消してよい）。
- **切り出し方**: `python3 -I -B tools/icon-cut.py <絵.png> <出す所> 名前1 … 名前9`（ますの真ん中から、つながっている所だけを取る。まわりに散ったごみ・となりの絵を入れない）。もとの2まいの絵（約2MBずつ）は、リポジトリには入れていない。
- **確かめ方**: `node tools/icon-test.js`（18個がある・192×192・透明・ホームとマイページの決まり・電波なしの一覧・読みものの絵）。読みものは `node tools/guide/build.js` で作りなおす（絵の名前は `tools/guide/text1.js`・`text2.js` の `ico`）。
- **データセーフティ**: 変わらない（絵だけ）。
- **Google Play のお店のページの写真**: 前のアイコンが写っている。新しい写真にするかは、持ち主が決める。
