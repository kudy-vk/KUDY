// Shared pieces of the production mockups: the review board, the phone frame,
// common components, the icon set and access to the app's interface strings.
// A screen module calls mountBoard() and fills the phone body it is given.
import { ICONS } from './kit-icons.mjs';
import { PANORAMA_VIEWBOX, panoramaPaths } from './panorama-paths.mjs';
import { BOARD_MESSAGE, DEFAULT_BOARD_STATE, DEVICES, LOCALES, validBoardState } from './board-state.mjs';
export { DEVICES, LOCALES } from './board-state.mjs';

const SVG = 'http://www.w3.org/2000/svg';

export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

// Resolve only the mockup's local draft strings. App-contract strings continue
// to come from appStrings() in the locale selected on the review board.
export function resolveDraftString(values, locale, order = []) {
  const valueFor = (language) => (Array.isArray(values)
    ? values[order.indexOf(language)]
    : values[language]);
  for (const language of [locale, 'en', 'be']) {
    const value = valueFor(language);
    if (typeof value === 'string' && value.length > 0) return { value, language };
  }
  throw new Error(`No local draft string for ${locale}, en or be`);
}

export function markDraftLanguages(root, languagesByText) {
  for (const node of root.querySelectorAll('*')) {
    const text = node.children.length === 0 ? node.textContent.trim() : '';
    const directText = [...node.childNodes]
      .filter((child) => child.nodeType === Node.TEXT_NODE)
      .map((child) => child.textContent.trim())
      .filter(Boolean)
      .join(' ');
    const language = languagesByText.get(text)
      ?? languagesByText.get(directText)
      ?? (node.textContent.trim() ? undefined : languagesByText.get(node.getAttribute('aria-label')));
    if (language) node.lang = language;
  }
}

// ---------- icons ----------

// A screen may add Lucide shapes it alone needs without touching the shared file.
const icons = { ...ICONS };
export function registerIcons(extra) { Object.assign(icons, extra); }

// The 24×24 shapes of one icon, for placing inside another <svg>.
export function iconShapes(name) {
  if (!icons[name]) throw new Error(`unknown icon: ${name}`);
  return icons[name].map(([tag, attrs]) => svg(tag, attrs));
}

export function icon(name, size = 20) {
  return svg('svg', { class: 'icon', viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' }, ...iconShapes(name));
}

// ---------- interface strings from the app contract ----------

// Strings the app already has are read from contracts/ui-messages, so a mockup
// never restates them. `ids` are record ids, e.g. 'native.chrome.back'.
const CONTRACT = new URL('../../../contracts/ui-messages/', import.meta.url);
const recordCache = new Map();

async function records(locale) {
  if (!recordCache.has(locale)) {
    const file = locale === 'be' ? 'source.json' : `translations/${locale}.json`;
    recordCache.set(locale, fetch(new URL(file, CONTRACT)).then((response) => {
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      return response.json();
    }));
  }
  return (await recordCache.get(locale)).records;
}

export async function appStrings(locale, ids) {
  const list = await records(locale);
  const out = {};
  for (const id of ids) {
    const record = list.find((entry) => entry.id === id);
    if (!record) throw new Error(`${locale}: no interface string ${id}`);
    out[id] = record.value ?? record.source;
  }
  return out;
}

// Link labels in the contract end with an arrow («Гіды →»); drop it for names.
export const plainLabel = (text) => text.replace(/\s*→$/, '');

// ---------- phone frame and review board ----------

function phone(deviceKey, theme) {
  const device = DEVICES[deviceKey];
  const frame = el('div', { className: 'phone' });
  frame.dataset.theme = theme;
  for (const [name, value] of Object.entries({ w: device.w, h: device.h, status: device.status, nav: device.nav })) {
    frame.style.setProperty(`--${name}`, `${value}px`);
  }
  const status = el('div', { className: 'status' }, el('span', { textContent: '9:41' }), el('i'));
  status.setAttribute('aria-hidden', 'true');
  const body = el('div', { className: 'body' });
  const sysnav = el('div', { className: `sysnav ${device.navKind}` });
  sysnav.setAttribute('aria-hidden', 'true');
  if (device.navKind === 'buttons') sysnav.append(el('i'), el('i'), el('i'));
  frame.append(status, body, sysnav);
  return { frame, body, device };
}

// Only the canonical same-origin catalog embeds a board with restorable state.
function catalogBridge(locales) {
  if (typeof window === 'undefined' || window.parent === window || !document.referrer) return null;
  const origin = window.location.origin;
  const catalog = new URL('../catalog.html', import.meta.url);
  const referrer = new URL(document.referrer);
  if (!['http:', 'https:'].includes(window.location.protocol)
      || referrer.origin !== origin || referrer.pathname !== catalog.pathname) return null;

  const restore = new Promise((resolve) => {
    const receive = (event) => {
      if (event.origin !== origin || event.source !== window.parent || event.data?.type !== BOARD_MESSAGE.restore) return;
      window.removeEventListener('message', receive);
      resolve(validBoardState(event.data.state, locales));
    };
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: BOARD_MESSAGE.ready, locales: Object.keys(locales) }, origin);
  });
  return {
    restore,
    publish(state) {
      window.parent.postMessage({ type: BOARD_MESSAGE.state, state: validBoardState(state, locales) }, origin);
    },
  };
}

