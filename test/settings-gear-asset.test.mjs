import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('accepted settings gear is a square PNG with an alpha channel', () => {
  const image = readFileSync(new URL('../docs/design/brand/outputs/settings-icon-523/gear.png', import.meta.url));
  assert.deepEqual(image.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(image.readUInt32BE(16), image.readUInt32BE(20));
  assert.equal(image[25], 6);
  assert.ok(readFileSync(new URL('../assets/settings-gear.png', import.meta.url)).equals(image), 'runtime gear must match the approved artwork');
});
