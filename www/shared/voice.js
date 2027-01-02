// A single media element keeps the iPad's playback permission across taps.
// The page's index contains only filenames and word cues. Fetch sound on demand.
(() => {
  'use strict';
  const base = '/shared/voice/';
  const clips = new Map();
  const tours = new Map();
  let player, current;
  const key = (text, lang) => lang.slice(0, 2) + ':' +
    text.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');

  function cancelSpeech() {
    try { window.speechSynthesis?.cancel(); } catch { /* Optional on iPad. */ }
  }

  function finish(run, result) {
    if (current !== run) return;
    current = null;
    clearTimeout(run.timer);
    cancelAnimationFrame(run.frame);
    if (player) {
      player.onended = player.onerror = player.onplaying = null;
      player.pause();
    }
    if (run.speech) cancelSpeech();
    if (run.button) {
      run.button.setAttribute('aria-pressed', 'false');
      window.dispatchEvent(new Event('lucca:guideend'));
    }
    run.done?.(result);
    if (result === false) run.fallback?.();
  }

  function stop() {
    if (current) finish(current, null);
  }

  function playFile(file, options) {
    stop();
    cancelSpeech();
    const run = current = options;
    const { button, word, cues } = run;
    button?.setAttribute('aria-pressed', 'true');
    const failed = () => {
      if (run !== current || run.speech) return;
      if (!button) return finish(run, false);
      // The guide script is also the accessible fallback if the MP3 is unavailable.
      clearTimeout(run.timer);
      player?.pause();
      try {
        const u = run.speech = new SpeechSynthesisUtterance(run.text);
        u.lang = run.lang === 'en' ? 'en-US' : 'zh-CN';
        u.rate = .92;
        u.onend = u.onerror = () => finish(run, false);
        run.timer = setTimeout(() => finish(run, false), 60000);
        speechSynthesis.speak(u);
      } catch { finish(run, false); }
    };
    try {
      player ??= new Audio();
      player.src = file.startsWith('/') ? file : base + file;
      player.defaultPlaybackRate = run.rate || 1;
      player.playbackRate = run.rate || 1;
      player.preservesPitch = true;
      player.onerror = failed;
      player.onended = () => finish(run, true);
      run.timer = setTimeout(failed, 7000);
      player.onplaying = () => {
        if (current !== run || run.speech) return;
        clearTimeout(run.timer);
        if (!word || !cues || run.frame) return;
        let last = -1;
        function tick() {
          if (current !== run) return;
          const time = player.currentTime * 1000;
          let i = 0;
          while (i + 1 < cues.length && cues[i + 1] <= time) i++;
          if (last !== i) word(last = i);
          run.frame = requestAnimationFrame(tick);
        }
        tick();
      };
      player.play().catch(failed);
    } catch { failed(); }
  }

  window.LuccaVoice = {
    add(entries) {
      for (const [text, clip] of Object.entries(entries)) clips.set(text, clip);
    },
    guides(entries) {
      for (const [id, guide] of Object.entries(entries)) tours.set(id, guide);
    },
    has(text, lang) { return clips.has(key(text, lang)); },
    stop,
    stopReading() { if (!current?.button) stop(); },
    stopGuide() { if (current?.button) stop(); },
    // A miss belongs to the existing reading code. A cancelled request must
    // never call its error fallback after a more recent tap.
    play(text, lang, options = {}) {
      stop();
      const clip = clips.get(key(text, lang));
      if (!clip) return false;
      const [digest, cues] = Array.isArray(clip) ? clip : [clip];
      // Hanzi tone pairs reuse the existing human syllables by their site paths.
      const file = digest.startsWith('/') ? digest : digest.slice(0, 2) + '/' + lang.slice(0, 2) + '.' + digest + '.mp3';
      playFile(file, { ...options, cues });
      return true;
    },
  };

  const playIcon = '<path d="M5 6.3a1 1 0 0 1 1.55-.84l9 5.7a1 1 0 0 1 0 1.68l-9 5.7A1 1 0 0 1 5 17.7Z"/>' +
    '<path d="M17 7a7.5 7.5 0 0 1 0 10M20 4a12 12 0 0 1 0 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
  class Guide extends HTMLElement {
    connectedCallback() {
      if (this.children.length) return;
      const dual = this.hasAttribute('bilingual');
      for (const lang of dual ? ['zh', 'en'] : ['']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'voice-play';
        button.setAttribute('aria-pressed', 'false');
        if (lang) button.lang = lang;
        button.innerHTML = '<svg viewBox="0 0 26 24" aria-hidden="true"><g>' + playIcon +
          '</g><rect x="6" y="5" width="14" height="14" rx="2"/></svg>';
        if (dual) button.append(lang === 'zh' ? '中' : 'EN');
        button.onclick = () => {
          if (current?.button === button) return stop();
          const id = this.getAttribute('topic');
          const guide = tours.get(id);
          if (!guide) return;
          const language = guide[lang || this.language] ? lang || this.language : 'zh';
          const [file, text] = guide[language];
          stop();
          window.dispatchEvent(new Event('lucca:guide'));
          playFile('guides/' + file, { button, text, lang: language });
        };
        this.append(button);
      }
      this.label();
    }
    disconnectedCallback() {
      if (current?.button && this.contains(current.button)) stop();
    }
    get language() { return document.documentElement.lang.startsWith('en') ? 'en' : 'zh'; }
    label() {
      for (const b of this.children) {
        const en = (b.lang || this.language) === 'en';
        b.title = en ? 'Play guide' : '听讲解';
        b.setAttribute('aria-label', b.lang ? (en ? 'Play English guide' : '听中文讲解') : b.title);
      }
    }
  }
  customElements.define('lucca-guide', Guide);
  new MutationObserver(() => {
    window.LuccaVoice.stopGuide();
    document.querySelectorAll('lucca-guide').forEach(el => el.label());
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
