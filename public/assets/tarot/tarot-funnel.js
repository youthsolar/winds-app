/* 五行通靈塔羅試做頁（/love-tarot、/home-tarot，2026-10-12）
 * 掛在 FunnelDocument（mode=love／home ＋ tarot）的主腳本之後：同一個落地頁、同一套問題與「認識你」逐題問，
 * 只把水鏡起卦換成 DS TarotShuffle 抽五張牌。2026-10-12 接後端：牌由 api.winds.tw/tarot-draw 抽（重點牌、配符一起算好、抽牌簽名），
 * 送出走 /liff-submit（divination_method＝五行塔羅）、結果走 /liff-status 的 tarot 區塊，符卡由後端出圖（/t/w/ 閘道），付款沿用 createOrder。
 * 做法：覆寫主腳本裡的幾個全域函式（viewLanding／viewHex／submitFree／viewResult…），其餘原樣沿用。
 * 抽牌元件＝claude-artifacts/tarot-trial/template.html（DS 第二～四輪）逐段搬；靈符桌布卡＝hex-card.ts cardHtml 逐值。
 * ⚠️ 行內註解一律用 /* *\/，不要在一行中間放 //（10/12 試用頁被吃掉半行兩次）。
 */
(function () {
  'use strict';
  if (document.body.getAttribute('data-tarot') !== '1' || !window.TarotEngine) return;
  var E = window.TarotEngine;
  var POS = E.TIME_POSITIONS;
  var RATIO = 551 / 320;
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var PERIOD = '未來六個月';   /* 10/11 Jeffery：觀察期限一律六個月，不給選單 */
  var BOOK_URL = '/booking';   /* 「預約老師」連結帶 data-wc-open 開風小編（2026-10-13 掛回）；JS 沒跑起來時退回預約頁 */
  /* DS TarotShuffle SKIN：好愛＝「愛」、家裡的符＝「宅」 */
  var SKIN = HOME
    ? { bg: 'var(--accent-press)', bg2: 'var(--accent)', line: 'var(--text-on-accent)', ink: 'var(--text-on-accent)', glyph: '宅', glow: 'var(--accent)' }
    : { bg: 'var(--accent)', bg2: 'var(--accent-hover)', line: 'var(--text-on-accent)', ink: 'var(--text-on-accent)', glyph: '愛', glow: 'var(--rose-300)' };

  /* ── 靜態表 ──
     節氣交節時刻（UTC 毫秒；台北時間＝+8）：lunar-typescript（同 cloudflare-worker）2026-10-12 產出，2026/09/23 秋分～2031/01/20 大寒（2026-10-12 補到 2030 年底）；超出範圍見 jieqiAt。
     （生肖、星座改由後端照客人生日算，畫在後端出圖的靈符卡上） */
  var TS_JQ = [["秋分",1790121913908],["寒露",1791440957494],["霜降",1792748277351],["立冬",1794045124503],["小雪",1795332201289],["大雪",1796611951899],["冬至",1797886213691],["小寒",1799158197825],["大寒",1800430190111],["立春",1801705578497],["雨水",1802986408770],["驚蟄",1804275572936],["春分",1805574282330],["清明",1806884250678],["穀雨",1808205458455],["立夏",1809537911740],["小滿",1810880294465],["芒種",1812230747924],["夏至",1813587049514],["小暑",1814945823035],["大暑",1816304679335],["立秋",1817659606111],["處暑",1819008858779],["白露",1820348907599],["秋分",1821679302626],["寒露",1822997825698],["霜降",1824305572463],["立冬",1825601914943],["小雪",1826889373731],["大雪",1828168661098],["冬至",1829443330091],["小寒",1830714878704],["大寒",1831987316722],["立春",1833262273216],["雨水",1834543562250],["驚蟄",1835832286966],["春分",1837131429774],["清明",1838440985596],["穀雨",1839762570846],["立夏",1841094731570],["小滿",1842437389090],["芒種",1843787759967],["夏至",1845144119767],["小暑",1846503018045],["大暑",1847861638867],["立秋",1849216870573],["處暑",1850565656144],["白露",1851906129907],["秋分",1853235920378],["寒露",1854554910942],["霜降",1855862003979],["立冬",1857158835800],["小雪",1858445663507],["大雪",1859725480665],["冬至",1860999580551],["小寒",1862271715243],["大寒",1863543653217],["立春",1864819246929],["雨水",1866100075666],["驚蟄",1867389457221],["春分",1868688118766],["清明",1869998303852],["穀雨",1871319342158],["立夏",1872652065859],["小滿",1873994152095],["芒種",1875344998118],["夏至",1876700897258],["小暑",1878060143428],["大暑",1879418525416],["立秋",1880773904476],["處暑",1882122696728],["白露",1883463114336],["秋分",1884793111295],["寒露",1886111887993],["霜降",1887419288053],["立冬",1888715805976],["小雪",1890002963667],["大雪",1891282428328],["冬至",1892556847803],["小寒",1893828634400],["大寒",1895100864074],["立春",1896376107694],["雨水",1897657197256],["驚蟄",1898946198313],["春分",1900245126840],["清明",1901554860530],["穀雨",1902876216333],["立夏",1904208378012],["小滿",1905550866162],["芒種",1906901070041],["夏至",1908257478317],["小暑",1909616129011],["大暑",1910975093358],["立秋",1912330039781],["處暑",1913679384224],["白露",1915019570416],["秋分",1916350014532],["寒露",1917668716703],["霜降",1918976434652],["立冬",1920272924316],["小雪",1921560276046],["大雪",1922839657273],["冬至",1924114177368],["小寒",1925385788735],["大寒",1926658078059]];
  /* 節氣底圖池大小：同 hex-card.ts FRAME_POOL_V5 */
  var FRAME_POOL_V5 = { '立春': { male: 12, female: 12 }, '雨水': { male: 9, female: 11 }, '驚蟄': { male: 10, female: 11 }, '春分': { male: 12, female: 12 }, '清明': { male: 12, female: 12 }, '穀雨': { male: 12, female: 12 }, '立夏': { male: 12, female: 12 }, '小滿': { male: 11, female: 11 }, '芒種': { male: 12, female: 9 }, '夏至': { male: 12, female: 12 }, '小暑': { male: 12, female: 12 }, '大暑': { male: 11, female: 12 }, '立秋': { male: 11, female: 12 }, '處暑': { male: 11, female: 12 }, '白露': { male: 12, female: 11 }, '秋分': { male: 11, female: 12 }, '寒露': { male: 12, female: 12 }, '霜降': { male: 12, female: 12 }, '立冬': { male: 12, female: 12 }, '小雪': { male: 12, female: 12 }, '大雪': { male: 12, female: 12 }, '冬至': { male: 12, female: 12 }, '小寒': { male: 12, female: 12 }, '大寒': { male: 12, female: 12 } };
  var CDN = 'https://cdn.winds.tw/';
  var FU_EL = { '木': 'wood', '火': 'fire', '土': 'earth', '金': 'metal', '水': 'water' };

  /* ── 牌資料 ── */
  var CARDS = null, BY_ID = Object.create(null);
  var cardsReady = fetch('/assets/tarot/cards-data.json').then(function (r) { return r.json(); }).then(function (list) {
    CARDS = list;
    list.forEach(function (c) { BY_ID[c.id] = c; });
    if (TS.mount && TS.mount.kind === 'land') renderFoot();
  });
  function nameOf(id) { return BY_ID[id] ? BY_ID[id].name : ''; }

  var TS = { state: null, timers: [], mount: null, adv: null };
  function later(fn, ms) { TS.timers.push(setTimeout(fn, reduced ? 0 : ms)); }
  function clearTimers() { TS.timers.forEach(clearTimeout); TS.timers = []; if (TS.adv) { clearTimeout(TS.adv); TS.adv = null; } }
  /* 2026-10-18（發片前走查）：洗牌後引導框不再寫「然後，按下洗牌。」——開始洗牌、作廢重來都重畫一次 */
  function refreshGuide() { var g = document.getElementById('lvGuide'); if (g && window.lvGuideHtml) g.innerHTML = lvGuideHtml(); }
  function resetDraw() { clearTimers(); TS.state = null; refreshGuide(); }

  /* 牌由後端抽（同一套規則當場算好重點牌與配符，回抽牌簽名，送出時帶回驗證） */
  function fetchDraw() {
    /* 12 秒拿不到就放棄（走洗牌失敗那條：清掉這一局、請他再按一次；Astra front-r1 #3） */
    var ctl = window.AbortController ? new AbortController() : null, to = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : null;
    return fetch(WORKER_API + '/tarot-draw', ctl ? { method: 'POST', signal: ctl.signal } : { method: 'POST' }).then(function (r) { return r.json(); }).then(function (d) {
      if (to) clearTimeout(to);
      if (!d || !d.success || !d.cards || d.cards.length !== 5 || !d.draw_token) throw new Error('draw');
      return d;
    }, function (e) { if (to) clearTimeout(to); throw e; });
  }
  function ready() { return HOME ? !!STATE.data.home : lvReady(); }
  /* 這次問的那一句（同 viewResult 的「你問的是」） */
  function askLabel() {
    if (HOME) { var hs = homeSitu(STATE.data.home); return '家裡的符' + (hs ? '・' + hs.l : ''); }
    var la = loveAngle(STATE.data.loveWho, STATE.data.loveAngle); return (lvSingle() ? '我的桃花' : '這段感情') + (la ? '・' + la.l : '');
  }
  /* 送給規則程式的問題字串（同 submitFree 組法） */
  function askText() {
    if (HOME) { var hs = homeSitu(STATE.data.home); return STATE.text + (hs ? '　家的情形：' + hs.l + '。' : ''); }
    var la = loveAngle(STATE.data.loveWho, STATE.data.loveAngle);
    return STATE.text + '　感情狀況：' + (lvSingle() ? '目前沒有特定對象，想看自己的桃花' : '心裡有一個特定的人') + '。最想先知道：' + (la ? la.l : '') + '。';
  }

  /* ── 抽牌元件（DS TarotShuffle） ── */
  function tsBox(id) {
    return '<div class="ts" id="' + id + '"><div class="ts-sum" hidden><span class="ts-q"></span><span class="ts-p">' + (LOVE ? '牌面觀察這六個月' : '觀察六個月') + '</span></div>' +
      '<div class="ts-stage" aria-live="polite"></div><div class="ts-foot"></div></div>';
  }
  function geom() {
    var root = TS.mount && TS.mount.root, avail = (root && root.clientWidth) || 340;
    var width = Math.max(260, Math.min(avail, avail >= 400 ? 376 : 310));
    var gap = width < 360 ? 6 : 10;
    var w = Math.floor((width - gap * 4) / 5), h = Math.round(w * RATIO);
    return { width: width, gap: gap, w: w, h: h, stageH: h + 6 + 10 + 8 + 74, deckX: (width - w) / 2 };
  }
  function stageHeight(g) {
    var s = TS.state, st = s ? s.st : 'idle';
    if (st === 'idle' || st === 'shuffle') return g.h + 12;
    if (st === 'done' && !s.ok) return g.h + 60;   /* 需要老師判讀：沒有上浮與「重點牌」那一行 */
    return g.stageH;
  }
  function backEl(w) {
    var k = SKIN, h = Math.round(w * RATIO), r = Math.max(4, Math.round(w * 0.08));
    var d = document.createElement('div'); d.className = 'tback';
    d.style.width = w + 'px'; d.style.height = h + 'px'; d.style.borderRadius = r + 'px'; d.style.background = 'linear-gradient(160deg, ' + k.bg2 + ' 0%, ' + k.bg + ' 62%)';
    var i1 = Math.max(3, w * 0.06), i2 = Math.max(6, w * 0.12), dots = '';
    for (var i = 0; i < 12; i++) { var a = (i * 30 - 90) * Math.PI / 180; dots += '<circle cx="' + (50 + 38 * Math.cos(a)) + '" cy="' + (50 + 38 * Math.sin(a)) + '" r="' + (i % 3 ? 1.4 : 2.4) + '" fill="' + k.ink + '" opacity="' + (i % 3 ? .5 : .85) + '"/>'; }
    d.innerHTML = '<span class="b1" style="inset:' + i1 + 'px;border-radius:' + (r * .6) + 'px;border-width:1px;border-color:' + k.line + ';opacity:.9"></span>' +
      '<span class="b2" style="inset:' + i2 + 'px;border-radius:' + (r * .4) + 'px;border-width:.5px;border-color:' + k.line + ';opacity:.5"></span>' +
      [[0, 0], [1, 0], [0, 1], [1, 1]].map(function (p) { return '<span class="dm" style="background:' + k.line + ';' + (p[0] ? 'right' : 'left') + ':' + (w * .12 - 3) + 'px;' + (p[1] ? 'bottom' : 'top') + ':' + (w * .12 - 3) + 'px"></span>'; }).join('') +
      '<svg viewBox="0 0 100 100" style="width:' + (w * .8) + 'px;height:' + (w * .8) + 'px" aria-hidden="true">' + dots + '</svg>' +
      '<span class="gl" style="width:' + Math.round(w * .42) + 'px;height:' + Math.round(w * .42) + 'px;border-color:' + k.line + ';color:' + k.ink + ';font-size:' + Math.round(w * .22) + 'px">' + k.glyph + '</span>';
    return d;
  }
  function addName(lab, c, w) {
    var nm = document.createElement('span'); nm.className = 'nm'; nm.style.fontSize = (w < 64 ? 11.5 : 13) + 'px'; nm.textContent = nameOf(c.id); lab.append(nm);
    if (c.orientation === 'reversed') lab.insertAdjacentHTML('beforeend', '<span class="rv">逆位</span>');
  }
  function isFocus(i) { var s = TS.state; return !!(s && s.st === 'done' && s.ok && s.sel.focus_ids.indexOf(s.draw[i].id) >= 0); }
  function renderStage() {
    var m = TS.mount; if (!m) return;
    var g = geom(), stage = m.stage, s = TS.state, st = s ? s.st : 'idle';
    m.root.style.setProperty('--tsw', g.width + 'px');
    stage.style.height = stageHeight(g) + 'px';
    stage.replaceChildren();
    var sum = m.root.querySelector('.ts-sum');
    sum.hidden = !s || m.kind === 'result'; if (s) sum.querySelector('.ts-q').textContent = '「' + s.label + '」';
    var dealt = s ? s.dealt : 0;
    if (st === 'idle' || st === 'shuffle' || (st === 'deal' && dealt < 5)) {
      var n = st === 'shuffle' ? 10 : 6 - (st === 'deal' ? dealt : 0);
      for (var j = 0; j < n; j++) {
        var p = document.createElement('div'); p.className = 'ts-pile';
        var x0 = g.deckX + (j - n / 2) * .6;
        p.style.cssText = 'left:0;top:' + (6 - Math.min(j, 5) * 1.2) + 'px;z-index:' + j + ';--x0:' + x0 + 'px;--rf:' + Math.round(g.w * .62) + 'px;transform:translate(' + x0 + 'px,0)';
        if (st === 'shuffle' && !reduced) p.style.animation = 'tsRiffle' + (j % 2 ? 'R' : 'L') + ' 700ms ' + ((j >> 1) * 40) + 'ms var(--ease-soft) 3';
        p.append(backEl(g.w)); stage.append(p);
      }
    }
    if (s && s.draw) s.draw.forEach(function (c, i) {
      var placed = i < dealt, open = s.open[i], key = isFocus(i);
      var slot = document.createElement('div'); slot.className = 'ts-slot';
      var x = placed ? i * (g.w + g.gap) : g.deckX, y = placed ? (key ? -10 : 6) : 6;
      slot.style.cssText = 'width:' + g.w + 'px;transform:translate(' + x + 'px,' + y + 'px);opacity:' + (placed ? 1 : 0) + ';z-index:' + (20 + i);
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ts-card' + (open ? ' open' : '');
      var r = Math.max(4, Math.round(g.w * .08));
      btn.style.cssText = 'width:' + g.w + 'px;height:' + g.h + 'px;border-radius:' + r + 'px;box-shadow:' + (key ? '0 0 0 2px ' + SKIN.glow + ', 0 10px 26px var(--photo-scrim)' : 'none');
      btn.disabled = st !== 'flip' || open || !m.live;
      btn.setAttribute('aria-label', POS[i] + (open ? '：' + nameOf(c.id) + (c.orientation === 'reversed' ? '（逆位）' : '') : '，點牌翻開'));
      var inner = document.createElement('div'); inner.className = 'ts-inner';
      var back = document.createElement('div'); back.className = 'ts-side back'; back.append(backEl(g.w));
      var face = document.createElement('div'); face.className = 'ts-side face';
      face.innerHTML = '<div class="face-img' + (c.orientation === 'reversed' ? ' rev' : '') + '" style="border-radius:' + r + 'px"><img src="/assets/tarot/cards/' + c.id + '.jpg" alt="" decoding="async"></div>';
      face.querySelector('img').alt = nameOf(c.id);
      inner.append(back, face); btn.append(inner);
      btn.addEventListener('click', function () { flip(i, btn, slot); });
      var lab = document.createElement('div'); lab.className = 'ts-labels';
      lab.style.marginTop = (8 + (key ? 10 : 0)) + 'px'; lab.style.opacity = placed ? 1 : 0;
      lab.innerHTML = '<span class="pos">' + POS[i] + '</span>';
      if (open) addName(lab, c, g.w);
      if (key) lab.insertAdjacentHTML('beforeend', '<span class="key">重點牌</span>');
      slot.append(btn, lab); stage.append(slot);
    });
    renderFoot();
  }
  function restartLink() {
    var a = document.createElement('button'); a.type = 'button'; a.className = 'ts-link'; a.textContent = '換一件事重新問';
    a.addEventListener('click', function () { askAnother(); }); return a;
  }
  function renderFoot() {
    var m = TS.mount; if (!m) return;
    var f = m.foot, s = TS.state, st = s ? s.st : 'idle'; f.replaceChildren();
    f.hidden = m.kind === 'result'; if (f.hidden) return;   /* 結果頁：頁尾已有「換一件事重新問」，這裡不放 */
    if (st === 'idle') {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'zf-btn primary md'; b.textContent = '洗牌';
      b.disabled = !ready() || !CARDS; b.addEventListener('click', startShuffle); f.append(b);
    } else if (st === 'shuffle' || st === 'deal') {
      f.innerHTML = '<span class="st">' + (st === 'shuffle' ? '洗牌中…' : '發牌中…') + '</span>';
    } else if (st === 'flip') {
      f.innerHTML = '<span class="st" style="color:var(--text-secondary)">點牌翻開（' + s.open.filter(Boolean).length + '／5）</span>';
    } else if (st === 'done') {
      if (!s.ok) {
        var d = document.createElement('div'); d.className = 'ts-teacher';
        d.innerHTML = '<span class="t1">這組牌，要老師親自看</span><span class="t2">五張牌的組合比較特別，交給老師當面看，會說得比較完整。</span>' +
          '<a class="zf-btn primary md" href="' + BOOK_URL + '" data-wc-open>預約老師</a>';
        d.append(restartLink()); f.append(d);
      } else f.append(restartLink());
    }
  }
  function startShuffle() {
    if (!CARDS || !ready() || (TS.state && TS.state.st !== 'idle')) return;
    clearTimers();
    var s = TS.state = { label: askLabel(), question: askText(), at: Date.now(), draw: null, open: [false, false, false, false, false], st: 'shuffle', dealt: 0 };
    refreshGuide();
    var t0 = Date.now();
    /* 洗牌動畫照跑，同時跟後端拿牌；牌回來且洗滿 2.1 秒才發牌 */
    fetchDraw().then(function (d) {
      if (TS.state !== s) return;
      s.draw = d.cards; s.srv = d; s.token = d.draw_token; s.at = Date.parse(d.draw_at) || s.at;
      later(function () { if (TS.state === s) deal(s); }, Math.max(0, 2100 - (Date.now() - t0)));
    }).catch(function () {
      if (TS.state !== s) return;
      resetDraw(); renderStage(); showFfErr('洗牌沒有成功，請再按一次。');
    });
    renderStage();
  }
  function deal(s) {
    if (reduced) { s.st = 'flip'; s.dealt = 5; renderStage(); return; }
    s.st = 'deal'; renderStage();
    for (var i = 0; i < 5; i++) (function (i) { later(function () { if (TS.state === s) { s.dealt = i + 1; moveSlots(); } }, 160 + i * 140); })(i);
    later(function () { if (TS.state === s) { s.st = 'flip'; renderStage(); } }, 160 + 4 * 140 + 460);
  }
  /* 發牌時只移動，不整塊重畫（才看得到落位動畫） */
  function moveSlots() {
    var m = TS.mount; if (!m) return;
    var g = geom(), slots = m.stage.querySelectorAll('.ts-slot'), piles = m.stage.querySelectorAll('.ts-pile');
    Array.prototype.forEach.call(slots, function (s, i) { if (i < TS.state.dealt) { s.style.transform = 'translate(' + (i * (g.w + g.gap)) + 'px,6px)'; s.style.opacity = 1; s.querySelector('.ts-labels').style.opacity = 1; } });
    var keep = 6 - TS.state.dealt; Array.prototype.forEach.call(piles, function (p, j) { p.hidden = j >= keep; });
  }
  function flip(i, btn, slot) {
    var s = TS.state; if (!s || s.st !== 'flip' || s.open[i]) return;
    s.open[i] = true; btn.classList.add('open'); btn.disabled = true;
    var c = s.draw[i];
    btn.setAttribute('aria-label', POS[i] + '：' + nameOf(c.id) + (c.orientation === 'reversed' ? '（逆位）' : ''));
    addName(slot.querySelector('.ts-labels'), c, geom().w);
    renderFoot();
    if (s.open.every(Boolean)) later(function () { analyze(); s.st = 'done'; markDone(); }, 700);
  }
  /* 翻完：在原元素上浮起重點牌（不重畫，才看得到上浮與光暈的過場） */
  function markDone() {
    var m = TS.mount, s = TS.state, g = geom();
    m.stage.style.height = stageHeight(g) + 'px';
    Array.prototype.forEach.call(m.stage.querySelectorAll('.ts-slot'), function (el, i) {
      if (!isFocus(i)) return;
      el.style.transform = 'translate(' + (i * (g.w + g.gap)) + 'px,-10px)';
      el.querySelector('.ts-card').style.boxShadow = '0 0 0 2px ' + SKIN.glow + ', 0 10px 26px var(--photo-scrim)';
      var lab = el.querySelector('.ts-labels'); lab.style.marginTop = '18px';
      lab.insertAdjacentHTML('beforeend', '<span class="key">重點牌</span>');
    });
    renderFoot();
    /* 有符：同水鏡起好卦 1.7 秒後接到下一步；需要老師判讀就停在這裡 */
    if (s.ok) TS.adv = setTimeout(function () { TS.adv = null; if (STATE.step === 'landing' && TS.state === s) go('hex'); }, reduced ? 600 : 1700);
  }
  /* 規則：重點牌（取牌規則）→ 五行生剋 → 配符；取不出重點牌或配不出符＝交給老師 */
  function analyze() {
    /* 重點牌與配符用後端抽牌時算好的（前後端同一份規則，單一真相在後端） */
    var s = TS.state, d = s.srv || {};
    s.sel = { focus_ids: d.focus_ids || [] };
    s.tal = (!d.needs_teacher && d.talismans && d.talismans.length) ? d.talismans : null;
    s.ok = !!s.tal;
  }
  /* 結果頁（剛送出、付款回來、重新整理）：用 /liff-status 回的 tarot 區塊把這一局還原，抽牌區照翻完狀態畫 */
  function restoreFromServer(T) {
    /* 牌名先用後端給的（牌庫 cards-data.json 可能比結果晚到；Astra front-r1 #5） */
    T.cards.forEach(function (c) { if (!BY_ID[c.id] && c.name) BY_ID[c.id] = { id: c.id, name: c.name }; });
    TS.state = { label: askLabel(), question: '', at: Date.parse(T.cast_at) || Date.now(), draw: T.cards.map(function (c) { return { id: c.id, orientation: c.orientation }; }),
      open: [true, true, true, true, true], st: 'done', dealt: 5, sel: { focus_ids: T.focus_ids || [] }, tal: T.needs_teacher ? null : T.talismans, ok: !T.needs_teacher, srv: T };
  }

  /* ── 掛載：每次 render() 之後把抽牌區畫進對應的容器 ── */
  function mountStage(id, kind) {
    var root = document.getElementById(id); if (!root) { TS.mount = null; return; }
    TS.mount = { root: root, stage: root.querySelector('.ts-stage'), foot: root.querySelector('.ts-foot'), kind: kind, live: kind === 'land' };
    renderStage();
  }
  function afterRender() {
    if (STATE.step === 'landing') {
      /* 回到落地頁（上一步、換一件事）：已經抽完有符的那一局作廢，重新洗牌（同水鏡回到落地頁要重新起卦） */
      if (TS.state && TS.state.st === 'done' && TS.state.ok) resetDraw();
      mountStage('tsLand', 'land');
    } else if (STATE.step === 'hex') mountStage('tsHex', 'hex');
    else if (STATE.step === 'result') { mountStage('tsRes', 'result'); mountFu(); }
    else TS.mount = null;
  }

  /* ── 靈符桌布卡（hex-card.ts cardHtml 逐值；試用頁 fuCard／fuBlurCard） ── */
  function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function tp(ms) { return new Date(ms + 8 * 3600e3); }   /* 台北日期用 getUTC* 讀 */
  function ymd(ms, full) { var t = tp(ms), m = t.getUTCMonth() + 1, d = t.getUTCDate(); return full ? t.getUTCFullYear() + '/' + pad2(m) + '/' + pad2(d) : m + '/' + d; }
  /* 超出表的範圍（2026/09/23 秋分之前、2031/01/20 大寒之後）：不默默回錯的節氣——用最接近的那一個，並在 console 警告要補表 */
  function jieqiAt(ms) {
    var first = TS_JQ[0], last = TS_JQ[TS_JQ.length - 1];
    if (ms < first[1] || ms >= last[1]) { console.warn('[tarot] 節氣表只到 ' + ymd(last[1], true) + '（從 ' + ymd(first[1], true) + ' 起），這個時間超出範圍，暫用最接近的節氣；請補 TS_JQ'); return ms < first[1] ? first[0] : last[0]; }
    var cur = first[0]; for (var i = 0; i < TS_JQ.length; i++) if (TS_JQ[i][1] <= ms) cur = TS_JQ[i][0]; return cur;
  }
  /* 下一個節氣：表外一律回 null（結果頁就不顯示「下一個節氣」那句，不猜） */
  function jieqiNext(ms) { if (ms < TS_JQ[0][1]) return null; for (var i = 0; i < TS_JQ.length; i++) if (TS_JQ[i][1] > ms) return TS_JQ[i]; return null; }
  function frameUrl(jq, gender, seed) {
    var pool = FRAME_POOL_V5[jq]; if (!pool) return '';
    var list = [];
    (gender ? [gender] : ['male', 'female']).forEach(function (g) { for (var i = 1; i <= pool[g]; i++) list.push(g + '/' + i); });
    return CDN + 'brand/frames/v5/' + encodeURIComponent(jq) + '/' + list[seed % list.length] + '.jpg';
  }
  function mk(tag, cls, attrs) { var e = document.createElement(tag); if (cls) e.className = cls; for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); return e; }
  /* 清楚的符卡由後端出圖（/t/w/ 閘道，同卦符卡版型）；清楚符令不再放公開檔。這裡只組「還沒開」那張的遮罩卡 */
  /* 遮罩卡：同 hex-card.ts fuPaidCardHtml 的 blur（12/29 新版型）——節氣底圖收成圓角面板、五行色符紙放模糊符令、上下兩條資訊條；
     不放日期／名稱／落款（鎖頭用網站 .fog，放在框外）。顏色走 DS 變數，明暗自動換 */
  function fuBlurCard(el, frame) {
    var c = mk('div', 'fc', { role: 'img', 'aria-label': el + '符（還沒解開）' });
    var tal = mk('div', 'fc-tal'); tal.append(mk('img', '', { src: '/assets/tarot/fu/tal-' + FU_EL[el] + '-blur.jpg?v=2', alt: '' }));
    var ph = mk('div', 'fc-ph'), inn = mk('div', 'fc-in'), top = mk('div', 'fc-bar fc-top'), disc = mk('span', 'fc-disc'), lab = mk('span', ''), num = mk('span', 'fc-num'), bot = mk('div', 'fc-bar fc-bot');
    c.style.setProperty('--fb', 'var(--el-' + FU_EL[el] + '-bg)'); c.style.setProperty('--ft', 'var(--el-' + FU_EL[el] + '-tx)');
    disc.textContent = el; lab.textContent = '這組牌的靈符'; num.textContent = '2 / 2'; bot.textContent = '找風問幸福 · winds.tw';
    ph.append(mk('img', 'fc-frame', { src: frame, alt: '' }), mk('div', 'fc-vl')); top.append(disc, lab, num); inn.append(top, tal, bot);
    c.append(ph, inn); return c;
  }
  function fitFu() {
    Array.prototype.forEach.call(document.querySelectorAll('.tframe>.fc'), function (c) { var w = c.parentNode.clientWidth; if (w) c.style.transform = 'scale(' + (w / 405) + ')'; });
  }
  function fuParts() {
    var s = TS.state;
    var jq = jieqiAt(s.at), seed = hashStr(s.draw.map(function (c) { return c.id; }).join('|'));
    return (s.tal || []).map(function (t, i) { return { el: t.element, frame: frameUrl(jq, null, seed + i), t: t }; });
  }
  function mountFu() {
    var s = TS.state; if (!s || !s.tal) return;
    var parts = fuParts();
    var b = document.querySelector('#tsFu2 .tframe'); if (b && parts[1] && !parts[1].t.url) b.append(fuBlurCard(parts[1].el, parts[1].frame));
    fitFu();
  }

  /* ── 覆寫：落地頁（文字同 /love、/home-gua，只換掉講水鏡、卦的句子） ── */
  window.lpMirror = function () { return '<div class="lc-mirror">' + tsBox('tsLand') + '</div>'; };
  window.lpToMirror = function () { lpScrollTo(document.querySelector('.lpd #hgCast .ts')); };
  /* 還沒選之前洗牌鈕是淡的：先講要做什麼（2027-01-02 老師：兩頁都要讓人知道「先選一個，再洗牌」） */
  var GIFT_LINE = '<p class="hg-guide">抽完牌，送你一張老師親手畫的靈符。</p>';
  var PICK_FIRST = '<p class="hg-guide">先選一個，再洗牌。</p>' + GIFT_LINE;
  function shuffleHint() { return TS.state ? '' : '<p class="hg-guide">' + (lvReady() ? '然後，按下洗牌。' : '再選一件最想問的，就能洗牌。') + '</p>'; }
  function hmGuideHtml() { return STATE.data.home ? '<p class="hg-guide">想著家裡的事，按下洗牌。</p>' + GIFT_LINE : PICK_FIRST; }
  window.lvGuideHtml = function () {
    if (!STATE.data.loveWho) return PICK_FIRST;
    if (lvSingle()) return '<p class="hg-guide">把心思放回自己。</p><p class="hg-guide">下一個是誰，先不要執著。</p><p class="hg-guide">先看看，現在的你準備好迎接一段感情了嗎？</p>' + shuffleHint();
    return '<p class="hg-guide">就想著他。</p><p class="hg-guide">想起最近那次對話。</p><p class="hg-guide">先看這組牌：你們現在算什麼？</p>' + shuffleHint();
  };
  window.viewLoveLanding = function () {
    return siteHeader() +
      '<main class="shell narrow ff hg lpd">' +
      '<section class="lc' + (lvReady() ? ' ready' : '') + '" id="hgCast">' +
        '<div class="lc-grid"><div class="lc-qs">' +
          lpHero('找風問幸福 · 愛情', '你們，到底算什麼？', '有對象，想看清關係；沒對象，想知道桃花在哪。') +
          '<section class="lc-sec lc-sec0">' + lcStep(1, 'lcN1', '心裡，有個在意的人嗎？', '', !!STATE.data.loveWho) +
            '<div class="lc-opts" role="group" id="lvWho">' + LOVE_WHO.map(function (x) { return lcOpt(STATE.data.loveWho === x.k, "lvPickWho('" + x.k + "',this)", x.l, x.d); }).join('') + '</div></section>' +
          '<section class="lc-sec" id="lvAngleWrap"' + (STATE.data.loveWho ? '' : ' style="display:none"') + '>' + lcStep(2, 'lcN2', '哪件事，你最想問？', '', !!STATE.data.loveAngle) +
            '<div class="lc-opts lc-opts2" role="group" id="lvAngle">' + lvAngleChips() + '</div></section>' +
        '</div>' +
        '<div class="lc-side">' + lpMirror() +
          '<div class="lc-guide" id="lvGuide">' + lvGuideHtml() + '</div>' +
        '</div></div>' +
        '</section>' +
      lpFolds([
        ['最難的，是放不下', ['對話重看好多次，還是猜不透？', '有對象看關係，沒對象看桃花，先抽五張牌。']],
        ['老師如何看牌', ['洗牌抽五張，先看感情；老師依牌給符，每張都親手畫。']],
        ['這次會拿到什麼', ['先送你一張這組牌的【靈符】，可以存成手機桌布，七天內有效。', '想看完整解讀是 <span data-zf-price="num">NT$' + (window.TALISMAN_PRICE || 360) + '</span>。要不要看，你看完免費的再決定。']]]) +
      '</main>' + siteFooter(true);
  };
  window.viewLanding = function () {
    if (LOVE) return viewLoveLanding();
    return siteHeader() +
      '<main class="shell narrow ff hg lpd">' +
      '<section class="lc' + (STATE.data.home ? ' ready' : '') + '" id="hgCast">' +
        '<div class="lc-grid"><div class="lc-qs">' +
          lpHero('找風問幸福 · 風水', '關於住家，你現在最在意什麼？', '這個家，適合現在的你嗎？洗牌，抽五張牌。') +
          '<section class="lc-sec lc-sec0">' + lcStep(1, 'lcN1', '你家現在是哪種狀況？', '', !!STATE.data.home) +
            '<div class="lc-opts lc-opts2" role="group" id="hgChips">' + HOME_SITU.map(function (x) { return lcOpt(STATE.data.home === x.k, "hgPick('" + x.k + "',this)", x.l, ''); }).join('') + '</div></section>' +
        '</div>' +
        '<div class="lc-side">' + lpMirror() +
          '<div class="lc-guide" id="hmGuide">' + hmGuideHtml() + '</div>' +
        '</div></div>' +
        '</section>' +
      lpFolds([
        ['家裡哪裡卡住', ['從你選的那一題開始，看五張牌怎麼說。']],
        ['老師如何看牌', ['牌怎麼走，我就照著牌給符，每一張都是我親手畫的。']],
        ['這次會拿到什麼', ['先送你一張這組牌的【靈符】，可以存成手機桌布，七天內有效。', '想看完整解讀是 <span data-zf-price="num">NT$' + (window.TALISMAN_PRICE || 360) + '</span>。要不要看，你看完免費的再決定。']]]) +
      '</main>' + siteFooter(true);
  };
  /* 選項一改：抽到一半或抽完的那一局作廢，洗牌鈕跟著亮／暗 */
  var _lcSync = window.lcSync;
  window.lcSync = function () {
    _lcSync();
    var g = document.getElementById('hmGuide'); if (g) g.innerHTML = hmGuideHtml();
    if (TS.state && TS.mount && TS.mount.kind === 'land') { resetDraw(); renderStage(); } else renderFoot();
  };

  /* ── 覆寫：「你的牌」那一步（原「你的卦」：水鏡換成五張牌，拿掉運卦模糊卦符卡；六個基本資料照舊） ── */
  STEPS[0].l = '抽牌';
  window.viewHex = function () {
    if (!TS.state || TS.state.st !== 'done' || !TS.state.ok) { setTimeout(function () { go('landing'); }, 0); return ''; }
    return '<main class="shell narrow ff"><div class="step-intro"><span class="eyebrow"><span class="dot"></span>你的牌</span></div>' +
      tsBox('tsHex') +
      '<p class="ff-p" style="margin-top:14px">牌已經抽好了。接下來，老師要合你的命盤，才能繼續往下看。</p>' +
      '<div class="six"><div class="six-claim"><span><em>6 樣</em>資料，分 ' + ASK.length + ' 小題問，</span><span><em>一兩分鐘</em>就好</span></div><div class="six-fields"><span><b>01</b>姓名</span><span><b>02</b>西元生日</span><span><b>03</b>出生時間</span><span><b>04</b>性別</span><span><b>05</b>手機</span><span><b>06</b>Gmail</span></div></div>' +
      '<button class="zf-btn primary lg" style="width:100%" onclick="go(\'ask\')">好，讓老師認識我</button></main>';
  };
  /* 逐題問照舊，只改第一題開場那句的「卦」 */
  var _viewAsk = window.viewAsk;
  window.viewAsk = function () { return _viewAsk().replace('看到你的卦了。', '看到你的牌了。').replace('看我的卦', '看我的牌').replace('卦符快到期', '靈符快到期'); };
  /* 送出：沿用網站的 submitFree（信箱驗證碼、手機必填、改生日確認、錯誤處理全部照舊），只把「卦」換成這一局的抽牌簽名 */
  var _submitFree = window.submitFree;
  window.submitFree = function () {
    var s = TS.state;
    if (!s || !s.ok || !s.token) { go('landing'); return; }
    STATE.cast = { code: 'tarot', castAt: new Date(s.at).toISOString() };   /* 只是讓網站那支的「先起卦」檢查放行；真正送出的是 tarot_draw */
    window.ffPayloadHook = function (p) { p.divination_method = '五行塔羅'; p.tarot_draw = s.token; delete p.cast_code; delete p.cast_at; };
    _submitFree();
  };
  /* 2026-10-21 信箱題跳 LINE 登入前保存進度（FunnelDocument ffLineLogin／ffDraftResume）：匯出這一局（抽牌簽名＋後端抽牌結果），回來照原樣接回
     不重抽、不重簽；送出時後端照樣驗抽牌簽名（30 分鐘），草稿只保存到抽牌後 25 分鐘 */
  window.ffDraftKind = function () {
    var s = TS.state; if (!s || s.st !== 'done' || !s.ok || !s.token || !s.srv) return null;
    return { kind: 'tarot', tarot_draw: s.token, tarot: { srv: { cards: s.srv.cards, focus_ids: s.srv.focus_ids, needs_teacher: !!s.srv.needs_teacher, talismans: s.srv.talismans, draw_at: s.srv.draw_at }, at: s.at, token: s.token } };
  };
  window.ffDraftRestoreHook = function (t) {
    var T = t && t.srv;
    if (!T || !t.token || !T.cards || T.cards.length !== 5 || T.needs_teacher || !T.talismans || !T.talismans.length) return false;
    clearTimers();
    TS.state = { label: askLabel(), question: askText(), at: Number(t.at) || Date.parse(T.draw_at) || Date.now(), draw: T.cards.map(function (c) { return { id: c.id, orientation: c.orientation }; }),
      open: [true, true, true, true, true], st: 'done', dealt: 5, sel: { focus_ids: T.focus_ids || [] }, tal: T.talismans, ok: true, srv: T, token: t.token };
    return true;
  };
  /* 抽太久（簽名過期）後端回 recast，網站那支會去「起卦」那一步 → 塔羅頁改回落地頁重新洗牌 */
  window.viewCast = function () { resetDraw(); setTimeout(function () { go('landing'); }, 0); return ''; };
  /* 等解讀那一頁的第一句（原「老師正在看你的卦」） */
  if (window.READING_LINES) READING_LINES[0] = '老師正在看你的牌……';
  /* 送給老師的問題字串：好愛原本是「起一卦」 */
  if (LOVE) STATE.text = '我想為現在這段感情抽一組牌，先看看我們目前的狀況。';

  /* 結果資料：多帶後端回的 tarot 區塊，並把這一局還原到抽牌區 */
  var _buildResult = window.buildResult;
  window.buildResult = function (d) { var R = _buildResult(d); R.tarotSrv = d.tarot || null; if (d.tarot) restoreFromServer(d.tarot); return R; };

  /* ── 覆寫：結果頁（結構同 viewResult／viewReportPaid；卦符卡換成後端出圖的靈符卡） ── */
  function tarotPaywall(T) {
    var two = T.talismans.length > 1, first, f1 = T.talismans[0];
    if (LOVE && lvSingle()) { first = { where: '桃花時機', heart: '對象特質', stuck: '感情卡點', next: '相遇線索' }[STATE.data.loveAngle]; first = [(first || '桃花') + '的完整牌陣解讀', '這組牌提醒你什麼，一次說完']; }
    else if (LOVE) first = ['這段關係的完整牌陣解讀', '你們現在怎樣、卡在哪、接下來要注意什麼'];
    else first = ['這次居家問題的完整解讀', '住得卡、剛搬進去、想備符或還在挑房，都看得到'];
    var items = [first];
    var J2 = (STATE.result || {}).jieqi, chat = '有想不通的地方，可以繼續聊這件事';
    if (LOVE && lvSingle()) chat = '關於期待、猶豫或卡住的地方，都能聊'; else if (!LOVE) chat = '關於這次居家問題，可以接著聊';
    /* 10/18 Jeffery 選項卡：第二張寫明有條件、節氣到時開；節氣那條配合主題；補分靈體 7 天（寫法同水鏡） */
    if (two) items.push(['第二張靈符', '牌面需要時，第二張靈符在' + (J2 && J2.next ? '<bdi style="white-space:nowrap">下一個節氣（' + esc(J2.next) + '，' + esc(String(J2.next_date || '')) + '）開</bdi>' : '下一個節氣開')]);
    items.push(LOVE ? ['各節氣的感情提醒', '接下來每個節氣，這段感情要注意什麼'] : ['接下來的居家提醒', '照這次的牌，告訴你每個節氣家裡要注意什麼']);
    items.push(['專屬分靈體陪伴 7 天', chat]);
    var lead = LOVE
      ? (lvSingle()
        ? '我會把這組牌說完整，再配上你的命盤和個性，看你的桃花。'
        : '我會把這組牌說完整，再配上你的命盤和個性，看你們接下來怎麼走。')
      : '我會把這組牌說完整，再配上你的命盤和個性，看你在意的居家問題。';
    return (window.linkFailNote ? linkFailNote() : '') + '<div class="paywall"><div class="behind"><p>解鎖後，你會拿到完整解讀，還有風易揚老師親手畫的靈符。</p><div class="row"><i></i><i></i><i></i><i></i><i></i></div></div>' +
      '<div class="veil"><span class="lk">' + ic('lock-simple', 'thin') + '</span><h3>風易揚老師的靈符解方</h3>' +
      '<p>' + lead + '</p>' +
      '<div class="gets"><div class="gets-t">拿到靈符解方後，你會得到：</div>' +
      items.map(function (x) { return '<div class="get">' + ic('check', 'bold') + '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div></div>'; }).join('') + '</div>' +   /* 10/23 Jeffery：清單下面那個範例連結拿掉，只留付款鈕正上方 */
      (f1.expired
        ? '<button class="zf-btn primary lg" onclick="askAnother()">' + ic('arrow-counter-clockwise') + '這組牌已過期，重新抽一次牌</button><p class="veil-alt">靈符七天內有效，過了老師要依新的牌重新配符。</p>'
        : (window.ffGiftCheck && ffGiftCheck(), (window.giftOn && giftOn()) ? '' : (window.trialPriceHtml ? trialPriceHtml() : '')) + demoLink(true) + (STATE.payConfirming && window.payBtnConfirming ? payBtnConfirming() : '<button class="zf-btn primary lg" id="unlockBtn" onclick="createOrder()">' + ic('sparkle') + (window.payLabel ? payLabel() : '拿到靈符解方 · NT$ ' + TALISMAN_PRICE) + '</button>')   /* 10/23 贈送寫免費 */ +
          '') +
      '<p class="veil-alt">想直接找老師談這件事？<a href="' + BOOK_URL + '" data-wc-open>預約老師</a></p></div></div>';
  }
  /* 2026-10-23 DS paid-demo：付費牆「先看付費版長什麼樣子」連 /demo/tarot/（清單下面一個、付款鈕正上方一個；樣式同主腳本 pwDemoLink） */
  function demoLink(pre) { return window.pwDemoLink ? pwDemoLink('/demo/tarot/', pre) : ''; }
  /* 第一張靈符（後端出圖，同卦符卡 hexCardHero 的放法）＋右邊五張牌與下一個節氣 */
  function fuHero(T, paid) {
    /* 下一個節氣：用後端照「現在」算的（兩週後回來看也對；Astra front-r1 #4），沒有才用抽牌那天推 */
    /* 只有付費且第二張還鎖著，節氣到才有新符可通知（Astra 部署前審）*/
    var more = paid && T.talismans[1] && !T.talismans[1].url;
    var s = TS.state, f1 = T.talismans[0], J = (STATE.result || {}).jieqi, nx = J && J.next ? null : jieqiNext(s.at);
    var inner = f1.url ? '<img data-fu="' + esc(f1.url) + '" src="' + esc(fuThemed(f1.url)) + '" alt="' + esc(f1.element) + '符" decoding="async" onerror="this.onerror=null;this.style.visibility=\'hidden\'" style="width:100%;height:100%;object-fit:cover;-webkit-touch-callout:default">' : '';
    var cap = f1.expired ? '這組牌已過期，重新抽一次牌'
      : paid ? '法效期間 · ' + esc(f1.valid_until_label) + ' 止<br>長按存成手機桌布'
      /* 10/22 Jeffery 愛牌 12 改寫②：起訖用抽牌當天（台北）到 valid_until_label */
      : '這張免費靈符陪你改善炁場，使用期間為 ' + new Date(s.at + 8 * 3600e3).toISOString().replace(/^\d+-0?(\d+)-0?(\d+).*$/, '$1/$2') + ' 至 ' + esc(f1.valid_until_label) + '，長按圖片即可儲存。';
    return '<div class="zf-card sunken tal-hero-card"><div class="tal-hero">' +
      '<div class="tal-wrap" id="tsFu1"><div style="position:relative">' + tframe(inner, true) + '</div>' +
      '<div class="tal-caption">' + ic('device-mobile') + '<span style="text-align:center">' + cap + '</span></div>' +
      ((f1.url && !f1.expired) ? '<div style="text-align:center;margin-top:10px"><a class="zf-btn secondary sm" data-fu-link="' + esc(f1.url) + '" href="' + esc(fuThemed(f1.url)) + '" target="_blank" rel="noopener">' + ic('download-simple') + '存這張靈符</a></div>' : '') + '</div>' +
      '<div class="hexcol">' + tsBox('tsRes') +
      /* 10/19 Jeffery 截圖：牌在右欄置中，節氣框也跟著置中 */
      (J && J.next ? '<div style="text-align:center"><div class="season-tip">' + ic('leaf', 'thin') + '<span class="t">下一個節氣是 <b>' + esc(J.next) + '</b>（' + nbDate(J.next_date) + '）。' + (more ? '會通知你回來拿新的靈符。' : '') + '</span></div></div>'
        : nx ? '<div style="text-align:center"><div class="season-tip">' + ic('leaf', 'thin') + '<span class="t">下一個節氣是 <b>' + nx[0] + '</b>（' + nbDate((tp(nx[1]).getUTCMonth() + 1) + ' 月 ' + tp(nx[1]).getUTCDate() + ' 日') + '）。' + (more ? '會通知你回來拿新的靈符。' : '') + '</span></div></div>' : '') +
      '</div></div></div>';
  }
  /* 第二張靈符：還沒開＝遮罩卡＋鎖（付款後寫「立冬開」：10/18 起照真正節氣開，後端給 opens_jieqi）；開了＝後端出圖 */
  /* 10/18 版面：節氣日期只在數字與單位之間不換行（DS 規則），月與日之間仍可斷；先 esc 再包 span */
  function nbDate(d) { return esc(String(d == null ? '' : d)).replace(/(\d+)\s*(年|月|日)/g, '<span style="white-space:nowrap">$1\u00a0$2</span>'); }
  function fuSecond(T, paid) {
    var f2 = T.talismans[1]; if (!f2) return '';
    if (f2.url) return '<div class="tal5-grid"><div class="tal5"><div style="position:relative">' + tframe('<img data-fu="' + esc(f2.url) + '" src="' + esc(fuThemed(f2.url)) + '" alt="' + esc(f2.element) + '符" decoding="async" style="width:100%;height:100%;object-fit:cover;-webkit-touch-callout:default">', false, EL_GLOW[f2.element]) + '</div>' +
      '<div class="nm">' + esc(f2.element) + '符</div><div class="ln">法效期間 · ' + esc(f2.valid_until_label) + ' 止</div></div></div>';
    /* 還鎖著就至少寫 1 天；真正開不開由後端決定（Astra front-r1 #6）。2026-10-14：用後端回的伺服器時間算，不靠客人手機時鐘（舊後端沒回就退回手機時間） */
    var ot = paid && f2.opens_at ? Date.parse(f2.opens_at) : NaN;
    /* 10/18：有節氣名就寫「立冬開」／「立冬（11 月 7 日）開」；舊後端沒給才退回天數 */
    var jq = paid && f2.opens_jieqi ? f2.opens_jieqi : '';
    var md = '';
    if (jq && Number.isFinite(ot)) { var od = new Date(ot + 8 * 3600000); md = (od.getUTCMonth() + 1) + '\u00a0月 ' + od.getUTCDate() + '\u00a0日'; }
    return '<div class="tal5-grid"><div class="tal5" id="tsFu2"><div style="position:relative">' + tframe('', false, EL_GLOW[f2.element]) +
      '<div class="fog"><span class="lk">' + ic('lock-simple', 'thin') + '</span>' + '</div></div>' +   /* 10/21：付費後開符時間只留卡下那行，鎖上不再重複 */
      '<div class="nm">' + esc(f2.element) + '符</div><div class="ln">' + (paid ? (jq ? esc(jq) + (md ? '（' + md + '）' : '') + '開' : '節氣到時自動開') : ((window.giftOn && giftOn()) ? '解鎖後，下一個節氣解開' : '付 NT$' + TALISMAN_PRICE + ' 後，下一個節氣解開')) + '</div></div></div>';
  }
  function resEnd() {
    return '<div class="res-end" style="display:flex;flex-direction:column;align-items:center;gap:22px">' +
      '<a class="zf-btn primary md" href="' + BOOK_URL + '" data-wc-open>' + ic('calendar-heart', 'thin') + '預約老師</a>' +
      '<button onclick="askAnother()" style="all:unset;cursor:pointer;font-family:var(--font-serif);font-size:15.5px;color:var(--rose-600);border-bottom:1px solid var(--rose-200);padding-bottom:3px">換一件事重新問</button></div>';
  }
  window.viewResult = function () {
    var R = STATE.result || {}, T = R.tarotSrv, s = TS.state;
    if (!T || !s || !T.talismans || !T.talismans.length) { setTimeout(function () { go('landing'); }, 0); return ''; }
    var paid = STATE.paid || R.purchased, q = askLabel(), h;
    if (paid) {
      /* 付費後：同 viewReportPaid（靈符卡在最上面，完整解讀用網站同一張付費卡） */
      h = '<div class="summary"><span class="eyebrow"><span class="dot"></span>已拿到靈符解方</span><h1 class="q">' + (LOVE ? '你的完整感情解讀' : '你的完整居家解讀') + '</h1>' +
        '<p class="sum-ask" style="margin:24px 0 10px">你問的是「' + esc(q) + '」</p>' +
        '<div style="margin-top:22px">' + fuHero(T, true) + '</div></div>';
      h += block('完整解讀', '', paywall(true));
      h += block('你的命理檔案', '', profileCard(true));
      h += block('你的分靈體', spiritPeriod(), spiritCard(true));   /* 10/22 第 3 批（三 13）：陪伴期 M/D 至 M/D */   /* 2026-10-18（發片前走查）：原本只在還沒有分靈體時畫，生成完整區消失；改成一律畫，生成中／已生成由 spiritCard 處理（同網站付費頁） */
      if (T.talismans[1]) h += block('第二張靈符', '靈符會照下面的日期開放。開了就長按圖片存起來，設成手機桌布。', fuSecond(T, true), true);
      h += resEnd();
      return '<main class="shell" style="max-width:820px">' + h + '</main>';
    }
    h = '<div class="summary"><span class="eyebrow"><span class="dot"></span>為你讀好了</span><h1 class="ff-main">' +
      (LOVE ? (lvSingle() ? '這組牌，說的是你現在的桃花' : '這組牌，說的是你們現在的關係') : homeHead('這組牌')) + '</h1>';
    if (HOME) h += '<p class="lede" style="margin:10px 0 4px">剛搬進去，人和房子都要磨合。先看看這組牌怎麼說。</p>';
    if (LOVE) h += (lvSingle()
      ? '<p class="lede" style="margin:10px 0 4px">可能是機會來了你沒注意，也可能是上一段還沒放下。先看看你的感情現在走到哪裡。</p>'
      : '<p class="lede" style="margin:10px 0 4px">明明彼此在意，卻一直停在原地。先別急著問結果，看看你們現在卡在哪。</p>');
    h += '<p class="sum-ask" style="margin:24px 0 10px">你問的是「' + esc(q) + '」</p>';
    h += '<div style="margin-top:22px">' + fuHero(T, false) + '</div>';
    if (R.summary) h += '<div class="sum-body">' + md(R.summary) + '</div>';
    h += '</div>';
    h += '<div class="banner"><div class="bimg" style="background-image:url(/assets/flow-banner-top.jpg),linear-gradient(135deg,var(--rose-100),var(--clay-200))"></div><div class="cap"><span>慢慢看，不用急。</span></div></div>';
    h += block('完整解讀與你的靈符', (LOVE ? (lvSingle() ? '看懂你現在的桃花，也看看接下來能做什麼。' : '看懂這段感情，也看看接下來能做什麼。') : '短的看完了，接著看怎麼做。'),
      fuSecond(T, false) + '<div style="margin-top:' + (T.talismans[1] ? 20 : 0) + 'px">' + tarotPaywall(T) + '</div>', true);
    h += blogSection();
    h += socialCta();
    h += resEnd();
    return '<main class="shell" style="max-width:820px">' + h + '</main>';
  };
  var _askAnother = window.askAnother;
  window.askAnother = function () { resetDraw(); _askAnother(); if (LOVE) STATE.text = '我想為現在這段感情抽一組牌，先看看我們目前的狀況。'; };

  /* 剛送出等解讀逾時：這一局已經建好了（有 log_id 與 k）→ 留在同一局給「再讀一次」，不要退回「你的牌」讓他重送（Astra front-r1 #1） */
  var _pollGiveUp = window.pollGiveUp;
  window.pollGiveUp = function (msg, kind) { if (STATE.reportLogId && STATE.k) STATE.reportMode = true; _pollGiveUp(msg, kind); };

  /* render() 之後掛抽牌區與靈符卡 */
  var _render = window.render;
  window.render = function () { _render(); afterRender(); };
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (TS.mount && !(TS.state && (TS.state.st === 'shuffle' || TS.state.st === 'deal'))) renderStage(); fitFu(); }, 150); });

  /* 開機（同網站 boot 的報告分支）：付款回跳、重新整理帶 ?log_id=&k= 或「開了付款頁」留下的那一局 → 讀結果；其餘從落地頁開始。
     回訪預填（提醒信 ?ret=）這版先不接 */
  (function tarotBoot() {
    /* 2026-10-23 付費版範例頁（/demo/tarot）：不開機（不量測、不打後端），只把還原牌局、抽牌區交給 paid-demo.js */
    if (document.body.hasAttribute('data-demo')) {
      window.TarotDemo = { restore: restoreFromServer, box: function () { return tsBox('tsRes'); }, mount: function () { mountStage('tsRes', 'result'); } };
      return;
    }
    /* 量測：ViewContent＝進到塔羅漏斗（2026-10-13 恢復量測；名稱分開，好跟水鏡版 love／home-gua 比） */
    try { var cn = HOME ? 'home-tarot' : 'love-tarot'; if (window.fbq) fbq('track', 'ViewContent', { content_name: cn }); if (window.gtag) gtag('event', 'view_item', { item_name: cn }); } catch (e) {}
    var p = new URLSearchParams(location.search), rid = p.get('log_id') || '';
    var kk = p.get('k') || (location.hash.match(/[#&]k=([a-f0-9]{24})/) || [])[1] || '', pending = '', pendingPath = '';
    try { pending = sessionStorage.getItem('winds_pending_log_id') || ''; pendingPath = sessionStorage.getItem('winds_pending_path') || ''; sessionStorage.removeItem('winds_pending_log_id'); sessionStorage.removeItem('winds_pending_path'); } catch (e) {}
    if (pending && pendingPath && pendingPath !== location.pathname) pending = '';
    /* 2026-10-21 從 LINE 登入回來（?draft=）：同一個瀏覽器接回答到信箱題的那一局 */
    var dr = p.get('draft') || '';
    if (/^[a-f0-9]{32}$/.test(dr) && !rid && window.ffDraftResume && ffDraftResume(dr)) return;
    var id = rid || pending;
    /* 2026-10-17（Astra 完整驗收 #4）：先接回網站 Google 登入（有 k 也要接）——LINE 卦的舊 k 停用時才有登入可以接手 */
    try { var _g0 = localStorage.getItem('winds_google_token') || ''; if (_g0 && window.adoptGoogleToken) adoptGoogleToken(_g0); } catch (e) {}
    if (id) {
      STATE.k = kk || recallK(id) || '';
      /* 網址帶的是一般 k（付款回跳），這台裝置另存了收碼換到的本人 k → 帳號資料被遮時換那把（同網站 boot；Astra front-r1 #2） */
      if (kk) { var _sk = recallK(id); if (_sk && _sk !== kk) STATE.kAlt = _sk; }
      if (!STATE.k) { try { if (localStorage.getItem('winds_ff_log') === String(id)) STATE.k = localStorage.getItem('winds_ff_k') || ''; } catch (e) {} }
      /* 2026-10-17 帳號合併：沒有 k 但網站有登入（另一個帳號的卦、會員中心「我的占卜紀錄」點進來）→ 用登入讀這一局 */
      if (STATE.k || (window.loggedIn && loggedIn())) { STATE.reportMode = true; STATE.step = 'interpreting'; render(); pollStatus(id); return; }
    }
    render();
  })();
  cardsReady.catch(function () { showFfErr('牌載入失敗，請重新整理。'); });
})();
