/* 票務管理頁：列出被檢舉的投稿，管理員可恢復、隱藏、刪除。
 * 所有動作走 supabase/003_ticket_admin.sql 的函式，函式內會檢查管理員身分。
 */
(function () {
  'use strict';

  const REASON = { scam: '疑似詐騙', overprice: '不是原價（加價轉售）', spam: '洗版／廣告', inappropriate: '不當內容', other: '其他' };
  const KIND = { exchange: '換票', give: '讓票', want: '徵票' };
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  let client = null, posts = [], summary = [], interestRows = [], busy = false;

  function setState(text) {
    $('#ad-state').hidden = !text;
    $('#ad-state').textContent = text || '';
    $('#ad-body').hidden = !!text;
  }

  function cardHtml(p) {
    const PLAT = { zaiko: 'ZAIKO', lawson: 'Lawson' };
    const tk = (s, z, pl) => `${String(s || '').split(',').map(v => v.replace(/_/g, ' ')).join('／')} ${z ? (z === 'any' ? '不限區' : z + ' 區') : ''} ${pl === 'any' ? '平台不限' : (PLAT[pl] || '')}`.replace(/ +/g, ' ').trim();
    const info = [
      p.kind === 'exchange' ? ['我有的票', tk(p.session, p.seat, p.platform)] : null,
      p.kind === 'exchange' ? ['想換的票', tk(p.want_session, p.want_seat, p.want_platform)] : null,
      p.kind === 'give' ? ['讓出的票', tk(p.session, p.seat, p.platform)] : null,
      p.kind === 'want' ? ['徵求的票', tk(p.want_session, p.want_seat, p.want_platform)] : null,
      ['張數', p.qty + ' 張'], ['聯絡方式', p.contact]]
      .filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    const reports = (p.reports || []).map(r =>
      `<li><b>${esc(REASON[r.reason] || r.reason)}</b>${r.detail ? `：${esc(r.detail)}` : ''} <small class="muted">${esc(fmt(r.at))}</small></li>`).join('');
    return `<article class="tk-card ${esc(p.kind)}${p.hidden ? ' hidden-post' : ''}" data-id="${esc(p.id)}">
      <header class="tk-head">
        <span class="tag">${p.event === 'expo2027' ? 'EXPO/FES 2027' : '百花繚乱'}</span>
        <span class="tag tk-kind ${esc(p.kind)}">${esc(KIND[p.kind] || p.kind)}</span>
        <span class="tag ${p.hidden ? 'danger' : 'warn'}">${p.hidden ? '已隱藏' : '顯示中'}</span>
        <span class="tag danger">${p.report_count} 筆檢舉</span>
        <time class="tk-date">${esc(fmt(p.created_at))}</time>
      </header>
      <p class="tk-nick">${esc(p.nickname)}</p>
      <dl class="tk-info">${info}</dl>
      ${p.note ? `<p class="tk-note">${esc(p.note)}</p>` : ''}
      <ul class="ad-reports">${reports}</ul>
      ${(p.interests || []).length ? `<details class="tk-ints"><summary>🙋 ${p.interests.length} 個意願登記</summary><ul>${p.interests.map(i => `<li><b>${esc(i.nickname)}</b>　${esc(i.contact)}${i.message ? `<br><span class="muted">${esc(i.message)}</span>` : ''} <small class="muted">${esc(fmt(i.at))}</small></li>`).join('')}</ul></details>` : ''}
      <div class="tk-tools">
        <button type="button" class="btn ghost small" data-act="dismiss">檢舉不成立（恢復）</button>
        <button type="button" class="btn ghost small" data-act="hide">${p.hidden ? '取消隱藏' : '先隱藏'}</button>
        <button type="button" class="btn small btn-danger" data-act="delete">刪除貼文</button>
      </div>
    </article>`;
  }

  /* ---------- 票況彙整（不含任何暱稱、聯絡方式、備註） ---------- */
  const EVENTS = [['ayafubumi', '百花繚乱あやふぶみ 演唱會'], ['expo2027', 'Hololive EXPO/FES 2027']];
  const KIND_ORDER = [['give', '正在轉讓（讓票）'], ['want', '正在徵求（徵票）'], ['exchange', '正在換票']];
  const PLAT = { zaiko: 'ZAIKO', lawson: 'Lawson', any: '平台不限' };
  const specLabel = (se, z, pl) => [
    String(se || '').split(',').filter(Boolean).map(v => v.replace(/_/g, ' ')).join('／'),
    z ? (z === 'any' ? '不限區' : z + ' 區') : '', PLAT[pl] || ''].filter(Boolean).join(' ');

  // 回傳 { 活動id: { give|want|exchange: { rows: [{label, posts, qty}], posts, qty } } }
  function buildSummary() {
    const out = {};
    summary.forEach(r => {
      const ev = (out[r.event] = out[r.event] || {});
      const k = (ev[r.kind] = ev[r.kind] || { map: new Map(), posts: 0, qty: 0 });
      const have = specLabel(r.session, r.seat, r.platform), want = specLabel(r.want_session, r.want_seat, r.want_platform);
      const label = r.kind === 'give' ? have : r.kind === 'want' ? want : `${have}　⇄　${want}`;
      const row = k.map.get(label) || { label, posts: 0, qty: 0 };
      row.posts += r.posts; row.qty += r.qty;
      k.map.set(label, row);
      k.posts += r.posts; k.qty += r.qty;
    });
    Object.values(out).forEach(ev => Object.values(ev).forEach(k => {
      k.rows = [...k.map.values()].sort((a, b) => b.qty - a.qty || a.label.localeCompare(b.label));
    }));
    return out;
  }

  function renderSummary() {
    const data = buildSummary();
    $('#sum-body').innerHTML = EVENTS.map(([id, name]) => {
      const ev = data[id] || {};
      const tiles = KIND_ORDER.map(([k, t]) => `<div class="sum-tile"><b>${(ev[k] || {}).qty || 0} 張</b><span>${esc(t)}・${(ev[k] || {}).posts || 0} 篇</span></div>`).join('');
      const tables = KIND_ORDER.filter(([k]) => ev[k]).map(([k, t]) => `<h4>${esc(t)}</h4>
        <table class="sum-table"><thead><tr><th>${k === 'exchange' ? '我有的票 ⇄ 想換的票' : '票種'}</th><th class="n">篇數</th><th class="n">張數</th></tr></thead><tbody>${
          ev[k].rows.map(r => `<tr><td>${esc(r.label)}</td><td class="n">${r.posts}</td><td class="n">${r.qty}</td></tr>`).join('')}</tbody></table>`).join('');
      return `<div class="sum-ev"><h3>${esc(name)}</h3><div class="sum-tiles">${tiles}</div>${tables || '<p class="muted">目前沒有進行中的投稿。</p>'}</div>`;
    }).join('');
  }

  /* ---------- 意願登記彙整：暱稱／活動／意願登記人數（只有人數） ---------- */
  const EV_NAME = Object.fromEntries(EVENTS);
  function renderInterests() {
    const openOnly = $('#int-open').checked;
    const rows = interestRows.filter(r => !openOnly || (r.status === 'open' && !r.hidden))
      .sort((a, b) => b.interests - a.interests || String(b.created_at).localeCompare(String(a.created_at)));
    if (!rows.length) { $('#int-body').innerHTML = '<p class="muted">沒有符合的投稿。</p>'; return; }
    const total = rows.reduce((s, r) => s + r.interests, 0);
    $('#int-body').innerHTML = `<p class="muted sum-note">共 ${rows.length} 篇投稿，合計 ${total} 個意願登記。</p>
      <table class="sum-table"><thead><tr><th>暱稱</th><th>活動</th><th>類型</th><th class="n">意願登記人數</th></tr></thead><tbody>${
        rows.map(r => `<tr><td>${esc(r.nickname)}${r.status === 'done' ? ' <span class="tag">已完成</span>' : ''}${r.hidden ? ' <span class="tag danger">已隱藏</span>' : ''}</td><td>${esc(EV_NAME[r.event] || r.event)}</td><td>${esc(KIND[r.kind] || r.kind)}</td><td class="n">${r.interests}</td></tr>`).join('')
      }</tbody></table>`;
  }

  function summaryText() {
    const data = buildSummary(), d = new Date();
    const lines = [`【票況彙整】${fmt(d.toISOString())}`];
    EVENTS.forEach(([id, name]) => {
      const ev = data[id] || {};
      lines.push('', `■ ${name}`);
      if (!KIND_ORDER.some(([k]) => ev[k])) { lines.push('目前沒有進行中的投稿'); return; }
      KIND_ORDER.forEach(([k, t]) => {
        if (!ev[k]) return;
        lines.push(`${t}：共 ${ev[k].qty} 張（${ev[k].posts} 篇）`);
        ev[k].rows.forEach(r => lines.push(`  ・${r.label}　${r.qty} 張（${r.posts} 篇）`));
      });
    });
    return lines.join('\n');
  }

  async function copySummary() {
    const text = summaryText(), b = $('#sum-copy');
    try { await navigator.clipboard.writeText(text); b.textContent = '已複製 ✓'; }
    catch (e) { window.prompt('請手動複製：', text); }
    setTimeout(() => { b.textContent = '複製文字'; }, 1500);
  }

  function render() {
    $('#ad-count').textContent = `${posts.length} 篇被檢舉的投稿`;
    $('#ad-list').innerHTML = posts.length ? posts.map(cardHtml).join('') : '<p class="state">目前沒有被檢舉的投稿 🎉</p>';
  }

  async function load() {
    setState('讀取中…');
    const user = window.MioCloud.currentUser();
    if (!user) { setState('請先用右上角的「Google 登入」登入管理員帳號。'); return; }
    const adm = await client.rpc('ticket_is_admin');
    if (adm.error) { console.warn('[admin]', adm.error); setState('讀取失敗，請確認已執行 supabase/003_ticket_admin.sql。'); return; }
    if (!adm.data) { setState('這個帳號不是管理員。'); return; }
    const { data, error } = await client.rpc('ticket_admin_reports');
    if (error) { console.warn('[admin]', error); setState('讀取失敗，請稍後再試。'); return; }
    posts = data || [];
    setState('');
    const sm = await client.rpc('ticket_admin_summary');
    if (sm.error) { console.warn('[admin]', sm.error); summary = []; $('#sum-body').innerHTML = '<p class="state">票況彙整讀取失敗，請確認已執行 supabase/008_admin_summary.sql。</p>'; }
    else { summary = sm.data || []; renderSummary(); }
    const ints = await client.rpc('ticket_admin_interest_summary');
    if (ints.error) { console.warn('[admin]', ints.error); interestRows = []; $('#int-body').innerHTML = '<p class="state">意願登記彙整讀取失敗，請確認已執行 supabase/009_admin_interests.sql。</p>'; }
    else { interestRows = ints.data || []; renderInterests(); }
    render();
  }

  async function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || busy) return;
    const id = b.closest('.tk-card').dataset.id;
    const p = posts.find(x => x.id === id);
    if (!p) return;
    let call;
    if (b.dataset.act === 'dismiss') {
      if (!window.confirm('檢舉不成立？會清除這篇的所有檢舉並恢復顯示。')) return;
      call = client.rpc('ticket_admin_dismiss', { p_id: id });
    } else if (b.dataset.act === 'hide') {
      call = client.rpc('ticket_admin_set_hidden', { p_id: id, p_hidden: !p.hidden });
    } else if (b.dataset.act === 'delete') {
      if (!window.confirm(`確定要永久刪除「${p.nickname}」的這篇投稿嗎？`)) return;
      call = client.rpc('ticket_admin_delete', { p_id: id });
    } else return;
    busy = true;
    const { error } = await call;
    busy = false;
    if (error) { console.warn('[admin]', error); window.alert('操作失敗：' + (error.message || '')); return; }
    await load();
  }

  /* 主題 */
  function isDark() {
    const a = document.documentElement.getAttribute('data-theme');
    if (a) return a === 'dark';
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function updateTheme() {
    const b = $('#btn-theme'), dark = isDark();
    b.textContent = dark ? '☀️' : '🌙';
    b.setAttribute('aria-label', dark ? '切換為淺色模式' : '切換為深色模式');
  }
  $('#btn-theme').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('mio-ledger-theme', next); } catch (e) { /* ignore */ }
    updateTheme();
  });
  updateTheme();

  $('#ad-list').addEventListener('click', onClick);
  $('#ad-reload').addEventListener('click', load);
  $('#sum-copy').addEventListener('click', copySummary);
  $('#int-open').addEventListener('change', renderInterests);

  if (window.MioCloud) {
    window.MioCloud.init({ books: {} });
    client = window.MioCloud.client();
    if (!client) { setState('雲端功能無法使用。'); return; }
    // 登入狀態確定後（含重新整理後還原登入）才載入
    window.MioCloud.onUser(() => load());
    setTimeout(() => { if (!$('#ad-state').hidden && $('#ad-state').textContent === '讀取中…') load(); }, 1500);
  } else {
    setState('雲端功能無法使用。');
  }
})();
