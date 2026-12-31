/* 主站 30 天登入（2026-12-22，老師拍板「主站當唯一帳號中心、登入維持 30 天、一次登出全部登出」）
 * LINE／Google 給的登入憑證一小時就過期，原本一過期網站就像被登出。真的登入一次之後，api.winds.tw 會開一個 30 天的登入
 * （記號是只屬於 api.winds.tw 的 HttpOnly cookie，網頁 JS 讀不到）。這支負責：
 *   1. 憑證剩不到 10 分鐘就在背景換一張新的一小時通行證，放回原本的位置（winds_google_token／winds_line_token），
 *      其他頁面、其他後端端點一行都不用改（後端認得這種通行證，見 ai-divination cloudflare-worker/src/web-token.ts）。
 *   2. 打開頁面時憑證已經過期、但這台瀏覽器有 30 天登入 → 先換證、再重新載入一次（各頁的腳本一開頁就讀登入狀態）。
 *      /auth/、/sso/ 底下不重載，那幾頁自己呼叫 WindsSession.ensure()。30 秒內不重載第二次，換不到就照原樣顯示。
 *   3. 剛登入（10 分鐘內）卻沒開成 30 天登入的（例如登入那一下網路斷了）→ 背景補開一次。後端只收 10 分鐘內剛登入的憑證，
 *      所以這次上線前就登入著的人，要等下一次用 LINE／Google 登入才開始 30 天。
 *   4. WindsSession.start(kind, idToken)：登入成功時呼叫（line-login.js afterLogin）；WindsSession.end()：登出時呼叫（nav-auth.js）。
 *      Facebook 登入的 30 天登入後端已經開好，用 WindsSession.adopt(回應) 記下就好（fb-login.js）。
 * winds_sess（localStorage）只是「這台瀏覽器有 30 天登入、是誰的」的記號，不是秘密；登出、換人時跟其他 winds_ 一起清掉。
 * 換到的通行證要跟 winds_sess 記的、也跟這台瀏覽器最後登入的人（winds_last_who）是同一個人才收；換證期間登出或換人就不收（共用電腦防呆）。
 * 登出頁（/logout）一開就要登出，不換證。裝置時鐘跟伺服器差多少記在 winds_sess_skew，判斷快不快過期用伺服器時間。
 * 2026-12-31 登入一站全部通用：後端開登入、換證時會另外發一個 .winds.tw 共用的記號 winds_in（不是秘密、不能拿來登入），五個子站看到它就自動認得人。
 *   登出、換人時這裡（end／line-login.js afterLogin）馬上刪掉，斷線也刪得掉，子站就不會認成前一位；上線前就登入著的人，開頁時補換一次證把記號補上。
 * 要在其他腳本之前載入（不加 defer）。 */
