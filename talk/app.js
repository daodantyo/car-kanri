// MUSLIM SUPPORT JAPAN — コミュニケーション（2026-12-24）
//   board   … 掲示板（みんなが読める。書く・返事は、ログインした人だけ。文字だけ）
//   contact … お問い合わせ（送った人と運営だけが見られる。運営は、一覧を見て、返事を書く）
// このファイルは、index.html が、上のページを開いたときに読み込む（talkHtml）。直したら、index.html の TALK_VER を1つ上げる。
// index.html の中のものを使う: lang・ui・t・esc・render・openModal・closeModal・needLogin・rulesAgreed・needRules・rulesLinkHtml・msqClean・
//   blockOwner・isBlockedOwner・getBlockedOwners・blockNote・isAdminUser・currentUser・isGuest・fbAuth・dbAuth・FIREBASE_URL・lockCardHtml・gsl・
//   tkl・TALK_TABS・talkMsgs・talkFresh・talkUnreadUser・talkUnreadAdmin・talkSet・talkCheck
// しまう場所（Firebase。ルールは、Firebase の画面で公開したもの）:
//   /car-kanri/board/<番号>            { owner, name, text, ts, r:{ <番号>:{ owner, name, text, ts } } }  … だれでも読める。書けるのは本人。直せない（消すだけ）
//   /car-kanri/inbox/<利用者の番号>    { name, seenU, seenA, m:{ <番号>:{ from:"user"|"admin", text, ts } } } … 本人と運営だけ
//   /car-kanri/talkLast/<利用者の番号> … 最後に書いた時刻（20秒は、続けて書けない。ルールが確かめる）
//   /car-kanri/reports/<番号>          { kind:"board", itemKey, itemName, owner, reporter, ts } … 通報。読めるのは、運営だけ

var TK_ID = /^[A-Za-z0-9_-]{12,40}$/, TK_UID = /^[A-Za-z0-9_-]{1,128}$/;
var TK_MAX = { post:500, reply:300, msg:500, name:30 }, TK_GAP = 21000;   // TK_GAP: 続けて書けるまでの時間（ルールは20秒。少し長めに待つ）
var TK = { seq:0, st:0, posts:null, limit:50, more:false, open:{}, busy:false, lastAt:0,
           boxSeq:0, boxSt:0, box:null, sent:false, cdraft:"",
           allSeq:0, allSt:0, all:null, sel:"", adraft:"", repSeq:0, reps:null };

