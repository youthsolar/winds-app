/* 「今日命書」小卡（2026-12-29 老師改名，原名「今日」）— 主站和五個子站共用同一支（2026-12-28 老師：手機小工具的內容，網站版也要有）
 * 用法：頁面放 <div data-today-card></div>，再載入這支。顏色只吃 DS token，各站主題色自動套上。
 *   主站：不用帶屬性，直接打 api.winds.tw/today（登入憑證同 /today 頁）。
 *   子站：由 decision-worker 的 todayCard() 產生標籤，data-src="/api/today"（子站自己的登入）。
 *   data-birth＝還沒留生辰的人要去哪一頁，沒給就去主站起卦。
 * 內容（2026-12-28 老師：都直接顯示，不用隱藏）：今天補哪一行、財運、感情、健康、穿、吃，遇到才有的搬家日、星期五六的好酒（附警語）。生辰和老師預約不放。
 * 卦符（2026-12-28 老師：偶爾出現，平均 10 天一次、日子不固定）：後端 calm.show 才放，點了到「今天」頁打開大圖；圖讀不到整行拿掉。
 * 吃、穿、搬家日下面各有一行帶路（2027-01-01 老師選「先做這六條連結」）：到好食今天這一行的菜、好美今天這一行的顏色、好宅「我家風水」。六站同一份，改字改這裡。
 * 一律用後端給的，這裡不推算，後端沒給的那一行就不出現；只有干支照日曆算，讀不到資料時也有東西看。 */
