// 1/2 中午上線的那批：只看，不登入、不送出
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw', LINE: 'https://app.winds.tw' };
const P = []; const add = (site, name, path, o = {}) => P.push({ site, name, path, wait: 2500, text: true, desk: true, plain: true, ...o });
const menu = [{ do: "(()=>{const b=[...document.querySelectorAll('#zcBurger,.zf-burger,[aria-label=\"選單\"],[aria-label*=\"開啟選單\"]')].find(e=>e.checkVisibility());if(b)b.click()})()", wait: 900 }];
for (const s of ['主站','好愛','好宅','好食','好酒','好美']) { add(s, '首頁', '/'); add(s, '選單', '/', { view: true, fresh: true, steps: menu }); }
for (const [n, p] of [['預約項目','/services/'],['老師介紹','/teachers/'],['居家塔羅','/home-tarot/'],['感情塔羅','/love-tarot/'],['領卦','/gift/'],['分靈體','/spirit/'],['畫像','/portrait/'],['法器選物','/shop/'],['常見問題','/faq/']]) add('主站', n, p);
add('主站','居家塔羅 選好','/home-tarot/',{steps:[{do:"document.querySelector('#hgChips button').click()",wait:900}]});
for (const p of ['/home.html','/index.html','/spirit.html']) add('LINE', p.slice(1,-5), p);
const N=['蘇格蘭單一麥芽威士忌 × 藍色熱帶水果香甜酒','蘇格蘭單一麥芽威士忌 × 紅色苦味開胃酒'];
add('好酒','酒名長的','/',{steps:[{do:"(()=>{const np=s=>s.split(' × ').map((x,i)=>'<span style=\"display:inline-block\">'+(i?'× ':'')+x+'</span>').join(' ');const a=document.querySelector('.wc');for(const n of "+JSON.stringify(N)+"){const b=a.cloneNode(true);b.querySelector('.wc-drink').innerHTML=np(n);a.after(b)}})()",wait:400}]});
writeFileSync('sitemap.json', '{}'); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '390,820,1440', bases: { 正式站: B }, pages: P }));
