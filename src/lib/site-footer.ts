// 全站共用頁尾（2026-12-20）：內容只在 public/site-footer.json 一處，這裡只負責把它排成主站 DS 頁尾的 HTML。
// 同一份 JSON 也在 https://winds.tw/site-footer.json 給五個子站（decision-worker）與 WP（Code Snippets #70）讀。
import data from '../../public/site-footer.json';

export interface SiteFooterData {
  version: string;
  base: string;
  logo: { src: string; width: number; height: number; alt: string; href: string };
  tagline: string;
  columns: { title: string; links: { label: string; href: string }[] }[];
  legal: { copyright: string; note: string };
}

export const SITE_FOOTER = data as SiteFooterData;

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** 求助專線：只放在客服頁「心裡很難受的時候」（2027-01-02 老師：不要每一頁的頁尾都放）。
 *  客人自己說很難受時跳出來的關心卡是另一套（care-card.js、後端 care-gate），跟這裡無關，不要拿掉。 */
const HELP_PHONES = [['1925 安心專線', '1925'], ['1995 生命線', '1995'], ['1980 張老師', '1980'], ['有立即的危險打 119', '119']];
export const helpHtml = () => `<p class="zf-help">${HELP_PHONES.map(([label, tel]) => `<a href="tel:${tel}">${label}</a>`).join('')}</p>`;

export function siteFooterHtml(opts: { year?: number } = {}): string {
  const d = SITE_FOOTER;
  const year = opts.year ?? new Date(Date.now() + 8 * 3600e3).getUTCFullYear();
  const cols = d.columns
    .map((c) => `<div class="zf-fcol"><div class="zf-fh">${esc(c.title)}</div>${c.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</div>`)
    .join('');
  return (
    '<footer class="zf-footer"><div class="zf-footer-in">' +
    '<div class="zf-footer-top">' +
    `<div class="zf-footer-brand"><a href="${esc(d.logo.href)}" aria-label="${esc(d.logo.alt)} · 回首頁" class="zf-logo"><img src="${esc(d.logo.src)}" width="${d.logo.width}" height="${d.logo.height}" alt="${esc(d.logo.alt)}"></a><p>${esc(d.tagline)}</p></div>` +
    `<div class="zf-footer-cols">${cols}</div>` +
    '</div>' +
    `<div class="zf-footer-legal"><span>&copy; ${year} ${esc(d.legal.copyright)}</span><span>${esc(d.legal.note)}</span></div>` +
    '</div></footer>'
  );
}
