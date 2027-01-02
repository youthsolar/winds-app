// 1/2 中午上線的那批：只看，不登入、不送出
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw', LINE: 'https://liff.winds.tw' };
const P = []; const add = (site, name, path, o = {}) => P.push({ site, name, path, wait: 2500, text: true, desk: true, plain: true, ...o });
for (const [n, p] of [['首頁','/home.html'],['占卜','/index.html'],['法器','/shop.html'],['預約','/booking.html'],['分靈體','/spirit.html'],['紫微','/ziwei.html'],['分享','/share.html'],['收貨','/delivery.html']]) add('LINE', n, p, { wait: 4000 });
writeFileSync('sitemap.json', '{}'); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '390,820,1440', bases: { 正式站: B }, pages: P }));
