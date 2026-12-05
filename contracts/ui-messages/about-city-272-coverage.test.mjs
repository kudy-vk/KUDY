import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const PREFIX = 'native.aboutCity.';
// The review-note clause that justifies a value equal to the English one when
// the term is simply spelled alike in that language.
const SHARED_SPELLING_NOTE = 'супадае з англійскім напісаннем';
const LOCALES = ['de', 'es', 'fr', 'cs', 'uk', 'zh', 'sv', 'pl', 'nb', 'da', 'pt', 'it'];
const PROBE = `${PREFIX}head.food`;

const source = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'));
const ids = source.records.filter((record) => record.id.startsWith(PREFIX)).map((record) => record.id);
const catalogueOf = (locale) => JSON.parse(readFileSync(new URL(`./translations/${locale}.json`, import.meta.url), 'utf8'));
const english = new Map(catalogueOf('en').records.map((record) => [record.id, record.value]));
const belarusian = new Map(source.records.map((record) => [record.id, record.source]));

function assertEveryMessage(locale, catalogue) {
  const records = new Map(catalogue.records.map((record) => [record.id, record]));
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.match(records.get(id)?.value ?? '', /\S/, `${locale}: ${id}`);
  }
}

// Issue #560: a value equal to the English one is the fallback in disguise,
// unless the name is spelled the same in the be source (brands, official stop
// and service names) or the record's review says the native term merely looks
// like the English one.
function englishDisguised(catalogue) {
  return catalogue.records
    .filter(({ id, value }) => ids.includes(id) && value === english.get(id) && belarusian.get(id) !== value)
    .filter(({ review }) => !review?.note?.includes(SHARED_SPELLING_NOTE))
    .map(({ id }) => id);
}

for (const locale of LOCALES) {
  test(`${locale} provides every About City message`, () => {
    assertEveryMessage(locale, catalogueOf(locale));
  });

  test(`${locale} carries no About City message copied from English`, () => {
    assert.deepEqual(englishDisguised(catalogueOf(locale)), []);
  });
}

test('issue #560: a missing translation fails the coverage check and names its key', () => {
  const catalogue = catalogueOf('pl');
  const withoutOne = { records: catalogue.records.filter(({ id }) => id !== PROBE) };
  assert.throws(() => assertEveryMessage('pl', withoutOne), /pl: native\.aboutCity\.head\.food/);
});

test('issue #560: a translation replaced by the English fallback fails and names its key alone', () => {
  const catalogue = catalogueOf('pl');
  assert.deepEqual(englishDisguised(catalogue), []);
  const replaced = structuredClone(catalogue);
  replaced.records.find(({ id }) => id === PROBE).value = english.get(PROBE);
  assert.deepEqual(englishDisguised(replaced), [PROBE]);
});
