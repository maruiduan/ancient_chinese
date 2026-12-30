export const $ = selector => document.querySelector(selector);
export const all = selector => document.querySelectorAll(selector);
export const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function press(selector, active) {
  for (const button of all(selector)) button.setAttribute('aria-pressed', active(button));
}

export function svg(name, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

// Sample the actual path across a wheel or multiple rows of keys. A fast
// move can cross several targets between consecutive pointer events.
export function traceMove(finger, event, visit) {
  const dx = event.clientX - finger.clientX, dy = event.clientY - finger.clientY;
  const steps = Math.min(128, Math.ceil(Math.hypot(dx, dy) / 4));
  for (let i = 1; i < steps; i++) {
    visit(finger.clientX + dx * i / steps, finger.clientY + dy * i / steps);
  }
  finger.clientX = event.clientX;
  finger.clientY = event.clientY;
}

// Pointer capture keeps a stroke alive across gaps. Hit-test under each
// finger independently, leaving keyboard and assistive clicks intact.
export function glide(surface, selector, hit, { deferTouch = false } = {}) {
  const fingers = new Map();
  surface.addEventListener('pointerdown', event => {
    const pad = event.target.closest(selector);
    if (!pad || event.button !== 0) return;
    surface.setPointerCapture(event.pointerId);
    const start = deferTouch && event.pointerType === 'touch' ? event : null;
    const finger = { pad, start, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY };
    fingers.set(event.pointerId, finger);
    if (!start) hit(pad, null, finger);
  });
  surface.addEventListener('pointermove', event => {
    const finger = fingers.get(event.pointerId);
    if (!finger?.pad.isConnected) return;
    const { pad: previous, start } = finger;
    if (start) {
      const dx = Math.abs(event.clientX - start.clientX);
      const dy = Math.abs(event.clientY - start.clientY);
      if (Math.max(dx, dy) < 8) return;
      // Vertical motion scrolls the phone layout but plays the wide column.
      if (dy >= dx && getComputedStyle(surface).touchAction === 'pan-y') {
        fingers.delete(event.pointerId);
        surface.releasePointerCapture(event.pointerId);
        return;
      }
      finger.start = null;
      hit(previous, null, finger);
    }
    function visit(x, y) {
      const pad = document.elementFromPoint(x, y)?.closest(selector);
      if (!pad || pad === finger.pad || !surface.contains(pad)) return;
      const last = finger.pad;
      finger.pad = pad;
      hit(pad, last, finger);
    }
    if (finger.trace) traceMove(finger, event, visit);
    visit(event.clientX, event.clientY);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, event => {
      const finger = fingers.get(event.pointerId);
      fingers.delete(event.pointerId);
      if (type === 'pointerup' && finger?.start && finger.pad.isConnected) hit(finger.pad, null, finger);
    });
  }
  surface.addEventListener('click', event => {
    const pad = event.target.closest(selector);
    if (pad && event.detail === 0) hit(pad, null, {});
  });
  return () => {
    for (const id of fingers.keys()) {
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    }
    fingers.clear();
  };
}

export function playButton(selector, playing, label = t('播放', 'Play'), canPause = true) {
  const button = $(selector);
  const action = canPause ? t('暂停', 'Pause') : t('停止试听', 'Stop listening');
  button.querySelector('use').setAttribute('href', playing ? (canPause ? '#pause' : '#square') : '#play');
  button.querySelector('span').textContent = playing ? action : label;
}
