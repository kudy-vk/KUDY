// Insets follow the ADS-01 layout study: status 24/47 dp, system navigation
// 48 dp (three buttons) or 34 dp (gesture bar).
export const DEVICES = {
  '320x640': { w: 320, h: 640, status: 24, nav: 48, navKind: 'buttons' },
  '360x800': { w: 360, h: 800, status: 24, nav: 48, navKind: 'buttons' },
  '390x844': { w: 390, h: 844, status: 47, nav: 34, navKind: 'gesture' },
  '430x932': { w: 430, h: 932, status: 47, nav: 34, navKind: 'gesture' },
};

// The eight interface languages of R11 (docs/15_guide_decisions.md).
export const LOCALES = {
  be: 'Беларуская',
  en: 'English',
  uk: 'Українська',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  cs: 'Čeština',
  sv: 'Svenska',
  nb: 'Norsk bokmål',
  pl: 'Polski',
  da: 'Dansk',
  nl: 'Nederlands',
  pt: 'Português',
};

// The main menu already exposes one additional language; the transport accepts
// the union, and each board still validates against its own options.
export const MENU_LOCALES = { ...LOCALES, it: 'Italiano' };

// The catalog and the board share the same allowlist and transport values.
export const DEFAULT_BOARD_STATE = Object.freeze({ device: '390x844', locale: 'be', scale: 1 });
export const BOARD_MESSAGE = Object.freeze({
  ready: 'kudy:board-ready',
  restore: 'kudy:board-restore',
  state: 'kudy:board-state',
});

export function validBoardState(input, locales = MENU_LOCALES) {
  const valid = {};
  if (!input || typeof input !== 'object') return valid;
  if (typeof input.device === 'string' && Object.hasOwn(DEVICES, input.device)) valid.device = input.device;
  if (typeof input.locale === 'string' && Object.hasOwn(locales, input.locale)) valid.locale = input.locale;
  if ([1, 1.5, '1', '1.5'].includes(input.scale)) valid.scale = Number(input.scale);
  return valid;
}

export function readBoardParams(raw) {
  const params = new URLSearchParams(raw);
  if (params.getAll('board').length !== 1 || params.get('board') !== '1') return {};
  const values = {};
  for (const key of Object.keys(DEFAULT_BOARD_STATE)) {
    if (params.getAll(key).length === 1) values[key] = params.get(key);
  }
  return validBoardState(values);
}

export function writeBoardParams(state) {
  const values = validBoardState(state);
  return Object.keys(values).length ? new URLSearchParams({ board: '1', ...values }).toString() : '';
}
