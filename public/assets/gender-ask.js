/* 登入補填性別（2026-12-21 老師：會員登入時，資料缺性別就請他補填一次，補好同步到 CRM）
 * 3/19–4/23 建檔的會員當時表單還沒問性別。登入後問一次：選「女／男」存回會員資料（api.winds.tw /my-gender），
 * CRM 每小時從會員資料同步，下一輪就帶過去。不用名字猜，一定是本人選。
 * 兩個用法：
 *   1. 主站每一頁（BaseLayout 載入）：登入中、而且後端說缺性別 → 底部彈出小卡（桌機置中），樣式同會員中心「取消連結」那張卡。
 *   2. 子站登入中繼頁 /sso/sub：ZFGenderAsk.inline(卡片) 在同一張卡裡問，選完或「先不要」就接著回子站。
 * 「先不要」：這次登入不再問，下次登入（換新的登入憑證）再問一次。補好或本來就有：這個帳號在這台不再問。
 * 2026-12-31 老師：生日、時辰、性別填過就不能再改。以前沒選時辰也會記成午時，所以時辰還沒確認的人，登入後用同一張卡請他選一次，
 *   選完就鎖住（後端 /my-birth 的 hour_state：confirm＝要確認、open＝不確定可補一次、locked＝不能改）。會員中心的「補時辰」也用這張卡（askHour）。
 * 選項樣式同起卦表單的性別題（女生、男生兩顆長按鈕，ZFBirth.sex；老師 2026-12-31 六站統一），存回去的值照舊是「女／男」。 */
