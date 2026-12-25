# Побач: Retry вяртае раён карты (#490)

*2026-12-25T16:54:09Z by Showboat 0.6.1*
<!-- showboat-id: 5e13128e-8317-4c2e-bd90-24196720b7b2 -->

Да выпраўлення кнопка Retry пасля збою тайлаў стварала камеру ў пачатковым
цэнтры (Труймесце або першы гід) і зноў уключала сачэнне за GPS, нават калі
чалавек зрушыў карту рукой.

Цяпер новая камера стартуе там, дзе была папярэдняя, а выбар «гляджу сам»
трымаецца да кнопкі «Дзе я».

Праверка ідзе на Jest-макеце MapLibre. Паводзіны на фізічнай прыладзе —
NOT-VERIFIED.

```bash
npx jest --config jest.config.js --verbose components/nearby-native-map.test.tsx -t retry 2>&1 | tr -d "\r" | grep -E "retry.* ms\)$|^Tests:" | sed -E "s/^ +[^ ]+ //; s/ \([0-9.]+ ms\)$//; s/^ +//"

```

```output
tile errors show retry in the same sized frame; missing catalog coordinates never become fake pins
retry restores a late-arriving guide center after a tile failure with no GPS
retry after a stale GPS fix restores the viewport the visitor last saw
retry keeps a manually panned viewport and leaves tracking off until recenter
retry keeps a pan made while the map was still loading
retry during a camera move starts at the target of that move
Tests:       3 skipped, 6 passed, 9 total
```