// Builds the board inside <main class="board">: the standard switches (screen
// size, language, text size) plus the screen's own, an event line, and the
// same screen in the light and the dark theme side by side.
//
//   controls: [{ id, label, options: [[value, label], …] }] — first option is the default
//   stringIds: contract ids the screen needs (see appStrings)
//   build({ theme, frame, body, device, state, strings, say }) — fills `body`;
//     runs after the phone is in the page, so sizes can be measured;
//     may return a cleanup function, called before the next redraw.
export async function mountBoard({ controls = [], stringIds = [], locales = LOCALES, build }) {
  const root = document.querySelector('.board');
  const headerReview = window.location.hash === '#header-214';
  if (headerReview) {
    document.documentElement.dataset.headerReview = '214';
    root.append(el('p', { className: 'lead', textContent: 'Узгоднены макет #214: злева толькі стрэлка назад без подпісу месца прызначэння. Назва бягучага экрана асобна пасярэдзіне. Правыя дзеянні без змен.' }));
    controls = controls.map((control) => {
      if (control.id === 'walk' && control.options.some(([value]) => value === 'yes')) {
        return { ...control, options: [['yes', 'Актыўная'], ['paused', 'Прыпыненая'], ...control.options.filter(([value]) => value !== 'yes')] };
      }
      if (control.id === 'view' && control.options.some(([value]) => value === 'walk')) {
        return { ...control, options: [['walk', 'Ідзе прагулка'], ['walk-paused', 'Прыпыненая прагулка'], ...control.options.filter(([value]) => value !== 'walk')] };
      }
      if (control.id === 'view' && control.options.some(([value]) => value === 'active') && control.options.some(([value]) => value === 'paused')) {
        return { ...control, options: [...control.options.filter(([value]) => ['active', 'paused'].includes(value)), ...control.options.filter(([value]) => !['active', 'paused'].includes(value))] };
      }
      return control;
    });
  }
  const bridge = catalogBridge(locales);
  const state = { ...DEFAULT_BOARD_STATE, ...(bridge ? await bridge.restore : {}) };
  const standard = [
    { id: 'device', label: 'Экран', options: Object.keys(DEVICES).map((key) => [key, key.replace('x', ' × ')]) },
    { id: 'locale', label: 'Мова', options: Object.entries(locales) },
    { id: 'scale', label: 'Тэкст', options: [['1', 'Звычайны'], ['1.5', 'Буйны ×1,5']] },
  ];
  const bar = el('div', { className: 'controls' });
  const event = el('p', { className: 'event' });
  event.setAttribute('role', 'status');
  const fallback = el('p', { className: 'fallback-status', hidden: true });
  fallback.setAttribute('role', 'status');
  fallback.setAttribute('lang', 'en');
  const phones = el('div', { className: 'phones' });
  const say = (text) => { event.textContent = text; };
  const fallbackLanguages = new Set();
  let cleanups = [];
  let latest = 0;

  // A newer redraw supersedes one still in progress, so the board never shows stale phones.
  async function draw() {
    const run = (latest += 1);
    const markForRun = (language) => {
      if (run !== latest) return;
      fallbackLanguages.add(language);
      fallback.hidden = false;
      fallback.textContent = `Draft text: ${[...fallbackLanguages].map((code) => LOCALES[code] ?? code).join(', ')}`;
    };
    try {
      const strings = await appStrings(state.locale, stringIds);
      if (run !== latest) return;
      for (const cleanup of cleanups) cleanup();
      cleanups = [];
      phones.replaceChildren();
      fallbackLanguages.clear();
      fallback.hidden = true;
      fallback.textContent = '';
      say('');
      for (const theme of ['light', 'dark']) {
        const made = phone(state.device, theme);
        made.frame.lang = state.locale;
        made.frame.style.setProperty('--fs', state.scale);
        phones.append(el('figure', {}, el('figcaption', { textContent: theme === 'dark' ? 'Цёмная тэма' : 'Светлая тэма' }), made.frame));
        const screenState = headerReview
          ? { ...state, walk: state.walk === 'paused' ? 'yes' : state.walk, view: state.view === 'walk-paused' ? 'walk' : state.view }
          : state;
        const cleanup = await build({ ...made, theme, state: screenState, strings, say, markFallback: markForRun });
        if (run !== latest) {
          if (typeof cleanup === 'function') cleanup();
          return;
        }
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      }
    } catch (error) {
      if (run !== latest) return;
      say(`Не ўдалося паказаць экран: ${error.message}. Старонка працуе праз лакальны сервер, запушчаны з кораня рэпазіторыя.`);
    }
  }

  for (const control of [...standard, ...controls]) {
    const select = el('select', { id: control.id }, ...control.options.map(([value, label]) => el('option', { value, textContent: label })));
    if (!(control.id in state)) state[control.id] = control.options[0][0];
    select.value = String(state[control.id]);
    select.addEventListener('change', () => {
      state[control.id] = control.id === 'scale' ? Number(select.value) : select.value;
      if (Object.hasOwn(DEFAULT_BOARD_STATE, control.id)) bridge?.publish(state);
      draw();
    });
    bar.append(el('label', {}, control.label, select));
  }
  const again = el('button', { type: 'button', textContent: 'Адкрыць экран нанова' });
  again.addEventListener('click', draw);
  bar.append(again);
  root.append(bar, event, fallback, phones);
  bridge?.publish(state);
  await document.fonts.load('16px "Golos Text"');
  await document.fonts.load('32px Alegreya');
  await draw();
  return { state, say, draw };
}

