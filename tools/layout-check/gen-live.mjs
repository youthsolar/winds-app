// 1/2 中午上線的那批：只看，不登入、不送出
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw', LINE: 'https://app.winds.tw' };
const P = []; const add = (site, name, path, o = {}) => P.push({ site, name, path, wait: 2500, text: true, desk: true, plain: true, ...o });
add('主站', '登入 從主站', '/login/');
for (const [s, n] of [['好愛', '/join'], ['好宅', '/my'], ['好食', '/ask'], ['好酒', '/ask'], ['好美', '/ask']]) { add(s, '按登入', '/login?next=' + encodeURIComponent(n), { fresh: true }); add(s, '首頁', '/'); }
add('主站', '首頁', '/'); add('主站', '占卜', '/divination/'); add('LINE', '占卜', '/index.html', { bare: true }); add('LINE', '首頁', '/home.html', { bare: true });
writeFileSync('sitemap.json', '{}'); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '390,820,1440', bases: { 正式站: B }, pages: P }));
