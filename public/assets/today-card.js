/* 「今日」小卡 — 主站和五個子站共用同一支（2026-12-28 老師：手機小工具的內容，網站版也要有）
 * 用法：頁面放 <div data-today-card></div>，再載入這支。顏色只吃 DS token，各站主題色自動套上。
 *   主站：不用帶屬性，直接打 api.winds.tw/today（登入憑證同 /today 頁）。
 *   子站：由 decision-worker 的 todayCard() 產生標籤，data-src="/api/today"（子站自己的登入）。
 *   data-birth＝還沒留生辰的人要去哪一頁，沒給就去主站起卦。
 * 內容跟手機小工具同一份（2026-12-28 老師：財、情、健康、吃、穿和各子站都直接顯示，不用藏）。
 * 有哪幾列、順序和句子都由後端的 rows 決定，這裡只管畫；要加一列、改一句，改後端就好。
 *   rows＝[{ key, label, time, text, avoid:{ time, text }, extra, hex, note }]，只有 label、text 一定有。
 *   extra＝好愛的「今天有 3 位推薦」：只有人數。沒加入好愛、當天 0 位，後端就不給，這裡也不補別的話。
 *   健康用線上占卜的 15 句（2026-12-28 老師選）：text＝今天多顧哪裡，note＝那一句。
 *   後端還沒給 rows 時，用分開的 money、love、health…排成同樣的列，畫面只有一種畫法。
 * 這裡不推算；只有干支照日曆算，讀不到資料時也有東西看。 */
