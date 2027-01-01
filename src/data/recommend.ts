// 內容→商品 推薦：部落格文章底部推薦法器/服務，連到購買頁
// 來源：D1 service_catalog 的 live 項目（2026-06-10 健檢後，連結皆 200）
// 注意：只放已上架/可購買的項目；SB 項目統一導 winds.tw/booking 預約入口
// 2026-12-16 法器（source 'shop'）一律連站內 /shop/<id>/，不再連 EasyStore（shop.winds.tw）。
//   這裡的 price 只是後備值：部落格頁建置時用 withLivePrices() 換成 Woo 目錄（api.winds.tw/shop-products）的現價，
//   頁面載入後前端再抓一次目錄更新（老師在 Woo 改價，不必等重建）。目錄裡已下架的法器不推。
// glyph＝單字圓盤代表字（策展，對齊 Design mockup；非商品名第一字）
export interface Rec { name: string; price: number; url: string; source: 'shop' | 'simplybook'; glyph: string; shopId?: string; }

// 主題分組（依文章分類對應）
const T: Record<string, Rec[]> = {
  love: [
    { glyph: '符', name: '愛情復合與捍衛符令', price: 1200, url: 'https://winds.tw/shop/9919735/', source: 'shop', shopId: '9919735' },
    { glyph: '緣', name: '月老星君親傳：五合調靈秘術', price: 36000, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '宮', name: '婚姻類元辰宮修補', price: 9600, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
  peach: [
    { glyph: '緣', name: '太上老君師尊親傳：緣分綁線法手環', price: 1860, url: 'https://winds.tw/shop/12259935/', source: 'shop', shopId: '12259935' },
    { glyph: '桃', name: '正宗白靈狐仙桃花法', price: 18000, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '緣', name: '十殿轉輪王法授：人緣桃花法', price: 16600, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
  cutpeach: [
    { glyph: '斬', name: '閻王殿判書觀：婚姻中斬偏桃', price: 26000, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '符', name: '愛情復合與捍衛符令', price: 1200, url: 'https://winds.tw/shop/9919735/', source: 'shop', shopId: '9919735' },
  ],
  yuanchen: [
    { glyph: '宮', name: '元辰宮代觀：知運勢', price: 7600, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '宮', name: '元辰宮全修補', price: 16000, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
  wealth: [
    { glyph: '財', name: '武財神師尊親傳：五路財神金龍板', price: 3200, url: 'https://winds.tw/shop/6910309/', source: 'shop', shopId: '6910309' },
    { glyph: '財', name: '元辰運財與防破符令', price: 2600, url: 'https://winds.tw/shop/9920676/', source: 'shop', shopId: '9920676' },
    { glyph: '財', name: '天官財神法', price: 12800, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
  tarot: [
    { glyph: '塔', name: '天授通靈塔羅', price: 2600, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '籤', name: '命書籤詩問事：問事件', price: 1600, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
  fate: [
    { glyph: '鏡', name: '通靈水鏡法：查因果', price: 4200, url: 'https://winds.tw/booking', source: 'simplybook' },
    { glyph: '淨', name: '淨化辟邪與安神符令', price: 2300, url: 'https://winds.tw/shop/10057656/', source: 'shop', shopId: '10057656' },
    { glyph: '籤', name: '命書籤詩問事：問事件', price: 1600, url: 'https://winds.tw/booking', source: 'simplybook' },
  ],
};

// 部落格分類 → 主題
const CAT_THEME: Record<string, string[]> = {
  '感情挽回': ['love'], '感情和合': ['love'], '兩性關係': ['love'],
  '桃花運': ['peach'],
  '元辰宮': ['yuanchen'],
  '財運': ['wealth'], '開運招財': ['wealth'],
  '塔羅': ['tarot'], '塔羅牌': ['tarot'],
  '星座': ['fate'], '星座運勢': ['fate'], '命理': ['fate'], '命理占卜': ['fate'], '其他': ['fate'],
  // 2026-10-01（廣告前全站掃描）：部落格改讀 WP 後多了 11 個分類，表裡查不到就一律退回預設（查因果／辟邪），
  // 財運法術文章推不到財運法器、狐仙桃花文章推不到感情項目。補上對應；老師專欄、課程活動沒有明確主題，照走預設。
  '財運法術': ['wealth'], '事業法術': ['wealth'],
  '愛情法術': ['love', 'peach'], '婚姻法術': ['love', 'cutpeach'],
  '運勢法術': ['yuanchen', 'fate'],
  '風水法術': ['fate'], '外煞法術': ['fate'], '健康法術': ['fate'], '問事與法事': ['fate'],
};

// 這些分類的文章，文末不推商品和預約項目（2027-01-02 老師：「斬桃花文章不推商品」）。照分類判斷，以後發的新文章一樣算
const NO_RECS = new Set(['斬桃花']);

// 取文章對應推薦（最多 3 筆，去重）；catalog＝Woo 法器目錄（getShopProducts），傳了就換現價、略過已下架
export function pickRecs(category?: string, max = 3, catalog: { id: string; price: number }[] | null = null): Rec[] {
  if (category && NO_RECS.has(category)) return [];
  const L = (th: string) => withLivePrices(T[th] || [], catalog);
  const themes = (category && CAT_THEME[category]) || ['fate', 'love'];
  // 2026-09-28（Codex 體檢）：用 name 去重——不同預約項目共用同一個預約入口網址，用 url 去重會把該推的項目刪掉、補進不相干的商品
  const out: Rec[] = []; const seen = new Set<string>();
  for (const th of themes) for (const r of L(th)) { if (!seen.has(r.name)) { seen.add(r.name); out.push(r); } }
  // 補滿
  if (out.length < max) for (const th of ['love', 'wealth', 'fate']) for (const r of L(th)) { if (out.length >= max) break; if (!seen.has(r.name)) { seen.add(r.name); out.push(r); } }
  return out.slice(0, max);
}

// 法器推薦換成 Woo 目錄現價與站內網址；目錄讀不到就用上面的後備值，目錄有讀到但找不到該件（已下架）就不推
export function withLivePrices(recs: Rec[], catalog: { id: string; price: number; url?: string }[] | null): Rec[] {
  if (!catalog) return recs;
  const byId = new Map(catalog.map((p) => [String(p.id), p]));
  const out: Rec[] = [];
  for (const r of recs) {
    if (!r.shopId) { out.push(r); continue; }
    const p = byId.get(r.shopId);
    if (!p || !(Number(p.price) > 0)) continue;
    out.push({ ...r, price: Number(p.price), url: `https://winds.tw/shop/${r.shopId}/` });
  }
  return out;
}
