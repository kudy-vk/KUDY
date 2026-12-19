import { button, el, panorama, svg } from './kit.mjs';

// Draft wording; the preview marks the language fallback outside the phone.
const WORDS = {
  be: ['Вітаем у KUDY!', 'Знаходзь цікавыя месцы, слухай гісторыі горада і выбірай, куды пайсці.', 'Паказаць меню', 'Прапусціць', 'Як карыстацца меню', 'Спыніць падказкі', 'Месцы і маршруты побач', 'Гарадскія прагулкі з гісторыямі', 'Ідэі, чым заняцца сёння', 'Аэрапорт, транспарт і карысныя звесткі', 'Твае прагулкі і налады'],
  en: ['Welcome to KUDY!', 'Find interesting places, listen to city stories and choose where to go.', 'Show me the menu', 'Skip', 'How to use the menu', 'Stop hints', 'Places and routes nearby', 'City walks with stories', 'Ideas for what to do today', 'Airport, transport and useful information', 'Your walks and settings'],
  pl: ['Witaj w KUDY!', 'Odkrywaj ciekawe miejsca, słuchaj historii miasta i wybieraj, dokąd pójść.', 'Pokaż menu', 'Pomiń', 'Jak korzystać z menu', 'Zatrzymaj podpowiedzi', 'Miejsca i trasy w pobliżu', 'Spacery po mieście z historiami', 'Pomysły na dzisiejszy dzień', 'Lotnisko, transport i przydatne informacje', 'Twoje spacery i ustawienia'],
};
const TARGETS = ['nearby', 'guides', 'discovery', 'reserve-1', 'kudy'];
const STEP_MS = 5000;

