// 1/2 中午上線的那批：只看，不登入、不送出
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw', LINE: 'https://app.winds.tw' };
const P = []; const add = (site, name, path, o = {}) => P.push({ site, name, path, wait: 2500, text: true, desk: true, plain: true, ...o });
const IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', AND='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const U = [['主站','/login/'],['好愛','/login?next=%2Fjoin'],['好宅','/login?next=%2Fmy'],['好食','/login?next=%2Fask'],['好酒','/login?next=%2Fask'],['好美','/login?next=%2Fask']];
for (const [s, p] of U) { add(s, 'iPhone Safari', p, { ua: IOS, google: true, wait: 8000, fresh: true }); add(s, 'Android Chrome', p, { ua: AND, google: true, wait: 8000, fresh: true }); add(s, 'Google 載不到', p, { wait: 9000, fresh: true }); }
writeFileSync('sitemap.json', '{}'); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '390,1440', bases: { 正式站: B }, pages: P }));
