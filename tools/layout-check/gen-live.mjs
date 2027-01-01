// 正式站要看的頁：六站的網站地圖＋幾個點開來的樣子。只看，不登入、不送出。
import { writeFileSync } from 'node:fs';
const B = { 主站: 'https://winds.tw', 好愛: 'https://love.winds.tw', 好宅: 'https://home.winds.tw', 好食: 'https://food.winds.tw', 好酒: 'https://wine.winds.tw', 好美: 'https://beauty.winds.tw' };
const get = async (u) => { for (let i = 0; i < 3; i++) try { const r = await fetch(u); if (r.ok) return await r.text(); } catch {} return ''; };
const locs = async (u, d = 0) => { const t = await get(u), a = [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()); if (/<sitemapindex/.test(t) && d < 2) return (await Promise.all(a.map(x => locs(x, d + 1)))).flat(); return a; };
const pages = [], all = {}, CAP = { blog: 3, cook: 3, card: 2, rent: 2, 'fortune-gua': 2, 'wealth-gua': 2, love: 2, 'blog/category': 1, c: 1 };
const LITE = { vps: ['390', '820', '1440'], themes: ['light'], text: true };
for (const [site, b] of Object.entries(B)) {
  const ls = [...new Set([...(await locs(b + '/sitemap.xml')), ...(site === '主站' ? await locs(b + '/sitemap-index.xml') : [])])].filter(x => x.startsWith(b)); all[site] = ls;
  const n = {}; for (const l of ls) { const p = decodeURIComponent(l.slice(b.length)) || '/', seg = p.split('/').filter(Boolean), g = p.startsWith('/blog/category') ? 'blog/category' : seg[0] || ''; n[g] = (n[g] || 0) + 1; if (seg.length > 1 && n[g] > (CAP[g] || 99)) continue; const lite = ['services', 'shop', 'guide', 'lp'].includes(g) && seg.length > 1 && n[g] > 2; pages.push({ site, name: p === '/' ? '首頁' : p.replace(/^\/|\/$/g, '').replaceAll('/', '-').slice(0, 50), path: new URL(l).pathname, wait: 1500, text: true, desk: !lite, ...(lite ? LITE : {}) }); }
}
const has = (s, p) => pages.some(x => x.site === s && x.path.replace(/\/$/, '') === p.replace(/\/$/, ''));
const more = { 主站: ['/divination/', '/login/', '/account/', '/today/', '/ziwei/', '/spirit/', '/history/', '/bookings/', '/gift/', '/partner/', '/portrait/', '/support/', '/share/', '/teachers/', '/faq/', '/terms/', '/privacy/', '/course/', '/shop/', '/services/', '/booking/', '/love-gua/', '/love-tarot/', '/home-gua/', '/home-tarot/', '/fortune-gua/', '/wealth-gua/', '/blog/', '/about/', '/lp/xuanqi/', '/nothing-here'], 好愛: ['/', '/ask', '/login', '/safety', '/topics', '/nothing-here'], 好宅: ['/', '/rent', '/my', '/agent', '/login', '/nothing-here'], 好食: ['/', '/cook', '/cook/r013', '/cook/r106/buy', '/login', '/nothing-here'], 好酒: ['/', '/login', '/nothing-here'], 好美: ['/', '/colors', '/try', '/login', '/nothing-here'] };
for (const [site, a] of Object.entries(more)) for (const p of a) if (!has(site, p)) pages.push({ site, name: p === '/' ? '首頁' : p.replace(/^\/|\/$/g, '').replaceAll('/', '-'), path: p, wait: 1800, text: true, desk: true, plain: true });
// 選單打開的樣子
for (const site of Object.keys(B)) pages.push({ site, name: '選單打開', path: '/', wait: 1200, view: true, plain: true, fresh: false, vps: ['390', '820'], steps: [{ do: "(document.querySelector('.zf-burger,[aria-label*=\"選單\"],.zc-burger')||{click(){}}).click()", wait: 700 }] });
pages.push({ site: '主站', name: '選好題目', path: '/divination/', wait: 1500, text: true, steps: ["document.querySelector('.dir-card').click()", "document.querySelector('.q-item').click()", "document.querySelector('.q-item').click()"] });
writeFileSync('sitemap.json', JSON.stringify(all)); writeFileSync('pages-live.json', JSON.stringify({ check: '正式站', nobig: true, vps: '360,390,430,820,1180,1440', bases: { 正式站: B }, pages }));
console.log(pages.length, Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.length])));