(function () {
  if (window.ZFGenderAsk) return;
  var API = 'https://api.winds.tw/my-gender', KEY = 'winds_gender_ask';

  function decode(t) {
    try { return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; }
  }
  /* 目前有效的登入：Google 先、再 LINE（跟 /sso/sub、/my-contact 同順序）；過期的不用 */
  function login() {
    var list = [['winds_google_token', 'X-Google-Id-Token'], ['winds_line_token', 'X-Line-Id-Token']];
    for (var i = 0; i < list.length; i++) {
      var t = ''; try { t = localStorage.getItem(list[i][0]) || ''; } catch (e) {}
      var p = t ? decode(t) : null;
      if (p && p.sub && p.exp && p.exp * 1000 > Date.now() + 30000) {
        var h = { 'Content-Type': 'application/json' }; h[list[i][1]] = t;
        return { headers: h, sub: String(p.sub), once: String(p.sub) + ':' + String(p.iat || '') };
      }
    }
    return null;
  }
  function mem() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function remember(fn) { var m = mem(); fn(m); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
  function markOk(lg) { remember(function (m) { m.ok = (m.ok || []).filter(function (s) { return s !== lg.sub; }).concat(lg.sub).slice(-8); }); }
  function markSkip(lg) { remember(function (m) { m.skip = lg.once; }); }

  /* 要不要問：回 Promise<登入資料或 null>。3.5 秒沒回就當不用問（不能卡住子站登入） */
  function check() {
    var lg = login();
    if (!lg) return Promise.resolve(null);
    var m = mem();
    if ((m.ok || []).indexOf(lg.sub) >= 0 || m.skip === lg.once) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false; function end(v) { if (!done) { done = true; resolve(v); } }
      setTimeout(function () { end(null); }, 3500);
      fetch(API, { headers: lg.headers, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.need === false) markOk(lg);
        end(d && d.need ? lg : null);
      }, function () { end(null); });
    });
  }
  function save(lg, g) {
    return fetch(API, { method: 'POST', headers: lg.headers, body: JSON.stringify({ gender: g }) })
      .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
      .then(function (d) { if (d && d.ok) { markOk(lg); return true; } return false; });
  }

  /* 時辰要不要請他確認：回 Promise<{lg, birth} 或 null>。確認過、鎖住的，這個帳號在這台不再問 */
  var BIRTH = 'https://api.winds.tw/my-birth';
  function checkHour() {
    var lg = login();
    if (!lg) return Promise.resolve(null);
    var m = mem();
    if ((m.hok || []).indexOf(lg.sub) >= 0 || m.skip === lg.once || m.hnone === lg.once) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false; function end(v) { if (!done) { done = true; resolve(v); } }
      setTimeout(function () { end(null); }, 3500);
      fetch(BIRTH, { headers: lg.headers, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.found && d.hour_state !== 'confirm') hourOk(lg);
        if (d && d.found === false) remember(function (x) { x.hnone = lg.once; });   /* 還沒填過生日：這次登入不再查 */
        end(d && d.found && d.hour_state === 'confirm' && d.birth.gender ? { lg: lg, birth: d.birth, state: 'confirm' } : null);
      }, function () { end(null); });
    });
  }
  function hourOk(lg) { remember(function (m) { m.hok = (m.hok || []).filter(function (s) { return s !== lg.sub; }).concat(lg.sub).slice(-8); }); }

  function injectCss() {
    if (document.getElementById('zg-css')) return;
    var st = document.createElement('style'); st.id = 'zg-css';
    st.textContent =
      '.zg-bg{position:fixed;inset:0;z-index:210;background:var(--scrim);display:flex;align-items:center;justify-content:center;padding:32px}' +
      '.zg-sheet:focus{outline:none}' +
      '.zg-sheet{width:100%;max-width:420px;box-sizing:border-box;background:var(--surface-card);border-radius:var(--radius-lg);box-shadow:var(--shadow-lg);padding:32px 32px 28px;max-height:calc(100vh - 64px);overflow:auto;text-align:center;color:var(--text-primary)}' +
      '.zg-handle{display:none;width:40px;height:4px;border-radius:999px;background:var(--border-strong);margin:0 auto 18px}' +
      '.zg-h{margin:0;font-family:var(--font-serif);font-size:21px;font-weight:500;line-height:1.4;color:var(--text-primary);letter-spacing:.02em}' +
      '.zg-p{margin:10px auto 0;max-width:22em;font-family:var(--font-serif);font-weight:300;font-size:15px;line-height:1.85;color:var(--text-secondary);word-break:normal;overflow-wrap:anywhere;text-wrap:pretty}' +
      '.zg-seals{margin-top:22px}' +
      '.zg-l{display:block;margin:22px 0 8px;text-align:left;font-family:var(--font-serif);font-size:16px;font-weight:500;color:var(--text-primary)}' +
      '.zg-err{margin:14px 0 0;font-family:var(--font-sans);font-size:13.5px;color:var(--critical)}' +
      '.zg-err[hidden]{display:none}' +
      '.zg-actions{margin-top:24px;display:flex;flex-direction:row-reverse;gap:10px;justify-content:center}' +
      '.zg-actions .zf-btn{flex:1 1 0;min-width:0}' +
      '.zg-inline{text-align:center}' +
      '.zg-inline .zg-h{font-size:24px}' +
      '@media (max-width:760px){' +
        '.zg-bg{align-items:flex-end;padding:0}' +
        '.zg-sheet{max-width:none;border-radius:var(--radius-xl) var(--radius-xl) 0 0;box-shadow:var(--shadow-sheet-up);padding:12px 20px 28px;padding-bottom:calc(28px + env(safe-area-inset-bottom,0px));max-height:90vh}' +
        '.zg-handle{display:block}' +
        '.zg-actions{flex-direction:column}' +
        '.zg-actions .zf-btn{width:100%;flex:none}' +
        '.zg-inline .zg-h{font-size:22px}' +
      '}';
    document.head.appendChild(st);
  }

  /* 卡片內容（彈出卡、/sso/sub 共用）。onEnd(結果)：'saved' | 'skip' */
  function build(box, lg, tail, onEnd) {
    box.innerHTML =
      '<h2 class="zg-h" id="zgH">補一個資料：性別</h2>' +
      '<p class="zg-p">排命盤和解卦都會用到性別。你之前留資料時還沒有這一題，補一次就好，之後不會再問。' + tail + '</p>' +
      '<div class="zg-seals">' +
        window.ZFBirth.sex('zgSex') +
      '</div>' +
      '<p class="zg-err" id="zgErr" role="alert" hidden></p>' +
      '<div class="zg-actions"><button type="button" class="zf-btn primary lg" id="zgSave" disabled>儲存</button><button type="button" class="zf-btn secondary lg" id="zgSkip">先不要</button></div>';
    var pick = '', busy = false;
    var seals = box.querySelectorAll('.zg-seals input'), btn = box.querySelector('#zgSave'), err = box.querySelector('#zgErr');
    Array.prototype.forEach.call(seals, function (b) {
      b.onchange = function () {
        pick = b.value;
        btn.disabled = busy;
        err.hidden = true;
      };
    });
    btn.onclick = function () {
      if (!pick || busy) return;
      busy = true; btn.disabled = true; btn.textContent = '儲存中…';
      save(lg, pick).then(function (ok) {
        busy = false; btn.textContent = '儲存';
        if (ok) { if (window.ZFMember) ZFMember.reload(); onEnd('saved'); return; }
        btn.disabled = false;
        err.textContent = '沒有存成功，等一下再按一次。'; err.hidden = false;
      });
    };
    box.querySelector('#zgSkip').onclick = function () { if (busy) return; markSkip(lg); onEnd('skip'); };
  }

  /* 選一次出生時辰（h＝{lg, birth, state}）。不預選：一定要本人選 */
  function buildHour(box, h, tail, onEnd) {
    var d = h.birth.date.split('-'), day = '○○年 ' + (+d[1]) + ' 月 ' + (+d[2]) + ' 日';
    box.innerHTML =
      '<h2 class="zg-h" id="zgH">' + (h.state === 'open' ? '補填出生時辰' : '確認一次出生時辰') + '</h2>' +
      '<p class="zg-p">你登記的生日是' + day + (h.state === 'open' ? '，時辰記的是不確定。' : '，時辰記的是午時。以前沒選時辰的人也會記成午時，所以請你選一次。') + '<b>存好以後就不能自己更改。</b>' + tail + '</p>' +
      '<div data-bf><label class="zg-l" for="zgHour">出生時辰</label><div class="zf-select-wrap"><select class="zf-select" id="zgHour"><option value="">請選擇</option>' + (h.state === 'open' ? '' : '<option value="x">不確定</option>') +
        window.ZFBirth.SHI.map(function (s, i) { return '<option value="' + i * 2 + '">' + s + '</option>'; }).join('') + '</select><i class="ph-thin ph-caret-down caret" aria-hidden="true"></i></div></div>' +
      '<p class="zg-err" id="zgErr" role="alert" hidden></p>' +
      '<div class="zg-actions"><button type="button" class="zf-btn primary lg" id="zgSave" disabled>儲存</button><button type="button" class="zf-btn secondary lg" id="zgSkip">先不要</button></div>';
    var sel = box.querySelector('#zgHour'), btn = box.querySelector('#zgSave'), err = box.querySelector('#zgErr'), busy = false;
    sel.onchange = function () { btn.disabled = busy || !sel.value; err.hidden = true; };
    function fail(t) { busy = false; btn.textContent = '儲存'; btn.disabled = false; err.textContent = t; err.hidden = false; }
    function send(ok) {
      busy = true; btn.disabled = true; btn.textContent = '儲存中…';
      fetch(BIRTH, { method: 'POST', headers: h.lg.headers, body: JSON.stringify({ hour: sel.value === 'x' ? null : +sel.value, confirm_spirit_reset: ok || undefined }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (r.ok || r.error === 'locked') { hourOk(h.lg); if (window.ZFMember) ZFMember.reload(); if (r.ok) onEnd('saved'); else { fail(r.message); btn.disabled = true; } return; }
          if (r.error === 'spirit_reset_confirm') { busy = false; btn.textContent = '儲存'; btn.disabled = false; window.ZFBirth.ask({ title: '時辰換了，再確認一次', html: '<p>' + r.message + '</p>', yes: '確定，存起來', no: '回去改' }, function () { send(true); }); return; }
          fail(r.message || '沒有存成功，等一下再按一次。');
        }).catch(function () { fail('沒有存成功，等一下再按一次。'); });
    }
    btn.onclick = function () { if (!busy && sel.value) send(false); };
    box.querySelector('#zgSkip').onclick = function () { if (busy) return; if (h.state !== 'open') markSkip(h.lg); onEnd('skip'); };
  }

  /* 主站：底部彈出卡 */
  function sheet(lg, draw, onEnd) {
    injectCss();
    var bg = document.createElement('div'); bg.className = 'zg-bg';
    bg.innerHTML = '<div class="zg-sheet" role="dialog" aria-modal="true" aria-labelledby="zgH" tabindex="-1"><div class="zg-handle"></div><div class="zg-box"></div></div>';
    var prevFocus = document.activeElement;
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === 'Escape' && !document.querySelector('.bf-ask')) { markSkip(lg); close(); } }
    draw(bg.querySelector('.zg-box'), function (r) { close(); if (onEnd) onEnd(r); });
    document.body.appendChild(bg);
    document.addEventListener('keydown', onKey);
    try { bg.querySelector('.zg-sheet').focus({ preventScroll: true }); } catch (e) {}   /* 焦點放卡片本身，不預先框住「女生」，免得看起來像已經選了 */
  }

  /* /sso/sub：在既有卡片裡問；回 Promise，問完（或不用問）才 resolve，呼叫端再接著回子站 */
  function inline(mount, siteName) {
    var tail = '存好就回到' + (siteName || '剛才的頁面') + '。';
    function card(draw) {
      injectCss();
      return new Promise(function (resolve) {
        var box = document.createElement('div'); box.className = 'zg-inline';
        mount.innerHTML = ''; mount.appendChild(box);
        draw(box, resolve);
      });
    }
    return check().then(function (lg) {
      return lg ? card(function (box, end) { build(box, lg, tail, end); }) : 'none';
    }).then(function (r) {
      return r === 'skip' ? r : checkHour().then(function (h) { return h ? card(function (box, end) { buildHour(box, h, tail, end); }) : r; });
    });
  }
  /* 會員中心按「補時辰」「確認時辰」：birth＝/my-birth 回的那份 */
  function askHour(birth, state, onEnd) {
    var lg = login(); if (!lg) return;
    sheet(lg, function (box, end) { buildHour(box, { lg: lg, birth: birth, state: state }, '', end); }, onEnd);
  }
  /* 主站登入後：先問性別，再問時辰（時辰要有性別才存得進去） */
  function auto() {
    check().then(function (lg) {
      if (document.querySelector('.zg-bg')) return;
      if (lg) { sheet(lg, function (box, end) { build(box, lg, '', end); }, function (r) { if (r === 'saved') hour(); }); return; }
      hour();
    });
    function hour() { checkHour().then(function (h) { if (h && !document.querySelector('.zg-bg')) sheet(h.lg, function (box, end) { buildHour(box, h, '', end); }); }); }
  }

  window.ZFGenderAsk = { check: check, inline: inline, askHour: askHour };

  /* 主站自動跑：登入流程中的頁面（登入頁、LINE 回呼、SSO 中繼）不跳，避免打斷 */
  if (document.currentScript && document.currentScript.hasAttribute('data-auto')) {
    var path = location.pathname;
    if (/^\/(login|auth\/|sso\/|portrait)/.test(path)) return;   /* 靈魂畫像那頁自己在頁面裡問（portrait.astro） */
    var run = function () { setTimeout(auto, 800); };
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  }
})();
