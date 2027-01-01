// 手寫籤詩數位版（2027-01-02 老師：「手寫籤詩600先做試賣頁」）：客人寫一個問題，老師手寫、拍照寄 Email，不含解說。
// 商品目錄裡有 digital 款式才會出現（後端 ai-divination cloudflare-worker/src/slip-poem.ts，價格、老師名單、範例照片都在那邊設定）。
export const SLIP_WANTS = ['該不該做', '什麼時候做', '對方怎麼想', '怎麼走比較順'];
/** 付款前勾選的那句，後端會核對、存進訂單。要改的話兩個 repo 一起改，一字不差 */
export const SLIP_AGREE = '我知道這份只有籤詩照片，不含解說。老師照我的問題寫，開始寫之後就不能取消或退款，也不適用七天無理由退貨。';
/** 看完想聽老師講：補多少、幾天內、講多久 */
export const SLIP_TALK = { price: 1000, days: 14, minutes: 30 };
/** 幾位老師在接（跟著後台的名單走）：2 → 兩 */
export const slipCount = (n: number) => ['', '一', '兩', '三', '四', '五', '六'][n] || String(n);
