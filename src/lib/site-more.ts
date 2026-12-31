// 選單的「更多找風」（2027-01-01 老師：六站都加一格，放五個子站）
// 名字和網址只在 public/site-footer.json 的「找風站群」一處，這裡挑出 winds.tw 底下那五站；五個子站（decision-worker）讀同一份。
import { SITE_FOOTER } from './site-footer';

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export const SITE_MORE = SITE_FOOTER.columns.flatMap((c) => c.links).filter((l) => /^https:\/\/(love|home|beauty|food|wine)\.winds\.tw\//.test(l.href));

/** 電腦版（.zf-nav-links 裡）是往下掉的小選單，手機版（.zf-drawer 裡）是原地展開；同一段 HTML，樣式在 styles/site-more.css */
export const siteMoreHtml = (): string =>
  `<details class="zf-more"><summary>更多找風<i class="ph ph-caret-down" aria-hidden="true"></i></summary><div class="zf-more-list">${SITE_MORE.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</div></details>`;
