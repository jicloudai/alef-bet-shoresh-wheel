export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const esc = (t: string | number) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** A run of Hebrew text. */
export const he = (text: string, cls = '', style = '') => `<span lang="he" dir="rtl" class="he ${cls}"${style ? ` style="${style}"` : ''}>${esc(text)}</span>`;

const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motion.matches;

/** Kept for this tab only, so a reload stays on the same level. */
export const session = {
  get(key: string): string | null { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { sessionStorage.setItem(key, value); } catch { /* storage blocked */ } },
};
