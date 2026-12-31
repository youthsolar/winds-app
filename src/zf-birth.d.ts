// lib/birth-fields.ts 的 BIRTH_FIELDS_JS 掛在 window 上的小工具（BaseLayout 每頁先載入）
declare const ZFBirth: {
  MIN: number;
  maxYear(): number;
  err(el: Element, msg: string): '';
  clear(box: Element | null): void;
  sex(name: string, value?: string, onchange?: string): string;
  date(y: HTMLSelectElement, m: HTMLSelectElement, d: HTMLSelectElement): string;
  hour(h: HTMLSelectElement): string;
  pick(form: HTMLElement, name: string): string;
};
