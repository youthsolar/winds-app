// 五個子站的顏色，給主站登入頁用（2027-01-02 老師：從子站按進來，登入頁要像那一站）。
// 正本在 ai-divination decision-worker：ds.ts（好愛）、food／wine／home／beauty 的 pages.ts（THEME_*_CSS）。
// 這支把正本原封不動抄過來、只換選擇器（:root → html[data-site=food]），產出 src/styles/site-themes.css。別手改那個檔。
// 選擇器的站別不加引號：scripts/icons 會把引號裡的 wine 當成圖示名稱，擋下建置。
// 子站換色時：node scripts/ds/site-themes.mjs <ai-divination 資料夾>；加 --check 只比對、不寫檔。
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../src/styles/site-themes.css');
const args = process.argv.slice(2), check = args.includes('--check'), repo = args.find((a) => !a.startsWith('--'));
if (!repo) { console.error('用法：node scripts/ds/site-themes.mjs <ai-divination 資料夾> [--check]'); process.exit(1); }

// 子站 → [檔案, 從哪一行開始拿（好宅、好美的色票是物件，要連同換算的函式一起跑）]
const SRC = {
  love: ['ds.ts', 'export const THEME_LOVE_CSS'],
  home: ['home/pages.ts', 'interface Ramp'],
  food: ['food/pages.ts', 'export const THEME_FOOD_CSS'],
  wine: ['wine/pages.ts', 'export const THEME_WINE_CSS'],
  beauty: ['beauty/pages.ts', 'interface Ramp'],
};
const props = (body) => [...body.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)].map((m) => [m[1], m[2].trim()]);

let css = '/* 自動產生：scripts/ds/site-themes.mjs，來源 ai-divination decision-worker 的 THEME_*_CSS。別手改，改正本再重產。 */\n';
for (const [key, [file, from]] of Object.entries(SRC)) {
  const name = `THEME_${key.toUpperCase()}_CSS`, src = readFileSync(join(repo, 'decision-worker/src', file), 'utf8');
  const a = src.indexOf(from), b = src.indexOf(`export const ${name}`), end = src.indexOf(src.startsWith(`export const ${name} = \``, b) ? '`;' : ';', b);
  if (a < 0 || b < 0 || end < 0) throw new Error(`${file} 找不到 ${name}`);
  const code = stripTypeScriptTypes(src.slice(a, end + 2));
  const theme = (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64')))[name];
  const m = /^\s*:root\{([^}]*)\}\s*:root\[data-theme="dark"\]\{([^}]*)\}\s*$/.exec(theme);
  if (!m) throw new Error(`${name} 的格式變了（要是淺色、深色兩段 :root）`);
  const light = props(m[1]), dark = props(m[2]), has = new Set(dark.map((d) => d[0]));
  // 淺色段寫了、深色段沒寫的變數，深色時會留著淺色的值 → 先擋下來
  const miss = light.filter(([k]) => !has.has(k)).map(([k]) => k);
  if (miss.length) throw new Error(`${name} 深色少了 ${miss.join('、')}`);
  const line = (list) => list.map(([k, v]) => `${k}:${v}`).join(';');
  css += `html[data-site=${key}]{${line(light)}}\nhtml[data-site=${key}][data-theme="dark"]{${line(dark)}}\n`;
}
if (check) {
  if (readFileSync(OUT, 'utf8') !== css) { console.error('✗ site-themes.css 跟子站的顏色不一樣了，請重產'); process.exit(1); }
  console.log('✓ site-themes.css 跟子站一樣');
} else { writeFileSync(OUT, css); console.log('已寫 src/styles/site-themes.css'); }
