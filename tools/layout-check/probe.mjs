// 在頁面裡跑的量測。回傳內容左右線、按鈕高度、對比，和不合規則的地方。規則寫在 README.md。
export const probe = function (o) {
  const W = innerWidth, issues = [], say = (k, t) => { if (issues.length < 25 && !issues.some(x => x.k === k && x.t === t)) issues.push({ k, t }); };
  const r1 = (n) => Math.round(n * 10) / 10, txt = (e) => (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || e.className || '').toString().trim().replace(/\s+/g, ' ').slice(0, 16);
  const cs = (e) => getComputedStyle(e);
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (e.checkVisibility) return e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }); return cs(e).visibility !== 'hidden'; };
  const chrome = (e) => e.closest('header.zf-nav,nav.zf-nav,.zf-nav,footer,.zf-footer,.zf-drawer,.zc-nav,[data-chrome]') && !(o.scope && e.closest(o.scope));
  const fixed = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const p = cs(x).position; if (p === 'fixed' || p === 'sticky') return !(o.scope && x.closest(o.scope)); const ov = cs(x).overflowX; if ((ov === 'auto' || ov === 'scroll') && x.scrollWidth > x.clientWidth + 2) return true; } return false; };   // 橫向滑動列裡面的不算
  const root = (o.scope && document.querySelector(o.scope)) || document.body;
  const all = (q) => [...root.querySelectorAll(q)].filter(e => vis(e) && !chrome(e) && !fixed(e));
  const CARD = '.zf-card,.zf-facts,.hc-card,.tc,.sd-book,[class$="-card"],[class*="-card "]' + (o.outer ? ',' + o.outer : ''), BTN = 'a.zf-btn,button.zf-btn,.zfbtn,a.btn,button.btn,.lw-btn,.wrap>button', FIELD = '.zf-input,.zf-textarea,.zf-select-wrap,.bw-fld input,.bw-fld textarea,input[type=text],input[type=tel],input[type=email],textarea,select';
  const cards = all(CARD), btns = all(BTN), fields = all(FIELD).filter(e => !e.parentElement.closest('.zf-select-wrap'));
  const box = (e) => e.getBoundingClientRect(), inCard = (e) => e.parentElement.closest(CARD);

  // 1. 左右兩條線：最外層的卡片、滿版按鈕、輸入框
  const M = W < (o.tablet || 761) ? 20 : 32, outer = [...cards, ...btns, ...fields].filter(e => !inCard(e)).map(e => ({ e, r: box(e) })).filter(x => x.r.width > 60);
  const lines = [['滿版', M, W - M], ['內容 1056', Math.max(M, (W - 1056) / 2), W - Math.max(M, (W - 1056) / 2)], ['填表 656', Math.max(M, (W - 656) / 2), W - Math.max(M, (W - 656) / 2)]];
  const cnt = (a) => { const m = new Map(); for (const v of a) { const k = Math.round(v); m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((x, y) => y[1] - x[1])[0]?.[0]; };
  const wide = outer.filter(x => x.r.width > Math.min(W - 2 * M, 656) * .8);
  let L = cnt((wide.length ? wide : outer).map(x => x.r.left)), R = cnt((wide.length ? wide : outer).map(x => x.r.right));
  const near = (a, b, lo = 1, hi = 14) => { const d = Math.abs(a - b); return d > lo && d <= hi; };   // 差一點點才是「沒切齊」；差很多是另一欄
  if (L != null && !o.big) {
    /* 左邊要踩在規定的線上；右邊可以是半欄（同一列還有別的），但不能超過那條右線 */
    const okL = lines.some(([, a, b]) => Math.abs(a - L) <= 1 && outer.every(x => x.r.right <= b + 1 || x.r.left > b || near(x.r.right, b, 1, 14)));
    if (o.column !== 'free' && !okL && wide.length) say('左右線不在規定的位置', `內容從 ${r1(L)} 開始，應該是 ${[...new Set(lines.map(([n, a, b]) => `${r1(a)}–${r1(b)}（${n}）`))].join('或')}`);
    for (const { e, r } of outer) { if (near(r.left, L)) say('左邊沒切齊', `「${txt(e)}」${r1(r.left)}，其他在 ${L}`); if (near(r.right, R) && r.width > (R - L) * .3) say('右邊沒切齊', `「${txt(e)}」${r1(r.right)}，其他在 ${R}`); if (r.right > W - 1 || r.left < 1) if (r.width < W - 4) say('貼到螢幕邊', `「${txt(e)}」${r1(r.left)}–${r1(r.right)}`); }
    // 卡片裡面：滿版按鈕和輸入框也要同兩條線
    for (const c of cards) { const kids = [...btns, ...fields].filter(e => inCard(e) === c).map(e => ({ e, r: box(e) })).filter(x => x.r.width > c.clientWidth * .6); if (kids.length < 2) continue; const l = cnt(kids.map(x => x.r.left)), rr = cnt(kids.map(x => x.r.right)); for (const { e, r } of kids) if (near(r.left, l) || near(r.right, rr)) say('卡片裡沒切齊', `「${txt(e)}」${r1(r.left)}–${r1(r.right)}，其他 ${l}–${rr}`); }
  }
  // 頁首和頁尾的左線，要跟滿版內容同一條
  if (o.column !== 'free' && !o.scope && L != null && wide.length && W < 1100 && Math.abs(L - lines[2][1]) > 1) for (const [n, q] of [['頁首', '.zf-nav-row'], ['頁尾', '.zf-footer-in']]) { const e = document.querySelector(q); if (e && vis(e)) { const x = box(e).left + parseFloat(cs(e).paddingLeft); if (near(x, L)) say(n + '跟內容沒切齊', `${n} ${r1(x)}，內容 ${L}`); } }
  // 2. 同一列的卡片等高
  const by = new Map(); for (const e of cards) { const p = e.parentElement; (by.get(p) || by.set(p, []).get(p)).push(e); }
  for (const [p, a] of by) if (/grid|flex/.test(cs(p).display)) for (let i = 1; i < a.length; i++) { const x = box(a[i - 1]), y = box(a[i]); if (a[i].className.split(' ')[0] === a[i - 1].className.split(' ')[0] && Math.abs(x.top - y.top) <= 2 && x.right <= y.left + 1 && Math.abs(x.height - y.height) > 1) say('同一列卡片不一樣高', `「${txt(a[i - 1])}」${r1(x.height)}、「${txt(a[i])}」${r1(y.height)}`); }
  // 3. 按鈕高度、字一行、圖示對齊、對比
  const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number), H = new Set(), C = new Set();
  const textRects = (e) => { const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; while (t.nextNode()) { if (!t.currentNode.textContent.trim() || !vis(t.currentNode.parentElement)) continue; const g = document.createRange(); g.selectNodeContents(t.currentNode); out.push(...g.getClientRects()); } return out.filter(r => r.width > 0); };
  const rowsOf = (rs) => { const tops = []; for (const r of rs) { const c = (r.top + r.bottom) / 2; if (!tops.some(t => Math.abs(t - c) < r.height * .6)) tops.push(c); } return tops.length; };
  for (const e of btns) {
    const r = box(e), cl = ' ' + e.className + ' ', want = / lg /.test(cl) ? 54 : / sm /.test(cl) ? 36 : / md /.test(cl) ? 44 : null, tr = textRects(e);
    if (/primary/.test(cl)) { H.add(r1(r.height)); const bg = rgb(cs(e).backgroundColor); if ((bg[3] ?? 1) > .98 && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !/disabled/.test(cl)) { const a = lum(bg), b = lum(rgb(cs(e).color)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); C.add(Math.round(k * 100) / 100); if (k < 4.5) say('按鈕字太淡', `「${txt(e)}」${k.toFixed(2)}，要 4.5`); } }
    if (/zf-btn|zfbtn/.test(cl) && want && !o.big && Math.abs(r.height - want) > 1 && rowsOf(tr) <= 1) say('按鈕高度不對', `「${txt(e)}」${r1(r.height)}，應該 ${want}`);
    if (rowsOf(tr) > 1 && cs(e).flexDirection !== 'column' && ![...e.children].some(x => x.tagName === 'SMALL' || cs(x).display === 'block')) say('按鈕字擠成兩行', `「${txt(e)}」`);
    if (e.scrollWidth > e.clientWidth + 2) say('按鈕字超出去', `「${txt(e)}」`);
    const ic = [...e.children].find(x => x.tagName === 'I' && vis(x)); if (ic && tr.length && rowsOf(tr) === 1) { const a = box(ic), t = tr.find(x => x.width > 4) || tr[0], d = (a.top + a.bottom) / 2 - (t.top + t.bottom) / 2; if (Math.abs(d) > 2.5) say('圖示跟字沒對齊', `「${txt(e)}」差 ${r1(d)}`); }
  }
  // 4. 標題、卡片上的句子不要最後一行只剩一個字
  for (const h of all('h1,h2,h3,.fc-line,.fc-foot>span,.wc-line,.wc-why,[class$="-sample"],.lede,[class$="-steps"] :is(span,p)')) { const g = document.createRange(), t = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), ch = []; while (t.nextNode()) for (let i = 0; i < t.currentNode.length; i++) { if (!t.currentNode.data[i].trim()) continue; g.setStart(t.currentNode, i); g.setEnd(t.currentNode, i + 1); const b = g.getBoundingClientRect(); if (b.height) ch.push([b.top, t.currentNode.data[i]]); } if (ch.length < 3) continue; const last = ch.at(-1)[0], n = ch.filter(c => Math.abs(c[0] - last) < 6 && !/[，。？！、]/.test(c[1])).length; if (ch.some(c => c[0] < last - 6) && n === 1) say(/^H/.test(h.tagName) ? '標題掉一個字' : '句子掉一個字', `「${txt(h)}」`); }
  // 4b. 內文也要看（pages.json 寫 text: true）：每一段字，最後一行不要只剩一個字
  if (o.text && !o.big) { const seen = new Map(), t = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (t.nextNode()) { const n = t.currentNode; let e = n.parentElement; if (!n.data.trim() || !vis(e) || chrome(e) || e.closest('button,.zf-btn,select,dialog')) continue; while (/^inline/.test(cs(e).display) && e.parentElement) e = e.parentElement; (seen.get(e) || seen.set(e, []).get(e)).push(n); }
    for (const [e, ns] of seen) { const g = document.createRange(), ch = []; for (const n of ns) for (let i = 0; i < n.length; i++) { if (!n.data[i].trim()) continue; g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); if (b.height) ch.push([b.top + b.height / 2, n.data[i]]); } if (ch.length < 3) continue; const y = Math.max(...ch.map(c => c[0])), last = ch.filter(c => Math.abs(c[0] - y) < 9); if (last.length < ch.length && last.filter(c => !/[，。？！、；：」）]/.test(c[1])).length === 1) say('內文掉一個字', `「${txt(e)}」最後一行「${last.map(c => c[1]).join('')}」`); } }
  // 5. 卡片樣式：圓角 20、細框、不要光暈
  for (const c of cards) if (c.matches('.zf-card')) { const s = cs(c); if (Math.abs(parseFloat(s.borderTopLeftRadius) - 20) > .5) say('卡片圓角不是 20', `「${txt(c)}」${s.borderTopLeftRadius}`); if (parseFloat(s.borderTopWidth) > 1.5) say('卡片框太粗', `「${txt(c)}」${s.borderTopWidth}`); if (/(^|, )rgba?\([^)]+\) 0px 0px 0px [2-9]/.test(s.boxShadow)) say('卡片有光暈', `「${txt(c)}」`); }
  // 6. 超出畫面、字被切掉
  if (document.documentElement.scrollWidth > W + 1) { const e = [...document.querySelectorAll('body *')].find(e => vis(e) && box(e).right > W + 1 && !fixed(e)); say('整頁可以左右晃', `寬 ${document.documentElement.scrollWidth}${e ? `，「${txt(e)}」` : ''}`); }
  for (const e of all('p,span,b,h1,h2,h3,li,a,button')) if (!e.children.length && cs(e).overflowX === 'hidden' && cs(e).textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 20) say('字被切掉', `「${txt(e)}」`);
  return { L: L ?? null, R: R ?? null, btnH: [...H].sort((a, b) => a - b).slice(0, 5), contrast: [...C].sort((a, b) => a - b).slice(0, 3), issues };
}.toString();
