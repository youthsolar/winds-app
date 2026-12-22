/* 網站 Facebook 登入（2026-12-22，老師拍板：新 Meta 應用「找風問幸福」、主站當唯一帳號中心、拿不到信箱的人補填＋收驗證碼）
 * 後端見 ai-divination cloudflare-worker/src/facebook-login.ts。Facebook 帳號在我們這邊走 Google 那條路（身分 google:fb_<編號>），
 * 登入成功拿到的是我們自己發的一小時通行證（放 winds_google_token），30 天登入在後端那一下就開好了。
 *   WindsFacebook.config()          → Promise<{ enabled, app_id }>（問後端；老師還沒在 Cloudflare 設好就 enabled=false，網站不顯示 Facebook 鈕）
 *   WindsFacebook.mount()           → 頁面上 [data-fb-login] 的鈕：開了才顯示，href 帶上同一個 return
 *   WindsFacebook.start(ret)        → 存 state、跳 Facebook 授權頁
 *   WindsFacebook.finish(params)    → /auth/facebook-callback 用：比對 state、請後端換證
 *        resolve { kind: 'done', dest } 或 { kind: 'email', ticket, hint, ret }（第一次用 Facebook 登入，要收碼驗一個 Gmail）
 *        reject  { kind: 'cancel'|'state'|'exchange'|'storage'|'off', ret }
 *   WindsFacebook.complete(ticket, email, ev, ret) → 驗完 Gmail 之後換登入，resolve 要去的頁
 * 交易存 localStorage（Facebook 有時回到新分頁），每筆用 state 當鍵、10 分鐘過期、對上了才刪（同 line-login.js）。
 * 要先載 line-login.js（回去頁白名單、登入收尾共用 WindsLine）。 */
