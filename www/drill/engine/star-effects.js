import { element, icon } from './ui.js';
import { DAILY_GOAL, dayKey } from './stars.js';

const counter = document.querySelector('#stars');
const flight = document.querySelector('#star-flight');
const toast = document.querySelector('#celebration');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let dismiss;

export function updateStars({ total, days }) {
  const today = days[dayKey()] ?? 0;
  const reached = today >= DAILY_GOAL;
  document.querySelector('#star-count').textContent = total;
  document.querySelector('#today').textContent = '今日 ' + today + ' / ' + DAILY_GOAL + (reached ? ' ✓' : '');
  document.querySelector('#goal-fill').style.width = Math.min(100, 100 * today / DAILY_GOAL) + '%';
  counter.dataset.reached = reached;
  counter.setAttribute('aria-label', '星星宝箱和日历，累计 ' + total + ' 星，今日 ' + today + ' 星，目标 ' + DAILY_GOAL + ' 星');
}

export function clearEffects() {
  clearTimeout(dismiss);
  flight.replaceChildren();
  toast.hidden = true;
}

function fly(source, count) {
  const start = source.getBoundingClientRect(), dest = counter.querySelector('.pixel').getBoundingClientRect();
  const x = start.x + start.width / 2, y = start.y + start.height / 2;
  const dx = dest.x + dest.width / 2 - x, dy = dest.y + dest.height / 2 - y;
  for (let i = 0; i < count; i++) {
    const star = icon('star', 'flying-star');
    const spread = (i - (count - 1) / 2) * Math.min(70, start.width * .34);
    star.style.left = x + 'px';
    star.style.top = y + 'px';
    flight.append(star);
    const animation = star.animate([
      { transform: 'scale(.1) rotate(-35deg)' },
      { transform: 'translate(' + spread + 'px,-56px) scale(1.18) rotate(10deg)', offset: .26 },
      { transform: 'translate(' + spread + 'px,-68px) scale(1)', offset: .43 },
      { transform: 'translate(' + (dx * .32 + spread) + 'px,' + (dy * .68) + 'px) scale(.8) rotate(50deg)', offset: .72 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.35) rotate(144deg)' },
    ], { duration: 710, delay: i * 60, easing: 'ease-in-out', fill: 'backwards' });
    animation.onfinish = () => {
      if (!star.isConnected) return;
      star.remove();
      if (i === count - 1) counter.animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.08)', background: '#ffdc5f' }, { transform: 'scale(1)' },
      ], 280);
    };
  }
}

function confetti() {
  for (let i = 0; i < 32; i++) {
    const piece = element('i', 'confetti');
    piece.style.left = Math.random() * 100 + '%';
    flight.append(piece);
    const drift = Math.random() * 160 - 80;
    piece.animate([
      { transform: 'translateY(-20px)' },
      { transform: 'translate(' + drift + 'px,95vh) rotate(640deg)', opacity: 0 },
    ], { duration: 1200 + Math.random() * 600, delay: Math.random() * 350 }).onfinish = () => piece.remove();
  }
}

export function starFeedback(question, { earned, reachedGoal, prize }) {
  clearEffects();
  const animate = !reduced.matches && !!flight.animate;
  const label = question.querySelector('.instruction');
  label.textContent = ['这次没得星，再试试吧', '答对了', '又快又准', '快答连击'][earned];
  if (!earned) return;
  const gain = element('b', 'star-gain', '+' + earned);
  gain.append(icon('star', 'pixel'));
  label.append(gain);
  if (animate) fly(question.querySelector('.right'), earned);
  if (reachedGoal || prize) {
    toast.replaceChildren(icon('star', 'pixel'), reachedGoal ? '集满 ' + DAILY_GOAL + ' 星，今日达标！' : '解锁了' + prize.name + '！');
    toast.hidden = false;
    if (reachedGoal && animate) confetti();
    dismiss = setTimeout(() => { toast.hidden = true; }, 2000);
  }
}
