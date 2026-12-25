# Побач: Retry вяртае раён карты (#490)

*2026-12-25T18:37:09Z by Showboat 0.6.1*
<!-- showboat-id: 8cb9d498-bd0f-45eb-b678-4a2909b5f9a0 -->

Да выпраўлення кнопка Retry пасля збою тайлаў стварала камеру ў пачатковым
цэнтры (Труймесце або першы гід) і зноў уключала сачэнне за GPS, нават калі
чалавек зрушыў карту рукой.

Цяпер новая камера стартуе там, дзе была папярэдняя, а выбар «гляджу сам»
трымаецца да кнопкі «Дзе я». Раён запамінаецца толькі пасля загрузкі стылю:
дагэтуль карта паведамляе выгляд свету.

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
retry keeps a pan made once the style is in, before the tiles finish
retry ignores a gesture on a replacement map whose style has not loaded
retry during a camera move starts at the target of that move
Tests:       3 skipped, 7 passed, 10 total
```
