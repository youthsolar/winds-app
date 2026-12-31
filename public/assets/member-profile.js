/* 登入會員的資料帶進表單（2026-12-31 老師：預約、買東西、買課程都要先帶登入的資料）
 * 資料來源只有一個：api.winds.tw /my-contact?view=member（ai-divination cloudflare-worker/src/member-profile.ts）。
 * 送單成立時由後端存回會員資料（同一支檔的 saveMember），這裡只負責顯示和填：會員沒有的補上；手機、信箱換了用新的；
 * 填過的生日、時辰、性別只顯示、不能改。勾「幫別人預約」就不帶入本人的姓名、生辰，也不存回。
 * 沒登入時照舊用 contact-memory.js（這支手機上次填的）。
 *
 * ZFMember.load()                   Promise：會員資料；沒登入、讀不到＝null。同一次登入只讀一次
 *      { last_name, first_name, phone, email, birth_date, birth_shi（0–11＝已經鎖住；null＝沒有，或還沒確認、可以再選一次）, gender }
 * ZFMember.reload()                 剛補過生辰、性別（gender-ask.js），下次 load 重讀
 * ZFMember.loggedIn()               這台瀏覽器有沒有登入
 * ZFMember.headers()                登入憑證標頭（送單用；沒登入＝{}）
 * ZFMember.fill(g, opts)            帶入姓名、手機、信箱。g、opts 同 ZFContact.autofill（name:{last,first}、phone、email；notice、noticeSpan）
 * ZFMember.remember(o)              送出時叫，取代 ZFContact.save：會員資料已經有的那幾項不記，免得這次改的蓋過會員資料
 * ZFMember.birth(el, v, opts)       在 el 放「生辰」那一段。回 { raw(), read() }：raw＝目前填的（存起來、傳回 v 就接著填）；
 *                                   read()＝{ birth_date, birth_shi, gender, text }，填一半就標紅並回 null。opts.loginHref＝函式，沒登入時按「登入」先叫它拿網址
 *                                   .other(true)＝改填別人的生辰（空白、不帶會員資料）
 * ZFMember.other(el, { on, name:{last,first}, birth })  在 el 放「這次是幫別人預約」，勾了就清掉帶入的姓名、生辰改填對方的。回 { on() }；送單帶 for_other，後端就不存回
 * ZFMember.keep(o)／resume()        先選時段、後登入：keep 存 30 分鐘、回一組編號，放在回來的網址 ?resume=；resume 讀一次就刪
 * ZFMember.source(fn)               子站用：自己的讀取方式，fn 回 Promise<{ login, member }>（子站登入在自己的網域，不能直接問主站）
 */
