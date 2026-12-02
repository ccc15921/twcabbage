/* 首頁：列出目前開放的票務交流活動。語言與主題沿用票務頁的設定。 */
(function () {
  'use strict';
  const LANG_KEY = 'mio-ledger-lang';
  const THEME_KEY = 'mio-ledger-theme';
  const I18N = {
    'zh-Hant': {
      'doc.title': 'ミオファ的高麗菜園｜票務交流區',
      'doc.desc': '台灣Holo粉絲的票務交流區，列出目前開放的活動。非官方粉絲製作。',
      brand: 'ミオファ的高麗菜園',
      'nav.ayafu': '百花繚乱あやふぶみ', 'nav.expo': 'EXPO/FES 2027',
      'home.title': '票務交流區',
      'home.lead': '台灣Holo粉絲交流換票、讓票、徵票的地方。請從下方選擇活動，進入該活動的交流區。', 'home.lead2': '請務必優先瀏覽本頁下方相關使用說明與限制。',
      'home.list': '目前的票務交流活動', 'home.open': '開放中', 'home.go': '前往票務交流區 →',
      'ev.ayafu.name': '百花繚乱あやふぶみ', 'ev.ayafu.desc': '換票、讓票、徵票。',
      'ev.expo.name': 'Hololive EXPO/FES 2027', 'ev.expo.desc': '換票、讓票、徵票。',
      'about.title': '網站製作理念',
      'about.p1': '老實說，我覺得大多數人在票務上都是「自私」的。手上有票，通常會先留給自己好朋友、認識的人，或是朋友的朋友。這沒有對錯，畢竟誰都想和親朋好友一起去。演唱會到時候在你旁邊一起揮手燈的，你也會希望是你所認識的人，或是同推的夥伴。所以一旦你有了換票、讓票的需求，多數人第一步不會是公開群組、粉絲社群或本網站，而是先在自己的朋友圈裡交流一輪，先從自己親近的圈子開始。',
      'about.p2': '當自己圈內的需求滿足之後，剩下的供需才會流向外面，這也是我做這個網站的目的之一。我並沒有打算打破各個粉絲小圈圈原本的生態，去另外建立一個新圈子，我想做的是提供一個讓不同圈子可以互相交流的管道，像一座橋，讓彼此的供需有地方能接上。同時，網站用統一的格式整理投稿，比起在 DC 頻道裡翻訊息，會更方便瀏覽和比對。',
      'about.p3': '我也私心覺得，票務本來就是件很「自私」的事，不需要有「誰先喊先贏」的壓力。換作是我要找人換票，我也會希望對象是自己能接受的人，而不是我不喜歡的人。所以本網站的換票、讓票，採用「有票的人握有主動權」的方式：有意願的人先登記，再由讓票或換票的一方，從意願名單中自己決定要聯絡誰，登記有意願的人，可以在文字區去吸引目光，例如提供祭壇照片等等的。 此外，這邊希望的交流是一種「無壓力」的交流，所以希望各位在票務交流上，能夠彼此尊重，感謝！',
      'about.p4': '另外，如果你在交流過程中遇到黃牛，或發現對方換到票後在其他地方高價轉賣，歡迎直接跟我聯絡。我會把該 Google 帳號永久列入黑名單，並提供給其他票務群組參考。',
      'about.p5': '對票務交流有任何意見或想法，也隨時歡迎告訴我。',
      'about.sign': '—— Sabu',
      'about.note': '',
      'g.title': '使用說明與限制', 'g.flow': '怎麼使用',
      'g.f1': '用右上角的「Google 登入」登入後，才能投稿或登記意願。',
      'g.f2': '投稿者填寫要換／讓／徵的票，並留下聯絡方式；聯絡方式只有投稿者本人與管理員看得到，其他人看不到。',
      'g.f3': '想換或購買的人，在貼文卡片按「我有意願」登記自己的暱稱與聯絡方式。登記內容只有登記者、該貼文的投稿者與管理員看得到。',
      'g.f4': '投稿者從收到的意願中自行決定要聯絡誰，不一定會回覆每一位。談妥後可把貼文標記為「已完成」。',
      'g.lim': '數量限制',
      'g.l1': '投稿：每個帳號最多同時 10 篇（所有活動合計，已完成的也計入）。額滿請先刪除舊的投稿。',
      'g.l2': '我有意願：每個帳號在每個活動最多同時登記 30 筆（只計進行中的貼文，已完成的不計）。',
      'g.l3': '每篇貼文最多收 50 筆意願；已完成或因檢舉被隱藏的貼文無法再登記。不能對自己的貼文登記。',
      'g.l4': '所有交易一律依座位原價，禁止加價轉售。',
      'g.l5': '暱稱請避免使用可直接被人肉的名稱（本名、常用的 X／社群帳號名稱等），另外取一個只在這裡用的，以防黃牛或騷擾。',
      'agree.title': '免責聲明',
      'agree.1': '本站僅提供票務資訊交流，不經手、不參與任何交易，也不保證票券的真偽與有效性。',
      'agree.2': '所有交易、聯繫與面交皆由雙方自行負責。如發生交易糾紛、詐騙或金錢損失，本站不協助處理，也不負任何責任，請自行解決。',
      'agree.3': '交易一律依票面原價，禁止加價轉售；違規投稿會被檢舉並隱藏或刪除。',
      'agree.4': '請勿張貼身分證、完整票號、QR Code 等敏感資料；請自行評估要公開的聯絡方式。',
      'agree.5': '站長得在不另行通知下，隱藏或刪除違規、不當或疑似詐騙的投稿；活動結束後相關資料會被清空，不做保留。',
      'home.latest': '最新貼文', loading: '讀取中…', 'home.failed': '讀取失敗，請稍後再試。', 'home.empty': '目前還沒有貼文。',
      'kind.exchange': '換票', 'kind.give': '讓票', 'kind.want': '徵票',
      'card.have': '我有的票', 'card.wantEx': '想換的票', 'card.give': '讓出的票', 'card.wantOnly': '徵求的票',
      zone: z => z === 'any' ? '不限' : `${z} 區`, 'plat.zaiko': 'ZAIKO', 'plat.lawson': 'Lawson', 'plat.any': '不限', qtyv: n => `${n} 張`,
      'theme.toLight': '切換為淺色模式', 'theme.toDark': '切換為深色模式',
      footer1: '本站為Holo粉絲自製的非官方粉絲網站，與 COVER 株式会社無關。',
      'footer.tk': '票務交流為使用者自行聯繫，本站不經手交易，不保證票券真偽，也不協助處理任何交易糾紛，請自行解決。請小心詐騙，建議面交，或是交換其他聯絡方式，確保聯絡得到人。',
    },
    ja: {
      'doc.title': 'ミオファ的高麗菜園｜チケット交流所',
      'doc.desc': '台湾HoloFanのチケット交流所。開催中のイベント一覧です。非公式ファンサイトです。',
      brand: 'ミオファ的高麗菜園',
      'nav.ayafu': '百花繚乱あやふぶみ', 'nav.expo': 'EXPO/FES 2027',
      'home.title': 'チケット交流所',
      'home.lead': '台湾のHoloFanがチケットの交換・譲渡・募集をする場所です。下からイベントを選んで、そのイベントの交流所に入ってください。', 'home.lead2': 'ご利用の前に、必ずこのページ下部の「ご利用案内と制限」をご確認ください。',
      'home.list': '開催中のチケット交流イベント', 'home.open': '受付中', 'home.go': 'チケット交流所へ →',
      'ev.ayafu.name': '百花繚乱あやふぶみ', 'ev.ayafu.desc': '交換・譲渡・募集。',
      'ev.expo.name': 'Hololive EXPO/FES 2027', 'ev.expo.desc': '交換・譲渡・募集。',
      'about.title': 'サイト制作の理念',
      'about.p1': '正直に言うと、チケットに関しては、ほとんどの人が「自分本位」だと思っています。手元にチケットがあれば、まずは仲の良い友達や知り合い、友達の友達に回すのが普通です。それが良い・悪いという話ではありません。誰だって親しい人と一緒に行きたいものですし、当日隣でペンライトを振る相手も、知っている人や同じ推しの仲間であってほしいと思うはずです。だからこそ、交換や譲渡をしたいとき、多くの人が最初に頼るのは公開グループやファンコミュニティ、そして本サイトではなく、まず自分の友人の輪の中でのやり取りです。',
      'about.p2': '身近な輪の中で需要が満たされたあと、残った分がようやく外へ流れていきます。そこを受け止めるのが、このサイトを作った出発点です。それぞれのファンの小さな輪をこわして、新しい輪を作り直すつもりはありません。いろいろな輪どうしがつながれる場所、いわば「橋」を用意して、お互いの需要と供給が出会えるようにしたいと考えています。また、投稿を統一したフォーマットで整理しているので、Discord のチャンネルでメッセージをさかのぼるより、見やすく比べやすくなっています。',
      'about.p3': '個人的には、チケットのやり取りはもともと「自分本位」なものでいいと思っていますし、「早い者勝ち」のプレッシャーも必要ないと考えています。自分が交換相手を探す立場なら、やはり納得できる相手と取引したいものです。そこで本サイトの交換・譲渡は、「チケットを持っている人が主導権を持つ」仕組みにしています。希望する人はまず登録し、譲る側・交換する側が希望者リストの中から、自分で連絡する相手を決めます。',
      'about.p4': 'もしやり取りの中で転売ヤーに出会ったり、交換したチケットが他の場所で高額転売されているのを見つけたりした場合は、ぜひ直接ご連絡ください。該当の Google アカウントを永久ブラックリストに登録し、他のチケット交流グループにも共有します。',
      'about.p5': 'チケット交流についてご意見やアイデアがあれば、いつでも気軽にお知らせください。',
      'about.sign': '—— Sabu',
      'about.note': '※本サイトの日本語は AI による翻訳です。意味に違いや誤りがある場合はご容赦ください。',
      'g.title': 'ご利用案内と制限', 'g.flow': '使い方',
      'g.f1': '右上の「Google でログイン」でログインすると、投稿や希望登録ができます。',
      'g.f2': '投稿者は交換・譲渡・募集するチケットと連絡先を入力します。連絡先は投稿者本人と管理者にだけ表示され、他の人には見えません。',
      'g.f3': '交換・購入を希望する人は、投稿カードの「希望する」からニックネームと連絡先を登録します。登録内容は登録者本人・その投稿の投稿者・管理者にだけ表示されます。',
      'g.f4': '投稿者は届いた希望の中から連絡する相手を自分で選びます。すべての希望者に返信するとは限りません。成立したら投稿を「完了」にしてください。',
      'g.lim': '数の制限',
      'g.l1': '投稿：1アカウントにつき同時に10件まで（全イベント合計・完了済みも含む）。上限に達したら古い投稿を削除してください。',
      'g.l2': '希望登録：1アカウント・1イベントにつき同時に30件まで（進行中の投稿のみ対象、完了済みは対象外）。',
      'g.l3': '1投稿あたり希望は50件まで。完了済みまたは通報で非表示の投稿には登録できません。自分の投稿には登録できません。',
      'g.l4': '取引はすべて座席の定価で行い、転売・高額販売は禁止です。',
      'g.l5': 'ニックネームは、本名や普段使っているSNSのアカウント名など個人を特定されやすいものを避け、ここだけで使うものにしてください（転売ヤーや嫌がらせ対策）。',
      'agree.title': '免責事項',
      'agree.1': '本サイトはチケット情報の交流の場を提供するのみで、取引には関与せず、チケットの真偽・有効性も保証しません。',
      'agree.2': '取引・連絡・手渡しはすべて当事者同士の責任で行ってください。取引上のトラブル、詐欺、金銭的損害について、本サイトは対応せず一切の責任を負いません。当事者同士で解決してください。',
      'agree.3': '取引は額面（定価）で行い、転売・高額販売は禁止です。違反した投稿は通報され、非表示または削除されます。',
      'agree.4': '身分証、チケット番号の全文、QR コードなどの機微情報は書き込まないでください。公開する連絡先はご自身で判断してください。',
      'agree.5': '管理者は、違反・不適切・詐欺の疑いがある投稿を予告なく非表示または削除することがあります。イベント終了後、関連データは削除し、保存は行いません。',
      'home.latest': '最新の投稿', loading: '読み込み中…', 'home.failed': '読み込みに失敗しました。しばらくしてからお試しください。', 'home.empty': 'まだ投稿がありません。',
      'kind.exchange': '交換', 'kind.give': '譲渡', 'kind.want': '募集',
      'card.have': '持っているチケット', 'card.wantEx': '交換希望', 'card.give': '譲るチケット', 'card.wantOnly': '探しているチケット',
      zone: z => z === 'any' ? 'エリア問わず' : `${z}席`, 'plat.zaiko': 'ZAIKO', 'plat.lawson': 'ローソンチケット', 'plat.any': 'どちらでも', qtyv: n => `${n} 枚`,
      'theme.toLight': 'ライトモードに切り替え', 'theme.toDark': 'ダークモードに切り替え',
      footer1: '本サイトはHoloFanによる非公式のファンサイトで、カバー株式会社とは一切関係ありません。',
      'footer.tk': 'チケットのやり取りは利用者同士で行ってください。本サイトは取引に関与せず、チケットの真偽も保証せず、取引上のトラブルへの対応も行いません（当事者同士で解決してください）。詐欺にご注意ください。',
    },
  };
  const $ = s => document.querySelector(s);
  let lang = 'zh-Hant';
  try { const v = localStorage.getItem(LANG_KEY); lang = I18N[v] ? v : (/^ja/i.test(navigator.language || '') ? 'ja' : 'zh-Hant'); } catch (e) { /* ignore */ }
  const t = (k, ...a) => { const v = I18N[lang][k]; return typeof v === 'function' ? v(...a) : (v == null ? k : v); };

  function isDark() {
    const a = document.documentElement.getAttribute('data-theme');
    if (a) return a === 'dark';
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function updateThemeButton() {
    const b = $('#btn-theme'), dark = isDark();
    b.textContent = dark ? '☀️' : '🌙';
    b.setAttribute('aria-label', dark ? t('theme.toLight') : t('theme.toDark'));
    b.title = b.getAttribute('aria-label');
  }
  function apply () {
    document.documentElement.lang = lang;
    document.title = t('doc.title');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('doc.desc'));
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    updateThemeButton();
  }
  document.querySelectorAll('.lang-switch button').forEach(b => b.addEventListener('click', () => {
    if (!I18N[b.dataset.lang]) return;
    lang = b.dataset.lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    apply();
  }));
  $('#btn-theme').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    updateThemeButton();
  });
  /* ---------- 最新貼文 ---------- */
  const COLS = 'id,event,kind,nickname,session,seat,platform,want_session,want_seat,want_platform,qty,status,hidden,created_at';
  const PAGE = { ayafubumi: 'ayafubumi1st.html', expo2027: 'expo2027.html' };
  const EVNAME = { ayafubumi: 'ev.ayafu.name', expo2027: 'ev.expo.name' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sessLabel = v => String(v || '').split(',').filter(Boolean).map(x => x.replace(/_/g, ' ')).join('／');
  const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`; };
  let posts = null, failed = false;

  function ticket(s, z, pl) {
    return esc(sessLabel(s))
      + (z ? `<span class="zone">${esc(t('zone', z))}</span>` : '')
      + (t('plat.' + pl) !== 'plat.' + pl ? `<span class="zone plat">${esc(t('plat.' + pl))}</span>` : '');
  }
  function postHtml(p) {
    const rows = [
      p.kind === 'exchange' ? ['card.have', ticket(p.session, p.seat, p.platform)] : null,
      p.kind === 'exchange' ? ['card.wantEx', ticket(p.want_session, p.want_seat, p.want_platform)] : null,
      p.kind === 'give' ? ['card.give', ticket(p.session, p.seat, p.platform)] : null,
      p.kind === 'want' ? ['card.wantOnly', ticket(p.want_session, p.want_seat, p.want_platform)] : null,
    ].filter(Boolean).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join('');
    return `<a class="tk-card ${esc(p.kind)} ev-post" href="${esc(PAGE[p.event] || './')}">
      <header class="tk-head">
        <span class="tag tk-kind ${esc(p.kind)}">${esc(t('kind.' + p.kind))}</span>
        <span class="tag">${esc(t(EVNAME[p.event] || ''))}</span>
        <time class="tk-date" datetime="${esc(p.created_at)}">${esc(fmtDate(p.created_at))}</time>
      </header>
      <p class="tk-nick">${esc(p.nickname)} <small class="muted">× ${esc(t('qtyv', p.qty))}</small></p>
      <dl class="tk-info">${rows}</dl>
    </a>`;
  }
  function renderLatest() {
    const box = $('#ev-latest');
    if (failed) { box.innerHTML = `<p class="state">${esc(t('home.failed'))}</p>`; return; }
    if (posts === null) { box.innerHTML = `<p class="state">${esc(t('loading'))}</p>`; return; }
    box.innerHTML = posts.length ? posts.map(postHtml).join('') : `<p class="state">${esc(t('home.empty'))}</p>`;
  }
  async function loadLatest() {
    const client = window.MioCloud ? window.MioCloud.client() : null;
    if (!client) { failed = true; renderLatest(); return; }
    // 只列出公開、未完成的貼文（不含聯絡方式）
    const { data, error } = await client.from('ticket_posts').select(COLS)
      .eq('hidden', false).eq('status', 'open').order('created_at', { ascending: false }).limit(6);
    if (error) { console.warn('[home] latest failed', error); failed = true; } else { posts = data || []; }
    renderLatest();
  }
  const baseApply = apply;
  apply = function () { baseApply(); renderLatest(); if (window.MioCloud) window.MioCloud.refreshLang(); };   // eslint-disable-line no-func-assign
  if (window.MioCloud) window.MioCloud.init({ books: {} });   // 啟用登入鈕與讀取資料用的連線
  apply();
  loadLatest();
})();
