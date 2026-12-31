/* 想不開的客人先關心：主站、五個子站、LINE 裡的頁面共用同一支（老師 2027-01-01「想不開的客人，全站先改」）。
 * 字和電話一律用後端給的 care_card（cloudflare-worker/src/care-gate.ts），這裡只畫畫面；改字、改電話改後端那一份。
 * 視窗的樣子跟「確認生辰」那個小視窗（birth-fields.css .bf-ask）逐值一樣：手機從下面滑上來，電腦置中；按鈕用 DS 的 zf-btn。
 *   ZFCare.show(card, onClose)  打開視窗
 *   ZFCare.html(card, {back})   直接排在頁面裡（占卜結果頁）
 *   ZFCare.note(text)           結果最前面那句關心或安撫，電話可以直接按（DS 的 zf-notice）
 *   ZFCare.check(text, extra)   先問後端這段字要不要先關心。只看不存；問不到就當沒事，送出時後端會再看一次
 * 不送任何追蹤事件、不把客人寫的字存進瀏覽器。 */
(function () {
  'use strict';
  if (window.ZFCare) return;
  var API = window.WINDS_CARE_API || 'https://api.winds.tw/care-check';

  var CSS = '.zf-care-w{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;padding:32px;background:var(--scrim,rgba(28,22,20,.5))}' +
    '.zf-care-w>div{outline:none;width:100%;max-width:420px;box-sizing:border-box;max-height:calc(100vh - 64px);max-height:calc(100dvh - 64px);overflow:auto;padding:32px 32px 28px;border-radius:var(--radius-lg);background:var(--surface-card);box-shadow:var(--shadow-lg)}' +
    '.zf-care{text-align:left;color:var(--text-primary);letter-spacing:normal}' +
    '.zf-care h2{margin:0;font-family:var(--font-serif);font-size:21px;font-weight:500;line-height:1.4;text-align:center;text-wrap:balance;color:var(--text-primary)}' +
    '.zf-care p{margin:12px 0 0;font-family:var(--font-serif);font-size:16px;font-weight:400;line-height:1.8;color:var(--text-secondary);word-break:normal;overflow-wrap:anywhere;text-wrap:pretty}' +
    '.zf-care p.q{margin-top:16px;font-weight:500;color:var(--text-primary)}' +
    /* 按鈕、提示框逐值同 ds.css（LINE 裡的頁面沒有載 zf-ds.css，這裡自己帶） */
    '.zf-care .zf-btn{align-items:center;justify-content:center;gap:8px;box-sizing:border-box;width:100%;margin:0;min-height:54px;padding:15px 20px;border:1px solid transparent;border-radius:var(--radius-pill);font-family:var(--font-serif);font-weight:500;letter-spacing:.04em;line-height:1;cursor:pointer;text-decoration:none}' +
    '.zf-care .zf-btn.primary{background:var(--accent);box-shadow:var(--shadow-sm)}.zf-care .zf-btn.primary:hover{background:var(--accent-hover)}' +
    '.zf-care .zf-btn.quiet{background:transparent;color:var(--accent-press);font-size:var(--t-body,16px)}.zf-care .zf-btn.quiet:hover{background:var(--accent-quiet)}' +
    '.zf-care .zf-btn.call{display:flex;margin-top:20px;font-size:var(--t-body-lg,17px);color:var(--text-on-accent);text-decoration:none}' +
    '.zf-care .zf-btn.call svg{width:20px;height:20px}' +
    '.zf-care .zf-btn.back{display:flex;margin-top:8px;min-height:44px;padding:11px 22px}' +
    '.zf-care svg{flex:none;fill:currentColor}' +
    '.zf-care-l{list-style:none;margin:16px 0 0;padding:0;border:1px solid var(--border-soft);border-radius:var(--radius-md);overflow:hidden;background:var(--surface-card)}' +
    '.zf-care-l li{margin:0;padding:0}.zf-care-l li+li a{border-top:1px solid var(--border-soft)}' +
    '.zf-care-l a{display:flex;align-items:center;gap:12px;min-height:60px;box-sizing:border-box;padding:8px 16px;color:var(--text-primary);text-decoration:none}' +
    '.zf-care-l a:hover{background:var(--accent-quiet);text-decoration:none}' +
    '.zf-care-l a:focus-visible,.zf-care .zf-btn:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--accent)}' +
    '.zf-care-l span{flex:1 1 auto;min-width:0;font-family:var(--font-serif);font-size:16px;font-weight:500;line-height:1.4}' +
    '.zf-care-l small{display:block;margin-top:2px;font-family:var(--font-sans);font-size:13px;font-weight:400;line-height:1.4;color:var(--text-secondary)}' +
    '.zf-care-l b{flex:none;font-family:var(--font-serif);font-size:18px;font-weight:500;line-height:1;color:var(--accent-press);font-variant-numeric:tabular-nums}' +
    '.zf-care-l svg{width:18px;height:18px;color:var(--accent-press)}' +
    '.zf-care p.h{margin-top:12px;font-family:var(--font-sans);font-size:13px;line-height:1.6;color:var(--text-secondary)}' +
    '.zf-care-note{display:flex;margin:0 0 20px;padding:14px 16px;border:1px solid var(--border-accent);border-radius:var(--radius-md);background:var(--surface-tint);color:var(--text-primary);text-align:left;box-sizing:border-box}' +
    '.zf-care-note .zf-notice-body{flex:1 1 auto;min-width:0;font-family:var(--font-serif);font-size:16px;font-weight:400;line-height:1.75;text-wrap:pretty}' +
    '.zf-care-note a,.zf-care-tel{color:var(--accent-press);text-decoration:underline;text-underline-offset:2px;white-space:nowrap}' +
    '@media(max-width:760px){.zf-care-w{align-items:flex-end;padding:0}.zf-care-w>div{max-width:none;max-height:92vh;max-height:92dvh;padding:24px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:var(--radius-lg) var(--radius-lg) 0 0}}';
  var PHONE = '<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M222.4 158.5 175.3 137.4a16 16 0 0 0-15.2 1.4 8 8 0 0 0-.7.6l-24.4 20.7c-15.4-7.5-31.3-23.3-38.8-38.5l20.8-24.7a6 6 0 0 0 .6-.8 16 16 0 0 0 1.3-15.1L97.5 33.6a16 16 0 0 0-16.7-9.5A56.3 56.3 0 0 0 32 80c0 79.4 64.6 144 144 144a56.3 56.3 0 0 0 55.9-48.8 16 16 0 0 0-9.5-16.7Z"/></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(s) { return String(s || '').replace(/[^0-9]/g, ''); }
  function css() { if (!document.head || document.getElementById('zfCareCss')) return; var s = document.createElement('style'); s.id = 'zfCareCss'; s.textContent = CSS; document.head.appendChild(s); }

  function html(card, opt) {
    css();
    var p = (card && card.phones) || [], first = p[0], L = (card && card.lines) || [];
    return '<div class="zf-care"><h2 id="zfCareT">' + esc(card.title) + '</h2>' +
      L.map(function (t, i) { return '<p' + (i ? '' : ' class="q"') + '>' + esc(t) + '</p>'; }).join('') +
      (first ? '<a class="zf-btn primary lg call" href="tel:' + num(first.tel) + '">' + PHONE + '<span>打 ' + esc(first.tel) + ' ' + esc(first.name) + '</span></a>' +
        '<p class="h" style="text-align:center">' + esc(first.note) + '</p>' : '') +
      '<ul class="zf-care-l">' + p.slice(1).map(function (x) {
        return '<li><a href="tel:' + num(x.tel) + '"><span>' + esc(x.name) + '<small>' + esc(x.note) + '</small></span><b>' + esc(x.tel) + '</b>' + PHONE + '</a></li>';
      }).join('') + '</ul>' + (card.hours ? '<p class="h">' + esc(card.hours) + '</p>' : '') +
      (opt && opt.back ? '<button type="button" class="zf-btn quiet md back" data-care-x>' + esc(opt.back) + '</button>' : '') + '</div>';
  }

  var open = null;
  function show(card, onClose) {
    if (!card) return;
    if (open) open(true);
    var w = document.createElement('div'), was = document.activeElement, ov = document.documentElement.style.overflow;
    w.className = 'zf-care-w';
    w.innerHTML = '<div role="alertdialog" aria-modal="true" aria-labelledby="zfCareT" tabindex="-1">' + html(card, { back: card.back || '關閉' }) + '</div>';
    document.body.appendChild(w); document.documentElement.style.overflow = 'hidden';
    var box = w.firstChild; box.focus({ preventScroll: true }); box.scrollTop = 0;
    function close(quiet) {
      if (!open) return; open = null; document.removeEventListener('keydown', key, true);
      w.remove(); document.documentElement.style.overflow = ov;
      if (was && was.isConnected && was.focus) was.focus({ preventScroll: true });
      if (onClose && quiet !== true) onClose();
    }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('a[href],button'), a = f[0], z = f[f.length - 1], n = document.activeElement;
      if (e.shiftKey && (n === a || n === box)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && n === z) { e.preventDefault(); a.focus(); }
    }
    w.querySelector('[data-care-x]').addEventListener('click', function () { close(); });
    document.addEventListener('keydown', key, true);
    open = close;
  }

  /* 句子裡的求助電話變成可以直接按 */
  function tel(s) { css(); return esc(s).replace(/(^|[^0-9])(1925|1995|1980|119|110)(?![0-9])/g, '$1<a class="zf-care-tel" href="tel:$2">$2</a>'); }
  function note(s) { return s ? '<div class="zf-notice zf-care-note" role="note"><div class="zf-notice-body">' + tel(s) + '</div></div>' : ''; }

  function check(text, extra) {
    var b = { text: String(text || '').slice(0, 4000) }; if (extra) for (var k in extra) b[k] = extra[k];
    if (!b.text.trim()) return Promise.resolve({ ok: true, care: false });
    var ask = fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }).catch(function () { return {}; });
    return Promise.race([ask, new Promise(function (r) { setTimeout(function () { r({}); }, 2500); })]);
  }

  css();
  window.ZFCare = { html: html, show: show, note: note, tel: tel, check: check };
})();