(function () {
  if (window.ZFMember) return;
  var API = 'https://api.winds.tw', KEEP = 'zf_bk_resume:', TTL = 30 * 60 * 1000;   // 不用 winds_ 開頭：換人登入時 line-login.js 會清掉所有 winds_，選好的時段要留著
  var SHI = '子丑寅卯辰巳午未申酉戌亥', ASK = 'https://lin.ee/tQHsgWB';
  var src = null, cache = null, sub = null;

  function claims(k) {
    try { var t = localStorage.getItem(k) || '', p = t ? JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) : null; return p && p.sub && p.exp * 1000 > Date.now() ? t : ''; } catch (e) { return ''; }
  }
  function headers() {
    var g = claims('winds_google_token'); if (g) return { 'X-Google-Id-Token': g };
    var l = claims('winds_line_token'); return l ? { 'X-Line-Id-Token': l } : {};
  }
  function loggedIn() { return src ? !!(sub && sub.login) : !!Object.keys(headers()).length; }
  function source(fn) { src = fn; cache = null; sub = null; }

  function get() {
    if (src) return src().then(function (d) { sub = d || {}; return sub.member || null; });
    var ready = window.WindsSession && WindsSession.ensure ? WindsSession.ensure() : Promise.resolve();   // 憑證一小時就過期，30 天登入還在就先換一張
    return ready.then(function () {
      var h = headers(); if (!Object.keys(h).length) return null;
      return fetch(API + '/my-contact?view=member', { headers: h, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.ok ? d : null; });   // 後端還沒更新時回的是舊格式（沒有 ok）→ 當成讀不到，走 contact-memory
    });
  }
  function load() {
    var who = src ? 'sub' : JSON.stringify(headers());
    if (cache && cache.who === who) return cache.p;
    var c = cache = { who: who };
    c.p = Promise.race([get(), new Promise(function (ok) { setTimeout(function () { ok(undefined); }, 6000); })])
      .catch(function () { return undefined; }).then(function (d) { if (d === undefined && cache === c) cache = null; return d || null; });   // 逾時、斷線不記，下次再讀
    return c.p;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function css() {
    if (document.getElementById('zfm-css')) return;
    var st = document.createElement('style'); st.id = 'zfm-css';
    st.textContent =
      '.zfm-tip{padding:10px 14px;border-radius:var(--radius-md);background:var(--surface-sunken);font-family:var(--font-sans);font-size:13px;line-height:1.6;color:var(--text-secondary)}' +
      '.zfm-tip[hidden]{display:none}.zfm-ck{display:flex;align-items:center;gap:10px;min-height:44px;font-family:var(--font-sans);font-size:15px;color:var(--ink-900);cursor:pointer}.zfm-ck input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--accent)}.zfm-ck+.zfm-tip{margin-top:4px}' +
      '.zfm{display:flex;flex-direction:column;gap:14px;min-width:0}' +
      '.zfm-h{font-family:var(--font-sans);font-size:13.5px;font-weight:500;color:var(--ink-700)}' +
      '.zfm-box{box-sizing:border-box;padding:4px 16px 12px;border:1px solid var(--border-soft);border-radius:var(--radius-md);background:var(--surface-sunken)}' +
      '.zfm-r{display:flex;gap:14px;padding:10px 0;border-bottom:1px solid var(--border-soft)}' +
      '.zfm-r b{flex:none;width:44px;font-family:var(--font-sans);font-size:13px;font-weight:400;line-height:1.8;color:var(--text-muted)}' +
      '.zfm-r span{font-family:var(--font-serif);font-size:15.5px;line-height:1.5;color:var(--ink-900)}' +
      '.zfm-n{margin:10px 0 0;font-family:var(--font-sans);font-size:13px;line-height:1.7;color:var(--text-secondary)}' +
      '.zfm-n a,.zfm-tip a{color:var(--accent-press);border-bottom:1px solid var(--rose-200);text-decoration:none}' +
      '.zfm .zf-select{height:auto;margin:0;min-width:0}.zfm-ymd .zf-select{padding:12px 26px 12px 12px}.zfm-ymd .caret{right:9px}' +
      '.zfm-sex{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.zfm-sex button{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:center;border:1px solid var(--border-strong);border-radius:var(--radius-pill);background:var(--surface-card);color:var(--text-secondary);font-family:var(--font-serif);font-size:16px}' +
      '.zfm-sex button[aria-checked=true]{background:var(--accent);color:var(--text-on-accent);border-color:transparent}' +
      '.zfm-sex button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}';
    document.head.appendChild(st);
  }

  function fill(g, opts) {
    opts = opts || {};
    var touched = [], els = [g.name && g.name.last, g.name && g.name.first, g.phone, g.email].filter(Boolean);
    function mark(e) { if (e.isTrusted) touched.push(e.target); }
    els.forEach(function (el) { el.addEventListener('input', mark); });
    return load().then(function (m) {
      if (els[0] && !els[0].isConnected) return;
      var rest = {}, any = false;
      function put(key, list, vals) {
        var free = list.every(function (el) { return !el.value && touched.indexOf(el) < 0; });
        if (m && vals.every(Boolean)) { if (free) { any = true; list.forEach(function (el, i) { el.value = vals[i]; el.setAttribute('data-zf-auto', el.value); }); } }
        else if (free) rest[key] = g[key];
      }
      if (g.name) put('name', [g.name.last, g.name.first], [m && m.last_name, m && m.first_name]);
      if (g.phone) put('phone', [g.phone], [m && m.phone]);
      if (g.email) put('email', [g.email], [m && m.email]);
      if (any && opts.notice && opts.notice.parentNode) {
        css();
        var tip = document.createElement('div'); tip.className = 'zfm-tip'; tip.setAttribute('data-zfm-filled', ''); if (opts.noticeSpan) tip.style.gridColumn = '1 / -1';
        tip.textContent = '已帶入你的會員資料。手機或信箱換了就直接改，下次會帶新的。';
        opts.notice.parentNode.insertBefore(tip, opts.notice);
      }
      if (window.ZFContact && Object.keys(rest).length) ZFContact.autofill(rest, any ? {} : opts);
    });
  }

  function remember(o) {
    if (!window.ZFContact) return;
    load().then(function (m) {
      var c = {}; for (var k in o) c[k] = o[k];
      if (m && m.last_name && m.first_name) { delete c.last; delete c.first; delete c.name; }
      if (m && m.phone) delete c.phone;
      if (m && m.email) delete c.email;
      if (m && m.birth_date) { delete c.birth; delete c.shi; }
      ZFContact.save(c);
    });
  }

  function hourText(i) { function h(n) { return ('0' + (n + 24) % 24).slice(-2); } return i < 0 ? '不確定' : SHI.charAt(i) + '時 ' + h(i * 2 - 1) + '–' + h(i * 2 + 1); }
  function sexText(g) { return g === '女' ? '女生' : '男生'; }
  function dateText(d) { var p = d.split('-'); return +p[0] + ' 年 ' + +p[1] + ' 月 ' + +p[2] + ' 日'; }

  function birth(el, v, opts) {
    v = v || {}; opts = opts || {}; css();
    var mem = null, m = null, ready = false, other = !!opts.other, cur = { y: v.y || '', mo: v.mo || '', d: v.d || '', h: v.h || '', g: v.g || '' }, dirty = !!(v.y || v.mo || v.d || v.h);
    function sel(k, first, items) {
      return '<div class="zf-select-wrap"><select class="zf-select" data-zm="' + k + '" aria-label="' + { y: '出生年', mo: '出生月', d: '出生日', h: '出生時辰' }[k] + '"><option value="">' + first + '</option>' +
        items.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === cur[k] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><span class="caret"><i class="ph-bold ph-caret-down"></i></span></div>';
    }
    function run(a, b, unit) { var r = []; for (var i = a; a < b ? i <= b : i >= b; i += a < b ? 1 : -1) r.push([i, i + ' ' + unit]); return r; }
    function field(label, inner, k) { return '<div class="zf-field" data-zf="' + k + '" role="group" aria-label="' + label + '"><span class="zf-field-label">' + label + '</span>' + inner + '<span class="zf-field-hint" role="alert" hidden></span></div>'; }
    function render() {
      var has = { d: !!(m && m.birth_date), h: !!(m && m.birth_date && m.birth_shi != null), g: !!(m && m.gender) }, rows = '', ask = '';
      if (has.d) rows += '<div class="zfm-r"><b>生日</b><span>' + dateText(m.birth_date) + '（國曆）</span></div>';
      else ask += field('生日（國曆，選填）', '<div class="zf-select-row zfm-ymd">' + sel('y', '年', run(new Date(Date.now() + 288e5).getUTCFullYear(), 1930, '年')) + sel('mo', '月', run(1, 12, '月')) + sel('d', '日', run(1, 31, '日')) + '</div>', 'd');
      if (has.h) rows += '<div class="zfm-r"><b>時辰</b><span>' + hourText(m.birth_shi) + '</span></div>';
      else ask += field('出生時辰（選填）', sel('h', '請選擇', [['x', '不確定']].concat(SHI.split('').map(function (_, i) { return [i, hourText(i)]; }))), 'h');
      if (has.g) rows += '<div class="zfm-r"><b>性別</b><span>' + sexText(m.gender) + '</span></div>';
      else ask += field('性別（選填）', '<div class="zfm-sex" role="radiogroup" aria-label="性別">' + ['女', '男'].map(function (g) { return '<button type="button" role="radio" data-zg="' + g + '" aria-checked="' + (cur.g === g) + '">' + sexText(g) + '</button>'; }).join('') + '</div>', 'g');
      var names = [has.d && '生日', has.h && '時辰', has.g && '性別'].filter(Boolean).join('、');
      el.innerHTML = '<div class="zfm">' +
        (ready && !loggedIn() && opts.loginHref ? '<div class="zfm-tip">有會員的話，<a href="/login" data-zlogin>先登入</a>就會帶入你的資料，選好的時間會留著。</div>' : '') +
        (ask && ready && loggedIn() && !other ? '<div class="zfm-tip">' + [!has.d && '生日', !has.h && '時辰', !has.g && '性別'].filter(Boolean).join('、') + '填了會存進你的會員資料，之後不能自己更改，送出前再看一次。</div>' : '') +
        (rows ? '<div><div class="zfm-h" style="margin-bottom:8px">你的生辰</div><div class="zfm-box">' + rows + '<p class="zfm-n">' + names + '填過以後不能更改。填錯了，請到<a href="' + ASK + '" target="_blank" rel="noopener">官方 LINE</a> 告訴我們。</p></div></div>' : '') + ask + '</div>';
      [].forEach.call(el.querySelectorAll('[data-zm]'), function (s) { s.onchange = function () { cur[s.getAttribute('data-zm')] = s.value; dirty = true; clear(s); }; });
      [].forEach.call(el.querySelectorAll('[data-zg]'), function (b) { b.onclick = function () { var g = b.getAttribute('data-zg'); cur.g = cur.g === g ? '' : g; [].forEach.call(el.querySelectorAll('[data-zg]'), function (x) { x.setAttribute('aria-checked', String(x.getAttribute('data-zg') === cur.g)); }); }; });
      var a = el.querySelector('[data-zlogin]'); if (a) a.onclick = function (e) { e.preventDefault(); location.href = opts.loginHref(); };
    }
    function clear(s) { var f = s.closest('.zf-field'); f.classList.remove('invalid'); f.querySelector('.zf-field-hint').hidden = true; }
    function bad(k, msg) { var s = el.querySelector('[data-zm="' + k + '"]'), f = s.closest('.zf-field'), h = f.querySelector('.zf-field-hint'); f.classList.add('invalid'); h.textContent = msg; h.hidden = false; s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'center', behavior: 'smooth' }); return null; }
    render();
    load().then(function (d) {
      if (!el.isConnected) return;
      mem = d; ready = true; m = other ? null : mem; render();   // 讀資料這段時間客人先選的，cur 都記著，重畫不會不見
      if (!other && !(m && m.birth_date) && !dirty && window.ZFContact) ZFContact.get(function (c) {   // 會員沒有生日：用這支手機在別張表單填過的
        var b = String(c.birth || '').split('-'); if (other || dirty || b.length !== 3 || !el.isConnected) return;
        cur.y = String(+b[0]); cur.mo = String(+b[1]); cur.d = String(+b[2]); cur.h = c.shi >= 0 ? String(c.shi) : 'x'; render();
      });
    });
    return {
      other: function (on) { other = !!on; m = other ? null : mem; cur = { y: '', mo: '', d: '', h: '', g: '' }; dirty = false; render(); },
      raw: function () { return { y: cur.y, mo: cur.mo, d: cur.d, h: cur.h, g: cur.g }; },
      read: function () {
        var date = m && m.birth_date, shi = date ? m.birth_shi : null, sex = (m && m.gender) || cur.g || null;
        if (!date && (cur.y || cur.mo || cur.d)) {
          if (!cur.y || !cur.mo || !cur.d) return bad(!cur.y ? 'y' : !cur.mo ? 'mo' : 'd', '年、月、日都要選');
          if (new Date(+cur.y, cur.mo - 1, +cur.d).getMonth() + 1 !== +cur.mo) return bad('d', '沒有這一天，再看一下');
          date = cur.y + '-' + ('0' + cur.mo).slice(-2) + '-' + ('0' + cur.d).slice(-2);
          if (date > new Date(Date.now() + 288e5).toISOString().slice(0, 10)) return bad('d', '這一天還沒到，再看一下');
        }
        if (!date && cur.h !== '' && cur.h !== 'x') return bad('y', '填了時辰，生日也要選');
        if (date && shi == null && cur.h !== '') shi = cur.h === 'x' ? -1 : +cur.h;
        return { birth_date: date || null, birth_shi: date && shi != null ? shi : null, gender: sex, text: [date && dateText(date), date && shi != null && (shi < 0 ? '時辰不確定' : SHI.charAt(shi) + '時'), sex && sexText(sex)].filter(Boolean).join('　') };
      },
    };
  }

  function other(el, o) {
    var on = !!o.on, els = [o.name.last, o.name.first]; css();
    el.innerHTML = '<label class="zfm-ck"><input type="checkbox"' + (on ? ' checked' : '') + '><span>這次是幫別人預約</span></label><div class="zfm-tip"' + (on ? '' : ' hidden') + '>姓名和生日填對方的，手機和信箱填你收得到通知的。這次填的不會存進你的會員資料。</div>';
    var c = el.querySelector('input'), t = el.querySelector('.zfm-tip');
    c.onchange = function () { t.hidden = !c.checked;
      var f = el.parentNode.querySelector('[data-zfm-filled]'); if (f) f.hidden = c.checked;
      o.birth.other(c.checked);
      els.forEach(function (x) { x.value = ''; x.removeAttribute('data-zf-auto'); });   // 換人了，姓名重填；勾掉就再帶回本人的
      if (!c.checked) fill({ name: o.name }, {});
    };
    return { on: function () { return c.checked; } };
  }

  function keep(o) {
    var id = [].map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    try {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf(KEEP) === 0) localStorage.removeItem(k); });   // 只留最近一份
      localStorage.setItem(KEEP + id, JSON.stringify({ t: Date.now(), o: o }));
    } catch (e) {}
    return id;
  }
  function resume() {
    var u = new URL(location.href), id = u.searchParams.get('resume') || '', v = null;
    if (!/^[a-f0-9]{32}$/.test(id)) return null;
    u.searchParams.delete('resume'); try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
    try { v = JSON.parse(localStorage.getItem(KEEP + id) || 'null'); localStorage.removeItem(KEEP + id); } catch (e) {}
    return v && Date.now() - v.t < TTL ? v.o : null;
  }
  /* 表單裡客人自己打的（自動帶入的不算：登入後要換成會員資料） */
  function typed(id) { var e = document.getElementById(id); return e && e.value !== e.getAttribute('data-zf-auto') ? e.value.trim() : ''; }

  window.ZFMember = { reload: function () { cache = null; }, load: load, loggedIn: loggedIn, headers: headers, source: source, fill: fill, remember: remember, birth: birth, other: other, keep: keep, resume: resume, typed: typed };
})();
