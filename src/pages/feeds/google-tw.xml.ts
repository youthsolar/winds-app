// 2026-12-15 Google Merchant Center 主要產品來源（帳戶 767464456「找風問幸福」，台灣／中文／feed 標籤 TW）
// 來源＝WooCommerce 後台：法器讀 api.winds.tw /shop-products（跟 /shop/<id>/ 商品頁同一份，價格一定對得上），
// 靈修入門班讀 Woo Store API 商品 2054。測試品、0 元「預約」不收。
// 每個款式一筆：g:id＝「ES-<商品編號>-<款式編號>」（單款＝ES-<商品編號>），不隨重建改變；連結帶 ?v=<款式編號> 讓商品頁預選那一款。
// 讀不到資料回 503（不要發一份空 feed，Merchant Center 會把商品全部下架）。
import type { APIRoute } from 'astro';
import { getShopProducts } from '../../data/shop-products';

export const prerender = false;

const SITE = 'https://winds.tw';
const BRAND = '找風問幸福';
const COURSE_WOO_ID = 2054;
const COURSE_URL = `${SITE}/course/`;
const COURSE_DESC = '風易揚老師的靈修入門班，全修班第一段。6 堂線上課，買一次永久觀看，第 1 堂〈太極炁與大宇宙〉、第 2 堂〈混沌與陰陽〉已上架，其餘各堂陸續上架。';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
    // XML 1.0 不允許的控制字元（tab／換行以外）
    .replace(/[^\t\n\r\u0020-\uFFFF]/g, '');
const text = (html: string) =>
  html.replace(/<(br|\/p|\/h\d|\/li|hr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
// 圖片用原圖（-1024x576 是 WP 縮圖，原圖解析度較高）
const fullImg = (u: string) => u.replace(/-\d+x\d+(\.\w+)$/, '$1');

type Item = {
  id: string; group?: string; title: string; description: string; link: string; image: string; extra: string[];
  price: number; inStock: boolean; productType: string; label: string;
};

function itemXml(it: Item): string {
  const f = (k: string, v: string) => `      <g:${k}>${esc(v)}</g:${k}>\n`;
  return '    <item>\n' +
    f('id', it.id) +
    (it.group ? f('item_group_id', it.group) : '') +
    f('title', cut(it.title, 150)) +
    f('description', cut(it.description, 4900)) +
    // 這欄不用 f() 寫：建置前的圖示檢查會把加引號、剛好等於圖示名的字串（例如 link）當成圖示而擋下建置
    `      <g:link>${esc(it.link)}</g:link>\n` +
    f('image_link', it.image) +
    it.extra.slice(0, 10).map((u) => f('additional_image_link', u)).join('') +
    f('availability', it.inStock ? 'in_stock' : 'out_of_stock') +
    f('price', `${it.price} TWD`) +
    f('brand', BRAND) +
    f('condition', 'new') +
    f('identifier_exists', 'no') +
    f('product_type', it.productType) +
    f('custom_label_0', it.label) +
    '      <g:shipping>\n        <g:country>TW</g:country>\n        <g:service>超商店到店</g:service>\n        <g:price>0 TWD</g:price>\n      </g:shipping>\n' +
    '    </item>\n';
}

async function getCourse(): Promise<Item | null> {
  const r = await fetch(`https://wp.winds.tw/wp-json/wc/store/v1/products/${COURSE_WOO_ID}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null;
  const p: any = await r.json();
  const price = Number(p?.prices?.price) / 10 ** Number(p?.prices?.currency_minor_unit || 0);
  if (!price || p?.prices?.currency_code !== 'TWD') return null;
  const desc = text(p.short_description || p.description || '') || COURSE_DESC;
  return {
    id: `WOO-${COURSE_WOO_ID}`, title: `${p.name}｜風易揚老師線上靈修課`, description: desc, link: COURSE_URL,
    image: p.images?.[0]?.src || '', extra: [], price, inStock: !!p.is_in_stock, productType: '線上課程 > 靈修', label: 'course',
  };
}

export const GET: APIRoute = async () => {
  const [products, course] = await Promise.all([getShopProducts(10000), getCourse().catch(() => null)]);
  if (!products || !products.length) {
    return new Response('feed source unavailable', { status: 503, headers: { 'Retry-After': '600', 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  const items: Item[] = [];
  for (const p of products) {
    if (!p || !p.name || !p.id) continue;
    const [rawName, rawSub = ''] = String(p.name).split('/');
    const name = rawName.replace(/[【】]/g, '').trim();
    const sub = rawSub.trim();
    const description = text(p.page_html || p.desc || '') || `${name}${sub ? '，' + sub : ''}。全台超商店到店，7 天內寄出。`;
    const imgs = (p.images && p.images.length ? p.images : [p.image]).filter(Boolean).map(fullImg);
    const base = `${SITE}/shop/${p.id}/`;
    const common = { description, image: imgs[0], extra: imgs.slice(1), inStock: true, productType: `法器 > ${p.category || '其他'}`, label: 'talisman' };
    const vs = (p.variants || []).filter((v) => v && (v.vid || v.id) && Number(v.price) > 0);
    if (vs.length > 1) {
      for (const v of vs) {
        const vid = String(v.vid ?? v.id);
        items.push({ ...common, id: `ES-${p.id}-${vid}`, group: `ES-${p.id}`, title: `${name}（${v.title}）`, link: `${base}?v=${vid}`, price: Number(v.price) });
      }
    } else {
      const price = Number(vs[0]?.price ?? p.price);
      if (!(price > 0)) continue;
      items.push({ ...common, id: `ES-${p.id}`, title: sub ? `${name}｜${sub}` : name, link: base, price });
    }
  }
  if (course && course.image) items.push(course);

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n' +
    `    <title>${esc(BRAND)} 商品目錄（台灣）</title>\n    <link>${SITE}/shop/</link>\n    <description>${esc(BRAND)}法器與課程，資料來源 WooCommerce</description>\n` +
    items.map(itemXml).join('') +
    '  </channel>\n</rss>\n';
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=900', 'X-Robots-Tag': 'noindex' },
  });
};
