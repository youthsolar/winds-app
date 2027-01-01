// 主站帶去五個子站（和自己別頁）的連結，只在這裡改字、改去處（2027-01-02 老師：「先做1到9條」）
// 頁面用 components/CrossLink.astro（一張卡）或 LinkRows.astro（一張卡五列），樣式在 styles/ds.css 的 .zf-next／.zf-links。
// 結果頁（FunnelDocument）是瀏覽器端畫的，那幾條在它自己的 CROSS；今日小卡的在 public/assets/today-card.js；子站的在 ai-divination decision-worker/src/cross-link.ts。
export interface CrossLink { to: string; title: string; hint?: string; href: string }
export interface LinkRow { site: string; title: string; href: string }

const utm = (href: string, from: string, spot: string) => {
  const u = new URL(href);
  u.searchParams.set('utm_source', from); u.searchParams.set('utm_medium', 'cross_link'); u.searchParams.set('utm_content', spot);
  return u.href;
};

/** 預約項目介紹頁：照項目名稱的關鍵字帶，新上架同類的項目不用再改頁面 */
const SERVICE: [RegExp, string, CrossLink][] = [
  [/美甲/, 'nail', { to: '找風問好美', title: '先試試哪個顏色好看？', hint: '拍手背，手機上就能試', href: 'https://beauty.winds.tw/try?mode=nail' }],
  [/染髮/, 'hair', { to: '找風問好美', title: '先試試哪個髮色好看？', hint: '用自拍，手機上就能試', href: 'https://beauty.winds.tw/try?mode=hair' }],
];
export function serviceLink(name: string): CrossLink | null {
  const m = SERVICE.find(([re]) => re.test(name));
  return m ? { ...m[2], href: utm(m[2].href, 'services', m[1]) } : null;
}

const rows = (from: string, list: [string, string, string, string][]): LinkRow[] => list.map(([site, title, href, spot]) => ({ site, title, href: utm(href, from, spot) }));

/** 首頁「生活小事，也來問問」。好酒放首頁：那一頁自己有飲酒警語，直接抽卡的頁不從這裡進 */
export const HOME_ROWS = rows('winds_home', [
  ['好愛', '你跟他，合不合？', 'https://love.winds.tw/ask', 'to_love'],
  ['好宅', '家裡哪裡要調？', 'https://home.winds.tw/my', 'to_home'],
  ['好美', '今天穿什麼顏色？', 'https://beauty.winds.tw/ask?topic=ootd', 'to_beauty'],
  ['好食', '這一餐吃什麼？', 'https://food.winds.tw/ask', 'to_food'],
  ['好酒', '今晚喝哪一杯？', 'https://wine.winds.tw/', 'to_wine'],
]);
export const WINE_WARN = '飲酒過量，有害健康｜禁止酒駕｜未滿十八歲禁止飲酒';

/** 會員中心「我在子站的紀錄」 */
export const ACCOUNT_ROWS = rows('account', [
  ['好愛', '我的好愛', 'https://love.winds.tw/me', 'to_love'],
  ['好宅', '我家風水', 'https://home.winds.tw/my', 'to_home'],
  ['好美', '我的色卡', 'https://beauty.winds.tw/cards', 'to_beauty'],
  ['好食', '我的食卡', 'https://food.winds.tw/cards', 'to_food'],
  ['好酒', '我的酒卡', 'https://wine.winds.tw/cards', 'to_wine'],
]);