// ---- 言葉（10の言葉）。運営だけに出る文（a…）は、日本語と英語 ----
var TKL = {
  ja:{ bLead:"みんなが読める場所です。質問や、役に立つ話を書いてください。", bCare:"電話番号・住所など、知られたくないことは、書かないでください。", bNew:"＋ 書きこむ", bNone:"まだ、書きこみがありません。",
    bName:"名前（ニックネーム）", bNameHint:"本名でなくて、大丈夫です。", bText:"書きこみ", bTextPh:"質問や、お知らせを書いてください", bSend:"書きこむ",
    bReply:"返事を書く", bReplyPh:"返事を書いてください", bReplySend:"返事を送る", bMoreR:"前の返事を見る（{n}）", bMore:"もっと前の書きこみを見る",
    bDel:"消す", bDelAsk:"この書きこみを消しますか？\n（返事も、いっしょに消えます）", bDelRAsk:"この返事を消しますか？",
    bReport:"通報", bReportAsk:"この書きこみを、よくない内容として通報しますか？", bReportDone:"通報しました。運営が確認します。", bHide:"見えなくする", you:"あなた",
    needName:"名前を入れてください。", needText:"文を入れてください。", wait:"続けて書くには、あと{n}秒、待ってください。", failed:"うまくいきませんでした。少し待って、もう一度ためしてください。", sending:"送っています…",
    cLead:"ここに書いたことは、あなたと運営だけが見られます。", cLead2:"返事は、このページに出ます。数日かかることがあります。", cName:"お名前（なくても大丈夫です）", cPh:"質問や、ご意見を書いてください",
    cSend:"送る", cSent:"送りました。返事は、このページに出ます。", cHist:"これまでのやりとり", cNone:"まだ、やりとりはありません。", cOp:"運営", cDel:"このやりとりを消す", cDelAsk:"このやりとりを、ぜんぶ消しますか？\n（元に戻せません）",
    aTitle:"お問い合わせの一覧です。運営（あなた）だけに見えます。", aNone:"お問い合わせは、まだありません。", aNew:"新しい", aWait:"まだ返事していない", aBack:"← 一覧へ戻る",
    aReplyPh:"返事を書いてください", aReplySend:"返事を送る", aDel:"このやりとりを消す", aDelAsk:"このやりとりを、ぜんぶ消しますか？\n（元に戻せません）", aNoName:"（名前なし）",
    aDelOther:"【運営】ほかの人の書きこみを消します。よろしいですか？", aRepN:"通報 {n}件", aClear:"通報を片づける", aReps:"通報の一覧（{n}）", aRepNone:"通報は、ありません。",
    aRepNote:"通報された中身を確かめて、よくないものは、そのページで消してください。確かめたら「片づける」を押します。", aClear1:"片づける",
    aKind_board:"掲示板", aKind_market:"マーケット", aKind_pro:"専門家", aKind_mosque:"モスク", aKind_halal:"ハラールの店", aKind_jobs:"求人", aKind_rent:"賃貸物件" },
  en:{ bLead:"Everyone can read this board. Ask questions or share useful tips.", bCare:"Please do not write things you want to keep private, such as a phone number or an address.", bNew:"＋ Write a post", bNone:"No posts yet.",
    bName:"Name (nickname)", bNameHint:"It does not have to be your real name.", bText:"Your post", bTextPh:"Write your question or news", bSend:"Post",
    bReply:"Reply", bReplyPh:"Write your reply", bReplySend:"Send reply", bMoreR:"Show earlier replies ({n})", bMore:"Show older posts",
    bDel:"Delete", bDelAsk:"Delete this post?\n(Its replies will be deleted too.)", bDelRAsk:"Delete this reply?",
    bReport:"Report", bReportAsk:"Report this as inappropriate?", bReportDone:"Reported. Thank you — our team will review it.", bHide:"Hide", you:"You",
    needName:"Please enter a name.", needText:"Please write something.", wait:"Please wait {n} more seconds before writing again.", failed:"Something went wrong. Please wait a moment and try again.", sending:"Sending…",
    cLead:"Only you and our team can see what you write here.", cLead2:"The reply will appear on this page. It may take a few days.", cName:"Your name (optional)", cPh:"Write your question or opinion",
    cSend:"Send", cSent:"Sent. The reply will appear on this page.", cHist:"Your messages", cNone:"No messages yet.", cOp:"Support team", cDel:"Delete this conversation", cDelAsk:"Delete this whole conversation?\n(This cannot be undone.)",
    aTitle:"List of messages. Only you (the operator) can see this.", aNone:"No messages yet.", aNew:"New", aWait:"Not answered", aBack:"← Back to the list",
    aReplyPh:"Write your reply", aReplySend:"Send reply", aDel:"Delete this conversation", aDelAsk:"Delete this whole conversation?\n(This cannot be undone.)", aNoName:"(no name)",
    aDelOther:"[Operator] Delete another person's post. Are you sure?", aRepN:"{n} report(s)", aClear:"Clear the reports", aReps:"Reports ({n})", aRepNone:"No reports.",
    aRepNote:"Check what was reported and delete bad content on its page. Then press “Clear”.", aClear1:"Clear",
    aKind_board:"Board", aKind_market:"Market", aKind_pro:"Professional", aKind_mosque:"Mosque", aKind_halal:"Halal place", aKind_jobs:"Job", aKind_rent:"Rental" },
  ar:{ bLead:"هذه اللوحة يقرؤها الجميع. اكتب أسئلتك أو معلومات مفيدة.", bCare:"من فضلك لا تكتب ما تريد إبقاءه خاصًا، مثل رقم الهاتف أو العنوان.", bNew:"＋ اكتب منشورًا", bNone:"لا توجد منشورات بعد.",
    bName:"الاسم (اسم مستعار)", bNameHint:"لا يلزم أن يكون اسمك الحقيقي.", bText:"منشورك", bTextPh:"اكتب سؤالك أو خبرك", bSend:"نشر",
    bReply:"رد", bReplyPh:"اكتب ردك", bReplySend:"إرسال الرد", bMoreR:"عرض الردود السابقة ({n})", bMore:"عرض المنشورات الأقدم",
    bDel:"حذف", bDelAsk:"هل تريد حذف هذا المنشور؟\n(ستُحذف الردود عليه أيضًا.)", bDelRAsk:"هل تريد حذف هذا الرد؟",
    bReport:"إبلاغ", bReportAsk:"هل تريد الإبلاغ عن هذا كمحتوى غير لائق؟", bReportDone:"تم الإبلاغ. شكرًا لك، سيراجعه فريق الإدارة.", bHide:"إخفاء", you:"أنت",
    needName:"يرجى إدخال اسم.", needText:"يرجى كتابة شيء.", wait:"يرجى الانتظار {n} ثانية قبل الكتابة مرة أخرى.", failed:"حدث خطأ. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.", sending:"جارٍ الإرسال…",
    cLead:"ما تكتبه هنا يراه أنت وفريق الإدارة فقط.", cLead2:"سيظهر الرد في هذه الصفحة. قد يستغرق بضعة أيام.", cName:"اسمك (اختياري)", cPh:"اكتب سؤالك أو رأيك",
    cSend:"إرسال", cSent:"تم الإرسال. سيظهر الرد في هذه الصفحة.", cHist:"رسائلك", cNone:"لا توجد رسائل بعد.", cOp:"فريق الإدارة", cDel:"حذف هذه المحادثة", cDelAsk:"هل تريد حذف هذه المحادثة كلها؟\n(لا يمكن التراجع.)" },
  ur:{ bLead:"یہ بورڈ سب پڑھ سکتے ہیں۔ اپنے سوالات یا مفید باتیں لکھیں۔", bCare:"براہِ کرم ایسی چیزیں نہ لکھیں جو آپ نجی رکھنا چاہتے ہیں، جیسے فون نمبر یا پتہ۔", bNew:"＋ پوسٹ لکھیں", bNone:"ابھی کوئی پوسٹ نہیں ہے۔",
    bName:"نام (عرفی نام)", bNameHint:"اصلی نام ہونا ضروری نہیں۔", bText:"آپ کی پوسٹ", bTextPh:"اپنا سوال یا خبر لکھیں", bSend:"پوسٹ کریں",
    bReply:"جواب دیں", bReplyPh:"اپنا جواب لکھیں", bReplySend:"جواب بھیجیں", bMoreR:"پہلے کے جوابات دیکھیں ({n})", bMore:"پرانی پوسٹس دیکھیں",
    bDel:"حذف کریں", bDelAsk:"کیا یہ پوسٹ حذف کریں؟\n(اس کے جوابات بھی حذف ہو جائیں گے۔)", bDelRAsk:"کیا یہ جواب حذف کریں؟",
    bReport:"رپورٹ", bReportAsk:"کیا اسے نامناسب مواد کے طور پر رپورٹ کریں؟", bReportDone:"رپورٹ ہو گئی۔ شکریہ — ٹیم جائزہ لے گی۔", bHide:"چھپائیں", you:"آپ",
    needName:"براہِ کرم نام درج کریں۔", needText:"براہِ کرم کچھ لکھیں۔", wait:"دوبارہ لکھنے سے پہلے مزید {n} سیکنڈ انتظار کریں۔", failed:"کچھ غلط ہو گیا۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔", sending:"بھیجا جا رہا ہے…",
    cLead:"یہاں لکھی گئی بات صرف آپ اور ہماری ٹیم دیکھ سکتی ہے۔", cLead2:"جواب اسی صفحے پر آئے گا۔ اس میں چند دن لگ سکتے ہیں۔", cName:"آپ کا نام (اختیاری)", cPh:"اپنا سوال یا رائے لکھیں",
    cSend:"بھیجیں", cSent:"بھیج دیا گیا۔ جواب اسی صفحے پر آئے گا۔", cHist:"آپ کے پیغامات", cNone:"ابھی کوئی پیغام نہیں ہے۔", cOp:"ہماری ٹیم", cDel:"یہ گفتگو حذف کریں", cDelAsk:"کیا یہ پوری گفتگو حذف کریں؟\n(یہ واپس نہیں ہو سکتا۔)" },
  id:{ bLead:"Papan ini bisa dibaca semua orang. Tulis pertanyaan atau info yang berguna.", bCare:"Mohon jangan menulis hal yang ingin Anda rahasiakan, seperti nomor telepon atau alamat.", bNew:"＋ Tulis postingan", bNone:"Belum ada postingan.",
    bName:"Nama (nama panggilan)", bNameHint:"Tidak harus nama asli.", bText:"Postingan Anda", bTextPh:"Tulis pertanyaan atau kabar Anda", bSend:"Kirim postingan",
    bReply:"Balas", bReplyPh:"Tulis balasan Anda", bReplySend:"Kirim balasan", bMoreR:"Lihat balasan sebelumnya ({n})", bMore:"Lihat postingan lama",
    bDel:"Hapus", bDelAsk:"Hapus postingan ini?\n(Balasannya juga akan dihapus.)", bDelRAsk:"Hapus balasan ini?",
    bReport:"Laporkan", bReportAsk:"Laporkan ini sebagai konten tidak pantas?", bReportDone:"Sudah dilaporkan. Terima kasih — tim kami akan memeriksanya.", bHide:"Sembunyikan", you:"Anda",
    needName:"Mohon isi nama.", needText:"Mohon tulis sesuatu.", wait:"Mohon tunggu {n} detik lagi sebelum menulis lagi.", failed:"Terjadi kesalahan. Mohon tunggu sebentar lalu coba lagi.", sending:"Mengirim…",
    cLead:"Yang Anda tulis di sini hanya bisa dilihat oleh Anda dan tim kami.", cLead2:"Balasan akan muncul di halaman ini. Mungkin perlu beberapa hari.", cName:"Nama Anda (opsional)", cPh:"Tulis pertanyaan atau pendapat Anda",
    cSend:"Kirim", cSent:"Terkirim. Balasan akan muncul di halaman ini.", cHist:"Pesan Anda", cNone:"Belum ada pesan.", cOp:"Tim kami", cDel:"Hapus percakapan ini", cDelAsk:"Hapus seluruh percakapan ini?\n(Tidak bisa dibatalkan.)" },
  bn:{ bLead:"এই বোর্ড সবাই পড়তে পারে। আপনার প্রশ্ন বা দরকারি তথ্য লিখুন।", bCare:"অনুগ্রহ করে ফোন নম্বর বা ঠিকানার মতো গোপন রাখতে চান এমন কিছু লিখবেন না।", bNew:"＋ পোস্ট লিখুন", bNone:"এখনও কোনো পোস্ট নেই।",
    bName:"নাম (ডাকনাম)", bNameHint:"আসল নাম হতে হবে না।", bText:"আপনার পোস্ট", bTextPh:"আপনার প্রশ্ন বা খবর লিখুন", bSend:"পোস্ট করুন",
    bReply:"উত্তর দিন", bReplyPh:"আপনার উত্তর লিখুন", bReplySend:"উত্তর পাঠান", bMoreR:"আগের উত্তরগুলো দেখুন ({n})", bMore:"পুরোনো পোস্ট দেখুন",
    bDel:"মুছুন", bDelAsk:"এই পোস্টটি মুছবেন?\n(এর উত্তরগুলোও মুছে যাবে।)", bDelRAsk:"এই উত্তরটি মুছবেন?",
    bReport:"রিপোর্ট", bReportAsk:"এটিকে অনুপযুক্ত হিসেবে রিপোর্ট করবেন?", bReportDone:"রিপোর্ট করা হয়েছে। ধন্যবাদ — আমাদের টিম এটি দেখবে।", bHide:"লুকান", you:"আপনি",
    needName:"অনুগ্রহ করে নাম লিখুন।", needText:"অনুগ্রহ করে কিছু লিখুন।", wait:"আবার লেখার আগে আরও {n} সেকেন্ড অপেক্ষা করুন।", failed:"কিছু একটা ভুল হয়েছে। একটু পরে আবার চেষ্টা করুন।", sending:"পাঠানো হচ্ছে…",
    cLead:"এখানে যা লিখবেন তা শুধু আপনি এবং আমাদের টিম দেখতে পাবে।", cLead2:"উত্তর এই পৃষ্ঠায় দেখা যাবে। কয়েক দিন লাগতে পারে।", cName:"আপনার নাম (ঐচ্ছিক)", cPh:"আপনার প্রশ্ন বা মতামত লিখুন",
    cSend:"পাঠান", cSent:"পাঠানো হয়েছে। উত্তর এই পৃষ্ঠায় দেখা যাবে।", cHist:"আপনার বার্তা", cNone:"এখনও কোনো বার্তা নেই।", cOp:"আমাদের টিম", cDel:"এই কথোপকথন মুছুন", cDelAsk:"পুরো কথোপকথনটি মুছবেন?\n(এটি ফেরানো যাবে না।)" },
  ms:{ bLead:"Papan ini boleh dibaca oleh semua orang. Tulis soalan atau maklumat yang berguna.", bCare:"Sila jangan tulis perkara yang anda mahu rahsiakan, seperti nombor telefon atau alamat.", bNew:"＋ Tulis siaran", bNone:"Belum ada siaran.",
    bName:"Nama (nama samaran)", bNameHint:"Tidak perlu nama sebenar.", bText:"Siaran anda", bTextPh:"Tulis soalan atau berita anda", bSend:"Hantar siaran",
    bReply:"Balas", bReplyPh:"Tulis balasan anda", bReplySend:"Hantar balasan", bMoreR:"Lihat balasan terdahulu ({n})", bMore:"Lihat siaran lama",
    bDel:"Padam", bDelAsk:"Padam siaran ini?\n(Balasannya juga akan dipadam.)", bDelRAsk:"Padam balasan ini?",
    bReport:"Lapor", bReportAsk:"Laporkan ini sebagai kandungan tidak sesuai?", bReportDone:"Telah dilaporkan. Terima kasih — pasukan kami akan menyemaknya.", bHide:"Sembunyi", you:"Anda",
    needName:"Sila masukkan nama.", needText:"Sila tulis sesuatu.", wait:"Sila tunggu {n} saat lagi sebelum menulis semula.", failed:"Sesuatu tidak kena. Sila tunggu sebentar dan cuba lagi.", sending:"Menghantar…",
    cLead:"Apa yang anda tulis di sini hanya boleh dilihat oleh anda dan pasukan kami.", cLead2:"Balasan akan muncul di halaman ini. Ia mungkin mengambil masa beberapa hari.", cName:"Nama anda (pilihan)", cPh:"Tulis soalan atau pendapat anda",
    cSend:"Hantar", cSent:"Dihantar. Balasan akan muncul di halaman ini.", cHist:"Mesej anda", cNone:"Belum ada mesej.", cOp:"Pasukan kami", cDel:"Padam perbualan ini", cDelAsk:"Padam seluruh perbualan ini?\n(Ini tidak boleh dibatalkan.)" },
  tr:{ bLead:"Bu panoyu herkes okuyabilir. Sorularınızı veya faydalı bilgileri yazın.", bCare:"Lütfen telefon numarası veya adres gibi gizli kalmasını istediğiniz şeyleri yazmayın.", bNew:"＋ Gönderi yaz", bNone:"Henüz gönderi yok.",
    bName:"Ad (takma ad)", bNameHint:"Gerçek adınız olmak zorunda değil.", bText:"Gönderiniz", bTextPh:"Sorunuzu veya haberinizi yazın", bSend:"Paylaş",
    bReply:"Yanıtla", bReplyPh:"Yanıtınızı yazın", bReplySend:"Yanıtı gönder", bMoreR:"Önceki yanıtları göster ({n})", bMore:"Eski gönderileri göster",
    bDel:"Sil", bDelAsk:"Bu gönderi silinsin mi?\n(Yanıtları da silinir.)", bDelRAsk:"Bu yanıt silinsin mi?",
    bReport:"Bildir", bReportAsk:"Bu içerik uygunsuz olarak bildirilsin mi?", bReportDone:"Bildirildi. Teşekkürler — ekibimiz inceleyecek.", bHide:"Gizle", you:"Siz",
    needName:"Lütfen bir ad girin.", needText:"Lütfen bir şeyler yazın.", wait:"Tekrar yazmadan önce lütfen {n} saniye daha bekleyin.", failed:"Bir sorun oluştu. Lütfen biraz bekleyip tekrar deneyin.", sending:"Gönderiliyor…",
    cLead:"Buraya yazdıklarınızı yalnızca siz ve ekibimiz görebilir.", cLead2:"Yanıt bu sayfada görünecek. Birkaç gün sürebilir.", cName:"Adınız (isteğe bağlı)", cPh:"Sorunuzu veya görüşünüzü yazın",
    cSend:"Gönder", cSent:"Gönderildi. Yanıt bu sayfada görünecek.", cHist:"Mesajlarınız", cNone:"Henüz mesaj yok.", cOp:"Ekibimiz", cDel:"Bu konuşmayı sil", cDelAsk:"Bu konuşmanın tamamı silinsin mi?\n(Bu işlem geri alınamaz.)" },
  fa:{ bLead:"این تابلو را همه می‌توانند بخوانند. پرسش‌ها یا نکته‌های مفید خود را بنویسید.", bCare:"لطفاً چیزهایی را که می‌خواهید خصوصی بماند، مانند شماره تلفن یا نشانی، ننویسید.", bNew:"＋ نوشتن پست", bNone:"هنوز پستی وجود ندارد.",
    bName:"نام (نام مستعار)", bNameHint:"لازم نیست نام واقعی شما باشد.", bText:"پست شما", bTextPh:"پرسش یا خبر خود را بنویسید", bSend:"ارسال پست",
    bReply:"پاسخ", bReplyPh:"پاسخ خود را بنویسید", bReplySend:"ارسال پاسخ", bMoreR:"نمایش پاسخ‌های قبلی ({n})", bMore:"نمایش پست‌های قدیمی‌تر",
    bDel:"حذف", bDelAsk:"این پست حذف شود؟\n(پاسخ‌های آن هم حذف می‌شود.)", bDelRAsk:"این پاسخ حذف شود؟",
    bReport:"گزارش", bReportAsk:"این مورد به‌عنوان محتوای نامناسب گزارش شود؟", bReportDone:"گزارش شد. سپاسگزاریم — تیم ما آن را بررسی می‌کند.", bHide:"پنهان کردن", you:"شما",
    needName:"لطفاً یک نام وارد کنید.", needText:"لطفاً چیزی بنویسید.", wait:"لطفاً پیش از نوشتن دوباره، {n} ثانیهٔ دیگر صبر کنید.", failed:"مشکلی پیش آمد. لطفاً کمی صبر کنید و دوباره امتحان کنید.", sending:"در حال ارسال…",
    cLead:"آنچه اینجا می‌نویسید را فقط شما و تیم ما می‌بینیم.", cLead2:"پاسخ در همین صفحه نمایش داده می‌شود. ممکن است چند روز طول بکشد.", cName:"نام شما (اختیاری)", cPh:"پرسش یا نظر خود را بنویسید",
    cSend:"ارسال", cSent:"ارسال شد. پاسخ در همین صفحه نمایش داده می‌شود.", cHist:"پیام‌های شما", cNone:"هنوز پیامی وجود ندارد.", cOp:"تیم ما", cDel:"حذف این گفتگو", cDelAsk:"کل این گفتگو حذف شود؟\n(این کار قابل بازگشت نیست.)" },
  uz:{ bLead:"Bu taxtani hamma o'qiy oladi. Savollaringizni yoki foydali ma'lumotlarni yozing.", bCare:"Iltimos, telefon raqami yoki manzil kabi sir saqlamoqchi bo'lgan narsalarni yozmang.", bNew:"＋ Post yozish", bNone:"Hozircha postlar yo'q.",
    bName:"Ism (taxallus)", bNameHint:"Haqiqiy ismingiz bo'lishi shart emas.", bText:"Postingiz", bTextPh:"Savolingiz yoki xabaringizni yozing", bSend:"Joylash",
    bReply:"Javob yozish", bReplyPh:"Javobingizni yozing", bReplySend:"Javobni yuborish", bMoreR:"Oldingi javoblarni ko'rish ({n})", bMore:"Eski postlarni ko'rish",
    bDel:"O'chirish", bDelAsk:"Bu post o'chirilsinmi?\n(Javoblari ham o'chiriladi.)", bDelRAsk:"Bu javob o'chirilsinmi?",
    bReport:"Shikoyat", bReportAsk:"Bu nomaqbul kontent sifatida xabar qilinsinmi?", bReportDone:"Xabar qilindi. Rahmat — jamoamiz ko'rib chiqadi.", bHide:"Yashirish", you:"Siz",
    needName:"Iltimos, ism kiriting.", needText:"Iltimos, biror narsa yozing.", wait:"Qayta yozishdan oldin yana {n} soniya kuting.", failed:"Xatolik yuz berdi. Biroz kutib, qayta urinib ko'ring.", sending:"Yuborilmoqda…",
    cLead:"Bu yerda yozganlaringizni faqat siz va jamoamiz ko'ra oladi.", cLead2:"Javob shu sahifada ko'rinadi. Bir necha kun vaqt olishi mumkin.", cName:"Ismingiz (ixtiyoriy)", cPh:"Savolingiz yoki fikringizni yozing",
    cSend:"Yuborish", cSent:"Yuborildi. Javob shu sahifada ko'rinadi.", cHist:"Xabarlaringiz", cNone:"Hozircha xabarlar yo'q.", cOp:"Jamoamiz", cDel:"Bu suhbatni o'chirish", cDelAsk:"Butun suhbat o'chirilsinmi?\n(Buni ortga qaytarib bo'lmaydi.)" }
};
function tk(k){
  var a = TKL[lang] || TKL.en;
  if(a[k] != null) return a[k];
  if(TKL.en[k] != null) return TKL.en[k];
  return TKL.ja[k] != null ? TKL.ja[k] : k;
}