(function () {
  'use strict';
  if (window.__todayCard) return;
  window.__todayCard = true;

  var CSS = '.td-card{display:block;margin:0 0 20px;text-align:left;box-sizing:border-box;padding:16px 18px 4px;border:1px solid var(--border-soft);border-radius:var(--radius-lg);background:var(--surface-card);box-shadow:var(--shadow-sm);color:var(--text-primary);font-family:var(--font-sans);font-size:16px;line-height:1.5}' +
    '.td-card-h{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
    '.td-card-d{font-size:13px;color:var(--text-secondary);font-variant-numeric:tabular-nums}' +
    '.td-card-t{margin-top:2px;font-family:var(--font-serif);font-size:21px;font-weight:500;line-height:1.4}' +
    '.td-card-b{flex:none;width:44px;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-family:var(--font-serif);font-size:21px;font-weight:500;line-height:1}' +
    '.td-card-r{display:flex;align-items:baseline;gap:12px;padding:10px 0;border-top:1px solid var(--border-soft)}' +
    '.td-card a.td-card-r{color:inherit;text-decoration:none}' +
    '.td-card a.td-card-r svg{flex:none;align-self:center;margin-left:auto;color:var(--accent-press)}' +
    '.td-card a.td-card-r:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}' +
    '.td-card-h+.td-card-r{margin-top:14px}' +
    '.td-card-l{flex:none;width:2em;font-size:13px;color:var(--text-secondary)}' +
    '.td-card-v{min-width:0;overflow-wrap:anywhere}' +
    '.td-card-w{margin-right:8px;font-size:14px;color:var(--text-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.td-card-n{display:block;margin-top:2px;font-size:13px;line-height:1.6;color:var(--text-secondary)}' +
    '.td-card-x{display:block;margin-top:2px;font-size:14px;color:var(--accent-press)}' +
    '.td-card-s{display:inline-block;width:16px;height:16px;box-sizing:border-box;border-radius:999px;border:1px solid var(--border-strong);margin-right:8px;vertical-align:-2px}' +
    '.td-card-f{margin:0;padding:10px 0;border-top:1px solid var(--border-soft);font-size:12.5px;line-height:1.6;color:var(--text-secondary)}' +
    '.td-card-p{margin:10px 0 12px;font-size:14.5px;line-height:1.7;color:var(--text-secondary)}' +
    '.td-card a.td-card-m{display:flex;align-items:center;justify-content:space-between;min-height:44px;border-top:1px solid var(--border-soft);font-family:var(--font-sans);font-size:14px;color:var(--accent-press);text-decoration:none}' +
    '.td-card a.td-card-m:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}';
  var EL = { '木': 'wood', '火': 'fire', '土': 'earth', '金': 'metal', '水': 'water' };
  var MAIN = 'https://winds.tw';
  /* 點這一列去哪一站；人已經在那一站就不放連結 */
  var SITE = { eat: 'food.winds.tw', wear: 'beauty.winds.tw', wine: 'wine.winds.tw', home: 'home.winds.tw' };
  var RECS = 'https://love.winds.tw/recs';
  var ARROW = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* 台北的今天，午夜換日（跟後端一樣） */
  function dayNo() { return Math.floor((Date.now() + 8 * 3600000) / 86400000); }
  function dayText(n) { var d = new Date(n * 86400000); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' 週' + '日一二三四五六'[d.getUTCDay()]; }
  /* 1970-01-01 是辛巳日，六十甲子排第 18（從 0 算是 17） */
  function pillar(n) { var i = (n + 17) % 60; return '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]; }

  function shareNoon(v) {
    if (!/(^|\.)winds\.tw$/.test(location.hostname)) return;
    /* 沒答過就清掉，同一台裝置換人登入時不沿用上一位的答案 */
    try { document.cookie = 'winds_today_noon=' + (v ? (v === 'yes' ? 'yes' : 'no') + '; Max-Age=31536000' : '; Max-Age=0') + '; Domain=.winds.tw; Path=/; SameSite=Lax; Secure'; } catch (e) {}
  }

  /* 單身或有伴：/today 頁選的，只記在客人的裝置。子站讀不到主站的 localStorage，用 .winds.tw cookie；沒選過當單身，跟 /today 一樣 */
  function rel() {
    var v = mem('winds_today_rel') || (/(?:^|; )winds_today_rel=(\w+)/.exec(document.cookie) || [])[1];
    return v === 'paired' ? 'paired' : 'single';
  }

  /* 主站登入憑證：Google 先、再 LINE，跟 /today 頁同順序 */
  function mainAuth() {
    var t = mem('winds_google_token');
    if (t) {
      try {
        var p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (p.exp * 1000 > Date.now()) return { sub: p.sub, headers: { 'X-Google-Id-Token': t } };
      } catch (e) {}
    }
    var l = window.WindsLine && window.WindsLine.session();
    return l ? { sub: l.p.sub, headers: { 'X-Line-Id-Token': l.token } } : null;
  }

  function link(href, label) {
    return '<a class="td-card-m" href="' + esc(href) + '"><span>' + label + '</span>' + ARROW + '</a>';
  }
  /* 沒登入、沒生辰、讀不到：只有日期和干支，不拿別人的內容充數 */
  function plain(el, n, text, href, label) {
    el.innerHTML = '<div class="td-card-d">' + dayText(n) + '</div><div class="td-card-t">' + pillar(n) + '日</div>' +
      (text ? '<p class="td-card-p">' + text + '</p>' : '<div style="height:12px"></div>') + (href ? link(href, label) : '');
  }
  function rowsOf(d) {
    var rows = (Array.isArray(d.rows) ? d.rows : []).filter(function (r) { return r && r.label && r.text; });
    if (rows.length) return rows;
    var who = rel(), o = {};
    var say = function (x) { return x.text && typeof x.text === 'object' ? x.text[who] : x.text; };
    var span = function (x) { return x.from == null ? '' : x.from + '–' + x.to + '點'; };
    var slot = function (label, x) { return x && x.good && x.bad && { label: label, time: span(x.good), text: say(x.good), avoid: x.bad.from == null ? null : { time: span(x.bad), text: say(x.bad) } }; };
    o.money = slot('財', d.money);
    o.love = slot('情', d.love);
    o.health = d.health && { label: '健康', text: d.health.focus, note: d.health.text };
    o.eat = { label: '吃', text: d.eat.name };
    o.wear = { label: '穿', text: d.wear.name, hex: d.wear.hex };
    o.wine = d.wine && { label: '酒', text: d.wine.text, note: d.wine.warning };
    o.home = d.move && { label: '宅', text: d.move.text };
    return Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { o[k].key = k; return o[k]; });
  }
  function row(r) {
    var hex = /^#[0-9a-f]{3,8}$/i.test(r.hex || '') ? r.hex : '', a = r.avoid && r.avoid.text ? r.avoid : null;
    var host = Object.prototype.hasOwnProperty.call(SITE, r.key) && SITE[r.key] !== location.hostname ? SITE[r.key] : '';
    /* 有推薦人數才連去好愛的推薦名單；人在好愛也連，因為名單是另一頁 */
    var href = r.key === 'love' && r.extra ? RECS : host && 'https://' + host + '/';
    var body = '<span class="td-card-l">' + esc(r.label) + '</span><span class="td-card-v">' + (hex ? '<i class="td-card-s" style="background:' + hex + '"></i>' : '') +
      (r.time ? '<span class="td-card-w">' + esc(r.time) + '</span>' : '') + esc(r.text) +
      (a ? '<span class="td-card-n">' + (a.time ? esc(a.time) + ' ' : '') + esc(a.text) + '</span>' : '') +
      (r.extra ? '<span class="td-card-x">' + esc(r.extra) + '</span>' : '') +
      (r.note ? '<span class="td-card-n">' + esc(r.note) + '</span>' : '') + '</span>';
    return href ? '<a class="td-card-r" href="' + href + '">' + body + ARROW + '</a>' : '<div class="td-card-r">' + body + '</div>';
  }
  function full(el, d, todayHref) {
    var n = Math.floor(Date.parse(d.date + 'T00:00:00Z') / 86400000), k = EL[d.need];
    var rows = rowsOf(d);
    el.innerHTML = '<div class="td-card-h"><div><div class="td-card-d">' + dayText(n) + ' · ' + esc(d.day_pillar) + '日</div><div class="td-card-t">今天補' + esc(d.need) + '</div></div>' +
      '<span class="td-card-b" aria-hidden="true" style="background:var(--el-' + k + '-bg);color:var(--el-' + k + '-tx)">' + esc(d.need) + '</span></div>' +
      rows.map(row).join('') +
      (rows.some(function (r) { return r.key === 'health'; }) ? '<p class="td-card-f">內容供參考。健康是生活提醒，不能代替看醫生。</p>' : '') +
      link(todayHref, '看完整的今天');
  }

  function load(el) {
    var src = el.getAttribute('data-src'), here = location.pathname + location.search, n = dayNo();
    var today = src ? MAIN + '/today' : '/today';
    var login = src ? '/login?next=' + encodeURIComponent(here) : '/login?return=' + encodeURIComponent(here);
    var birth = el.getAttribute('data-birth') || (src ? MAIN + '/divination' : '/divination');
    var askLogin = function () { plain(el, n, '登入後，看你今天的財、情、健康和吃穿。', login, '登入看我的今天'); };
    el.setAttribute('data-day', n);
    if (!el.innerHTML.trim()) plain(el, n);
    var url = src, opt = { cache: 'no-store', credentials: 'same-origin' };
    if (!src) {
      var a = mainAuth();
      if (!a) { askLogin(); return; }
      /* 生辰記成 12:00 的人在 /today 答過「午時出生，還是不確定」，這裡要用同一個答案，兩邊才會一樣。
         子站讀不到主站的 localStorage，所以順手抄一份在 .winds.tw cookie，子站的 /api/today 會讀 */
      var noon = mem('winds_today_noon_' + a.sub);
      shareNoon(noon);
      url = 'https://api.winds.tw/today' + (noon === 'yes' ? '?noon=1' : '');
      opt = { cache: 'no-store', headers: a.headers };
    }
    fetch(url, opt).then(function (r) {
      if (r.status === 401) { askLogin(); return null; }
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d) return;
      if (d.need_birth) { plain(el, n, '留一次生日，就看得到你的今天。', birth, '去留生日'); return; }
      if (!EL[d.need] || !d.wear || !d.eat || !/^\d{4}-\d\d-\d\d$/.test(d.date || '')) throw new Error('bad data');
      full(el, d, today);
    }).catch(function () { plain(el, n, '', today, '看今天'); });
  }

  function start() {
    var cards = document.querySelectorAll('[data-today-card]');
    if (!cards.length) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    Array.prototype.forEach.call(cards, function (el) {
      el.classList.add('td-card');
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', '今日');
      load(el);
    });
    /* 頁面開著放到隔天，回來時換成新的一天 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      Array.prototype.forEach.call(cards, function (el) { if (Number(el.getAttribute('data-day')) !== dayNo()) load(el); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
