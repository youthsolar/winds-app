// 商品頁額外媒體（轉一圈短片、3D 模型）——2026-12-16 金龍板起。
// 圖片仍以 Woo 商品圖為正本；這裡只放 Woo 沒有的影片與 3D，檔案在 public/products/<商品 ID>/。
export type ProductMedia = { video?: string; poster?: string; model?: string };

export const PRODUCT_MEDIA: Record<string, ProductMedia> = {
  // 五路財神金龍板（Blender 建模，板面貼老師真跡照片）
  '6910309': {
    video: '/products/6910309/spin.mp4',
    poster: '/products/6910309/spin-poster.jpg',
    model: '/products/6910309/board.glb',
  },
};
