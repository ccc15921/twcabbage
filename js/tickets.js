/* 票務交流區：百花繚乱あやふぶみ 演唱會，台灣Holo粉絲換票／讓票／徵票。
 * 資料在 Supabase 的 ticket_posts 表（supabase/002_ticket_posts.sql）。
 * 所有人都能看貼文；只有登入者能投稿，且只能改／刪自己的。
 * 投稿者的聯絡方式只有本人與管理員看得到；想交換／購買的人按「我有意願」登記聯絡方式（supabase/007_interest.sql），
 * 登記內容只有登記者、投稿者、管理員看得到，由投稿者自行決定要聯絡誰。
 */
(function () {
  'use strict';

  const LANG_KEY = 'mio-ledger-lang';
  const THEME_KEY = 'mio-ledger-theme';
  const COLS_PUBLIC = 'id,user_id,kind,nickname,session,seat,platform,want_session,want_seat,want_platform,qty,note,status,hidden,created_at,updated_at';
  const KINDS = ['exchange', 'give', 'want'];
  // 活動設定：expo2027.html 在載入本檔前先設定 window.TICKET_EVENT；沒設定就是百花繚乱あやふぶみ 演唱會
  const EV = window.TICKET_EVENT || { id: 'ayafubumi', sessions: ['Day1', 'Day2'], zones: ['SS', 'S', 'A', 'B'] };
  const SESSIONS = EV.sessions;
  const ZONES = EV.zones || [];                 // 空陣列＝這場票不分座位區域
  const WANT_ZONES = ZONES.length ? ZONES.concat('any') : [''];
  const MULTI = !!EV.multiSession;               // 場次可複選：以逗號串起來存在 session / want_session
  const sessLabel = v => String(v || '').split(',').map(x => x.replace(/_/g, ' ')).join('／');
  const sessList = v => String(v || '').split(',').filter(Boolean);
  const PLATFORMS = ['zaiko', 'lawson'];
  const WANT_PLATFORMS = PLATFORMS.concat('any');

  const I18N = {
    'zh-Hant': {
      'doc.title': '票務交流區｜ミオファ的高麗菜園', 'nav.ayafu': '百花繚乱あやふぶみ', 'nav.expo': 'EXPO/FES 2027',
      'doc.desc': '百花繚乱あやふぶみ 演唱會，台灣Holo粉絲的票務交流區。非官方粉絲製作。',
      brand: 'ミオファ的高麗菜園', 'nav.ledger': '繳稅紀錄簿', 'nav.tickets': '票務交流區',
      title: '票務交流區',
      lead: '百花繚乱あやふぶみ 演唱會，台灣Holo粉絲交流換票、讓票、徵票的地方。所有交易一律依座位原價，請自行確認對方身分與票券真偽，本站不經手任何交易，也不協助處理任何交易糾紛，請自行解決。待活動結束後，會清空此活動相關資料，不做保留動作。',
      'form.title': '我要投稿', 'form.edit': '修改我的投稿',
      'form.needLogin': '投稿需要先用 Google 登入。', 'form.loginHint': '請點右上角的「Google 登入」。',
      'agree.title': '免責聲明',
      'agree.1': '本站僅提供票務資訊交流，不經手、不參與任何交易，也不保證票券的真偽與有效性。',
      'agree.2': '所有交易、聯繫與面交皆由雙方自行負責。如發生交易糾紛、詐騙或金錢損失，本站不協助處理，也不負任何責任，請自行解決。',
      'agree.3': '交易一律依票面原價，禁止加價轉售；違規投稿會被檢舉並隱藏或刪除。',
      'agree.4': '請勿張貼身分證、完整票號、QR Code 等敏感資料；請自行評估要公開的聯絡方式。',
      'agree.5': '站長得在不另行通知下，隱藏或刪除違規、不當或疑似詐騙的投稿；活動結束後相關資料會被清空，不做保留。',
      'agree.label': '我已閱讀並同意以上免責聲明', 'agree.need': '請先勾選同意免責聲明。',
      'form.warn': '請勿張貼身分證、完整票號、QR Code 等個人或票券敏感資料。你的聯絡方式只有你與管理員看得到，有意願的人會登記聯絡方式，由你決定要聯絡誰。',
      'f.kind': '類型', 'f.nick': '暱稱（最多 24 字）', 'f.session': '場次', 'f.sessionMulti': '場次（可複選）', 'f.seat': '座位區域', 'f.pick': '請選擇', 'f.platform': '購票平台', 'plat.zaiko': 'ZAIKO', 'plat.lawson': 'Lawson', 'plat.any': '不限',
      'f.qty': '張數', 'f.contact': '聯絡方式（僅你與管理員看得到）', 'f.note': '備註（最多 300 字，母票/子票可在此備註）',
      'lg.have.exchange': '我有的票', 'lg.have.give': '我要讓出的票', 'lg.want.exchange': '我想換的票', 'lg.want.want': '我想徵的票',
      zone: z => z === 'any' ? '不限' : `${z} 區`,
      'zone.any': '不限',
      'f.contact.ph': '例：X @xxxx／Discord',
      'f.nick.hint': '請避免使用可直接被人肉的暱稱（例如本名、常用的 X／社群帳號名稱），另外取一個只在這裡用的暱稱，以防黃牛或騷擾。',
      'f.contact.hint': '請勿留手機號碼／Email，建議以 Discord／X 為主。',
      'kind.exchange': '換票', 'kind.give': '讓票', 'kind.want': '徵票',
      'btn.post': '送出投稿', 'btn.save': '儲存修改', 'btn.cancelEdit': '取消', 'btn.open': '＋ 我要投稿',
      'list.title': '投稿列表', 'chip.all': '全部', 'chip.mine': '我的投稿',
      count: n => `（${n} 篇）`,
      loading: '讀取中…', failed: '讀取失敗，請稍後再試。', retry: '重新讀取', empty: '目前還沒有投稿。',
      'card.have': '我有的票', 'card.wantEx': '想換的票', 'card.give': '讓出的票', 'card.wantOnly': '徵求的票', 'card.qty': '張數',
      'card.qtyv': n => `${n} 張`,
      'card.contact': '我的聯絡方式', 'card.contactLogin': '登入後可登記意願',
      'it.btn': '我有意願', 'it.done': '已登記意願', 'it.cancel': '撤回', 'it.cancelConfirm': '要撤回對這篇的意願登記嗎？',
      'it.count': n => `收到 ${n} 個意願`, 'it.adminCount': n => `管理員檢視：這篇收到 ${n} 個意願登記`, 'it.none': '還沒有人登記意願。', 'it.list': '登記意願的人（只有你與管理員看得到）',
      'it.title': '登記意願', 'it.desc': '你的暱稱與聯絡方式只有投稿者與管理員看得到，投稿者會自行決定要聯絡誰，不一定會回覆。',
      'it.nick': '暱稱（最多 24 字）', 'it.contact': '聯絡方式', 'it.msg': '想說的話（選填，最多 100 字，例：我有 Day1 S 區可以換）',
      'it.send': '送出意願', 'it.sending': '送出中…', 'it.ok': '已登記，投稿者會自行與你聯絡。', 'it.failed': '登記失敗，請稍後再試。',
      'it.closed': '這篇已完成或暫時隱藏，無法登記。', 'it.limit': '你登記的意願已達上限（30 筆），請先撤回舊的。', 'it.full': '這篇收到的意願已達上限。',
      'lim.post': n => `每個帳號最多同時 10 篇投稿（所有活動合計，已完成的也計入，請先刪除舊的）。${n == null ? '' : `你目前有 ${n} / 10 篇。`}`,
      'lim.int': n => `每個帳號在每個活動最多同時登記 30 筆意願（只計進行中的貼文，已完成的不計），每篇貼文最多收 50 筆。你在這個活動目前已登記 ${n} / 30 筆。`,
      'it.cancelFailed': '撤回失敗，請稍後再試。', 'it.agree': '我已閱讀並同意以上免責聲明',
      'f.status': '狀態', 'chip.hidedone': '只顯示未完成（隱藏已完成）', 'card.done': '已完成', 'card.markDone': '標記為已完成', 'card.reopen': '重新開放',
      'card.edit': '修改', 'card.delete': '刪除', 'card.mine': '我的',
      'card.report': '檢舉', 'card.reported': '已檢舉', 'card.hidden': '因檢舉暫時隱藏中，只有你看得到。如有疑問請聯絡站長。',
      'form.rule': '本區一律依「座位原價」交易，禁止加價轉售。違規者會被檢舉並隱藏。',
      'rp.title': '檢舉這篇投稿', 'rp.desc': '檢舉內容只有站長看得到。同一篇累積 3 位使用者檢舉會先自動隱藏，等待站長確認。',
      'rp.reason': '原因', 'rp.scam': '疑似詐騙', 'rp.overprice': '不是原價（加價轉售）', 'rp.spam': '洗版／廣告', 'rp.inappropriate': '不當內容', 'rp.other': '其他',
      'rp.detail': '補充說明（選填，最多 200 字）', 'rp.send': '送出檢舉', 'rp.cancel': '取消',
      'rp.done': '已收到你的檢舉，謝謝。', 'rp.failed': '檢舉失敗，請稍後再試。', 'rp.dup': '你已經檢舉過這篇了。',
      'del.confirm': '確定要刪除這篇投稿嗎？', 'del.failed': '刪除失敗，請稍後再試。',
      saving: '送出中…', saved: '已儲存。', posted: '投稿成功！', 'save.failed': '送出失敗，請稍後再試。',
      'limit.reached': '每個帳號最多同時 10 篇投稿，請先刪除舊的。',
      'theme.toLight': '切換為淺色模式', 'theme.toDark': '切換為深色模式',
      footer1: '本站為Holo粉絲自製的非官方粉絲網站，與 COVER 株式会社無關。',
      'footer.tk': '票務交流為使用者自行聯繫，本站不經手交易，不保證票券真偽，也不協助處理任何交易糾紛，請自行解決。請小心詐騙，建議面交，或是交換其他聯絡方式，確保聯絡得到人。',
    },
    ja: {
      'doc.title': 'チケット交流所｜ミオファ的高麗菜園', 'nav.ayafu': '百花繚乱あやふぶみ', 'nav.expo': 'EXPO/FES 2027',
      'doc.desc': '百花繚乱あやふぶみ ライブ、台湾HoloFanのチケット交流所。非公式ファンサイトです。',
      brand: 'ミオファ的高麗菜園', 'nav.ledger': '納税記録簿', 'nav.tickets': 'チケット交流所',
      title: 'チケット交流所',
      lead: '百花繚乱あやふぶみ ライブで、台湾のHoloFanがチケットの交換・譲渡・募集をする場所です。取引はすべて座席の定価で行ってください。相手の確認とチケットの真偽はご自身でお願いします。本サイトは取引に関与せず、取引上のトラブルへの対応も行いません。当事者同士で解決してください。イベント終了後、このイベントに関するデータはすべて削除し、保存は行いません。',
      'form.title': '投稿する', 'form.edit': '投稿を修正する',
      'form.needLogin': '投稿するには Google でログインしてください。', 'form.loginHint': '右上の「Google でログイン」を押してください。',
      'agree.title': '免責事項',
      'agree.1': '本サイトはチケット情報の交流の場を提供するのみで、取引には関与せず、チケットの真偽・有効性も保証しません。',
      'agree.2': '取引・連絡・手渡しはすべて当事者同士の責任で行ってください。取引上のトラブル、詐欺、金銭的損害について、本サイトは対応せず一切の責任を負いません。当事者同士で解決してください。',
      'agree.3': '取引は額面（定価）で行い、転売・高額販売は禁止です。違反した投稿は通報され、非表示または削除されます。',
      'agree.4': '身分証、チケット番号の全文、QR コードなどの機微情報は書き込まないでください。公開する連絡先はご自身で判断してください。',
      'agree.5': '管理者は、違反・不適切・詐欺の疑いがある投稿を予告なく非表示または削除することがあります。イベント終了後、関連データは削除し、保存は行いません。',
      'agree.label': '上記の免責事項を読み、同意します', 'agree.need': '免責事項への同意にチェックを入れてください。',
      'form.warn': '身分証、チケット番号の全文、QR コードなどの個人情報・チケットの機微情報は書き込まないでください。あなたの連絡先は自分と管理者にだけ表示されます。希望者が連絡先を登録するので、連絡する相手はあなたが選べます。',
      'f.kind': '種類', 'f.nick': 'ニックネーム（24文字まで）', 'f.session': '公演日', 'f.sessionMulti': '公演（複数選択可）', 'f.seat': '座席エリア', 'f.pick': '選択してください', 'f.platform': '購入プラットフォーム', 'plat.zaiko': 'ZAIKO', 'plat.lawson': 'ローソンチケット', 'plat.any': 'どちらでも',
      'f.qty': '枚数', 'f.contact': '連絡先（自分と管理者にだけ表示）', 'f.note': '備考（300文字まで）',
      'lg.have.exchange': '持っているチケット', 'lg.have.give': '譲るチケット', 'lg.want.exchange': '交換したいチケット', 'lg.want.want': '探しているチケット',
      zone: z => z === 'any' ? 'エリア問わず' : `${z}席`,
      'zone.any': 'エリア問わず',
      'f.contact.ph': '例：X @xxxx／Discord',
      'f.nick.hint': '本名や普段使っているSNSのアカウント名など、個人を特定されやすいニックネームは避け、ここだけで使う別のニックネームにしてください（転売ヤーや嫌がらせ対策）。',
      'f.contact.hint': '携帯番号・メールアドレスは載せず、Discord／X での連絡をおすすめします。',
      'kind.exchange': '交換', 'kind.give': '譲渡', 'kind.want': '募集',
      'btn.post': '投稿する', 'btn.save': '修正を保存', 'btn.cancelEdit': 'キャンセル', 'btn.open': '＋ 投稿する',
      'list.title': '投稿一覧', 'chip.all': 'すべて', 'chip.mine': '自分の投稿',
      count: n => `（${n} 件）`,
      loading: '読み込み中…', failed: '読み込みに失敗しました。しばらくしてからお試しください。', retry: '再読み込み', empty: 'まだ投稿がありません。',
      'card.have': '持っているチケット', 'card.wantEx': '交換希望', 'card.give': '譲るチケット', 'card.wantOnly': '探しているチケット', 'card.qty': '枚数',
      'card.qtyv': n => `${n} 枚`,
      'card.contact': '自分の連絡先', 'card.contactLogin': 'ログインすると希望を登録できます',
      'it.btn': '希望する', 'it.done': '希望を登録済み', 'it.cancel': '取り消す', 'it.cancelConfirm': 'この投稿への希望登録を取り消しますか？',
      'it.count': n => `${n} 件の希望`, 'it.adminCount': n => `管理者表示：この投稿の希望登録 ${n} 件`, 'it.none': 'まだ希望者はいません。', 'it.list': '希望者（あなたと管理者にだけ表示）',
      'it.title': '希望を登録', 'it.desc': 'ニックネームと連絡先は投稿者と管理者にだけ表示されます。連絡する相手は投稿者が選ぶため、返信がない場合もあります。',
      'it.nick': 'ニックネーム（24文字まで）', 'it.contact': '連絡先', 'it.msg': 'ひとこと（任意・100文字まで 例：Day1 S席と交換できます）',
      'it.send': '希望を送る', 'it.sending': '送信中…', 'it.ok': '登録しました。投稿者からの連絡をお待ちください。', 'it.failed': '登録に失敗しました。しばらくしてからお試しください。',
      'it.closed': 'この投稿は完了または非表示のため登録できません。', 'it.limit': '希望登録の上限（30件）に達しています。古いものを取り消してください。', 'it.full': 'この投稿の希望登録が上限に達しました。',
      'lim.post': n => `1アカウントにつき同時に10件まで投稿できます（全イベント合計・完了済みも含む。古い投稿は削除してください）。${n == null ? '' : `現在 ${n} / 10 件です。`}`,
      'lim.int': n => `希望登録は1アカウント・1イベントにつき同時に30件まで（進行中の投稿のみ対象、完了済みは対象外）、1投稿あたり50件までです。このイベントでの登録は現在 ${n} / 30 件です。`,
      'it.cancelFailed': '取り消しに失敗しました。しばらくしてからお試しください。', 'it.agree': '上記の免責事項を読み、同意します',
      'f.status': '状態', 'chip.hidedone': '未完了のみ表示（完了を隠す）', 'card.done': '完了', 'card.markDone': '完了にする', 'card.reopen': '再び募集する',
      'card.edit': '修正', 'card.delete': '削除', 'card.mine': '自分',
      'card.report': '通報', 'card.reported': '通報済み', 'card.hidden': '通報により一時的に非表示です（あなたにだけ見えています）。ご不明な点は管理者までご連絡ください。',
      'form.rule': 'このコーナーの取引はすべて「座席の定価」で行います。転売・高額販売は禁止です。違反した投稿は通報され非表示になります。',
      'rp.title': 'この投稿を通報', 'rp.desc': '通報内容は管理者だけが見られます。同じ投稿に3人のユーザーから通報があると、確認が済むまで自動で非表示になります。',
      'rp.reason': '理由', 'rp.scam': '詐欺の疑い', 'rp.overprice': '定価ではない（高額転売）', 'rp.spam': '連投・宣伝', 'rp.inappropriate': '不適切な内容', 'rp.other': 'その他',
      'rp.detail': '補足（任意・200文字まで）', 'rp.send': '通報する', 'rp.cancel': 'キャンセル',
      'rp.done': '通報を受け付けました。ありがとうございます。', 'rp.failed': '通報に失敗しました。しばらくしてからお試しください。', 'rp.dup': 'この投稿はすでに通報済みです。',
      'del.confirm': 'この投稿を削除しますか？', 'del.failed': '削除に失敗しました。しばらくしてからお試しください。',
      saving: '送信中…', saved: '保存しました。', posted: '投稿しました！', 'save.failed': '送信に失敗しました。しばらくしてからお試しください。',
      'limit.reached': '1アカウントにつき同時に10件までです。古い投稿を削除してください。',
      'theme.toLight': 'ライトモードに切り替え', 'theme.toDark': 'ダークモードに切り替え',
      footer1: '本サイトはHoloFanによる非公式のファンサイトで、カバー株式会社とは一切関係ありません。',
      'footer.tk': 'チケットのやり取りは利用者同士で行ってください。本サイトは取引に関与せず、チケットの真偽も保証せず、取引上のトラブルへの対応も行いません（当事者同士で解決してください）。詐欺にご注意ください。',
    },
  };

  if (EV.i18n) Object.keys(EV.i18n).forEach(l => { if (I18N[l]) Object.assign(I18N[l], EV.i18n[l]); });

  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function detectLang() {
    try { const v = localStorage.getItem(LANG_KEY); if (I18N[v]) return v; } catch (e) { /* ignore */ }
    return /^ja/i.test(navigator.language || '') ? 'ja' : 'zh-Hant';
  }
  let lang = detectLang();
  const t = (k, ...a) => { const v = I18N[lang][k]; return typeof v === 'function' ? v(...a) : (v == null ? k : v); };

  const state = { posts: [], postCount: null, contacts: {}, interests: [], isAdmin: false, adminCounts: {}, reported: new Set(), interesting: null, reporting: null, user: null, filter: 'all', day: 'all', hideDone: localStorage.getItem('mio-ticket-hidedone') === '1', editing: null, loaded: false, failed: false };
  let client = null;

  /* ---------------- 資料 ---------------- */
  async function load() {
    if (!client) { state.failed = true; render(); return; }
    const { data, error } = await client.from('ticket_posts')
      .select(COLS_PUBLIC).eq('event', EV.id).order('created_at', { ascending: false }).limit(500);
    if (error) { console.warn('[tickets] load failed', error); state.failed = true; }
    else { state.failed = false; state.posts = data || []; }
    state.loaded = true;
    state.reported = new Set(); state.contacts = {}; state.interests = []; state.postCount = null; state.isAdmin = false; state.adminCounts = {};
    if (state.user) {
      const [r, c, pc, it, adm] = await Promise.all([
        client.from('ticket_reports').select('post_id'),
        client.rpc('ticket_my_contacts'),                    // 自己貼文的聯絡方式（別人的讀不到）
        client.from('ticket_posts').select('id', { count: 'exact', head: true }).eq('user_id', state.user.id),   // 自己所有活動的投稿數（限制提醒用）
        client.from('ticket_interests').select('id,post_id,user_id,nickname,contact,message,created_at').order('created_at'),  // RLS：只回傳自己登記的＋自己貼文收到的
        client.rpc('ticket_is_admin'),
      ]);
      if (!r.error) state.reported = new Set((r.data || []).map(x => x.post_id));
      if (!c.error) (c.data || []).forEach(x => { state.contacts[x.id] = x.contact; });
      if (!it.error) state.interests = it.data || [];
      state.postCount = pc.error ? null : pc.count;
      // 管理員：每篇貼文的意願登記人數（只有人數；supabase/009_admin_interests.sql）
      if (!adm.error && adm.data) {
        state.isAdmin = true;
        const ac = await client.rpc('ticket_admin_interest_counts', { p_event: EV.id });
        if (ac.error) { console.warn('[tickets] admin interest counts failed (supabase/009 已執行？)', ac.error); state.adminCounts = null; }
        else (ac.data || []).forEach(x => { state.adminCounts[x.post_id] = x.n; });
      }
    }
    render();
  }

  /* ---------------- 畫面 ---------------- */
  const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`; };

  function cardHtml(p) {
    const mine = state.user && p.user_id === state.user.id;
    const tags = (z, pl) => (z ? `<span class="zone">${esc(t('zone', z))}</span>` : '')
      + (WANT_PLATFORMS.includes(pl) ? `<span class="zone plat">${esc(t('plat.' + pl))}</span>` : '');
    // 場次可複選時：場次各自一個小標籤，平台標籤固定獨立一行，版面才整齊
    const tk = (s, z, pl) => MULTI
      ? `<div class="tk-sess">${sessList(s).map(v => `<span class="sess">${esc(sessLabel(v))}</span>`).join('')}</div>`
        + `<div class="tk-meta">${tags(z, pl)}</div>`
      : `${esc(sessLabel(s))}${tags(z, pl)}`;
    const rows = [
      p.kind === 'exchange' ? ['card.have', tk(p.session, p.seat, p.platform)] : null,
      p.kind === 'exchange' ? ['card.wantEx', tk(p.want_session, p.want_seat, p.want_platform)] : null,
      p.kind === 'give' ? ['card.give', tk(p.session, p.seat, p.platform)] : null,
      p.kind === 'want' ? ['card.wantOnly', tk(p.want_session, p.want_seat, p.want_platform)] : null,
      ['card.qty', esc(t('card.qtyv', p.qty))],
    ].filter(Boolean).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join('');
    const myContact = state.contacts[p.id];
    const contact = mine && myContact ? `<p class="tk-contact"><b>${esc(t('card.contact'))}</b>${esc(myContact)}</p>` : '';
    // 意願：別人的貼文 → 我有意願／已登記；自己的貼文 → 收到的意願清單
    const myInt = state.user && state.interests.find(i => i.post_id === p.id && i.user_id === state.user.id);
    const got = mine ? state.interests.filter(i => i.post_id === p.id) : [];
    let interest = '';
    if (!state.user) interest = `<p class="tk-contact muted">🔒 ${esc(t('card.contactLogin'))}</p>`;
    else if (!mine) interest = myInt
      ? `<div class="tk-int-row"><span class="tag tk-int-done">✓ ${esc(t('it.done'))}</span><button type="button" class="rk-report" data-act="int-cancel">${esc(t('it.cancel'))}</button></div>`
      : (p.status === 'done' || p.hidden ? '' : `<div class="tk-int-row"><button type="button" class="btn small" data-act="interest">🙋 ${esc(t('it.btn'))}</button></div>`);
    else interest = `<details class="tk-ints"${got.length ? ' open' : ''}>
        <summary>🙋 ${esc(t('it.count', got.length))}</summary>
        ${got.length ? `<p class="set-note">${esc(t('it.list'))}</p><ul>${got.map(i => `<li><b>${esc(i.nickname)}</b>　${esc(i.contact)}${i.message ? `<br><span class="muted">${esc(i.message)}</span>` : ''}<small class="muted"> ${esc(fmtDate(i.created_at))}</small></li>`).join('')}</ul>` : `<p class="muted">${esc(t('it.none'))}</p>`}
      </details>`;
    const adminInt = state.isAdmin && state.adminCounts && !mine
      ? `<p class="tk-admin-int">🛡 ${esc(t('it.adminCount', state.adminCounts[p.id] || 0))}</p>` : '';
    const reportBtn = (state.user && !mine) ? (state.reported.has(p.id)
      ? `<span class="tk-reported">${esc(t('card.reported'))}</span>`
      : `<button type="button" class="rk-report" data-act="report">⚑ ${esc(t('card.report'))}</button>`) : '';
    const tools = mine ? `<div class="tk-tools">
        <button type="button" class="btn ghost small" data-act="done">${esc(p.status === 'done' ? t('card.reopen') : t('card.markDone'))}</button>
        <button type="button" class="btn ghost small" data-act="edit">${esc(t('card.edit'))}</button>
        <button type="button" class="btn small btn-danger" data-act="del">${esc(t('card.delete'))}</button>
      </div>` : '';
    return `<article class="tk-card ${esc(p.kind)}${p.status === 'done' ? ' done' : ''}${mine ? ' mine' : ''}" data-id="${esc(p.id)}">
      <header class="tk-head">
        <span class="tag tk-kind ${esc(p.kind)}">${esc(t('kind.' + p.kind))}</span>
        ${p.status === 'done' ? `<span class="tag">${esc(t('card.done'))}</span>` : ''}
        ${mine ? `<span class="tag tk-mine">${esc(t('card.mine'))}</span>` : ''}
        <time class="tk-date" datetime="${esc(p.created_at)}">${esc(fmtDate(p.created_at))}</time>
      </header>
      <p class="tk-nick">${esc(p.nickname)}</p>
      <dl class="tk-info">${rows}</dl>
      ${p.note ? `<p class="tk-note">${esc(p.note)}</p>` : ''}
      ${contact}
      ${interest}
      ${adminInt}
      ${p.hidden && mine ? `<p class="set-warn">${esc(t('card.hidden'))}</p>` : ''}
      ${tools}
      ${reportBtn ? `<div class="tk-report-row">${reportBtn}</div>` : ''}
    </article>`;
  }

  // 投稿數量、意願登記數量的限制提醒
  function syncLimitNotes() {
    const a = $('#tk-limit'), b = $('#it-limit');
    if (a) a.textContent = t('lim.post', state.postCount);
    if (b) {
      const open = new Set(state.posts.filter(p => p.status === 'open').map(p => p.id));
      const n = state.user ? state.interests.filter(i => i.user_id === state.user.id && open.has(i.post_id)).length : 0;
      b.textContent = t('lim.int', n);
    }
  }

  function render() {
    syncLimitNotes();
    const box = $('#tk-list');
    if (!state.loaded && !state.failed) { box.innerHTML = `<p class="state">${esc(t('loading'))}</p>`; return; }
    if (state.failed) {
      box.innerHTML = `<div class="state"><p>${esc(t('failed'))}</p><button type="button" class="btn" id="tk-retry">${esc(t('retry'))}</button></div>`;
      $('#tk-retry').addEventListener('click', () => { state.failed = false; state.loaded = false; render(); load(); });
      $('#tk-count').textContent = '';
      return;
    }
    const f = state.filter;
    const d = state.day;     // 場次篩選：我有的票或想要的票任一邊符合就列出
    const list = state.posts.filter(p =>
      (f === 'all' ? true : f === 'mine' ? (state.user && p.user_id === state.user.id) : p.kind === f)
      && !(state.hideDone && p.status === 'done')
      && (d === 'all' || sessList(p.session).includes(d) || sessList(p.want_session).includes(d)));
    $('#tk-count').textContent = t('count', list.length);
    box.innerHTML = list.length ? list.map(cardHtml).join('') : `<p class="state">${esc(t('empty'))}</p>`;
  }

  function syncAuthUI() {
    const loggedIn = !!state.user;
    $('#tk-login').hidden = loggedIn;
    $('#tk-form').hidden = !loggedIn;
    const mineBtn = document.querySelector('#tk-filter [data-v="mine"]');
    mineBtn.hidden = !loggedIn;
    if (!loggedIn && state.filter === 'mine') setFilter('all');
    if (!loggedIn) resetForm();
  }

  /* ---------------- 表單 ---------------- */
  function msg(text, bad) {
    const m = $('#tk-msg');
    m.hidden = !text; m.textContent = text || ''; m.style.color = bad ? '#d33' : '';
  }
  // 依類型顯示「我有的票」「我想要的票」，隱藏的欄位停用（不參與必填檢查）
  function syncKind() {
    const k = $('#f-kind').value;
    const hasHave = k === 'exchange' || k === 'give', hasWant = k === 'exchange' || k === 'want';
    $('#grp-have').hidden = !hasHave;
    $('#grp-want').hidden = !hasWant;
    const seatOn = ZONES.length > 0;
    ['#f-session', '#f-plat'].forEach(s => { $(s).disabled = !hasHave; });
    ['#f-wsession', '#f-wplat'].forEach(s => { $(s).disabled = !hasWant; });
    $('#f-seat').disabled = !hasHave || !seatOn;
    $('#f-wseat').disabled = !hasWant || !seatOn;
    $('#f-seat').closest('label').hidden = $('#f-wseat').closest('label').hidden = !seatOn;
    $('#f-wseat-any').hidden = $('#f-wseat-any').disabled = k !== 'want';
    if (k !== 'want' && $('#f-wseat').value === 'any') $('#f-wseat').value = '';
    $('#f-wplat-any').hidden = $('#f-wplat-any').disabled = k !== 'want';
    if (k !== 'want' && $('#f-wplat').value === 'any') $('#f-wplat').value = '';
    if (hasHave) $('#lg-have').textContent = t('lg.have.' + k);
    if (hasWant) $('#lg-want').textContent = t('lg.want.' + k);
  }
  // 場次欄位：單選用原本的下拉選單，複選用勾選框
  const getSess = id => MULTI
    ? SESSIONS.filter(v => document.querySelector(`#${id}-box input[value="${v}"]`).checked).join(',')
    : $('#' + id).value;
  const setSess = (id, val) => {
    if (!MULTI) { $('#' + id).value = val || ''; return; }
    const on = sessList(val);
    SESSIONS.forEach(v => { document.querySelector(`#${id}-box input[value="${v}"]`).checked = on.includes(v); });
  };
  const sessOk = v => MULTI ? (sessList(v).length > 0 && sessList(v).every(x => SESSIONS.includes(x))) : SESSIONS.includes(v);
  function resetForm() {
    state.editing = null;
    $('#tk-form').reset();
    $('#f-qty').value = '1';
    syncKind();
    $('#f-nick').value = lastNick;      // 暱稱記起來，下次投稿不用重打
    $('#tk-form-title').textContent = t('form.title');
    $('#tk-submit').textContent = t('btn.post');
    msg('');
  }
  let lastNick = '';
  const dlg = () => $('#post-dlg');
  function toast(text) {
    const el = $('#tk-toast');
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.hidden = true; }, 4000);
  }
  function openPost() {
    resetForm();
    dlg().showModal();
  }
  function startEdit(id) {
    const p = state.posts.find(x => x.id === id);
    if (!p) return;
    state.editing = id;
    $('#f-kind').value = p.kind; $('#f-nick').value = p.nickname;
    syncKind();
    setSess('f-session', p.session); $('#f-seat').value = p.seat || '';
    $('#f-plat').value = p.platform || '';
    setSess('f-wsession', p.want_session); $('#f-wseat').value = p.want_seat || ''; $('#f-wplat').value = p.want_platform || '';
    $('#f-qty').value = String(p.qty);
    $('#f-contact').value = state.contacts[p.id] || ''; $('#f-note').value = p.note || '';
    $('#tk-form-title').textContent = t('form.edit');
    $('#tk-submit').textContent = t('btn.save');
    msg('');
    if (!dlg().open) dlg().showModal();
  }

  async function submit(e) {
    e.preventDefault();
    if (!client || !state.user) return;
    const kind = $('#f-kind').value;
    const hasHave = kind === 'exchange' || kind === 'give', hasWant = kind === 'exchange' || kind === 'want';
    const row = {
      event: EV.id,
      kind,
      nickname: $('#f-nick').value.trim(),
      session: hasHave ? getSess('f-session') : '',
      seat: hasHave && ZONES.length ? $('#f-seat').value : '',
      platform: hasHave ? $('#f-plat').value : '',
      want_session: hasWant ? getSess('f-wsession') : '',
      want_seat: hasWant && ZONES.length ? $('#f-wseat').value : '',
      want_platform: hasWant ? $('#f-wplat').value : '',
      qty: Number($('#f-qty').value) || 1,
      contact: $('#f-contact').value.trim(),
      note: $('#f-note').value.trim(),
    };
    if (!$('#f-agree').checked) { msg(t('agree.need'), true); return; }
    if (!KINDS.includes(kind) || !row.nickname || !row.contact) return;
    if (MULTI && ((hasHave && !row.session) || (hasWant && !row.want_session))) { msg(t('f.sessionMulti'), true); return; }
    if (hasHave && (!sessOk(row.session) || !(ZONES.length ? ZONES.includes(row.seat) : row.seat === '') || !PLATFORMS.includes(row.platform))) return;
    if (hasWant && (!sessOk(row.want_session) || !(ZONES.length ? WANT_ZONES.includes(row.want_seat) : row.want_seat === '') || !WANT_PLATFORMS.includes(row.want_platform))) return;
    const btn = $('#tk-submit');
    btn.disabled = true; msg(t('saving'));
    const editing = state.editing;
    const q = editing
      ? client.from('ticket_posts').update(row).eq('id', editing)
      : client.from('ticket_posts').insert(row);
    const { error } = await q;
    btn.disabled = false;
    if (error) {
      console.warn('[tickets] save failed', error);
      msg(/limit reached/i.test(error.message || '') ? t('limit.reached') : t('save.failed'), true);
      return;
    }
    lastNick = row.nickname;
    dlg().close();                      // close 事件會清空表單
    toast(editing ? t('saved') : t('posted'));
    await load();
  }

  async function onListClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !client) return;
    const card = b.closest('.tk-card');
    const id = card && card.dataset.id;
    const p = state.posts.find(x => x.id === id);
    if (!p || !state.user) return;
    if (b.dataset.act === 'report') { openReport(id); return; }
    if (b.dataset.act === 'interest') { openInterest(id); return; }
    if (b.dataset.act === 'int-cancel') {
      if (!window.confirm(t('it.cancelConfirm'))) return;
      const { error } = await client.from('ticket_interests').delete().eq('post_id', id).eq('user_id', state.user.id);
      if (error) { console.warn('[tickets] cancel interest failed', error); window.alert(t('it.cancelFailed')); return; }
      await load();
      return;
    }
    if (p.user_id !== state.user.id) return;
    if (b.dataset.act === 'edit') { startEdit(id); return; }
    if (b.dataset.act === 'del') {
      if (!window.confirm(t('del.confirm'))) return;
      const { error } = await client.from('ticket_posts').delete().eq('id', id);
      if (error) { console.warn('[tickets] delete failed', error); window.alert(t('del.failed')); return; }
      if (state.editing === id) resetForm();
      await load();
    } else if (b.dataset.act === 'done') {
      const { error } = await client.from('ticket_posts').update({ status: p.status === 'done' ? 'open' : 'done' }).eq('id', id);
      if (error) { console.warn('[tickets] status failed', error); window.alert(t('save.failed')); return; }
      await load();
    }
  }

  /* ---------------- 我有意願 ---------------- */
  let lastContact = '';
  function itMsg(text, bad) {
    const m = $('#it-msg');
    m.hidden = !text; m.textContent = text || ''; m.style.color = bad ? '#d33' : '';
  }
  function openInterest(id) {
    state.interesting = id;
    $('#it-nick').value = lastNick; $('#it-contact').value = lastContact; $('#it-msg-in').value = '';
    $('#it-agree').checked = false;
    $('#it-send').disabled = false;
    itMsg('');
    $('#interest-dlg').showModal();
  }
  async function sendInterest(e) {
    e.preventDefault();
    if (!client || !state.user || !state.interesting) return;
    if (!$('#it-agree').checked) { itMsg(t('agree.need'), true); return; }
    const row = { post_id: state.interesting, nickname: $('#it-nick').value.trim(), contact: $('#it-contact').value.trim(), message: $('#it-msg-in').value.trim() };
    if (!row.nickname || !row.contact) return;
    const btn = $('#it-send');
    btn.disabled = true; itMsg(t('it.sending'));
    const { error } = await client.from('ticket_interests').insert(row);
    if (error && error.code !== '23505') {          // 23505 = 已登記過
      console.warn('[tickets] interest failed', error);
      const m = error.message || '';
      itMsg(/post not open/i.test(m) ? t('it.closed') : /post interest limit/i.test(m) ? t('it.full') : /interest limit/i.test(m) ? t('it.limit') : t('it.failed'), true);
      btn.disabled = false; return;
    }
    lastNick = row.nickname; lastContact = row.contact;
    $('#interest-dlg').close();
    toast(t('it.ok'));
    await load();
  }

  /* ---------------- 檢舉 ---------------- */
  function rpMsg(text, bad) {
    const m = $('#rp-msg');
    m.hidden = !text; m.textContent = text || ''; m.style.color = bad ? '#d33' : '';
  }
  function openReport(id) {
    state.reporting = id;
    $('#rp-reason').value = 'scam';
    $('#rp-detail').value = '';
    $('#rp-send').disabled = false;
    rpMsg('');
    $('#report-dlg').showModal();
  }
  async function sendReport() {
    if (!client || !state.user || !state.reporting) return;
    const id = state.reporting;
    const btn = $('#rp-send');
    btn.disabled = true;
    const { error } = await client.from('ticket_reports').insert({
      post_id: id, reason: $('#rp-reason').value, detail: $('#rp-detail').value.trim(),
    });
    if (error && error.code !== '23505') {          // 23505 = 已檢舉過（唯一鍵衝突）
      console.warn('[tickets] report failed', error);
      rpMsg(t('rp.failed'), true); btn.disabled = false; return;
    }
    state.reported.add(id);
    rpMsg(error ? t('rp.dup') : t('rp.done'));
    render();
    setTimeout(() => { const d = $('#report-dlg'); if (d.open) d.close(); }, 900);
  }

  function setFilter(v) {
    state.filter = v;
    document.querySelectorAll('#tk-filter button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    render();
  }

  /* ---------------- 語言與主題 ---------------- */
  function applyI18n() {
    document.documentElement.lang = lang;
    document.title = t('doc.title');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('doc.desc'));
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    syncLimitNotes();
    $('#tk-form-title').textContent = state.editing ? t('form.edit') : t('form.title');
    $('#tk-submit').textContent = state.editing ? t('btn.save') : t('btn.post');
    const qty = $('#f-qty'), cur = qty.value || '1';
    qty.innerHTML = Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${esc(t('card.qtyv', i + 1))}</option>`).join('');
    qty.value = cur;
    syncKind();
    updateThemeButton();
  }
  function setLang(next) {
    if (!I18N[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    applyI18n(); render();
    if (window.MioCloud) window.MioCloud.refreshLang();
  }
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
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0b0b0c' : '#ffffff');
  }
  function toggleTheme() {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    updateThemeButton();
  }

  /* ---------------- init ---------------- */
  // 場次、座位區域的選項與場次篩選鈕依活動設定產生
  const optHtml = (list, label) => list.map(v => `<option value="${esc(v)}">${esc(label(v))}</option>`).join('');
  ['#f-session', '#f-wsession'].forEach(id => {
    const sel = $(id);
    if (!MULTI) { sel.insertAdjacentHTML('beforeend', optHtml(SESSIONS, sessLabel)); return; }
    // 複選：隱藏下拉選單，改放一組勾選框（至少勾一個，由 submit 檢查）
    const lab = sel.closest('label');
    lab.hidden = true; sel.required = false; sel.disabled = true;
    const box = document.createElement('fieldset');
    box.className = 'field tk-checks'; box.id = sel.id + '-box';
    box.innerHTML = `<legend class="field-label" data-i18n="f.sessionMulti"></legend><div class="tk-checks-list">`
      + SESSIONS.map(v => `<label class="tk-check"><input type="checkbox" value="${esc(v)}"><span>${esc(sessLabel(v))}</span></label>`).join('')
      + '</div>';
    lab.parentNode.insertBefore(box, lab);
  });
  if (ZONES.length) ['#f-seat', '#f-wseat'].forEach(id => {
    const sel = $(id), any = sel.querySelector('option[value="any"]');
    const html = optHtml(ZONES, z => z);
    if (any) any.insertAdjacentHTML('beforebegin', html); else sel.insertAdjacentHTML('beforeend', html);
  });
  $('#tk-day').insertAdjacentHTML('beforeend', SESSIONS.map(v => `<button type="button" data-v="${esc(v)}">${esc(sessLabel(v))}</button>`).join(''));
  applyI18n();
  document.querySelectorAll('.lang-switch button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $('#btn-theme').addEventListener('click', toggleTheme);
  $('#tk-form').addEventListener('submit', submit);
  $('#f-kind').addEventListener('change', syncKind);
  $('#tk-cancel').addEventListener('click', () => dlg().close());
  $('#tk-open').addEventListener('click', openPost);
  dlg().addEventListener('close', resetForm);
  $('#tk-list').addEventListener('click', onListClick);
  $('#rp-send').addEventListener('click', sendReport);
  $('#interest-form').addEventListener('submit', sendInterest);
  $('#it-cancel').addEventListener('click', () => $('#interest-dlg').close());
  $('#rp-cancel').addEventListener('click', () => $('#report-dlg').close());
  $('#tk-day').addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    state.day = b.dataset.v;
    document.querySelectorAll('#tk-day button').forEach(x => x.classList.toggle('on', x.dataset.v === state.day));
    render();
  });
  const hdBtn = $('#tk-hidedone');
  function syncHd() { hdBtn.classList.toggle('on', state.hideDone); hdBtn.setAttribute('aria-pressed', state.hideDone); }
  syncHd();
  hdBtn.addEventListener('click', () => {
    state.hideDone = !state.hideDone;
    try { localStorage.setItem('mio-ticket-hidedone', state.hideDone ? '1' : '0'); } catch (e) { /* ignore */ }
    syncHd();
    render();
  });
  $('#tk-filter').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) setFilter(b.dataset.v); });

  if (window.MioCloud) {
    window.MioCloud.init({ books: {} });
    client = window.MioCloud.client();
    state.user = window.MioCloud.currentUser();
    syncAuthUI();
    window.MioCloud.onUser(u => {
      const changed = (u && u.id) !== (state.user && state.user.id);
      state.user = u;
      syncAuthUI();
      if (changed || !state.loaded) load(); else render();
    });
    // 初次載入（onUser 在 INITIAL_SESSION 時也會觸發，這裡確保 client 不可用時也有畫面）
    if (client) load(); else { state.failed = true; render(); }
  } else {
    state.failed = true; syncAuthUI(); render();
  }
})();
