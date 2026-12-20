// Issue #535 — the guide-settings store suite: the defaults, the two
// switches' observable surface and the named-error read path (criterion 5 —
// an unknown stored value is the named fail-closed error, never a silent
// default; reverting the validation turns the unknown-code test red).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createGuideSettingsStore,
  GuideSettingsError,
  type GuideSettingsPersistence,
} from './guideSettingsStore.ts';

// A scripted dumb port: the reads answer from the map, the writes update it —
// the same fake-seam shape the ui-locale suites build.
function fakePort(stored: { guideLanguage?: string | null; hints?: string | null } = {}): {
  port: GuideSettingsPersistence;
  writes: Array<{ guideLanguage: string | null } | { hints: 'on' | 'off' }>;
} {
  let language = stored.guideLanguage ?? null;
  let hints = stored.hints ?? null;
  const writes: Array<{ guideLanguage: string | null } | { hints: 'on' | 'off' }> = [];
  return {
    port: {
      readGuideLanguage: () => language,
      writeGuideLanguage: (value) => {
        language = value === null ? 'ui' : value;
        writes.push({ guideLanguage: value });
      },
      readHints: () => hints,
      writeHints: (value) => {
        hints = value;
        writes.push({ hints: value });
      },
    },
    writes,
  };
}

test('defaults: «як у інтэрфейсе» and hints on, without any port', () => {
  const store = createGuideSettingsStore();
  assert.deepEqual(store.current(), { guideLanguage: null, hints: true });
});

test('an explicit language switch writes the port and notifies the listeners', () => {
  const { port, writes } = fakePort();
  const store = createGuideSettingsStore(port);
  const events: Array<string | null> = [];
  store.subscribe(() => events.push(store.current().guideLanguage));
  store.setGuideLanguage('pl');
  assert.equal(store.current().guideLanguage, 'pl');
  assert.deepEqual(events, ['pl']);
  assert.deepEqual(writes, [{ guideLanguage: 'pl' }]);
});

test('switching back to «як у інтэрфейсе» writes the null choice through the port', () => {
  const { port, writes } = fakePort({ guideLanguage: 'pl' });
  const store = createGuideSettingsStore(port);
  store.setGuideLanguage(null);
  assert.equal(store.current().guideLanguage, null);
  assert.deepEqual(writes, [{ guideLanguage: null }]);
});

test('an unchanged switch notifies nobody and writes nothing', () => {
  const { port, writes } = fakePort({ guideLanguage: 'pl' });
  const store = createGuideSettingsStore(port);
  let fired = 0;
  store.subscribe(() => {
    fired += 1;
  });
  store.setGuideLanguage('pl');
  assert.equal(fired, 0);
  assert.deepEqual(writes, []);
});

test('the hints switch writes on/off and notifies; the second identical call does not', () => {
  const { port, writes } = fakePort();
  const store = createGuideSettingsStore(port);
  const events: boolean[] = [];
  store.subscribe(() => events.push(store.current().hints));
  store.setHints(false);
  assert.equal(store.current().hints, false);
  store.setHints(false);
  assert.deepEqual(events, [false]);
  assert.deepEqual(writes, [{ hints: 'off' }]);
  store.setHints(true);
  assert.equal(store.current().hints, true);
  assert.deepEqual(writes, [{ hints: 'off' }, { hints: 'on' }]);
});

test('criterion 5: an unknown stored language code is the named fail-closed error, never a silent default', () => {
  const { port } = fakePort({ guideLanguage: 'xx' });
  assert.throws(
    () => createGuideSettingsStore(port),
    (error: unknown) => error instanceof GuideSettingsError && error.rule === 'guide-language-unknown',
  );
});

test('a stored closed code is a known value: the session falls back to «як у інтэрфейсе» without throwing', () => {
  // A registered-but-release-closed code (ru is registered, not open) is not
  // in the open set — the G21.50 idiom: the session fallback stands, the
  // store never invents a switch.
  const { port } = fakePort({ guideLanguage: 'ru' });
  const store = createGuideSettingsStore(port);
  assert.equal(store.current().guideLanguage, null);
});

test('a corrupt stored hints value is the named fail-closed error', () => {
  const { port } = fakePort({ hints: 'yes' });
  assert.throws(
    () => createGuideSettingsStore(port),
    (error: unknown) => error instanceof GuideSettingsError && error.rule === 'guide-hints-unknown',
  );
});

test('the stored choices land in the state: explicit language and hints off', () => {
  const { port } = fakePort({ guideLanguage: 'uk', hints: 'off' });
  const store = createGuideSettingsStore(port);
  assert.deepEqual(store.current(), { guideLanguage: 'uk', hints: false });
});

test('a failed durable write leaves the session choice standing (the G21.15 best-effort idiom)', () => {
  const failingPort: GuideSettingsPersistence = {
    readGuideLanguage: () => null,
    writeGuideLanguage: () => {
      throw new Error('db closed');
    },
    readHints: () => null,
    writeHints: () => {
      throw new Error('db closed');
    },
  };
  const store = createGuideSettingsStore(failingPort);
  const events: number[] = [];
  store.subscribe(() => events.push(1));
  store.setGuideLanguage('pl');
  store.setHints(false);
  assert.deepEqual(store.current(), { guideLanguage: 'pl', hints: false });
  assert.equal(events.length, 2);
});

test('setGuideLanguage refuses an unknown code with the named error and changes nothing', () => {
  const store = createGuideSettingsStore();
  assert.throws(
    () => store.setGuideLanguage('xx'),
    (error: unknown) => error instanceof GuideSettingsError && error.rule === 'guide-language-unknown',
  );
  assert.equal(store.current().guideLanguage, null);
});

test('setHints refuses a non-boolean with the named error and changes nothing', () => {
  const store = createGuideSettingsStore();
  assert.throws(
    () => store.setHints('off' as unknown as boolean),
    (error: unknown) => error instanceof GuideSettingsError && error.rule === 'guide-hints-unknown',
  );
  assert.equal(store.current().hints, true);
});

test('the subscription unsubscribe stops the notifications', () => {
  const store = createGuideSettingsStore();
  let fired = 0;
  const unsubscribe = store.subscribe(() => {
    fired += 1;
  });
  store.setGuideLanguage('pl');
  unsubscribe();
  store.setGuideLanguage(null);
  assert.equal(fired, 1);
});
