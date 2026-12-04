# Шасцярня ў кавалку налад

*2026-12-02T23:24:19Z by Showboat 0.6.1*
<!-- showboat-id: 98753e44-6c9c-49ff-b6cc-ef64b88d030e -->

Прынятая выява паказваецца ў стужцы налад; тэст правярае production-рэндэр, а асобная праверка — PNG з альфа-каналам.

```bash
node --test --test-reporter=dot test/settings-gear-asset.test.mjs
```

```output
.
```

```bash
set -o pipefail; ./node_modules/.bin/jest --runInBand --silent docs/design/brand/outputs/menu-map-city-only/native/settings-gear.acceptance.test.tsx 2>&1 | grep -E "^(PASS|Test Suites:|Tests:)" | sed -E "s/ \([0-9.]+ s\)$//"
```

```output
PASS docs/design/brand/outputs/menu-map-city-only/native/settings-gear.acceptance.test.tsx
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
```