// ---- 小さな道具 ----
function tkEl(id){ return document.getElementById(id); }
function tkCnt(n){ return lang==="ja" ? "（"+n+"）" : " ("+n+")"; }
function tkPad(n){ return String(n).padStart(2, "0"); }
// 時刻: 今日なら「14:20」、今年なら「12/23 14:20」、ほかは「2025/12/23 14:20」（数字だけ。どの言葉でも同じ）
function tkTime(ts){
  var d = new Date(ts), n = new Date(); if(isNaN(d.getTime())) return "";
  var hm = tkPad(d.getHours())+":"+tkPad(d.getMinutes()), md = (d.getMonth()+1)+"/"+d.getDate();
  if(d.getFullYear()===n.getFullYear() && d.getMonth()===n.getMonth() && d.getDate()===n.getDate()) return hm;
  return (d.getFullYear()===n.getFullYear() ? "" : d.getFullYear()+"/") + md + " " + hm;
}
function tkTimeHtml(ts){ return '<span class="tktm" dir="ltr">'+esc(tkTime(ts))+'</span>'; }
function tkName(v){ return msqClean(v, TK_MAX.name) || "…"; }
// 文: 見えない文字を取る。行を変えるのは、そのまま（3つ以上つづく空の行は、1つに）
function tkCleanText(v, max){
  return String(v==null ? "" : v).replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, " ")
    .replace(/[ \u3000]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
// 番号: 時刻（9文字）＋でたらめな12文字。ルールの形（12〜40文字の英数字）に合う
function tkId(){
  var a = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", s = Date.now().toString(36).padStart(9, "0"), r = new Uint8Array(12);
  try { crypto.getRandomValues(r); } catch(e){ for(var i=0;i<12;i++) r[i] = Math.floor(Math.random() * 256); }
  for(var j=0;j<12;j++) s += a[r[j] % 62];
  return s;
}
function tkAuthed(){ try { return !!(fbAuth.currentUser && fbAuth.currentUser.uid===currentUser && TK_UID.test(String(currentUser))); } catch(e){ return false; } }
function tkSavedName(){ try { return msqClean(localStorage.getItem("car-talk-name-"+currentUser), TK_MAX.name); } catch(_){ return ""; } }
function tkSaveName(n){ try { localStorage.setItem("car-talk-name-"+currentUser, n); } catch(_){} }
// 続けて書けるまでの、残りの秒（0 なら、書ける）
function tkWaitSec(){
  var last = TK.lastAt;
  try { last = Math.max(last, Number(localStorage.getItem("car-talk-last-"+currentUser)) || 0); } catch(_){}
  var left = Math.ceil((last + TK_GAP - Date.now()) / 1000);
  return (left > 0 && left <= Math.ceil(TK_GAP / 1000)) ? left : 0;
}
function tkMark(){ TK.lastAt = Date.now(); try { localStorage.setItem("car-talk-last-"+currentUser, String(TK.lastAt)); } catch(_){} }
function tkCount(taId, cntId, max){ var a = tkEl(taId), c = tkEl(cntId); if(a && c) c.textContent = a.value.length + " / " + max; }
var TK_SV = { ".sv":"timestamp" };   // サーバーの時刻（自分で時刻を入れても、ルールが断る）

// ---- データベースとのやりとり ----
async function tkGet(path, auth, query){
  try {
    var u = FIREBASE_URL + "/car-kanri/" + path + ".json"; if(auth) u = await dbAuth(u);
    if(query) u += (u.indexOf("?") < 0 ? "?" : "&") + query;
    var r = await fetch(u); if(!r.ok) return { ok:false };
    return { ok:true, d: await r.json() };
  } catch(e){ return { ok:false }; }
}
async function tkSendTo(method, path, body){
  try {
    var r = await fetch(await dbAuth(FIREBASE_URL + "/car-kanri" + (path ? "/" + path : "") + ".json"), { method:method, headers:{ "Content-Type":"application/json" }, body: body===undefined ? undefined : JSON.stringify(body) });
    return r.ok;
  } catch(e){ return false; }
}

// ---- 見た目 ----
// ====== 第4段階（2027-01）: 話題・地域・言葉の印、翻訳、通報の理由、個人の情報の確かめ ======
// 書きこみの文の1行目に、印を入れる: "#msj:<話題>.<都道府県2けた（00＝決めない）>.<言葉>" ＋ 改行。
// データベースのルールは、変えていない（文は500字まで。印は14字なので、書ける文は486字）。印のない前の書きこみは、話題「そのほか」・地域なし。
// 言葉は /soc/l-xx.js の talk（index.html の socReady・socOk・sx）。そろっていないときは、前と同じ画面で動く。
var TK_TOPICS = ["ge", "ev", "if", "fr", "li", "fg", "lo"], TK_LANGS = ["ja", "en", "ar", "ur", "id", "bn", "ms", "tr", "fa", "uz"];
var TK_TAG = /^#msj:(ge|ev|if|fr|li|fg|lo)\.(\d\d)\.([a-z]{2})\n/, TK_TAGLEN = 14, TK_REASONS = ["spam", "hate", "harass", "pii", "scam", "other"];
TK.f = { tp:"", pf:"", lg:0 };
function tkPrefs(){ var a = []; JP_AREAS.forEach(function(g){ g.ja.forEach(function(x){ a.push(x); }); }); return a; }
function tkTagOf(text){
  var m = TK_TAG.exec(text); if(!m) return { tp:"ge", pf:"", lg:"", body:text };
  var n = Number(m[2]), P = tkPrefs();
  return { tp:m[1], pf:(n >= 1 && n <= P.length) ? P[n - 1] : "", lg:TK_LANGS.indexOf(m[3]) >= 0 ? m[3] : "", body:text.slice(m[0].length) };
}
function tkTagMake(tp, pf, lg){ var i = tkPrefs().indexOf(pf) + 1; return "#msj:" + (TK_TOPICS.indexOf(tp) >= 0 ? tp : "ge") + "." + (i < 10 ? "0" : "") + i + "." + (TK_LANGS.indexOf(lg) >= 0 ? lg : "en") + "\n"; }
function tkSocAgain(){ if(ui.tab==="board" && !socTyping()) render(); }
function tkSoc(){ return typeof socReady==="function" && socReady(tkSocAgain) && socOk(); }
function tkMatch(x){ var F = TK.f; return (!F.tp || x.tp===F.tp) && (!F.pf || x.pf===F.pf) && (!F.lg || x.lg===lang); }
function tkFiltered(){ return !!(TK.f.tp || TK.f.pf || TK.f.lg); }
// 電話番号・メールアドレスのような文字が、あるか（日付と時刻は、数えない）
function tkPii(text){
  var s = String(text || "").normalize("NFKC").replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x660); }).replace(/[\u06f0-\u06f9]/g, function(c){ return String(c.charCodeAt(0) - 0x6f0); });
  if(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/.test(s)) return true;
  s = s.replace(/\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}/g, " ").replace(/\d{1,2}:\d{2}/g, " ").replace(/[¥$]\s?[\d,]+|[\d,]+\s?(円|yen|JPY)/gi, " ");
  var a = s.match(/\+?\d[\d\-\s().]{7,}\d/g) || [];
  return a.some(function(x){ var n = x.replace(/\D/g, "").length; return n >= 10 && n <= 15; });
}
function tkLinks(text){ return (String(text || "").match(/https?:\/\/|www\./gi) || []).length; }
function tkHash(text){ var s = String(text || "").toLowerCase().replace(/\s+/g, " ").trim(), h = 5381; for(var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ":" + h; }
function tkTrUrl(text){ return "https://translate.google.com/?sl=auto&tl=" + encodeURIComponent(lang) + "&text=" + encodeURIComponent(String(text || "").slice(0, 500)) + "&op=translate"; }
function tkTrHtml(text){ return tkSoc() ? '<a class="tkb tktr" href="' + esc(tkTrUrl(text)) + '" target="_blank" rel="noopener noreferrer">' + esc(sx("talk", "tr")) + '</a>' : ''; }
function tkWant(){ if(typeof talkWant==="string" && talkWant){ TK.f = { tp:TK_TOPICS.indexOf(talkWant) >= 0 ? talkWant : "", pf:"", lg:0 }; talkWant = ""; } }
function tkFilterHtml(){
  if(!tkSoc()) return "";
  var F = TK.f, h = '<div class="tkfl" id="tk_fl_tp">' + esc(sx("talk", "fTopic")) + '</div><div class="tkchips" role="group" aria-labelledby="tk_fl_tp">';
  [""].concat(TK_TOPICS).forEach(function(k){ h += '<button type="button" id="tk_tp_' + (k || "all") + '" aria-pressed="' + (F.tp===k) + '" onclick="tkSetTopic(\'' + k + '\')">' + esc(sx("talk", k ? "tp_" + k : "tp_all")) + '</button>'; });
  return h + '</div><label class="tkfl" for="tk_pf">' + esc(sx("talk", "fArea")) + '</label><select id="tk_pf" onchange="tkSetPref(this.value)">' + areaOptionsHtml(F.pf) + '</select>'
    + '<label class="tkchk" for="tk_lg"><input type="checkbox" id="tk_lg"' + (F.lg ? " checked" : "") + ' onchange="tkSetLang(this.checked)"><span>' + esc(sx("talk", "fLang")) + '</span></label>'
    + '<button type="button" class="tkmkt" id="tk_market" onclick="navTo(\'market\')"><span>' + esc(sx("talk", "market")) + '</span>' + ic("next", "nx flip") + '</button>';
}
function tkSetTopic(k){ TK.f.tp = TK_TOPICS.indexOf(k) >= 0 ? k : ""; [""].concat(TK_TOPICS).forEach(function(x){ var b = tkEl("tk_tp_" + (x || "all")); if(b) b.setAttribute("aria-pressed", String(TK.f.tp===x)); }); tkDraw(); }
function tkSetPref(v){ TK.f.pf = tkPrefs().indexOf(v) >= 0 ? v : ""; tkDraw(); }
function tkSetLang(on){ TK.f.lg = on ? 1 : 0; tkDraw(); }
function tkClearFilter(){ TK.f = { tp:"", pf:"", lg:0 }; var b = tkEl("tk_filter"); if(b) b.innerHTML = tkFilterHtml(); tkDraw(); }
function tkTagsHtml(x){
  var h = (x.tp && x.tp!=="ge" && tkSoc() ? '<span class="tkchip">' + esc(sx("talk", "tp_" + x.tp)) + '</span>' : '') + (x.pf ? '<span class="tkchip w">' + esc(prefT(x.pf)) + '</span>' : '');
  return h ? '<div class="tktags">' + h + '</div>' : '';
}
var tkCssDone = false;
function tkCss(){
  if(tkCssDone) return; tkCssDone = true;
  var s = document.createElement("style"); s.id = "tkcss";
  s.textContent = [
    ".tkadd{padding:12px;margin-bottom:12px}",
    ".tkbtn{display:block;width:100%;margin:0;border:none;border-radius:16px;background:#0b4d33;color:#fff;padding:15px 12px;font-family:inherit;font-size:18px;font-weight:700;line-height:1.3;cursor:pointer}",
    ".tkbtn:disabled{opacity:.6;cursor:default}",
    ".tkpost{padding:14px;margin-bottom:10px}",
    ".tkhd{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px}",
    ".tknm{font-size:15px;color:#0f172a;overflow-wrap:anywhere}",
    ".tkyou{font-size:11px;font-weight:700;color:#0b4d33;background:#dcfce7;border-radius:999px;padding:1px 8px}",
    ".tktm{font-size:12px;color:#5b6a80;font-weight:400}",
    ".tktx{font-size:16px;line-height:1.6;color:#0f172a;margin:6px 0 10px;white-space:pre-wrap;overflow-wrap:anywhere}",
    ".tkrep{background:#f1f5f9;border-radius:12px;padding:10px 12px;margin-bottom:8px}",
    ".tkrep .tknm{font-size:14px}.tkrep .tktx{font-size:15px;line-height:1.5;margin:2px 0 6px}",
    ".tkact{display:flex;flex-wrap:wrap;gap:8px}",
    ".tkb{min-height:40px;margin:0;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:999px;padding:7px 12px;font-family:inherit;font-size:13px;line-height:1.3;cursor:pointer}",
    ".tkb.main{border-color:#0b4d33;color:#0b4d33;font-size:14px;font-weight:700;padding:7px 14px}",
    ".tkb.danger{border-color:#fecaca;color:#b91c1c;margin-top:14px}",
    ".tkact.sm .tkb{min-height:36px;padding:4px 10px;font-size:12px}",
    ".tkmore{display:block;margin:0;border:none;background:none;color:#0b4d33;font-family:inherit;font-size:13px;font-weight:700;text-decoration:underline;padding:8px 0 12px;cursor:pointer}",
    ".tkflag{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#b91c1c;background:#fef2f2;border-radius:10px;padding:6px 10px;margin:0 0 10px}",
    ".tkquote{font-size:13px;line-height:1.5;color:#475569;background:#f1f5f9;border-radius:10px;padding:8px 10px;margin-bottom:14px;overflow-wrap:anywhere}",
    ".tkform{padding:14px;margin-bottom:14px}",
    ".tksafe{font-size:14px;line-height:1.6;color:#334155;background:#ecfdf5;border-radius:10px;padding:8px 10px;margin-bottom:12px}",
    ".tkfb{margin:0 0 14px}.tkfbl{font-size:14px;line-height:1.6;color:var(--ink);margin:0 2px 8px}",
    ".tkhint{font-size:12px;color:#5b6a80;line-height:1.5;margin:8px 2px 0}.tkhint.up{margin:-10px 2px 14px}",
    ".tkta{margin-bottom:2px}",
    ".tkcnt{font-size:12px;color:#5b6a80;text-align:end;margin:0 2px 10px;font-variant-numeric:tabular-nums}",
    ".tkok{font-size:14px;font-weight:700;color:#047857;margin-top:10px}.tkok[hidden]{display:none}",
    ".tkthread{padding:14px}",
    ".tkbub{display:flex;margin-bottom:10px}.tkbub:last-child{margin-bottom:0}.tkbub.me{justify-content:flex-end}",
    ".tkbub>div{max-width:84%;border-radius:16px;padding:10px 12px;font-size:15px;line-height:1.5;overflow-wrap:anywhere}",
    ".tkbub>div>span{display:block;white-space:pre-wrap}",
    ".tkbub.me>div{background:#0b4d33;color:#fff;border-end-end-radius:4px}",
    ".tkbub.op>div{background:#f1f5f9;color:#0f172a;border-end-start-radius:4px}",
    ".tkbub b{display:block;font-size:12px;color:#0b4d33;overflow-wrap:anywhere}",
    ".tkbub small{display:block;font-size:11px;opacity:.8;margin-top:4px}.tkbub.me small{text-align:end}",
    ".tklist{padding:0;overflow:hidden;margin-bottom:12px}",
    ".tkrow{display:block;width:100%;box-sizing:border-box;margin:0;text-align:start;border:none;border-top:1px solid #eef2f6;border-radius:0;background:#fff;padding:12px 14px;font-family:inherit;color:#0f172a}",
    "button.tkrow{cursor:pointer}.tkrow:first-child{border-top:none}",
    ".tkrow .t1{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:15px;font-weight:700;overflow-wrap:anywhere}",
    ".tkrow .t2{display:block;font-size:14px;font-weight:400;color:#475569;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".tkrow .t2.tkfull{white-space:normal;overflow-wrap:anywhere;margin-bottom:8px}",
    ".tkchip{font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;background:#fee2e2;color:#b91c1c}.tkchip.w{background:#fef3c7;color:#92400e}",
    // 第4段階（2027-01）: しぼりこみ・話題の札・翻訳・通報の理由
    ".tkf{padding:14px;margin-bottom:12px}.tkfl{display:block;font-size:13px;font-weight:800;color:var(--sub);margin:0 0 6px}.tkf label.tkfl{margin-top:12px}",
    ".tkchips{display:flex;flex-wrap:wrap;gap:8px}.tkchips button{border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:9px 13px;font-size:14px;font-weight:700;min-height:44px;font-family:inherit}",
    ".tkchips button[aria-pressed=true]{background:var(--em);border-color:var(--em);color:#fff}html[data-theme=dark] .tkchips button[aria-pressed=true]{color:var(--bg)}",
    ".tkf select{width:100%;box-sizing:border-box;font-size:16px;margin:0;height:48px}#tk_sheet select{width:100%;box-sizing:border-box;font-size:16px;height:48px}",
    ".tkchk{display:flex;align-items:center;gap:10px;min-height:48px;margin:6px 0 0;font-size:14.5px;font-weight:700;color:var(--ink);cursor:pointer}.tkchk input{flex:none;width:22px;height:22px;margin:0;accent-color:#0b6b4b}.tkchk span{flex:1;min-width:0}",
    ".tkmkt{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;margin-top:8px;padding:8px 12px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--emd);font-weight:800;font-size:14.5px;text-align:start;font-family:inherit}.tkmkt span{flex:1;min-width:0}",
    ".tkcount{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 2px 10px;font-size:14px;color:var(--ink)}.tkcount button{min-height:44px;border:1.5px solid var(--line);background:var(--card);color:var(--emd);border-radius:999px;padding:6px 14px;font-weight:800;font-size:13.5px;font-family:inherit}",
    ".tktags{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0}.tktags .tkchip{font-size:12px;padding:3px 10px;background:#e1f1e8;color:#0b4d33}.tktags .tkchip.w{background:#fef3c7;color:#92400e}",
    "html[data-theme=dark] .tktags .tkchip{background:#1c3a2a;color:#9fdcc0}html[data-theme=dark] .tktags .tkchip.w{background:#3a3115;color:#f3e2ad}",
    "a.tkb.tktr{text-decoration:none;display:inline-flex;align-items:center}.tkrs{margin:10px 0 14px}.tkchip.rs{background:#e3ecfb;color:#1c3766}"
  ].join("\n");
  document.head.appendChild(s);
}
function tkWaitHtml(id){ return '<div class="empty" id="'+id+'">'+esc(t("loading"))+'</div>'; }
function tkErrHtml(what){ return '<div class="empty" id="tk_err">'+esc(t("carxErr"))+'<br><button type="button" class="docbtn" id="tk_retry" style="margin:12px 0 0" onclick="tkRetry(\''+what+'\')">'+esc(t("carxRetry"))+'</button></div>'; }
function tkRetry(what){ if(what==="board") tkLoadBoard(); else if(what==="box") tkLoadBox(); else { tkLoadAll(); tkLoadReps(); } tkDraw(); }
// 一覧のところだけ、描き直す（書きかけの文を、消さないため）。その枠がなければ、ページごと
function tkDraw(){
  if(!TALK_TABS[ui.tab]) return;
  var adm = isAdminUser(), el = tkEl(ui.tab==="board" ? "tk_list" : (adm ? "tka_box" : "tkc_box"));
  if(!el){ render(); return; }
  el.innerHTML = ui.tab==="board" ? tkListHtml() : (adm ? tkAdminBoxHtml() : tkBoxHtml());
}

// ---- ページの入口（index.html の talkHtml・setTab・ログインの切りかえから） ----
function talkPage(tab){ tkCss(); return tab==="board" ? tkBoardHtml() : tkContactHtml(); }
// ページを開き直したとき: 新しい中身を、読み直す
function talkOpen(tab){
  if(tab==="board"){ tkWant(); if(TK.st!==1) tkLoadBoard(); return; }   // いま読んでいる途中なら、もう一度は読まない
  if(!currentUser || isGuest) return;
  if(isAdminUser()){ TK.sel = ""; if(TK.allSt!==1){ tkLoadAll(); tkLoadReps(); } } else if(TK.boxSt!==1) tkLoadBox();
}
// ログイン・ログアウトのとき: 前の人の、お問い合わせ・通報を、メモリに残さない（掲示板は、みんなが読めるので、そのまま）
function talkReset(){
  TK.boxSeq++; TK.allSeq++; TK.repSeq++;
  TK.box = null; TK.boxSt = 0; TK.all = null; TK.allSt = 0; TK.sel = ""; TK.reps = null; TK.busy = false; TK.sent = false; TK.cdraft = ""; TK.adraft = ""; TK.lastAt = 0;
}

// ====== 掲示板 ======
function tkParse(d){
  var out = [];
  if(!d || typeof d!=="object") return out;
  function one(k, v, max){
    if(!TK_ID.test(k) || !v || typeof v!=="object" || typeof v.owner!=="string" || !TK_UID.test(v.owner) || typeof v.text!=="string" || !v.text || !isFinite(Number(v.ts))) return null;
    return { id:k, owner:v.owner, name:tkName(v.name), text:v.text.slice(0, max), ts:Number(v.ts) };
  }
  Object.keys(d).forEach(function(k){
    var p = one(k, d[k], TK_MAX.post); if(!p) return;
    var g = tkTagOf(p.text); if(!g.body.trim()) return;
    p.tp = g.tp; p.pf = g.pf; p.lg = g.lg; p.text = g.body;
    p.r = [];
    var r = d[k].r;
    if(r && typeof r==="object") Object.keys(r).forEach(function(rk){ var x = one(rk, r[rk], TK_MAX.reply); if(x) p.r.push(x); });
    p.r.sort(function(a, b){ return a.ts - b.ts; });
    out.push(p);
  });
  out.sort(function(a, b){ return b.ts - a.ts; });
  return out;
}
function tkLoadBoard(){
  var seq = ++TK.seq, lim = TK.limit; TK.st = 1;
  tkGet("board", false, "orderBy=%22ts%22&limitToLast=" + (lim + 1)).then(function(x){
    if(seq!==TK.seq) return;
    if(!x.ok){ TK.st = 3; tkDraw(); return; }
    var a = tkParse(x.d); TK.more = a.length > lim && lim < 300; TK.posts = a.slice(0, lim); TK.st = 2;
    tkDraw();
    if(isAdminUser() && TK.reps===null) tkLoadReps();
  });
}
function tkMore(){ TK.limit = Math.min(TK.limit + 50, 300); tkLoadBoard(); }
function tkFind(pid){ var a = TK.posts || []; for(var i=0;i<a.length;i++){ if(a[i].id===pid) return a[i]; } return null; }
function tkFindReply(p, rid){ if(!p) return null; for(var i=0;i<p.r.length;i++){ if(p.r[i].id===rid) return p.r[i]; } return null; }
function tkHidden(o){ return isBlockedOwner(o) && o!==currentUser; }

function tkBoardHtml(){
  if(TK.st===0) tkLoadBoard();
  tkWant();
  var soc = tkSoc();
  return '<div class="listhead" id="tk_bhead">💬 '+esc(tkl("board"))+'</div>'
    + '<div class="mktnote" id="tk_bnote">'+esc(tk("bLead"))+' '+esc(tk("bCare"))+(soc ? ' <span id="tk_care2">'+esc(sx("talk", "care2"))+'</span> <span id="tk_trnote">'+esc(sx("talk", "trNote"))+'</span>' : '')+rulesLinkHtml()+'</div>'
    + '<div class="card tkadd"><button type="button" class="tkbtn" id="tk_new" onclick="tkOpenForm(\'post\',\'\')">'+esc(tk("bNew"))+'</button></div>'
    + (soc ? '<div class="card tkf" id="tk_filter">'+tkFilterHtml()+'</div>' : '')
    + '<div id="tk_list">'+tkListHtml()+'</div>';
}
function tkListHtml(){
  if(TK.posts===null) return TK.st===3 ? tkErrHtml("board") : tkWaitHtml("tk_wait");
  var bl = getBlockedOwners().length, h = bl ? blockNote(bl) : "";
  var all = TK.posts.filter(function(p){ return !tkHidden(p.owner); }), fo = tkFiltered() && tkSoc(), shown = fo ? all.filter(tkMatch) : all;
  if(!all.length) return h + '<div class="empty" id="tk_none">'+esc(tk("bNone"))+'</div>';
  if(fo) h += '<div class="tkcount" id="tk_count"><b>'+esc(sx("talk", "count", { n:String(shown.length) }))+'</b><button type="button" id="tk_clear" onclick="tkClearFilter()">'+esc(sx("talk", "clear"))+'</button></div>';
  if(!shown.length) h += '<div class="empty" id="tk_none2">'+esc(sx("talk", "none"))+'</div>';
  shown.forEach(function(p){ h += tkPostHtml(p); });
  if(TK.more) h += '<button type="button" class="docbtn" id="tk_more" onclick="tkMore()">'+esc(tk("bMore"))+'</button>';
  return h;
}
// 通報の数（運営だけ）。key: 書きこみの番号、または「書きこみの番号/返事の番号」
function tkFlagHtml(key){
  if(!TK.reps) return "";
  var n = TK.reps.filter(function(r){ return r.kind==="board" && r.key===key; }).length;
  if(!n) return "";
  return '<div class="tkflag">🚩 '+esc(tk("aRepN").replace("{n}", String(n)))+' <button type="button" class="tkb" onclick="tkClearReps(\''+key+'\')">'+esc(tk("aClear"))+'</button></div>';
}
function tkHeadHtml(x){
  return '<div class="tkhd"><b class="tknm" dir="auto">'+esc(x.name)+'</b>'+(x.owner===currentUser ? '<span class="tkyou">'+esc(tk("you"))+'</span>' : '')+tkTimeHtml(x.ts)+'</div>';
}
// ボタン: 自分のもの＝消す／ほかの人のもの＝通報・見えなくする／運営＝消す・見えなくする
function tkActsHtml(x, pid, rid, tr){
  var mine = x.owner===currentUser, adm = isAdminUser(), a = "'"+pid+"','"+rid+"'";
  return (tr ? tkTrHtml(x.text) : '') + ((mine || adm) ? '<button type="button" class="tkb" onclick="tkDel('+a+')">🗑 '+esc(tk("bDel"))+'</button>' : '')
    + ((!mine && !adm) ? '<button type="button" class="tkb" onclick="tkReport('+a+')">🚩 '+esc(tk("bReport"))+'</button>' : '')
    + (!mine ? '<button type="button" class="tkb" onclick="tkHide('+a+')">🚫 '+esc(tk("bHide"))+'</button>' : '');
}
function tkPostHtml(p){
  var rs = p.r.filter(function(x){ return !tkHidden(x.owner); });
  var hide = (!TK.open[p.id] && rs.length > 3) ? rs.length - 3 : 0, list = hide ? rs.slice(hide) : rs;
  var tr = p.lg!==lang;   // 自分の言葉で書かれた書きこみには、「翻訳」を出さない
  var h = '<div class="card tkpost" id="tkp_'+p.id+'">' + tkHeadHtml(p) + tkTagsHtml(p) + '<div class="tktx" dir="auto">'+esc(p.text)+'</div>' + tkFlagHtml(p.id);
  if(hide) h += '<button type="button" class="tkmore" onclick="tkOpenAll(\''+p.id+'\')">'+esc(tk("bMoreR").replace("{n}", String(hide)))+'</button>';
  list.forEach(function(x){
    h += '<div class="tkrep" id="tkr_'+x.id+'">' + tkHeadHtml(x) + '<div class="tktx" dir="auto">'+esc(x.text)+'</div>' + tkFlagHtml(p.id + "/" + x.id)
      + '<div class="tkact sm">'+tkActsHtml(x, p.id, x.id, tr)+'</div></div>';
  });
  return h + '<div class="tkact"><button type="button" class="tkb main" onclick="tkOpenForm(\'reply\',\''+p.id+'\')">↩ '+esc(tk("bReply"))+(rs.length ? tkCnt(rs.length) : '')+'</button>'
    + tkActsHtml(p, p.id, "", tr) + '</div></div>';
}
function tkOpenAll(pid){ TK.open[pid] = true; tkDraw(); }

// 書きこむ・返事を書く（下から出る枠）
function tkOpenForm(kind, pid){
  if(needLogin()) return;   // ゲストは、ログインの案内
  if(!rulesAgreed()){ needRules(function(){ tkOpenForm(kind, pid); }); return; }
  var p = kind==="reply" ? tkFind(pid) : null; if(kind==="reply" && !p) return;
  var max = kind==="post" ? TK_MAX.post - TK_TAGLEN : TK_MAX[kind], old = tkEl("modal"); if(old) old.remove();
  var soc = tkSoc(), pick = "";
  if(kind==="post" && soc) pick = '<label for="tk_topic">'+esc(sx("talk", "pTopic"))+'</label><select id="tk_topic">'+TK_TOPICS.map(function(k){ return '<option value="'+k+'"'+((TK.f.tp || "ge")===k ? " selected" : "")+'>'+esc(sx("talk", "tp_"+k))+'</option>'; }).join("")+'</select>'
    + '<label for="tk_area">'+esc(sx("talk", "pArea"))+'</label><select id="tk_area">'+areaOptionsHtml(TK.f.pf)+'</select>';
  openModal('<div class="overlay" onclick="closeModal(event)"><div class="sheet" id="tk_sheet" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>'+esc(tk(kind==="post" ? "bSend" : "bReply"))+'</h2><button class="xbtn" onclick="closeModal()" aria-label="close">✕</button></div>'
    + (p ? '<div class="tkquote" dir="auto"><b>'+esc(p.name)+'</b> '+esc(p.text.length > 90 ? p.text.slice(0, 90) + "…" : p.text)+'</div>' : '')
    + '<label for="tk_name">'+esc(tk("bName"))+'</label><input type="text" id="tk_name" maxlength="'+TK_MAX.name+'" value="'+esc(tkSavedName())+'" autocomplete="nickname" dir="auto">'
    + '<div class="tkhint up">'+esc(tk("bNameHint"))+'</div>' + pick
    + '<label for="tk_text">'+esc(tk(kind==="post" ? "bText" : "bReply"))+'</label>'
    + '<textarea class="protext tkta" id="tk_text" rows="5" maxlength="'+max+'" dir="auto" placeholder="'+esc(tk(kind==="post" ? "bTextPh" : "bReplyPh"))+'" oninput="tkCount(\'tk_text\',\'tk_cnt\','+max+')"></textarea>'
    + '<div class="tkcnt" id="tk_cnt" dir="ltr">0 / '+max+'</div>'
    + '<button type="button" class="tkbtn" id="tk_send" onclick="tkSend(\''+kind+'\',\''+pid+'\')">'+esc(tk(kind==="post" ? "bSend" : "bReplySend"))+'</button>'
    + '<div class="tkhint">'+esc(tk("bCare"))+(soc ? ' '+esc(sx("talk", "care2")) : '')+'</div>'
    + '</div></div>');
}
async function tkSend(kind, pid){
  if(TK.busy) return;
  var ne = tkEl("tk_name"), te = tkEl("tk_text"), btn = tkEl("tk_send"); if(!ne || !te) return;
  var name = msqClean(ne.value, TK_MAX.name), text = tkCleanText(te.value, kind==="post" ? TK_MAX.post - TK_TAGLEN : TK_MAX[kind]);
  if(!name){ alert(tk("needName")); ne.focus(); return; }
  if(!text){ alert(tk("needText")); te.focus(); return; }
  if(!tkAuthed()){ alert(tk("failed")); return; }
  var soc = tkSoc(), uid = currentUser, dupKey = "car-talk-dup-" + uid, hash = kind + ":" + tkHash(text), lastHash = "";
  if(soc){   // スパムと、個人の情報の確かめ（言葉がそろっているときだけ）
    if(tkLinks(text) > 2){ alert(sx("talk", "linkMax")); te.focus(); return; }
    try { lastHash = localStorage.getItem(dupKey) || ""; } catch(_){}
    if(lastHash===hash){ alert(sx("talk", "dup")); te.focus(); return; }
    if(tkPii(text) && !confirm(sx("talk", "piiAsk"))){ te.focus(); return; }
  }
  var w = tkWaitSec(); if(w){ alert(tk("wait").replace("{n}", String(w))); return; }
  var body = {}, label = btn ? btn.textContent : "", tpe = tkEl("tk_topic"), are = tkEl("tk_area");
  if(kind==="post") text = tkTagMake(tpe ? tpe.value : "ge", are ? are.value : "", lang) + text;
  body[kind==="post" ? "board/" + tkId() : "board/" + pid + "/r/" + tkId()] = { owner:uid, name:name, text:text, ts:TK_SV };
  body["talkLast/" + uid] = TK_SV;
  TK.busy = true; if(btn){ btn.disabled = true; btn.textContent = tk("sending"); }
  var ok = await tkSendTo("PATCH", "", body);
  TK.busy = false;
  if(!ok){ btn = tkEl("tk_send"); if(btn){ btn.disabled = false; btn.textContent = label; } alert(tk("failed")); return; }
  tkSaveName(name); tkMark(); try { localStorage.setItem(dupKey, hash); } catch(_){}
  if(kind==="reply") TK.open[pid] = true;
  var m = tkEl("modal"); if(m) m.remove();
  tkLoadBoard();
}
async function tkDel(pid, rid){
  var p = tkFind(pid), x = rid ? tkFindReply(p, rid) : p; if(!x) return;
  if(x.owner!==currentUser && !isAdminUser()) return;
  if(!confirm(x.owner!==currentUser ? tk("aDelOther") : tk(rid ? "bDelRAsk" : "bDelAsk"))) return;
  var ok = await tkSendTo("DELETE", "board/" + pid + (rid ? "/r/" + rid : ""));
  if(!ok){ alert(tk("failed")); return; }
  tkLoadBoard();
}
async function tkReport(pid, rid){
  if(needLogin()) return;   // ゲストは、ログインの案内
  var p = tkFind(pid), x = rid ? tkFindReply(p, rid) : p; if(!x) return;
  if(!tkSoc()){ if(confirm(tk("bReportAsk"))) tkReportSend(pid, rid, ""); return; }
  var old = tkEl("modal"); if(old) old.remove();
  openModal('<div class="overlay" onclick="closeModal(event)"><div class="sheet" id="tk_rsheet" onclick="event.stopPropagation()">'
    + '<div class="sheethead"><h2>'+esc(sx("talk", "rTitle"))+'</h2><button class="xbtn" onclick="closeModal()" aria-label="close">✕</button></div>'
    + '<div class="tkquote" dir="auto"><b>'+esc(x.name)+'</b> '+esc(x.text.length > 90 ? x.text.slice(0, 90) + "…" : x.text)+'</div><div class="tkrs" role="radiogroup" aria-label="'+esc(sx("talk", "rTitle"))+'">'
    + TK_REASONS.map(function(k, i){ return '<label class="tkchk" for="tk_rs_'+k+'"><input type="radio" name="tk_rs" id="tk_rs_'+k+'" value="'+k+'"'+(i ? '' : ' checked')+'><span>'+esc(sx("talk", "r_"+k))+'</span></label>'; }).join("")
    + '</div><button type="button" class="tkbtn" id="tk_rsend" onclick="tkReportGo(\''+pid+'\',\''+rid+'\')">'+esc(sx("talk", "rSend"))+'</button></div></div>');
}
function tkReportGo(pid, rid){ var e = document.querySelector('input[name="tk_rs"]:checked'), k = e ? e.value : "other"; var m = tkEl("modal"); if(m) m.remove(); tkReportSend(pid, rid, TK_REASONS.indexOf(k) >= 0 ? k : "other"); }
// 理由は、itemName のはじめに、[spam] のような形で入れる（通報の形は、前と同じ。ルールは、変えていない）
async function tkReportSend(pid, rid, reason){
  var p = tkFind(pid), x = rid ? tkFindReply(p, rid) : p; if(!x) return;
  var ok = false;
  try {
    var r = await fetch(await dbAuth(FIREBASE_URL + "/car-kanri/reports.json"), { method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ kind:"board", itemKey: rid ? pid + "/" + rid : pid, itemName: ((reason ? "[" + reason + "] " : "") + x.text).slice(0, 100), owner: x.owner, reporter: currentUser || "", ts: Date.now() }) });
    ok = r.ok;
  } catch(e){ ok = false; }
  alert(ok ? tk("bReportDone") : tk("failed"));
}
// その人の書きこみを、自分の画面に出さない（ブロック。アカウントの画面から、いつでも戻せる）
function tkHide(pid, rid){
  var p = tkFind(pid), x = rid ? tkFindReply(p, rid) : p;
  if(!x || !x.owner || x.owner===currentUser) return;
  blockOwner(x.owner);
}

