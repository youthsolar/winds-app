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

/** legalLinks：落地頁（/home-gua、/love）在版權列加「使用條款・隱私權政策」（2026-10-10 Jeffery） */
export function siteFooterHtml(opts: { legalLinks?: boolean; year?: number } = {}): string {
  const d = SITE_FOOTER;
  const year = opts.year ?? new Date().getFullYear();
  const cols = d.columns
    .map((c) => `<div class="zf-fcol"><div class="zf-fh">${esc(c.title)}</div>${c.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</div>`)
    .join('');
  const legalLinks = opts.legalLinks ? '<span class="zf-legal-links"><a href="/terms">使用條款</a>・<a href="/privacy">隱私權政策</a></span>' : '';
  return (
    '<footer class="zf-footer"><div class="zf-footer-in">' +
    '<div class="zf-footer-top">' +
    `<div class="zf-footer-brand"><a href="${esc(d.logo.href)}" aria-label="${esc(d.logo.alt)} · 回首頁" class="zf-logo"><img src="${esc(d.logo.src)}" width="${d.logo.width}" height="${d.logo.height}" alt="${esc(d.logo.alt)}"></a><p>${esc(d.tagline)}</p></div>` +
    `<div class="zf-footer-cols">${cols}</div>` +
    '</div>' +
    `<div class="zf-footer-legal"><span>&copy; ${year} ${esc(d.legal.copyright)}${legalLinks}</span><span>${esc(d.legal.note)}</span></div>` +
    '</div></footer>'
  );
}
