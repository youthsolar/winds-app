// 姓、名兩格的 HTML，給 Astro 頁在建置時用。輸出要跟 public/assets/member-name.js 的 ZFName.html 一字不差（scripts/forms/check.mjs 會比）。
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const attr = (k, v) => (v ? ` ${k}="${esc(v)}"` : '');
const F = [['姓', 'family-name', 20], ['名', 'given-name', 30]];

/** @param {{ id?: string[], name?: string[], cls?: string, must?: boolean, value?: string[] }} o */
export const nameFieldsHtml = ({ id = [], name = [], cls = '', must = false, value = [] } = {}) =>
  `<div class="zf-name2" role="group" aria-label="姓名" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px">${F.map(([label, auto, max], i) =>
    `<input type="text"${attr('class', cls)}${attr('id', id[i])}${attr('name', name[i])} data-zn="${i}" maxlength="${max}" placeholder="${label}" aria-label="${label}" autocomplete="${auto}"${attr('value', value[i])}${must ? ' required' : ''}>`).join('')}</div>`;