// ---------- common components ----------

export function iconButton(name, label, onPress, size = 22) {
  const button = el('button', { className: 'iconbtn', type: 'button' }, icon(name, size));
  button.setAttribute('aria-label', label);
  if (onPress) button.addEventListener('click', onPress);
  return button;
}

// The round button that returns to the walk in progress; shown only while one runs.
export function walkButton(label, onPress) {
  const button = el('button', { className: 'walkbtn', type: 'button' }, el('span', {}, icon('footprints', 20)));
  button.setAttribute('aria-label', label);
  if (onPress) button.addEventListener('click', onPress);
  return button;
}

// Top bar of an inner screen: back arrow, title, optional controls on the right.
export function topbar({ title, backLabel, onBack, right = [] }) {
  const bar = el('div', { className: 'topbar' });
  if (backLabel) bar.append(iconButton('arrow-left', backLabel, onBack));
  bar.append(el('h2', { className: 'title', textContent: title }), ...right);
  return bar;
}

export function button(label, { kind = 'plain', iconName, disabled = false, block = false, onPress } = {}) {
  const node = el('button', { className: `btn${kind === 'primary' ? ' primary' : ''}${block ? ' block' : ''}`, type: 'button' }, iconName ? icon(iconName, 20) : null, label);
  if (disabled) node.setAttribute('aria-disabled', 'true');
  if (onPress) node.addEventListener('click', () => { if (!disabled) onPress(); });
  return node;
}

// The one round action of a screen. Icon only; `label` is its accessible name.
export function fab(iconName, label, { disabled = false, onPress } = {}) {
  const node = el('button', { className: 'fab', type: 'button' }, icon(iconName, 26));
  node.setAttribute('aria-label', label);
  if (disabled) node.setAttribute('aria-disabled', 'true');
  if (onPress) node.addEventListener('click', () => { if (!disabled) onPress(); });
  return node;
}

// The sign of a route point state, the same wherever a state is shown: on the
// map, in a card, in a list. An open point has no sign, only the plain dot.
export const STATE_ICON = { played: 'check', playing: 'volume-2', pending: 'hourglass', locked: 'lock', available: null };

export function marker(state, { small = false } = {}) {
  const node = el('span', { className: `marker ${state}${small ? ' small' : ''}` });
  if (STATE_ICON[state]) node.append(icon(STATE_ICON[state], small ? 13 : 17));
  return node;
}

// The reserved ad place. `loaded: false` removes the zone, as the app does when no ad arrives.
export function adZone(loaded = true) {
  const zone = el('div', { className: 'ad-zone' }, el('div', { className: 'ad-slot' }, el('span', { textContent: 'Рэклама' })));
  zone.hidden = !loaded;
  return zone;
}

// ---------- medallion of the map pieces ----------

// The filter that makes a medallion's rim waver like a pen stroke: a slow,
// shallow displacement. Put it into the <svg> that draws the medallion and
// refer to it as `filter: url(#<id>)`; `id` must be unique in the page. The
// medallion's colours are the --medal-* values of kit.css.
export function penStroke(id) {
  return svg('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%' },
    svg('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.07, numOctaves: 2, seed: 7, result: 'noise' }),
    svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: 2.4, xChannelSelector: 'R', yChannelSelector: 'G' }));
}

// ---------- engraved panorama of Gdańsk ----------

// The drawing itself lives in panorama-paths.mjs — the pure builder the app
// consumes too (components/city-panorama.tsx, issue #216); this file only
// paints it into the browser DOM.
export function panorama() {
  // Decoration only: it carries no information a screen reader needs.
  const root = svg('svg', { class: 'panorama', viewBox: PANORAMA_VIEWBOX, 'aria-hidden': 'true' });
  for (const { cls, d } of panoramaPaths()) root.append(svg('path', { class: cls, d }));
  return root;
}
