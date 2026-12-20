// Issue #535 (the 2026-11-29 guides-section definition,
// docs/specifications/settings/2026-11-29-guides-section-definition.md) —
// the one guide-settings store of the «Гіды» section: the default audio
// language of new walks («Мова гідаў») and the quiet hint switch
// («Падказкі гідаў», R07/ADR G07.04). The idiom is the UI-locale store
// (controllers/uiLocaleStore.ts): one small observable store the My KUDY
// rows write and the surfaces read per render through the composition root.
//
// The owner's principle (issue #524, decision 2): «Мову мы наладжваем у
// наладах. Усё. Калі аўдыягіда на выбранай мове няма — будзе en». The
// default value is «як у інтэрфейсе» (null): the preview's own default rule
// (ADR G21.20/G21.21) then decides — this store never restates it. An
// explicit choice names the audio locale directly; the preview still falls
// back to English when the guide ships no audio in it.
//
// The hint switch is additive by default (true): on, the hints resolve by
// the existing rules unchanged; off, they never resolve — the setting is a
// user preference, not a diagnostic.
//
// Persistence rides the optional dumb port over the durable `settings` rows
// (the ui-locale seam idiom, controllers/sessionPorts.ts). The stored values
// are never trusted: an unknown language code is a named error (fail closed,
// the UiLocaleError idiom — never a silent default), while a registered but
// release-closed code is not an error — the session falls back to «як у
// інтэрфейсе», the row is not overwritten (the G21.50 closed-code idiom of
// the UI-locale store). A corrupt hints value is a named error too.
import { COMPLETE_UI_LOCALES, OPEN_UI_LOCALES, type CompleteUiLocaleCode } from '../contracts/ui-locales.ts';

// null = «як у інтэрфейсе» — the default audio language rides the preview's
// own rule (ADR G21.20/G21.21), which already starts from the UI locale.
export type GuideLanguageSetting = CompleteUiLocaleCode | null;

export interface GuideSettingsState {
  readonly guideLanguage: GuideLanguageSetting;
  readonly hints: boolean;
}

// The optional durable seam: read the stored choices at composition, write
// them on every switch. Absent until a device adapter supplies it. The
// values are raw (null = no row yet or the adapter-resolved «як у
// інтэрфейсе» choice / the factory-on hints default) — the store validates
// them, the seam never decides behavior.
export interface GuideSettingsPersistence {
  readonly readGuideLanguage: () => string | null;
  readonly writeGuideLanguage: (value: GuideLanguageSetting) => void;
  readonly readHints: () => string | null;
  readonly writeHints: (value: 'on' | 'off') => void;
}

export class GuideSettingsError extends Error {
  readonly rule:
    | 'guide-language-unknown'
    | 'guide-language-closed'
    | 'guide-hints-unknown';

  constructor(rule: 'guide-language-unknown' | 'guide-language-closed' | 'guide-hints-unknown', value: string) {
    super(`${rule}: ${value}`);
    this.name = 'GuideSettingsError';
    this.rule = rule;
  }
}

export interface GuideSettingsStore {
  readonly current: () => GuideSettingsState;
  readonly setGuideLanguage: (locale: string | null) => void;
  readonly setHints: (enabled: boolean) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

export function createGuideSettingsStore(persistence?: GuideSettingsPersistence): GuideSettingsStore {
  // The read path validates the stored values once at composition (criterion
  // 5): an unknown code or a corrupt hints value is the named error, never a
  // silent default. A registered-but-closed code is a known value — the
  // G21.50 idiom: the session falls back to «як у інтэрфейсе», the row is
  // not overwritten, a later read may restore the choice.
  const storedLanguage = persistence?.readGuideLanguage() ?? null;
  if (storedLanguage !== null && !(COMPLETE_UI_LOCALES as readonly string[]).includes(storedLanguage)) {
    throw new GuideSettingsError('guide-language-unknown', storedLanguage);
  }
  const storedOpen =
    storedLanguage !== null && (OPEN_UI_LOCALES as readonly string[]).includes(storedLanguage);
  const guideLanguage: GuideLanguageSetting = storedOpen ? (storedLanguage as CompleteUiLocaleCode) : null;
  const rawHints = persistence?.readHints() ?? null;
  if (rawHints !== null && rawHints !== 'on' && rawHints !== 'off') {
    throw new GuideSettingsError('guide-hints-unknown', rawHints);
  }
  const hints: boolean = rawHints !== 'off';

  let current: GuideSettingsState = { guideLanguage, hints };
  const listeners = new Set<() => void>();

  const validateLanguage = (locale: string | null): GuideLanguageSetting => {
    if (locale === null) return null;
    if (!(OPEN_UI_LOCALES as readonly string[]).includes(locale)) {
      throw new GuideSettingsError(
        (COMPLETE_UI_LOCALES as readonly string[]).includes(locale) ? 'guide-language-closed' : 'guide-language-unknown',
        locale,
      );
    }
    return locale as CompleteUiLocaleCode;
  };

  return {
    current: () => current,
    setGuideLanguage: (locale) => {
      // The write happens before the listeners run: a listener that reads
      // back through current() sees the value that fired the event. The
      // durable write is best-effort (the G21.15 idiom): a failed write
      // leaves the session choice standing; the row keeps its last
      // successful value and the next switch catches it up.
      const next = validateLanguage(locale);
      if (next === current.guideLanguage) return;
      current = { ...current, guideLanguage: next };
      try {
        persistence?.writeGuideLanguage(next);
      } catch {
        // the in-memory switch stands; the durable row is not the session's truth
      }
      for (const listener of listeners) listener();
    },
    setHints: (enabled) => {
      if (typeof enabled !== 'boolean') {
        throw new GuideSettingsError('guide-hints-unknown', String(enabled));
      }
      if (enabled === current.hints) return;
      current = { ...current, hints: enabled };
      try {
        persistence?.writeHints(enabled ? 'on' : 'off');
      } catch {
        // best-effort durable write
      }
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
