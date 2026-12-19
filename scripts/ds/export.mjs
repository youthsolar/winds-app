// 子站共用的 DS 樣式檔（2026-12-20 老師：子站只是主站的延伸，能共用就共用）。
// 從主站正本 src/styles/global.css（色票、字級、間距等 token，淺色＋暗墨夜色）和 src/styles/ds.css（原子元件 zf-*）
// 產出 public/assets/zf-ds.css，給五個子站（ai-divination decision-worker）直接連 https://winds.tw/assets/zf-ds.css。
// 只取 token（--開頭的變數）跟元件，不帶主站的 html/body/標題等基本樣式，免得蓋掉子站版面。
// 也把預約精靈樣式 src/styles/booking-wizard.css 複製到 public/assets/booking-wizard.css 給子站。
// 建置時自動跑（package.json build）；改 global.css 或 ds.css 後本機也可以 node scripts/ds/export.mjs 重產。
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const g = readFileSync(join(ROOT, 'src/styles/global.css'), 'utf8');
const ds = readFileSync(join(ROOT, 'src/styles/ds.css'), 'utf8');

/** 從 start 位置的 { 找到對應的 }，回傳區塊內文 */
function blockAt(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  throw new Error('global.css 大括號沒對上');
}
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const customProps = (body) => [...stripComments(body).matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map((m) => `${m[1]}:${m[2].trim().replace(/\s+/g, ' ')}`);

// 淺色：@layer base 裡所有 :root 區塊的變數
const layerOpen = g.indexOf('{', g.indexOf('@layer base'));
const layer = blockAt(g, layerOpen);
const light = [];
for (const m of layer.matchAll(/:root\s*\{/g)) light.push(...customProps(blockAt(layer, m.index + m[0].length - 1)));
// 深色：[data-theme="dark"] 區塊
const darkAt = g.indexOf('[data-theme="dark"] {');
if (darkAt < 0 || !light.length) throw new Error('global.css 找不到 token 區塊，請檢查 scripts/ds/export.mjs');
const darkBody = blockAt(g, g.indexOf('{', darkAt));
const dark = customProps(darkBody);
const scheme = /color-scheme\s*:\s*dark/.test(stripComments(darkBody)) ? ';color-scheme:dark' : '';

const out = `/* 找風問幸福 DS（子站共用）— 自動產生：winds-app scripts/ds/export.mjs，來源 src/styles/global.css＋ds.css。別手改，改正本。 */
:root{${light.join(';')}}
[data-theme="dark"]{${dark.join(';')}${scheme}}
${ds}`;
// .zf-main：子站裡要固定用主站玫瑰色的區塊（預約面板、老師卡）掛這個 class，不吃子站主題色
const scoped = `.zf-main{${light.join(';')}}
[data-theme="dark"] .zf-main{${dark.join(';')}${scheme}}`;
writeFileSync(join(ROOT, 'public/assets/zf-ds.css'), out + '\n' + scoped + '\n');
// 預約精靈樣式：主站 booking.astro 用的同一份，複製給子站連
copyFileSync(join(ROOT, 'src/styles/booking-wizard.css'), join(ROOT, 'public/assets/booking-wizard.css'));
console.log(`zf-ds.css：淺色 ${light.length}、深色 ${dark.length} 個 token＋ds.css`);