(function () {
  var API = 'https://api.winds.tw';
  var REDIRECT_URI = 'https://winds.tw/auth/facebook-callback';
  var TXN = 'winds_fb_txn', CFG = 'winds_fb_cfg';

  function rand(n) {
    var a = new Uint8Array(n); crypto.getRandomValues(a);
    var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function setRequired(k, v) { localStorage.setItem(k, v); if (localStorage.getItem(k) !== v) throw new Error('storage_unavailable'); }
  function safeReturn(r) { return window.WindsLine && WindsLine.safeReturn ? WindsLine.safeReturn(r) : '/account'; }
  function pruneTxns() {
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(TXN + ':') === 0) keys.push(k); }
      keys.forEach(function (k) {
        var t = null; try { t = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
        if (!t || !(Date.now() - t.t <= 10 * 60 * 1000)) localStorage.removeItem(k);
      });
    } catch (e) {}
  }

  /* 後端設定（應用程式編號是公開的）。這個分頁記 10 分鐘，不用每頁都問 */
  var cfgP = null;
  function config() {
    if (cfgP) return cfgP;
    try {
      var c = JSON.parse(sessionStorage.getItem(CFG) || 'null');
      if (c && Date.now() - c.t < 10 * 60 * 1000) return (cfgP = Promise.resolve(c.v));
    } catch (e) {}
    cfgP = fetch(API + '/auth/facebook/config', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var v = d && d.enabled && /^[0-9]{5,30}$/.test(String(d.app_id || '')) ? { enabled: true, app_id: String(d.app_id), graph: /^v[0-9]{1,2}\.[0-9]$/.test(d.graph || '') ? d.graph : 'v26.0' } : { enabled: false };
        try { sessionStorage.setItem(CFG, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
        return v;
      }, function () { cfgP = null; return { enabled: false }; });
    return cfgP;
  }

  /* ?fbpreview=1：只給排版截圖用（Facebook 登入還沒開之前也看得到鈕的位置）；鈕按了不會去 Facebook */
  var PREVIEW = /(?:^|[?&])fbpreview=1(?:&|$)/.test(location.search);
  function mount() {
    var els = document.querySelectorAll('[data-fb-login]');
    if (!els.length) return;
    if (PREVIEW) {
      els.forEach(function (a) { a.hidden = false; a.setAttribute('href', '#'); a.onclick = function (e) { e.preventDefault(); }; });
      try { window.dispatchEvent(new CustomEvent('winds:fb-ready')); } catch (e) {}
      return;
    }
    config().then(function (c) {
      if (!c.enabled) return;
      els.forEach(function (a) {
        var ret = a.getAttribute('data-return') || '/account';
        a.setAttribute('href', '/auth/facebook-start?return=' + encodeURIComponent(safeReturn(ret)));
        a.hidden = false;
      });
      try { window.dispatchEvent(new CustomEvent('winds:fb-ready')); } catch (e) {}
    });
  }

  function start(ret) {
    return config().then(function (c) {
      if (!c.enabled) throw { kind: 'off', ret: safeReturn(ret) };
      pruneTxns();
      var state = rand(24);
      var src = null; try { src = JSON.parse(sessionStorage.getItem('winds_this_touch') || 'null'); } catch (e) {}
      try { setRequired(TXN + ':' + state, JSON.stringify({ state: state, ret: safeReturn(ret), src: src && typeof src === 'object' ? src : null, t: Date.now() })); }
      catch (e) { throw { kind: 'storage', ret: safeReturn(ret) }; }
      var q = new URLSearchParams({ client_id: c.app_id, redirect_uri: REDIRECT_URI, state: state, response_type: 'code', scope: 'public_profile,email' });
      location.href = 'https://www.facebook.com/' + c.graph + '/dialog/oauth?' + q.toString();
    });
  }

  /* 登入成功：跟 LINE／Google 同一個收尾（換人時清前一位、WP 旗標），30 天登入已經在後端開好 → adopt，不再另外開 */
  function done(d, ret) {
    var dest;
    try { dest = WindsLine.afterLogin('google', d.token, ret, undefined, { adopt: d }); }
    catch (e) { del('winds_google_token'); throw { kind: 'storage', ret: ret }; }
    return WindsLine.settle().then(function () { return dest; });
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', credentials: 'include', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, d: d }; }); });
  }

  function finish(params) {
    var state = params.get('state') || '';
    if (!/^[A-Za-z0-9_-]{32}$/.test(state)) return Promise.reject({ kind: 'state', ret: '/account' });
    var key = TXN + ':' + state;
    var txn = null; try { txn = JSON.parse(get(key) || 'null'); } catch (e) {}
    var age = txn ? Date.now() - txn.t : NaN;
    if (!txn || txn.state !== state || !(age >= 0 && age <= 10 * 60 * 1000)) return Promise.reject({ kind: 'state', ret: '/account' });
    var ret = safeReturn(txn.ret);
    del(key);
    try { if (txn.src && !sessionStorage.getItem('winds_this_touch')) sessionStorage.setItem('winds_this_touch', JSON.stringify(txn.src)); } catch (e) {}
    if (params.get('error')) return Promise.reject({ kind: params.get('error') === 'access_denied' ? 'cancel' : 'exchange', ret: ret });
    if (!params.get('code')) return Promise.reject({ kind: 'state', ret: ret });
    return post('/auth/facebook/exchange', { code: params.get('code') }).then(function (x) {
      var d = x.d;
      if (x.status === 503) throw { kind: 'off', ret: ret };
      if (!d || !d.ok) throw { kind: 'exchange', ret: ret };
      if (d.need_email) return { kind: 'email', ticket: d.ticket, hint: d.email_hint || '', ret: ret };
      if (!d.token) throw { kind: 'exchange', ret: ret };
      return done(d, ret).then(function (dest) { return { kind: 'done', dest: dest }; });
    }, function () { throw { kind: 'exchange', ret: ret }; });
  }

  function complete(ticket, email, ev, ret) {
    ret = safeReturn(ret);
    return post('/auth/facebook/complete', { ticket: ticket, email: email, ev: ev }).then(function (x) {
      var d = x.d;
      if (x.status === 400 && d && d.error === 'ticket_expired') throw { kind: 'expired', ret: ret };
      if (x.status === 401 && d && d.error === 'email_unverified') throw { kind: 'unverified', ret: ret };
      if (!d || !d.ok || !d.token) throw { kind: 'exchange', ret: ret };
      return done(d, ret);
    }, function () { throw { kind: 'exchange', ret: ret }; });
  }

  window.WindsFacebook = { preview: PREVIEW, config: config, mount: mount, start: start, finish: finish, complete: complete };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
