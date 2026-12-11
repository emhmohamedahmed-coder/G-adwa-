export const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`عنصر مش موجود: ${sel}`);
  return el;
};
export const h = (tag: string, attrs: Record<string, string> = {}, html = ''): HTMLElement => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.innerHTML = html;
  return el;
};
/** حماية من أي نص فيه HTML */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
