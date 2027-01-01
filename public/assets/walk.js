/* 「附近走走」：主站用，幫客人找附近可以走走的地方，按一下用手機的地圖打開（2027-01-02 老師：「附近走走平常都能點」）。
 *   ZFWalk.open({good: true})  打開視窗；good＝這陣子比較順的日子，文字改成去說聲謝謝
 * 第一版放一百年以上的古廟和教堂。名單在 walk-places.json，打開視窗才下載；要加別種地點，在名單的 kinds 加一種、places 加資料就好。
 * 位置：整份名單下載到客人的裝置，距離在裝置上算。選的縣市和行政區只記在 localStorage，定位的座標用完就丟，都不送回我們這裡。
 * 地圖：只是連結，不用金鑰。蘋果的裝置給 Apple 和 Google 兩個選擇，其他只給 Google。 */
(function () {
  'use strict';
  if (window.ZFWalk) return;
  var KEY = 'winds_walk', FAR = 30, STEP = 5;   /* FAR：幾公里內算附近；STEP：一次列幾處 */

  /* 視窗外框、關閉鈕同「想靜一靜」（today.astro 的 .td-dlg），下拉和按鈕用 DS 的 zf-select、zf-btn、zf-chip */
  var CSS = '.zf-walk{box-sizing:border-box;width:min(420px,calc(100vw - 40px));max-width:none;max-height:calc(100dvh - 32px);overflow:auto;margin:auto;padding:20px 24px 24px;border:0;border-radius:var(--radius-lg);background:var(--surface-card);color:var(--text-primary);text-align:left;box-shadow:var(--shadow-lg)}' +
    '.zf-walk::backdrop{background:var(--scrim,rgba(46,40,35,.34))}' +
    '.zf-walk [hidden]{display:none}' +
    '.zf-walk h2{margin:0 44px;font-family:var(--font-serif);font-size:21px;font-weight:500;line-height:1.4;text-align:center;outline:none}' +
    '.zf-walk-x{position:absolute;top:12px;right:12px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:none;border:0;border-radius:999px;color:var(--text-secondary);font-size:18px;cursor:pointer}' +
    '.zf-walk-p{margin:8px 0 16px;font-family:var(--font-serif);font-weight:var(--w-light);font-size:var(--t-body);line-height:var(--lh-body);color:var(--text-secondary);text-align:center;text-wrap:balance}' +
    '.zf-walk .zf-btn{width:100%;box-sizing:border-box;margin-top:12px}' +
    '.zf-walk-w{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0 8px;min-height:44px;font-family:var(--font-sans);font-size:14px;color:var(--text-secondary)}' +
    '.zf-walk-w button{flex:none;min-height:44px;padding:0;background:none;border:0;font:inherit;color:var(--accent-press);cursor:pointer}' +
    '.zf-walk-k{display:flex;gap:8px;margin-bottom:16px}' +
    '.zf-walk-l{list-style:none;margin:0;padding:0}' +
    '.zf-walk-l li{display:flex;gap:12px;padding:12px 0 4px;border-top:1px solid var(--border-soft)}' +
    '.zf-walk-l li > i{flex:none;align-self:flex-start;font-size:22px;line-height:24px;color:var(--accent-press)}' +
    '.zf-walk-l li > div{flex:1;min-width:0}' +
    '.zf-walk-l b{display:block;font-family:var(--font-sans);font-size:16px;font-weight:400;line-height:24px}' +
    '.zf-walk-l span{display:block;font-family:var(--font-sans);font-size:14px;line-height:1.6;color:var(--text-secondary);overflow-wrap:anywhere}' +
    '.zf-walk-l em{display:inline-block;font-style:normal}' +
    '.zf-walk-m{display:flex;gap:24px}' +
    '.zf-walk-m a{display:flex;align-items:center;gap:4px;min-height:44px;font-family:var(--font-sans);font-size:14px;color:var(--accent-press);text-decoration:none}' +
    '.zf-walk-s{margin:12px 0 0;padding-top:12px;border-top:1px solid var(--border-soft);font-family:var(--font-sans);font-size:var(--t-caption);line-height:1.7;color:var(--text-secondary);text-wrap:pretty}' +
    '.zf-walk :is(.zf-walk-x,.zf-walk-w button,.zf-walk-m a):focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--radius-xs)}' +
    '@media(max-width:760px){.zf-walk{padding:20px 20px 24px}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ county: pick.county, town: pick.town, kind: pick.kind })); } catch (e) {} }
  function km(a, b, c, d) {
    var r = Math.PI / 180, x = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2);
    return 12742 * Math.asin(Math.sqrt(x));
  }
  /* iPad 也自稱 Macintosh；這三種都有 Apple 地圖 */
  var APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  function maps(p) {
    var where = encodeURIComponent(p.name + ' ' + p.county + p.town + p.addr);   /* 用名稱加地址找，不釘座標：公開資料的座標有些差一兩公里 */
    var g = 'https://www.google.com/maps/search/?api=1&query=' + where;
    var a = 'https://maps.apple.com/?q=' + where;
    return (APPLE ? [['Apple 地圖', a]] : []).concat([['Google 地圖', g]]);
  }

  var data = null, box = null, good = false, pick = { county: '', town: '', kind: '' }, here = null, count = STEP, say = '';
  function $(k) { return box.querySelector('[data-w="' + k + '"]'); }

  function load() {
    if (data) return Promise.resolve(data);
    return fetch('/assets/walk-places.json').then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(function (d) {
      d.places = d.places.map(function (v) { var o = {}; d.fields.forEach(function (f, i) { o[f] = v[i]; }); return o; });
      return (data = d);
    });
  }
  function area() { return (data.areas[pick.county] || []).filter(function (x) { return x[0] === pick.town; })[0]; }

  function build() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('dialog');
    box.className = 'zf-walk'; box.setAttribute('aria-labelledby', 'zfWalkH');
    box.innerHTML = '<button type="button" class="zf-walk-x" data-w="x" aria-label="關閉"><i class="ph ph-x" aria-hidden="true"></i></button><h2 id="zfWalkH" tabindex="-1"></h2><div data-w="body" aria-live="polite"></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('[data-w="x"]')) { box.close(); return; }
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-kind')) { pick.kind = b.getAttribute('data-kind'); count = STEP; save(); list(); $('kinds').querySelector('[aria-pressed="true"]').focus(); }
      else if (b.hasAttribute('data-change')) { say = ''; ask(); }
      else if (b.hasAttribute('data-more')) { var n = count; count += STEP; list(); var a = box.querySelectorAll('.zf-walk-l li')[n]; if (a) a.querySelector('a').focus(); }
      else if (b.hasAttribute('data-go')) { here = null; count = STEP; save(); list(); top(); }
      else if (b.hasAttribute('data-gps')) gps(b);
      else if (b.hasAttribute('data-again')) start();
    });
    box.addEventListener('change', function (e) {
      if (e.target === $('county')) { pick.county = e.target.value; pick.town = ''; ask(); $('county').focus(); }
      else if (e.target === $('town')) { pick.town = e.target.value; box.querySelector('[data-go]').disabled = !pick.town; }
    });
  }
  function top() { box.scrollTop = 0; box.querySelector('h2').focus({ preventScroll: true }); }

  /* 選地方 */
  function options(list, now, first) { return '<option value="">' + first + '</option>' + list.map(function (x) { return '<option' + (x === now ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
  function select(k, label, inner, off) { return '<span class="zf-select-wrap"><select class="zf-select" data-w="' + k + '" aria-label="' + label + '"' + (off ? ' disabled' : '') + '>' + inner + '</select><i class="ph ph-caret-down caret" aria-hidden="true"></i></span>'; }
  function ask() {
    $('body').innerHTML = '<p class="zf-walk-p">' + (good ? '這陣子比較順，找間附近的百年古廟或教堂，謝謝一路的照顧。' : '你在哪裡？幫你找附近的百年古廟和教堂。') + '</p>' +
      '<div class="zf-select-row">' + select('county', '縣市', options(Object.keys(data.areas), pick.county, '縣市')) +
      select('town', '行政區', options((data.areas[pick.county] || []).map(function (x) { return x[0]; }), pick.town, '行政區'), !pick.county) + '</div>' +
      '<button type="button" class="zf-btn primary lg" data-go' + (pick.town ? '' : ' disabled') + '>看附近有哪些</button>' +
      (navigator.geolocation ? '<button type="button" class="zf-btn secondary lg" data-gps>用現在的位置找</button>' : '') +
      '<p class="zf-walk-s">' + (say ? esc(say) + '<br />' : '') + '你選的地方只記在這台裝置，我們不會收到。</p>';
  }
  function gps(b) {
    b.disabled = true; b.textContent = '正在找你的位置…';
    navigator.geolocation.getCurrentPosition(function (p) {
      here = [p.coords.latitude, p.coords.longitude]; count = STEP; list(); top();
    }, function (e) {
      say = e.code === 1 ? '沒有打開定位也沒關係，選縣市和行政區就好。' : '現在找不到你的位置，先選縣市和行政區。';
      ask();
    }, { timeout: 10000, maximumAge: 300000 });
  }

  /* 附近的地方，近的排前面 */
  function list() {
    var at = here || area().slice(1);
    var near = data.places.filter(function (p) { return !pick.kind || p.kind === pick.kind; })
      .map(function (p) { return { p: p, d: km(at[0], at[1], p.lat, p.lng) }; })
      .filter(function (x) { return x.d <= FAR; }).sort(function (a, b) { return a.d - b.d; });
    var kinds = [['', '都可以']].concat(data.kinds.map(function (k) { return [k, k]; }));
    $('body').innerHTML = '<div class="zf-walk-w"><span>' + (here ? '你現在的位置附近' : esc(pick.county + pick.town) + '附近') + '</span><button type="button" data-change>換地方</button></div>' +
      '<div class="zf-walk-k" role="group" aria-label="想去哪一種" data-w="kinds">' + kinds.map(function (k) { return '<button type="button" class="zf-chip sm" data-kind="' + esc(k[0]) + '" aria-pressed="' + (pick.kind === k[0]) + '">' + esc(k[1]) + '</button>'; }).join('') + '</div>' +
      (near.length ? '<ul class="zf-walk-l">' + near.slice(0, count).map(item).join('') + '</ul>' +
        (near.length > count ? '<button type="button" class="zf-btn secondary lg" data-more>再看幾處</button>' : '')
        : '<p class="zf-walk-p">附近 ' + FAR + ' 公里內，還沒有查得到年代的百年' + (pick.kind ? esc(pick.kind) : '古廟或教堂') + '。' + (good ? '在心裡說聲謝謝，也很好。' : '換個地方看看？') + '</p>') +
      '<p class="zf-walk-s">年代查自' + esc(data.credit) + '的公開資料，距離是大概的直線距離。開放時間請先看地圖，教堂平日不一定開門。</p>';
  }
  /* 放不下就整段換到下一行，不讓最後一行只剩一個字 */
  function keep(t) { return '<em>' + esc(t) + '</em>'; }
  function item(x) {
    var p = x.p;
    return '<li><i class="ph-thin ph-map-pin" aria-hidden="true"></i><div><b>' + esc(p.name) + '</b><span>' + p.year.split('，').map(keep).join('，') + '</span><span>' + esc(p.town + p.addr) + '，' + keep(x.d < 1 ? '1 公里內' : '約 ' + Math.round(x.d) + ' 公里') + '</span>' +
      '<div class="zf-walk-m">' + maps(p).map(function (m) { return '<a href="' + esc(m[1]) + '" target="_blank" rel="noopener noreferrer" aria-label="在 ' + m[0] + '打開' + esc(p.name) + '">' + m[0] + '<i class="ph ph-arrow-square-out" aria-hidden="true"></i></a>'; }).join('') + '</div></div></li>';
  }

  function start() {
    $('body').innerHTML = '<p class="zf-walk-p">正在找…</p>';
    load().then(function () {
      var s = read();
      pick = { county: data.areas[s.county] ? s.county : '', town: s.town || '', kind: data.kinds.indexOf(s.kind) < 0 ? '' : s.kind };
      if (area()) list(); else { pick.town = ''; ask(); }
      box.scrollTop = 0;
    }).catch(function () {
      $('body').innerHTML = '<p class="zf-walk-p">名單暫時讀不到，等一下再試一次。</p><button type="button" class="zf-btn secondary lg" data-again>再試一次</button>';
    });
  }
  window.ZFWalk = { open: function (opt) {
    if (!box) build();
    good = !!(opt && opt.good); here = null; count = STEP; say = '';
    box.querySelector('h2').textContent = good ? '去說聲謝謝' : '附近走走';
    if (!box.open) box.showModal();
    start();
  } };
})();