(function () {
  if (window.WindsSession) return;
  var API = 'https://api.winds.tw', HINT = 'winds_sess', WHO = 'winds_last_who', G = 'winds_google_token', L = 'winds_line_token';
  var RL = 'winds_sess_rl', UP = 'winds_sess_up', MK = 'winds_sess_mk';   // sessionStorage：剛為換證重載過的時間／這個分頁已經試過補開
  var NO_RELOAD = /^\/(auth|sso)\//, NO_REFRESH = /^\/logout\/?$/;   // 登出頁一開就要登出：不換證（不然換回來的通行證會蓋過登出，審查 M2）
  var SKEW = 'winds_sess_skew';   // 這台裝置時鐘跟伺服器差多少毫秒（裝置時間不準時不會一直誤判快過期，審查 S7）
  var signedOut = false;
  var SOON = 10 * 60 * 1000;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function claims(t) {
    try { return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; }
  }
  function skew() { var v = Number(get(SKEW) || 0); return isFinite(v) && Math.abs(v) < 7 * 86400000 ? v : 0; }
  function serverNow() { return Date.now() + skew(); }
  function noteSkew(d) { if (d && typeof d.now === 'number' && d.now > 0) set(SKEW, String(Math.round(d.now * 1000 - Date.now()))); }
  function left(k) { var t = get(k), p = t ? claims(t) : null; return p && p.sub && p.exp ? p.exp * 1000 - serverNow() : -1; }
  function best() { var g = left(G), l = left(L); return g >= l ? { kind: 'google', key: G, ms: g } : { kind: 'line', key: L, ms: l }; }
  function emit(ok) { try { window.dispatchEvent(new CustomEvent('winds:session', { detail: { ok: !!ok } })); } catch (e) {} }

  function hasMark() { try { return /(?:^|;\s*)winds_in=[0-9a-f]/.test(document.cookie); } catch (e) { return true; } }
  function dropMark() { try { document.cookie = 'winds_in=; Domain=.winds.tw; Path=/; Max-Age=0; Secure; SameSite=Lax'; } catch (e) {} }

  /* 登出：這台瀏覽器的 30 天登入作廢。text/plain、不帶自訂標頭＝不用先問 CORS，keepalive 讓跳頁也送得出去 */
  function end() {
    dropMark();
    signedOut = true;   // 這個分頁之後換回來的通行證一律不收
    del(HINT);
    try {
      return fetch(API + '/auth/session/end', { method: 'POST', credentials: 'include', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'text/plain' }, body: '' })
        .then(function () { return true; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  /* 收通行證：要是這台瀏覽器最後登入的那個人，不是就不收、把那個 30 天登入作廢 */
  function save(d) {
    if (!d || !d.ok || typeof d.token !== 'string' || (d.prov !== 'google' && d.prov !== 'line') || typeof d.alias !== 'string') return false;
    var p = claims(d.token);
    if (!p || !p.sub || d.alias !== d.prov + ':' + p.sub) return false;
    /* 換證期間登出或換了人（winds_sess 被清掉、或記的不是這個人）就不收；不呼叫 end()，免得把新登入的人的 30 天登入作廢（審查 M2、S5） */
    var who = get(WHO), hint = get(HINT);
    if (signedOut || !hint || hint !== d.alias || (who && who !== d.alias)) return false;
    try {
      localStorage.setItem(d.prov === 'google' ? G : L, d.token);
      if (localStorage.getItem(d.prov === 'google' ? G : L) !== d.token) return false;
    } catch (e) { return false; }
    noteSkew(d);
    return true;
  }

  var timer = null;
  function schedule() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!get(HINT)) return;
    var ms = best().ms;
    timer = setTimeout(refresh, Math.max(ms - SOON, 60000));   // 最快一分鐘一次
  }

  var inflight = null;
  function refresh() {
    if (inflight) return inflight;
    if (!get(HINT)) return Promise.resolve(false);
    inflight = fetch(API + '/auth/session/refresh', { method: 'POST', credentials: 'include', cache: 'no-store', headers: { 'Content-Type': 'text/plain' }, body: '' })
      .then(function (r) {
        if (r.status === 401 || r.status === 403 || r.status === 503) { del(HINT); return false; }   // 沒有 30 天登入了（登出、過期、功能關掉）
        if (!r.ok) return false;
        return r.json().then(save, function () { return false; });
      }, function () { return false; })
      .then(function (ok) { inflight = null; schedule(); emit(ok); return ok; });
    return inflight;
  }

  /* 登入成功時呼叫：用剛拿到的真 LINE／Google 憑證開 30 天登入。憑證本身照舊留著用到過期，過期前再換通行證 */
  function start(kind, idToken) {
    if ((kind !== 'google' && kind !== 'line') || !idToken) return Promise.resolve(false);
    var h = { 'Content-Type': 'application/json' };
    h[kind === 'google' ? 'X-Google-Id-Token' : 'X-Line-Id-Token'] = idToken;
    var p = claims(idToken), alias = p && p.sub ? kind + ':' + p.sub : null;
    return fetch(API + '/auth/session/start', { method: 'POST', credentials: 'include', cache: 'no-store', headers: h, body: JSON.stringify({ prov: kind }) })
      .then(function (r) {
        if (!r.ok) return false;
        return r.json().then(function (d) {
          if (!d || !d.ok || d.alias !== alias || signedOut) return false;
          var who = get(WHO);
          if (who && who !== d.alias) return false;   // 這段時間又換了人：不記，下次那個人登入會把這個 30 天登入換掉
          set(HINT, d.alias);
          noteSkew(d);
          return true;
        }, function () { return false; });
      }, function () { return false; })
      .then(function (ok) { schedule(); return ok; });
  }

  /* 2026-12-22 Facebook 登入：後端在登入那一下就開好 30 天登入、直接給通行證（facebook-login.ts）→ 不用再 start，記下記號就好。
     呼叫端（line-login.js afterLogin）已經把通行證存好、winds_last_who 也記成這個人 */
  function adopt(d) {
    if (signedOut || !d || !d.ok || d.prov !== 'google' || typeof d.alias !== 'string' || typeof d.token !== 'string') return Promise.resolve(false);
    var p = claims(d.token);
    if (!p || !p.sub || d.alias !== 'google:' + p.sub || get(G) !== d.token) return Promise.resolve(false);
    var who = get(WHO);
    if (who && who !== d.alias) return Promise.resolve(false);
    set(HINT, d.alias);
    noteSkew(d);
    schedule();
    return Promise.resolve(true);
  }

  /* 頁面要用登入前呼叫：憑證還夠用就直接過；過期了但有 30 天登入就先換證 */
  function ensure() {
    if (best().ms > 120000) return Promise.resolve(true);
    if (!get(HINT)) return Promise.resolve(false);
    return refresh();
  }

  window.WindsSession = { start: start, adopt: adopt, refresh: refresh, ensure: ensure, end: end };

  /* ── 打開頁面時 ── */
  var b = best();
  if (NO_REFRESH.test(location.pathname)) {
    /* 登出頁：什麼都不做 */
  } else if (b.ms > 120000) {
    /* 剛登入（10 分鐘內）卻還沒有 30 天登入的（例如登入那一下網路斷了）：背景補開一次（每個分頁只試一次）。
       後端只收 10 分鐘內剛登入的憑證，舊的不送（審查 S1） */
    if (!get(HINT) && !sget(UP)) {
      var who = get(WHO), p = claims(get(b.key) || '');
      if (p && p.sub && p.iat && serverNow() - p.iat * 1000 < 9 * 60 * 1000 && (!who || who === b.kind + ':' + p.sub)) { sset(UP, '1'); start(b.kind, get(b.key)); }
    } else {
      schedule();
      if (get(HINT) && !hasMark() && !sget(MK)) { sset(MK, '1'); refresh(); }   // 記號還沒有：背景換一次證補上（每個分頁只試一次）
    }
  } else if (get(HINT)) {
    var last = Number(sget(RL) || 0), canReload = b.ms <= 0 && !NO_RELOAD.test(location.pathname) && !(Date.now() - last >= 0 && Date.now() - last < 30000);
    var de = document.documentElement, shown = false;
    var show = function () { if (shown) return; shown = true; de.classList.remove('zf-sess-wait'); };
    if (canReload) {
      /* 換證那一下（通常不到半秒）先不顯示頁面，不然會先閃一下「未登入」再重載 */
      try { var st = document.createElement('style'); st.textContent = 'html.zf-sess-wait body{visibility:hidden!important}'; (document.head || de).appendChild(st); } catch (e) {}
      de.classList.add('zf-sess-wait');
      setTimeout(show, 3000);
    }
    refresh().then(function (ok) {
      if (ok && canReload) { sset(RL, String(Date.now())); location.reload(); return; }
      show();
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && get(HINT) && best().ms < SOON) refresh();
  });
})();
