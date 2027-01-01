// 全站共用頁尾（2026-12-20）：內容只在 public/site-footer.json 一處，這裡只負責把它排成主站 DS 頁尾的 HTML。
// 同一份 JSON 也在 https://winds.tw/site-footer.json 給五個子站（decision-worker）與 WP（Code Snippets #70）讀。
import data from '../../public/site-footer.json';

export interface SiteFooterData {
  version: string;
  base: string;
  logo: { src: string; width: number; height: number; alt: string; href: string };
  tagline: string;
  columns: { title: string; links: { label: string; href: string }[] }[];
  help?: { text: string; phones: { label: string; tel: string }[] };   // 求助專線（老師 2027-01-01），客服頁也用這一份
  legal: { copyright: string; note: string };
}

export const SITE_FOOTER = data as SiteFooterData;

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** 求助專線那一行：頁尾、客服頁共用。樣式在 ds.css 的 .zf-help，子站同一份 */
export const helpHtml = (text = SITE_FOOTER.help?.text) => (SITE_FOOTER.help ? `<p class="zf-help">${text ? `<span>${esc(text)}</span>` : ''}${SITE_FOOTER.help.phones.map((p) => `<a href="tel:${esc(p.tel)}">${esc(p.label)}</a>`).join('')}</p>` : '');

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
    helpHtml() +
    `<div class="zf-footer-legal"><span>&copy; ${year} ${esc(d.legal.copyright)}</span><span>${esc(d.legal.note)}</span></div>` +
    '</div></footer>'
  );
}
