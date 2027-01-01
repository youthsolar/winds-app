// 守門：新做的表單又把姓名放成一格，測試就紅（2027-01-02 老師：「姓跟名要分开啊…每一次跟你讲你就忘到哪里」）。
// 建置前會跑；ai-divination tools/form-guard.mjs 是同一套規則，改一邊要兩邊一起改。規範：ai-divination docs/member-fields.md
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const NAME = /(真實|中文|聯絡人|收件人|使用人|預約人|付款人)?(的)?(姓名|本名|全名)[^：:，。]{0,12}$/;
const OK = /data-zn=|autocomplete=\\?["'](family-name|given-name)|type=\\?["'](hidden|checkbox|radio|file|password|search)/;

/** 一個檔裡「姓名只有一格」的輸入框；回 [{ line, label }] */
export function singleNameInputs(src) {
  const out = [];
  for (const m of src.matchAll(/<input\b[^>]*>/g)) {
    const tag = m[0];
    if (OK.test(tag)) continue;
    const before = src.slice(Math.max(0, m.index - 240), m.index).split(/<input\b|<select\b|<button\b|<\/button>|<\/div>\s*<div|\n\s*\n/).pop();
    const label = before.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '').replace(/[\s'"`+;]+/g, ' ').trim();
    const own = (/(?:placeholder|aria-label)=\\?["']([^"'\\]*)/.exec(tag) || [])[1] || '';
    if (NAME.test(label) || /^(真實)?(姓名|本名|全名)/.test(own) || /autocomplete=\\?["']name\b/.test(tag)) out.push({ line: src.slice(0, m.index).split('\n').length, label: (label || own).slice(-24) });
  }
  return out;
}
export function walk(dir, ext = /\.(ts|tsx|js|mjs|astro|html)$/) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(dir, e.name), ext) : ext.test(e.name) ? [join(dir, e.name)] : []));
}
/** 掃整個資料夾；skip：{ 檔名結尾: 為什麼可以 } */
export function scanForms(dirs, skip = {}) {
  return dirs.flatMap((d) => walk(d)).filter((p) => !Object.keys(skip).some((k) => p.endsWith(k)))
    .flatMap((p) => singleNameInputs(readFileSync(p, 'utf8')).map((x) => `${p}:${x.line}「${x.label}」`));
}

/* ── 建置前檢查 ── */
const WAIT = { 'pages/shop/[id].astro': '使用人的姓名，法器搬家那支（#81）會換成兩格；合併後把這行刪掉' };
const bad = scanForms(['src', 'public/assets'], WAIT).map((x) => `姓名只有一格：${x}`);
if (singleNameInputs('<label>真實姓名</label><input name="real_name">').length !== 1) bad.push('檢查本身壞了：抓不到一格的姓名');

// Astro 畫的兩格，要跟前端畫的一字不差
const { nameFieldsHtml } = await import('../../src/lib/name-fields.js');
await import('../../public/assets/member-name.js');
for (const o of [{}, { cls: 'zf-input', name: ['last_name', 'first_name'], must: true }, { id: ['a', 'b'], value: ['歐陽', '<"小明">'] }]) {
  if (nameFieldsHtml(o) !== globalThis.ZFName.html(o)) bad.push('src/lib/name-fields.js 跟 public/assets/member-name.js 畫出來不一樣');
}
if (bad.length) {
  console.error(`\n✗ 會員欄位沒照規範：\n  ${bad.join('\n  ')}\n  姓、名要分兩格，用 src/components/NameFields.astro（前端畫的用 ZFName.html）。\n`);
  process.exit(1);
}
console.log('✓ 姓、名都分兩格');
