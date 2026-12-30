import { $, all, t, press } from './ui.js';
import { setMuted, silence } from './audio.js';
import { xylophone } from './xylophone.js';
import { rhythm } from './rhythm.js';
import { waves } from './waves.js';

const labs = { xylophone, rhythm, waves };
let current;
function stop() {
  silence();
  current?.stop();
}

function show(id) {
  stop();
  if (!Object.hasOwn(labs, id)) id = 'xylophone';
  current = labs[id];
  for (const article of all('article')) article.hidden = article.id !== id;
  press('[data-lab]', button => button.dataset.lab === id);
  current.refresh();
}

function language(lang) {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  for (const el of all('[data-en]')) {
    const key = el.tagName === 'META' ? 'content' : 'textContent';
    el.dataset.zh ??= el[key];
    el[key] = t(el.dataset.zh, el.dataset.en);
  }
  for (const el of all('[data-en-label]')) {
    el.dataset.zhLabel ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label', t(el.dataset.zhLabel, el.dataset.enLabel));
  }
  $('#home').href = t('/', '/?lang=en');
  press('[data-lang]', button => button.dataset.lang === lang);
  try { localStorage.setItem('lucca-lang', lang); } catch { /* Use the URL in private mode. */ }
  show(location.hash.slice(1));
}

for (const button of all('[data-lang]')) button.addEventListener('click', () => {
  const url = new URL(location.href);
  url.searchParams.set('lang', button.dataset.lang);
  history.replaceState(null, '', url);
  language(button.dataset.lang);
});
for (const button of all('[data-lab]')) button.addEventListener('click', () => {
  history.replaceState(null, '', '#' + button.dataset.lab);
  show(button.dataset.lab);
});
$('#stop').addEventListener('click', stop);
$('#mute').addEventListener('click', event => {
  const button = event.currentTarget;
  const mute = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', mute);
  setMuted(mute);
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') stop(); });
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
window.addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

let lang = new URL(location.href).searchParams.get('lang');
if (lang !== 'en' && lang !== 'zh') {
  try { lang = localStorage.getItem('lucca-lang'); } catch { lang = 'zh'; }
}
language(lang === 'en' ? 'en' : 'zh');
