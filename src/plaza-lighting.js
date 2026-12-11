export const PLAZA_TIMES = [
  { id: 'day', label: '晴空', icon: 'sun' },
  { id: 'sunset', label: '晚霞', icon: 'sunset' },
  { id: 'night', label: '星夜', icon: 'moon' },
];

const THEME_KEY = 'odd-little-club-plaza';
const positionOf = mode => PLAZA_TIMES.findIndex(time => time.id === mode);
const clamp = value => Math.max(0, Math.min(1, value));

export function readPlazaTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (positionOf(saved) !== -1) return saved;
  } catch { /* The plaza also works without persistent storage. */ }
  return 'day';
}

export function mountPlazaLighting(hero, asset, setMachineLight, showError) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const views = new Map([...hero.querySelectorAll('[data-plaza-frame]')].map(picture => [picture.dataset.plazaFrame, picture]));
  const buttons = hero.querySelectorAll('[data-plaza]');
  const group = hero.querySelector('.plaza-themes');
  let destination = positionOf(hero.dataset.plazaTheme);
  let position = destination;
  let request = 0;
  let animation;

  function paint(value) {
    position = value;
    const dusk = clamp(value);
    const night = clamp(value - 1);
    hero.style.setProperty('--dusk', dusk.toFixed(4));
    hero.style.setProperty('--night', night.toFixed(4));
    hero.style.setProperty('--golden-hour', (dusk * (1 - night)).toFixed(4));
    hero.style.setProperty('--light-sweep', `${(value * 13).toFixed(2)}%`);
    setMachineLight(value);
  }

  function prepare(id) {
    const picture = views.get(id);
    const image = picture.querySelector('img');
    if (!image.hasAttribute('src')) {
      picture.querySelector('source').srcset = asset(`plaza-${id}-small.webp`);
      image.src = asset(`plaza-${id}.webp`);
    }
    return image.decode();
  }

  function animateTo(target) {
    cancelAnimationFrame(animation);
    if (motion.matches || target === position) { paint(target); return; }
    const throughDusk = (position < 1 && target > 1) || (position > 1 && target < 1);
    function fade(from, to, hold, after) {
      const duration = 720 + 650 * Math.abs(to - from);
      let started;
      function step(now) {
        started ??= now;
        const part = clamp((now - started) / duration);
        const ease = part * part * (3 - 2 * part);
        paint(from + (to - from) * ease);
        if (now - started < duration + hold) animation = requestAnimationFrame(step);
        else after?.();
      }
      animation = requestAnimationFrame(step);
    }
    if (throughDusk) fade(position, 1, 220, () => fade(1, target, 0));
    else fade(position, target, 0);
  }

  async function change(mode) {
    const target = positionOf(mode);
    if (target === -1) return;
    const ticket = ++request;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.plaza === mode));
    group.setAttribute('aria-busy', 'true');
    const start = Math.floor(Math.min(position, destination, target));
    const end = Math.ceil(Math.max(position, destination, target));
    try {
      const needed = motion.matches ? [PLAZA_TIMES[target]] : PLAZA_TIMES.slice(start, end + 1);
      await Promise.all(needed.map(time => prepare(time.id)));
    } catch {
      if (ticket !== request) return;
      buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.plaza === PLAZA_TIMES[destination].id));
      group.removeAttribute('aria-busy');
      showError();
      return;
    }
    if (ticket !== request) return;
    group.removeAttribute('aria-busy');
    destination = target;
    hero.dataset.plazaTheme = mode;
    animateTo(target);
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* Retain the selection for this visit. */ }
  }

  motion.addEventListener('change', () => {
    if (motion.matches) animateTo(destination);
  });
  paint(position);
  return { change, get position() { return position; } };
}
