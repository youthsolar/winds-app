// lib/birth-fields.ts 的 BIRTH_FIELDS_JS 掛在 window 上的小工具（BaseLayout 每頁先載入）
declare const ZFBirth: {
  MIN: number;
  SHI: string[];
  CS: string;
  LOCK: string;
  ask(o: { title: string; html: string; yes: string; no: string }, yes?: () => void, no?: () => void): void;
  confirm(v: { birth: string; shi: number; gender?: string }, yes?: () => void, no?: () => void): void;
  maxYear(): number;
  err(el: Element, msg: string): '';
  clear(box: Element | null): void;
  sex(name: string, value?: string, onchange?: string): string;
  date(y: HTMLSelectElement, m: HTMLSelectElement, d: HTMLSelectElement): string;
  hour(h: HTMLSelectElement): string;
  pick(form: HTMLElement, name: string): string;
};