// ====== お問い合わせ（利用者） ======
function tkContactHtml(){
  var h = '<div class="listhead" id="tk_chead">✉️ '+esc(tkl("contact"))+'</div>';
  if(isGuest || !currentUser) return h + lockCardHtml(gsl("lockT").replace("{x}", tkl("contact")));
  if(isAdminUser()){
    if(TK.allSt===0){ tkLoadAll(); tkLoadReps(); }
    return h + '<div class="mktnote" id="tka_note">'+esc(tk("aTitle"))+'</div><div id="tka_box">'+tkAdminBoxHtml()+'</div>';
  }
  if(TK.boxSt===0) tkLoadBox();
  var d = TK.cdraft || "";
  return h + '<div class="card tkform" id="tkc_form"><div class="tksafe">🔒 '+esc(tk("cLead"))+'</div>'
    + (typeof socSlot==="function" ? socSlot("tkc_fb", tkFbHtml) : "")
    + '<label for="tkc_name">'+esc(tk("cName"))+'</label><input type="text" id="tkc_name" maxlength="'+TK_MAX.name+'" value="'+esc(tkSavedName())+'" autocomplete="nickname" dir="auto">'
    + '<textarea class="protext tkta" id="tkc_text" rows="4" maxlength="'+TK_MAX.msg+'" dir="auto" aria-label="'+esc(tkl("contact"))+'" placeholder="'+esc(tk("cPh"))+'" oninput="TK.cdraft=this.value;tkCount(\'tkc_text\',\'tkc_cnt\','+TK_MAX.msg+')">'+esc(d)+'</textarea>'
    + '<div class="tkcnt" id="tkc_cnt" dir="ltr">'+d.length+' / '+TK_MAX.msg+'</div>'
    + '<button type="button" class="tkbtn" id="tkc_send" onclick="tkSendMsg()">'+esc(tk("cSend"))+'</button>'
    + '<div class="tkok" id="tkc_ok" role="status"'+(TK.sent ? '' : ' hidden')+'>'+esc(tk("cSent"))+'</div>'
    + '<div class="tkhint">'+esc(tk("cLead2"))+'</div></div>'
    + '<div class="listhead" id="tkc_hist">'+esc(tk("cHist"))+'</div><div id="tkc_box">'+tkBoxHtml()+'</div>';
}
// ご意見（2027-01-02）: 話題を選ぶと、書きはじめ（【礼拝の時刻 / Prayer times】）が、入力欄に入る。運営が読めるように、日本語を先に入れる。
// 送り先・保存の形は、お問い合わせと同じ（新しいデータは、ない）。言葉は /soc/l-xx.js の talk（fb, fbLead, fb1〜fb4）
var TK_FB_JA = ["礼拝の時刻", "ことば・翻訳", "お店・モスクの情報", "使いにくい所・ほしい機能"], TK_FB_RE = /^【[^】\n]*】[ \t]*\n?/;
function tkFbHtml(){
  return '<div class="tkfb" id="tkc_fb"><div class="tkfbl">'+esc(sx("talk", "fbLead"))+'</div><div class="tkchips" role="group" aria-label="'+esc(sx("talk", "fb"))+'">'
    + [1, 2, 3, 4].map(function(i){ return '<button type="button" id="tkc_fb'+i+'" onclick="tkFb('+i+')">'+esc(sx("talk", "fb"+i))+'</button>'; }).join("") + '</div></div>';
}
function tkFbTag(i){ var ja = TK_FB_JA[i-1], me = sx("talk", "fb"+i); return "【" + (!me || me===ja ? ja : ja + " / " + me) + "】"; }
function tkFb(i){
  var e = tkEl("tkc_text"); if(!e || !TK_FB_JA[i-1]) return;
  var v = (tkFbTag(i) + "\n" + e.value.replace(TK_FB_RE, "")).slice(0, TK_MAX.msg);
  e.value = v; TK.cdraft = v; tkCount("tkc_text", "tkc_cnt", TK_MAX.msg);
  try{ e.focus(); e.setSelectionRange(v.length, v.length); }catch(_){}
}
// me: 自分の側（"user" か "admin"）。自分の文は、右。相手の文は、左に、名前つき
function tkBubbleHtml(m, me, other){
  var mine = m.from===me;
  return '<div class="tkbub '+(mine ? "me" : "op")+'"><div>'+(mine ? '' : '<b dir="auto">'+esc(other)+'</b>')+'<span dir="auto">'+esc(m.text)+'</span><small dir="ltr">'+esc(tkTime(m.ts))+'</small></div></div>';
}
function tkBoxHtml(){
  if(TK.box===null) return TK.boxSt===3 ? tkErrHtml("box") : tkWaitHtml("tkc_wait");
  var ms = talkMsgs(TK.box);
  if(!ms.length) return '<div class="empty" id="tkc_none">'+esc(tk("cNone"))+'</div>';
  return '<div class="card tkthread" id="tkc_thread">'+ms.map(function(m){ return tkBubbleHtml(m, "user", tk("cOp")); }).join("")+'</div>'
    + '<button type="button" class="tkb danger" id="tkc_del" onclick="tkBoxDel()">🗑 '+esc(tk("cDel"))+'</button>';
}
// 自分のお問い合わせを、ぜんぶ消す（運営の返事も、いっしょに消える）
async function tkBoxDel(){
  if(!tkAuthed()) return;
  if(!confirm(tk("cDelAsk"))) return;
  var ok = await tkSendTo("DELETE", "inbox/" + currentUser);
  if(!ok){ alert(tk("failed")); return; }
  TK.sent = false; var okEl = tkEl("tkc_ok"); if(okEl) okEl.hidden = true;
  tkLoadBox();
}
function tkLoadBox(){
  if(!currentUser || isGuest || !tkAuthed()){ TK.boxSt = 3; return; }
  var seq = ++TK.boxSeq, uid = currentUser; TK.boxSt = 1;
  tkGet("inbox/" + uid, true).then(function(x){
    if(seq!==TK.boxSeq || uid!==currentUser) return;
    if(!x.ok){ TK.boxSt = 3; tkDraw(); return; }
    TK.box = (x.d && typeof x.d==="object") ? x.d : {}; TK.boxSt = 2;
    tkDraw();
    if(ui.tab!=="contact") return;
    // 運営の返事を、読んだことにする（印を消す）
    if(talkUnreadUser(TK.box) > 0){
      var ms = talkMsgs(TK.box), last = ms.length ? ms[ms.length - 1].ts : 0;
      tkSendTo("PUT", "inbox/" + uid + "/seenU", TK_SV).then(function(ok){ if(ok && uid===currentUser && TK.box){ TK.box.seenU = Math.max(Date.now(), last); talkSet(0); } });
    } else talkSet(0);
  });
}
async function tkSendMsg(){
  if(needLogin()) return;
  if(TK.busy) return;
  var te = tkEl("tkc_text"), ne = tkEl("tkc_name"), btn = tkEl("tkc_send"); if(!te) return;
  var text = tkCleanText(te.value, TK_MAX.msg), name = msqClean(ne ? ne.value : "", TK_MAX.name);
  if(!text || !text.replace(TK_FB_RE, "").trim()){ alert(tk("needText")); te.focus(); return; }   // 話題の印だけでは、送らない
  if(!tkAuthed()){ alert(tk("failed")); return; }
  var w = tkWaitSec(); if(w){ alert(tk("wait").replace("{n}", String(w))); return; }
  var uid = currentUser, body = {};
  body["inbox/" + uid + "/m/" + tkId()] = { from:"user", text:text, ts:TK_SV };
  body["talkLast/" + uid] = TK_SV;
  if(name) body["inbox/" + uid + "/name"] = name;
  TK.busy = true; if(btn){ btn.disabled = true; btn.textContent = tk("sending"); }
  var ok = await tkSendTo("PATCH", "", body);
  TK.busy = false; btn = tkEl("tkc_send"); if(btn){ btn.disabled = false; btn.textContent = tk("cSend"); }
  if(!ok){ alert(tk("failed")); return; }
  tkMark(); if(name) tkSaveName(name);
  TK.cdraft = ""; TK.sent = true;
  te = tkEl("tkc_text"); if(te) te.value = ""; tkCount("tkc_text", "tkc_cnt", TK_MAX.msg);
  var okEl = tkEl("tkc_ok"); if(okEl) okEl.hidden = false;
  tkLoadBox();
}

