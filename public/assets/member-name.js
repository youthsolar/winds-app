/* 姓名：姓、名兩格（2027-01-02 老師：「姓跟名要分开啊」，六站、LINE、CRM 都一樣）。規範：ai-divination docs/member-fields.md
 * 全站共用同一支。要放姓名，就用這裡的兩格，不要自己畫一格「姓名」（scripts/forms/check.mjs 會擋下建置）。
 * 這支檔在三個地方要一模一樣：winds-app public/assets/member-name.js、ai-divination liff/assets/member-name.js、
 * ai-divination decision-worker/src/name-fields.ts 的 NAME_FIELDS_JS。改的時候三份一起改，版本號（V）加一。
 *
 * ZFName.html({ id: [姓, 名], name: [姓, 名], cls, must, value: [姓, 名] })   兩格的 HTML（外框、標題由頁面放）；Astro 頁用 components/NameFields.astro
 * ZFName.set(外框, 姓, 名)       帶入會員資料：兩個都有、格子都空著才帶，不拼兩個人的
 * ZFName.read(外框, must)        { last, first, name }；must＝必填。只填一格、或必填沒填，就在格子下面寫清楚並回 null
 * ZFName.check(姓, 名, must)     只檢查，回要給客人看的話；沒問題回 ''
 * ZFName.join(姓, 名)            組成一串（顯示用）。中文連著寫，外文隔一格：Smith John
 * 複姓、外文姓名都照客人自己填的，不猜、不拆。
 */
(function (root) {
  var V = 1;
  if (root.ZFName && root.ZFName.V >= V) return;
  var MAX = [20, 30], LABEL = ['姓', '名'], AUTO = ['family-name', 'given-name'], HAN = /^[\u3400-\u9fff\uf900-\ufaff·．]+$/;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function trim(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function attr(k, v) { return v ? ' ' + k + '="' + esc(v) + '"' : ''; }
  function html(o) {
    o = o || {};
    var id = o.id || [], name = o.name || [], val = o.value || [];
    return '<div class="zf-name2" role="group" aria-label="姓名" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px">' + [0, 1].map(function (i) {
      return '<input type="text"' + attr('class', o.cls) + attr('id', id[i]) + attr('name', name[i]) + ' data-zn="' + i + '" maxlength="' + MAX[i] + '" placeholder="' + LABEL[i] + '" aria-label="' + LABEL[i] + '" autocomplete="' + AUTO[i] + '"' + attr('value', val[i]) + (o.must ? ' required' : '') + '>';
    }).join('') + '</div>';
  }
  function join(last, first) { var a = trim(last), b = trim(first); return a && b && !(HAN.test(a) && HAN.test(b)) ? a + ' ' + b : a + b; }
  function check(last, first, must) {
    var a = trim(last), b = trim(first);
    if (!a && !b) return must ? '姓和名都要填' : '';
    if (!a) return '姓也要填';
    if (!b) return '名也要填';
    if (/[<>]/.test(a + b)) return '姓名裡有不能用的符號，再看一下';
    return a.length > MAX[0] || b.length > MAX[1] ? '姓名太長了，再看一下' : '';
  }
  function els(box) { return [0, 1].map(function (i) { return box.querySelector('[data-zn="' + i + '"]'); }); }
  function set(box, last, first) {
    var e = els(box), a = trim(last), b = trim(first);
    if (!a || !b || e[0].value || e[1].value) return false;
    e[0].value = a; e[1].value = b; return true;
  }
  function read(box, must) {
    var e = els(box), a = trim(e[0].value), b = trim(e[1].value), msg = check(a, b, must), h = box.querySelector('[data-zn-err]');
    if (h) { h.textContent = msg; h.hidden = !msg; }
    box.classList.toggle('invalid', !!msg);
    e.forEach(function (x) { if (msg) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
    if (!msg) return { last: a, first: b, name: join(a, b) };
    var bad = !a ? e[0] : e[1];
    bad.focus({ preventScroll: true }); bad.scrollIntoView({ block: 'center', behavior: 'smooth' });
    bad.addEventListener('input', function () { box.classList.remove('invalid'); if (h) h.hidden = true; e.forEach(function (x) { x.removeAttribute('aria-invalid'); }); }, { once: true });
    return null;
  }
  root.ZFName = { V: V, MAX: MAX, html: html, join: join, check: check, els: els, set: set, read: read };
})(typeof window !== 'undefined' ? window : globalThis);