(function () {
  'use strict';
  if (window.__todayCard) return;
  window.__todayCard = true;

  /* 間隔走 DS 的 4／8／12／16／20，字級走 DS 字級表（2026-12-28 老師：高度、間隔也要對齊） */
  var CSS = '.td-card{display:block;margin:0 0 20px;text-align:left;box-sizing:border-box;padding:20px 20px 4px;border:1px solid var(--border-soft);border-radius:var(--radius-lg);background:var(--surface-card);box-shadow:var(--shadow-sm);color:var(--text-primary);font-family:var(--font-sans);font-size:16px;line-height:1.5}' +
    '.td-card-h{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
    '.td-card-d{font-size:13px;color:var(--text-secondary);font-variant-numeric:tabular-nums}' +
    '.td-card-d b{font-weight:500;color:var(--accent-press)}' +
    '.td-card-t{margin-top:4px;font-family:var(--font-serif);font-size:20px;font-weight:500;line-height:1.4}' +
    '.td-card-b{flex:none;width:44px;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-family:var(--font-serif);font-size:20px;font-weight:500;line-height:1}' +
    '.td-card-r{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--border-soft)}' +
    '.td-card-h+.td-card-r{margin-top:16px}' +
    '.td-card-l{flex:none;width:2.3em;white-space:nowrap;font-size:13px;color:var(--text-secondary)}' +
    '.td-card-v{min-width:0;overflow-wrap:anywhere}' +
    '.td-card-w{display:inline-block}' +
    '.td-card-s{display:inline-block;width:16px;height:16px;box-sizing:border-box;border-radius:999px;border:1px solid var(--border-strong);margin-right:8px;vertical-align:-2px}' +
    '.td-card-r.top{align-items:flex-start}' +
    '.td-card-r.top .td-card-l{line-height:24px}' +
    '.td-card-k{display:block;line-height:24px}' +
    '.td-card-k+.td-card-k{margin-top:8px}' +
    '.td-card-k b{font-weight:500;font-variant-numeric:tabular-nums}' +
    '.td-card-k b.good{color:var(--el-wood-tx)}' +
    '.td-card-k b.bad{color:var(--critical,var(--accent-press))}' +
    '.td-card-n{display:block;font-size:14px;line-height:1.6;color:var(--text-secondary)}' +
    '.td-card a.td-card-u{color:var(--accent-press);text-decoration:underline;text-underline-offset:4px}' +
    '.td-card a.td-card-g{display:table;font-size:14px;line-height:24px;color:var(--accent-press);text-decoration:underline;text-underline-offset:4px}' +
    '.td-card a.td-card-g:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}' +
    '.td-card a.td-card-c{color:var(--text-primary);text-decoration:none}' +
    '.td-card-c img{flex:none;display:block;width:45px;height:80px;object-fit:cover;border-radius:var(--radius-xs)}' +
    '.td-card-c .td-card-v{flex:1}' +
    '.td-card-c b{display:block;font-family:var(--font-serif);font-size:16px;font-weight:500;line-height:1.5}' +
    '.td-card-c svg{flex:none;color:var(--accent-press)}' +
    '.td-card a.td-card-c:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}' +
    '.td-card-f{margin:0;padding:12px 0;border-top:1px solid var(--border-soft);font-size:13px;line-height:1.6;color:var(--text-secondary)}' +
    '.td-card-p{margin:12px 0;font-size:14px;line-height:1.7;color:var(--text-secondary)}' +
    '.td-card a.td-card-m{display:flex;align-items:center;justify-content:space-between;min-height:44px;border-top:1px solid var(--border-soft);font-family:var(--font-sans);font-size:14px;color:var(--accent-press);text-decoration:none}' +
    '.td-card a.td-card-m:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}';
  var EL = { '木': 'wood', '火': 'fire', '土': 'earth', '金': 'metal', '水': 'water' };
  var MAIN = 'https://winds.tw';
  var NAME = '<b>今日命書</b> · ';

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

  /* 跟全站同一套圖示的 caret-right（2027-01-01）；這張卡在 APP 也用，所以直接畫，不靠字型 */
  var ARROW = '<svg width="16" height="16" viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d="M181.8 133.8 101.8 213.8Q100.5 214.8 99.1 215.4Q97.8 216 96 216Q92.8 216 90.4 213.6Q88 211.2 88 208Q88 206.2 88.6 204.9Q89.2 203.5 90.2 202.2L164.8 128L90.2 53.8Q89.2 52.5 88.6 51.1Q88 49.8 88 48Q88 44.8 90.4 42.4Q92.8 40 96 40Q97.8 40 99.1 40.6Q100.5 41.2 101.8 42.2L181.8 122.2Q182.8 123.5 183.4 124.9Q184 126.2 184 128Q184 129.8 183.4 131.1Q182.8 132.5 181.8 133.8Z"/></svg>';
  function link(href, label) {
    return '<a class="td-card-m" href="' + esc(href) + '"><span>' + label + '</span>' + ARROW + '</a>';
  }
  /* 沒登入、沒生辰、讀不到：只有日期和干支，不拿別人的內容充數 */
  function plain(el, n, text, href, label) {
    el.innerHTML = '<div class="td-card-d">' + NAME + dayText(n) + '</div><div class="td-card-t">' + pillar(n) + '日</div>' +
      (text ? '<p class="td-card-p">' + wrap(text) + '</p>' : '<div style="height:12px"></div>') + (href ? link(href, label) : '');
  }
  function row(label, body, top) { return '<div class="td-card-r' + (top ? ' top' : '') + '"><span class="td-card-l">' + label + '</span><span class="td-card-v">' + body + '</span></div>'; }
  /* 換行（2027-01-02 老師：最後一行不要只剩一個字）：放不下時，最後一個標點後面那一小句整段換下去。
     不用 text-wrap:pretty：舊 iPhone 不認得，新的會把「簽約」拆成兩行；字一個都不動 */
  function wrap(s) {
    var m = /^(.*[，。！？｜])([^，。！？｜]+[，。！？｜]?)$/.exec(s == null ? '' : String(s));
    return m ? esc(m[1]) + '<span class="td-card-w">' + esc(m[2]) + '</span>' : esc(s);
  }
  function note(s) { return '<span class="td-card-n">' + wrap(s) + '</span>'; }
  /* 財運、感情：適合和先緩一緩都列；當天沒有那種時段就只有一句說明 */
  function slots(label, x, tail) {
    if (!x || !x.good || !x.bad) return '';
    var r = rel();
    return row(label, [['good', '適合'], ['bad', '先緩一緩']].map(function (k) {
      var s = x[k[0]], t = s.text && typeof s.text === 'object' ? s.text[r] : s.text;
      return '<span class="td-card-k">' + (s.from == null ? '' : '<b class="' + k[0] + '">' + k[1] + ' ' + esc(s.from) + '–' + esc(s.to) + ' 點</b>') + note(t) + '</span>';
    }).join('') + (tail || ''), true);
  }
  function more(x) { return /^https:\/\/[a-z]+\.winds\.tw\//.test(x.url || '') ? '<a class="td-card-u" href="' + esc(x.url) + '">' + esc(x.text) + '</a>' : esc(x.text); }
  /* 帶路：go('food', '/cook?wx=土', '想自己煮，看屬土的菜')。?utm 放在 # 前面，好美色卡靠 # 停在那一行 */
  function go(site, path, text) {
    var h = path.split('#');
    return '<a class="td-card-g" href="https://' + site + '.winds.tw' + esc(h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + 'utm_source=today&utm_medium=cross_link' + (h[1] ? '#' + h[1] : '')) + '">' + esc(text) + '</a>';
  }
  /* 卦符：不寫卦名，也不寫今天不順 */
  function calm(c, todayHref) {
    if (!c || !c.show || !/^https:\/\/api\.winds\.tw\/t\/q\//.test(c.img || '')) return '';
    return '<a class="td-card-r td-card-c" href="' + esc(todayHref) + '?calm=1"><img src="' + esc(c.img + (document.documentElement.getAttribute('data-theme') === 'dark' ? (c.img.indexOf('?') < 0 ? '?' : '&') + 'theme=dark' : '')) + '" alt="卦符" width="45" height="80"><span class="td-card-v"><b>' + esc(c.title) + '</b>' + note(c.text) + '</span>' + ARROW + '</a>';
  }
  /* 附近走走（2027-01-02 老師：平常都能點）：後端只給主站（outing），五個子站沒有這個欄位就不出現；點了到 /today 直接打開 */
  function walk(o, todayHref, good) {
    if (!o || !!o.good !== good) return '';
    return row('走走', (good ? '這陣子比較順，去說聲謝謝' : '附近走走') + '<a class="td-card-g" href="' + esc(todayHref) + '?walk=1">看附近的百年古廟和教堂</a>', true);
  }
  /* 好愛的「今天有 3 位推薦」（2026-12-28 老師選：只有人數，沒有名字和照片）。沒加入好愛、0 位，後端就不給，這裡也不放邀請 */
  function recs(d) {
    var x = (Array.isArray(d.rows) ? d.rows : []).filter(function (r) { return r && r.key === 'love' && r.extra; })[0];
    return x ? go('love', '/recs', x.extra) : '';
  }
  function full(el, d, todayHref) {
    var n = Math.floor(Date.parse(d.date + 'T00:00:00Z') / 86400000), k = EL[d.need], wx = encodeURIComponent(d.need);
    var hex = /^#[0-9a-f]{3,8}$/i.test(d.wear.hex || '') ? d.wear.hex : '';
    el.innerHTML = '<div class="td-card-h"><div><div class="td-card-d">' + NAME + dayText(n) + ' · ' + esc(d.day_pillar) + '日</div><div class="td-card-t">今天補' + esc(d.need) + '</div></div>' +
      '<span class="td-card-b" aria-hidden="true" style="background:var(--el-' + k + '-bg);color:var(--el-' + k + '-tx)">' + esc(d.need) + '</span></div>' +
      calm(d.calm, todayHref) + walk(d.outing, todayHref, true) +
      slots('財運', d.money) + slots('感情', d.love, recs(d)) +
      (d.health ? row('健康', esc(d.health.focus) + note(d.health.text), true) : '') + walk(d.outing, todayHref, false) +
      row('穿', (hex ? '<i class="td-card-s" style="background:' + hex + '"></i>' : '') + esc(d.wear.name) + (d.wear.text ? note(d.wear.text) : '') + go('beauty', '/colors#wx-' + wx, '看更多屬' + d.need + '的顏色'), true) +
      row('吃', esc(d.eat.name) + go('food', '/cook?wx=' + wx, '想自己煮，看屬' + d.need + '的菜'), true) +
      (d.move ? row('好宅', esc(d.move.text) + go('home', '/my', '先看我家風水'), true) : '') +
      (d.wine ? row('好酒', more(d.wine) + note(d.wine.warning), true) : '') +
      (d.health ? '<p class="td-card-f">' + wrap('內容供參考。健康是生活提醒，不能代替看醫生。') + '</p>' : '') +
      link(todayHref, '看完整的今日命書');
    /* 圖讀不到（第一次出圖還沒好）就整行拿掉；下一行接在標題後面，間距由 CSS 自己補 */
    var pic = el.querySelector('.td-card-c img');
    if (pic) pic.onerror = function () { var a = pic.parentNode; if (a.parentNode) a.parentNode.removeChild(a); };
  }

  function load(el) {
    var src = el.getAttribute('data-src'), here = location.pathname + location.search, n = dayNo();
    var today = src ? MAIN + '/today' : '/today';
    var login = src ? '/login?next=' + encodeURIComponent(here) : '/login?return=' + encodeURIComponent(here);
    var birth = el.getAttribute('data-birth') || (src ? MAIN + '/divination' : '/divination');
    var askLogin = function () { plain(el, n, '登入後，看你今天的財運、感情、健康，還有吃什麼、穿什麼。', login, '登入看我的今日命書'); };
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
      if (d.need_birth) { plain(el, n, '留一次生日，就看得到你的今日命書。', birth, '去留生日'); return; }
      if (!EL[d.need] || !d.wear || !d.eat || !/^\d{4}-\d\d-\d\d$/.test(d.date || '')) throw new Error('bad data');
      full(el, d, today);
    }).catch(function () { plain(el, n, '', today, '看今日命書'); });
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
      el.setAttribute('aria-label', '今日命書');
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