// ====== お問い合わせ・通報（運営だけ） ======
function tkLoadAll(){
  var seq = ++TK.allSeq; TK.allSt = 1;
  tkGet("inbox", true).then(function(x){
    if(seq!==TK.allSeq) return;
    if(!x.ok){ TK.allSt = 3; tkDraw(); return; }
    TK.all = (x.d && typeof x.d==="object") ? x.d : {}; TK.allSt = 2;
    if(TK.sel && !TK.all[TK.sel]) TK.sel = "";
    tkDraw(); tkBadge();
  });
}
function tkLoadReps(){
  if(!isAdminUser()){ TK.reps = null; return; }
  var seq = ++TK.repSeq;
  tkGet("reports", true, "orderBy=%22%24key%22&limitToLast=200").then(function(x){   // 新しいほうから200件まで
    if(seq!==TK.repSeq || !x.ok) return;
    var out = [], d = x.d;
    if(d && typeof d==="object") Object.keys(d).forEach(function(k){
      var v = d[k]; if(!/^[-\w]{1,40}$/.test(k) || !v || typeof v!=="object") return;
      var key = typeof v.itemKey==="string" ? v.itemKey : "";
      out.push({ id:k, kind:(typeof v.kind==="string" && /^[a-z]{1,12}$/.test(v.kind)) ? v.kind : "market", key:/^[A-Za-z0-9_\/-]{1,90}$/.test(key) ? key : "", name:msqClean(v.itemName, 100), place:msqClean(v.itemPlace, 40), ts:Number(v.ts) || 0 });
    });
    out.sort(function(a, b){ return b.ts - a.ts; });
    TK.reps = out;
    tkDraw(); tkBadge();
  });
}
// 運営の印の数: 新しいお問い合わせがある人の数 ＋ 通報の数（どちらも読めたときだけ、変える）
function tkBadge(){ if(isAdminUser() && TK.all && TK.reps) talkSet(talkUnreadAdmin(TK.all) + TK.reps.length); }
function tkAdminBoxHtml(){
  if(TK.all===null) return TK.allSt===3 ? tkErrHtml("all") : tkWaitHtml("tka_wait");
  if(TK.sel && TK.all[TK.sel]) return tkAdminThreadHtml(TK.sel);
  var rows = [];
  Object.keys(TK.all).forEach(function(u){
    if(!TK_UID.test(u)) return;
    var b = TK.all[u], ms = talkMsgs(b); if(!ms.length) return;
    var last = ms[ms.length - 1];
    rows.push({ u:u, name:msqClean(b.name, TK_MAX.name), last:last, fresh:talkFresh(b), wait:last.from==="user" });
  });
  rows.sort(function(a, b){ return b.last.ts - a.last.ts; });
  var h = "";
  if(!rows.length) h += '<div class="empty" id="tka_none">'+esc(tk("aNone"))+'</div>';
  else {
    h += '<div class="card tklist" id="tka_list">';
    rows.forEach(function(r){
      h += '<button type="button" class="tkrow" onclick="tkSel(\''+r.u+'\')"><span class="t1"><span dir="auto">'+esc(r.name || tk("aNoName"))+'</span>'
        + (r.fresh ? '<span class="tkchip">'+esc(tk("aNew"))+'</span>' : '') + (r.wait ? '<span class="tkchip w">'+esc(tk("aWait"))+'</span>' : '') + tkTimeHtml(r.last.ts) + '</span>'
        + '<span class="t2" dir="auto">'+esc((r.last.from==="admin" ? "↩ " : "") + r.last.text.replace(/\n/g, " "))+'</span></button>';
    });
    h += '</div>';
  }
  return h + tkRepsHtml();
}
function tkAdminThreadHtml(u){
  var b = TK.all[u], ms = talkMsgs(b), nm = msqClean(b.name, TK_MAX.name) || tk("aNoName"), d = TK.adraft || "";
  return '<button type="button" class="tkb main" id="tka_back" onclick="tkSel(\'\')">'+esc(tk("aBack"))+'</button>'
    + '<div class="listhead" id="tka_name" style="margin-top:12px" dir="auto">'+esc(nm)+'</div>'
    + '<div class="card tkthread" id="tka_thread">'+ms.map(function(m){ return tkBubbleHtml(m, "admin", nm); }).join("")+'</div>'
    + '<div class="card tkform" style="margin-top:12px"><textarea class="protext tkta" id="tka_text" rows="4" maxlength="'+TK_MAX.msg+'" dir="auto" aria-label="'+esc(tk("aReplySend"))+'" placeholder="'+esc(tk("aReplyPh"))+'" oninput="TK.adraft=this.value;tkCount(\'tka_text\',\'tka_cnt\','+TK_MAX.msg+')">'+esc(d)+'</textarea>'
    + '<div class="tkcnt" id="tka_cnt" dir="ltr">'+d.length+' / '+TK_MAX.msg+'</div>'
    + '<button type="button" class="tkbtn" id="tka_send" onclick="tkAdminSend()">'+esc(tk("aReplySend"))+'</button></div>'
    + '<button type="button" class="tkb danger" id="tka_del" onclick="tkAdminDel()">🗑 '+esc(tk("aDel"))+'</button>';
}
// 1人のやりとりを開く（"" で、一覧へ戻る）。開いたら、読んだことにする
function tkSel(u){
  if(u && !(TK.all && TK_UID.test(u) && TK.all[u])) return;
  TK.sel = u; TK.adraft = ""; tkDraw();
  if(!u) return;
  var b = TK.all[u], ms = talkMsgs(b), last = ms.length ? ms[ms.length - 1].ts : 0;
  if(talkFresh(b)){
    tkSendTo("PUT", "inbox/" + u + "/seenA", TK_SV).then(function(ok){ if(ok && TK.all && TK.all[u]){ TK.all[u].seenA = Math.max(Date.now(), last); tkBadge(); } });
  }
}
async function tkAdminSend(){
  var u = TK.sel, te = tkEl("tka_text"), btn = tkEl("tka_send"); if(!u || !te || TK.busy || !isAdminUser()) return;
  var text = tkCleanText(te.value, TK_MAX.msg);
  if(!text){ alert(tk("needText")); te.focus(); return; }
  TK.busy = true; if(btn){ btn.disabled = true; btn.textContent = tk("sending"); }
  var ok = await tkSendTo("PUT", "inbox/" + u + "/m/" + tkId(), { from:"admin", text:text, ts:TK_SV });
  TK.busy = false;
  if(!ok){ btn = tkEl("tka_send"); if(btn){ btn.disabled = false; btn.textContent = tk("aReplySend"); } alert(tk("failed")); return; }
  TK.adraft = "";
  tkSendTo("PUT", "inbox/" + u + "/seenA", TK_SV);   // 返事を書いたので、ここまで読んだことにする
  tkLoadAll();
}
async function tkAdminDel(){
  var u = TK.sel; if(!u || !isAdminUser()) return;
  if(!confirm(tk("aDelAsk"))) return;
  var ok = await tkSendTo("DELETE", "inbox/" + u);
  if(!ok){ alert(tk("failed")); return; }
  TK.sel = ""; tkLoadAll();
}
function tkKind(k){ var s = tk("aKind_" + k); return s==="aKind_" + k ? k : s; }
var TK_RS_RE = /^\[(spam|hate|harass|pii|scam|other)\] /;
function tkReasonHtml(n){ var m = TK_RS_RE.exec(n || ""); return m ? '<span class="tkchip rs">' + esc(tkSoc() ? sx("talk", "r_" + m[1]) : m[1]) + '</span> ' : ''; }
function tkReasonCut(n){ return String(n || "").replace(TK_RS_RE, ""); }
function tkRepsHtml(){
  if(!TK.reps) return "";
  var h = '<div class="listhead" id="tka_rhead" style="margin-top:18px">🚩 '+esc(tk("aReps").replace("{n}", String(TK.reps.length)))+'</div>';
  if(!TK.reps.length) return h + '<div class="empty" id="tka_rnone">'+esc(tk("aRepNone"))+'</div>';
  h += '<div class="mktnote">'+esc(tk("aRepNote"))+'</div><div class="card tklist" id="tka_reps">';
  TK.reps.slice(0, 100).forEach(function(r){
    h += '<div class="tkrow"><span class="t1"><span class="tkchip w">'+esc(tkKind(r.kind))+'</span>'+(r.ts ? tkTimeHtml(r.ts) : '')+'</span>'
      + '<span class="t2 tkfull" dir="auto">'+tkReasonHtml(r.name)+esc(tkReasonCut(r.name) || r.key || "-")+(r.place ? ' ・ '+esc(r.place) : '')+'</span>'
      + '<button type="button" class="tkb" onclick="tkClearRep(\''+r.id+'\')">'+esc(tk("aClear1"))+'</button></div>';
  });
  return h + '</div>';
}
async function tkClearRep(id){
  if(!isAdminUser() || !/^[-\w]{1,40}$/.test(id)) return;
  var ok = await tkSendTo("DELETE", "reports/" + id);
  if(!ok){ alert(tk("failed")); return; }
  tkLoadReps();
}
// 1つの書きこみ（返事）についた通報を、まとめて片づける
async function tkClearReps(key){
  if(!isAdminUser() || !TK.reps) return;
  var a = TK.reps.filter(function(r){ return r.kind==="board" && r.key===key; }), bad = 0;
  for(var i=0;i<a.length;i++){ if(!(await tkSendTo("DELETE", "reports/" + a[i].id))) bad++; }
  if(bad) alert(tk("failed"));
  tkLoadReps();
}

window.talkPage = talkPage;
window.talkOpen = talkOpen;
window.talkReset = talkReset;
