const key = 'lucca-lang'
const valid = value => value === 'zh' || value === 'en'
const query = new URLSearchParams(globalThis.location?.search).get('lang')
let lang = 'zh'
try {
  if (localStorage.getItem(key) === 'en') lang = 'en'
} catch { /* Private browsing */ }

export const getLang = () => lang
export const isEn = () => lang === 'en'
export const t = (zh, en) => isEn() ? en : zh
export const pick = obj => obj[lang]

export function setLang(value) {
  if (!valid(value)) return
  lang = value
  try { localStorage.setItem(key, lang) } catch { /* Use session state */ }
  if (globalThis.document) document.documentElement.lang = t('zh-CN', 'en')
  if (globalThis.history && valid(query)) {
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    history.replaceState(history.state, '', url)
  }
}

setLang(valid(query) ? query : lang)
