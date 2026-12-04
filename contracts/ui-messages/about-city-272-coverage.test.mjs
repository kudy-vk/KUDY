import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'));
const ids = source.records.filter((record) => record.id.startsWith('native.aboutCity.')).map((record) => record.id);

for (const locale of ['de', 'es', 'fr', 'cs', 'uk', 'zh', 'sv']) {
  test(`${locale} provides every About City message`, () => {
    const catalogue = JSON.parse(readFileSync(new URL(`./translations/${locale}.json`, import.meta.url), 'utf8'));
    const records = new Map(catalogue.records.map((record) => [record.id, record]));
    assert.ok(ids.length > 0);
    for (const id of ids) {
      assert.match(records.get(id)?.value ?? '', /\S/, `${locale}: ${id}`);
    }
  });
}
