function read(key) {
  try { return globalThis.localStorage?.getItem(key); } catch { return null; }
}
export function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ }
}
const query = new URLSearchParams(globalThis.location?.search).get('lang');
let lang = ['zh', 'en'].includes(query) ? query : read('lucca-lang');
export const t = (zh, en) => lang === 'en' ? en : zh;
export const muted = () => read('engineering-muted') === 'true';

export function translate(next = lang) {
  lang = next === 'en' ? next : 'zh';
  document.documentElement.lang = t('zh-CN', 'en');
  for (const node of document.querySelectorAll('[data-en], [data-label]')) {
    const key = node.dataset.label ? 'ariaLabel' : node.tagName === 'META' ? 'content' : 'textContent';
    node.dataset.zh ??= node[key];
    node[key] = t(node.dataset.zh, node.dataset.label || node.dataset.en);
  }
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  document.querySelector('#home').href = t('/', '/?lang=en');
  save('lucca-lang', lang);
}
