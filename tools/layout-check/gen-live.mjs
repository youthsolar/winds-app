// 1/2 中午上線的那批：只看，不登入、不送出
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw', LINE: 'https://app.winds.tw' };
const P = []; const add = (site, name, path, o = {}) => P.push({ site, name, path, wait: 2500, text: true, desk: true, plain: true, ...o });
for (const s of ['主站','好愛','好宅','好食','好酒','好美']) add(s, '首頁', '/');
for (const [n, p] of [['法器選物','/shop/'],['商品 金龍板','/shop/6910309/'],['商品 愛情符令','/shop/9919735/'],['商品 元辰運財','/shop/9920676/'],['商品 淨化安神','/shop/10057656/'],['商品 手環','/shop/12259935/'],['客服','/support/'],['預約項目','/services/'],['項目 水鏡','/services/sb-18/'],['項目 籤詩','/services/sb-19/'],['領卦','/gift/'],['居家塔羅','/home-tarot/'],['感情塔羅','/love-tarot/']]) add('主站', n, p);
for (const [n, p] of [['首頁','/home.html'],['占卜','/index.html'],['法器','/shop.html'],['預約','/booking.html']]) add('LINE', n, p, { wait: 4000 });
writeFileSync('sitemap.json', '{}'); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '390,820,1440', bases: { 正式站: B }, pages: P }));