export function mountMenuTour({ body, head, stage, locale, first, markFallback }) {
  const language = Object.hasOwn(WORDS, locale) ? locale : 'en';
  if (language !== locale) markFallback(language);
  const [welcome, intro, startText, skipText, helpText, stopText, ...hints] = WORDS[language];
  body.classList.add('tour-preview');
  const menu = [...body.children];
  const help = el('button', { type: 'button', className: 'iconbtn tour-help', textContent: '?' });
  const titleHelp = (text) => help.setAttribute('aria-label', text);
  titleHelp(helpText);
  head.append(help);
  const slide = el('section', { className: 'tour-welcome', hidden: true, lang: language },
    el('div', { className: 'tour-welcome-art' }, panorama()),
    el('h2', { textContent: welcome }),
    el('p', { textContent: intro }),
    button(startText, { kind: 'primary', block: true, onPress: () => leaveWelcome(true) }),
    button(skipText, { block: true, onPress: () => leaveWelcome(false) }));
  const hint = el('div', { className: 'tour-hint', hidden: true, lang: language });
  hint.setAttribute('role', 'status');
  const line = svg('path', { fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const arrow = svg('svg', { class: 'tour-arrow', 'aria-hidden': 'true' }, line);
  arrow.style.display = 'none';
  body.append(slide, arrow, hint);
  let frame = 0, index = -1, elapsed = 0, previous = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function stop() {
    cancelAnimationFrame(frame);
    index = -1;
    hint.hidden = true;
    arrow.style.display = 'none';
    help.textContent = '?';
    titleHelp(helpText);
  }

  function openWelcome() {
    stop();
    menu.forEach(node => { node.inert = true; });
    slide.hidden = false;
  }

  function leaveWelcome(showHints) {
    slide.hidden = true;
    menu.forEach(node => { node.inert = false; });
    help.focus({ preventScroll: true });
    if (!showHints) return;
    index = 0;
    elapsed = previous = 0;
    help.textContent = '×';
    titleHelp(stopText);
    frame = requestAnimationFrame(tick);
  }

  function place() {
    const bounds = body.getBoundingClientRect();
    const target = stage.querySelector(`[data-piece="${TARGETS[index]}"] .caption`);
    const focus = target.getBoundingClientRect();
    const avoid = [...stage.querySelectorAll('.caption')].map(node => node.getBoundingClientRect());
    const x = focus.left + focus.width / 2 - bounds.left;
    const top = focus.top - bounds.top, bottom = focus.bottom - bounds.top;
    hint.hidden = false;
    hint.style.maxWidth = "";
    let w = hint.offsetWidth, h = hint.offsetHeight;
    const pad = 8, gap = 12;
    const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
    const center = clamp(x - w / 2, pad, bounds.width - w - pad);
    const minY = body.querySelector('.menu-title').getBoundingClientRect().bottom - bounds.top + 4;
    const ad = body.querySelector('.ad-zone:not([hidden])');
    const availableBottom = (ad ? ad.getBoundingClientRect().top - bounds.top : bounds.height) - pad;
    const maxY = availableBottom - h;
    const overlaps = (left, y) => avoid.some(r => bounds.left + left < r.right + 4 &&
      bounds.left + left + w > r.left - 4 && bounds.top + y < r.bottom + 4 &&
      bounds.top + y + h > r.top - 4);
    const positions = [top - h - gap, bottom + gap, top - h - 28, bottom + 28,
      stage.getBoundingClientRect().bottom - bounds.top + 6, maxY].flatMap(y =>
      [center, pad, bounds.width - w - pad].map(left => ({ left, y })));
    const safe = positions.filter(({ left, y }) => y >= minY && y <= maxY && !overlaps(left, y));
    const connector = ({ left, y }) => {
      const above = y + h <= top;
      const startX = clamp(x, left + pad, left + w - pad);
      const startY = above ? y + h : y;
      const endY = above ? top - 4 : bottom + 4;
      const direction = above ? 1 : -1;
      const steps = Math.ceil(Math.hypot(startX - x, startY - endY) / 3);
      // Do not lead a line through any other menu ribbon.
      const blocked = avoid.some(r => {
        if (r.left === focus.left && r.top === focus.top) return false;
        for (let i = 0; i <= steps; i++) {
          const px = bounds.left + startX + (x - startX) * i / steps;
          const py = bounds.top + startY + (endY - startY) * i / steps;
          if (px > r.left - 5 && px < r.right + 5 && py > r.top - 5 && py < r.bottom + 5) return true;
        }
        return false;
      });
      return { startX, startY, endY, direction, blocked };
    };
    let position = safe.find(candidate => !connector(candidate).blocked) ?? safe[0];
    if (!position) {
      // The large-text caption can use the full width of the free panorama
      // band. The arrow remains short instead of crossing other ribbons.
      hint.style.maxWidth = 'calc(100% - 16px)';
      w = hint.offsetWidth;
      h = hint.offsetHeight;
      const left = (bounds.width - w) / 2;
      const y = availableBottom - h;
      if (y >= minY && !overlaps(left, y)) position = { left, y };
    }
    if (!position) { hint.hidden = true; arrow.style.display = 'none'; return; }
    hint.style.left = `${position.left}px`;
    hint.style.top = `${position.y}px`;
    const { startX, startY, endY, direction, blocked } = connector(position);
    // If the only available caption space is far away, keep the arrow local.
    const short = blocked || Math.abs(startY - endY) > 85;
    line.setAttribute('d', `M ${short ? x : startX} ${short ? endY - direction * 16 : startY} L ${x} ${endY} M ${x-5} ${endY-direction*8} L ${x} ${endY} L ${x+5} ${endY-direction*8}`);
    arrow.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    arrow.style.display = 'block';
  }

  function tick(now) {
    if (index < 0) return;
    // Assembly is optional. Only pause during the existing reveal, not until
    // somebody finishes the puzzle. A held piece is never covered by a hint.
    const pause = document.hidden || stage.matches('.settling, .complete:not(.revealed)') ||
      stage.querySelector('[data-touch="held"], [data-touch="dragging"]');
    if (pause) {
      hint.hidden = true;
      arrow.style.display = 'none';
    } else {
      elapsed += previous ? Math.min(now - previous, 100) : 0;
      if (elapsed >= STEP_MS) {
        elapsed = 0;
        if (++index === TARGETS.length) { stop(); return; }
      }
      if (hint.dataset.target !== TARGETS[index] || hint.hidden) {
        hint.dataset.target = TARGETS[index];
        hint.textContent = hints[index];
        if (!reduced.matches) arrow.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 280 });
      }
      place();
    }
    previous = now;
    frame = requestAnimationFrame(tick);
  }

  help.addEventListener('click', () => index >= 0 ? stop() : openWelcome());
  // All real map actions still run through MenuMap.open; no event is swallowed.
  head.addEventListener('click', event => { if (event.target.closest('.walkbtn')) stop(); });
  if (first) openWelcome();
  return { stop, destroy: stop };
}
