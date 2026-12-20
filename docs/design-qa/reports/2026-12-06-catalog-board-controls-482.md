Verdict: NO_VERIFIED_RULE
Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 2
Scope: issue #482, base `f4c60962f07de1bf690873dfb19d800ee184403b`, runtime head `5e21abbc37f7741f8d3250860149ea8cbdad41fc`; canonical catalog, common board controls, Settings and Guides. PR not yet opened at capture time.
Sources: `docs/design/visual-language.md` §§2–5, 9; `docs/design/screens-and-transitions.md` (Guides); `docs/design/brand/decisions.md` (M3, DT-4/DT-6); `docs/design-qa/exceptions.md`, all at the base SHA. Task T04 and its approved specification define the link behavior.
Environment: Chromium 153.0.8010.12, desktop viewport 1440 × 1100, DPR 1; two HTML phone frames per board, 320 × 640 CSS px, en, ×1.5, light/dark, initial screen state. [Manifest and image hashes](../evidence/482/manifest.json).

| surface/state | approved baseline | current PNG | difference PNG | region/threshold | owner verdict |
|---|---|---|---|---|---|

## Доказ

- [Налады](../evidence/482/settings-en-320x640-font1.5.png): абедзве тэмы, загаловак Settings, выбраная English. Параўнанне з тым жа кадрам базавай версіі пасля ручной наладкі: 0 / 726784 пікселяў.
- [Гіды](../evidence/482/guides-en-320x640-font1.5.png): абедзве тэмы, англійскія загаловак і апісанне гіда. Параўнанне з тым жа кадрам базавай версіі пасля ручной наладкі: 0 / 725696 пікселяў.
- Параўнанне вышэй — рэгрэсійны доказ, не ўхвалены эталон visual:check. Правяраліся рэальныя файлы базы і аднолькавыя налады захопу; парог pixelmatch 0, з улікам antialiasing. Колеры, шрыфты, CSS, кампаненты і мастацкія матэрыялы не змяняліся.
- `node --test test/design-catalog.test.mjs test/design-catalog-browser.test.mjs`: 25 PASS, 0 SKIP; уключае аднаўленне, няправільныя параметры, існуючую італьянскую опцыю меню, абмежаванні iframe/origin, гісторыю, архівы. Тэст кодэка падае пры замене `catalog-data.mjs` версіяй з main. [Showboat](../../demos/2026-12-06-catalog-board-state.md) — verify exit 0.

[NOT-VERIFIED] Ухвалены піксельны эталон: няма эквівалентнага эталона HTML-каталога en/320×640/×1.5 у `baselines/`; ніякія эталоны не абнаўляліся.
[NOT-VERIFIED] Поўны accessibility tree, вымярэнні кантрасту і геаметрыі ўсіх інтэрактыўных элементаў, усе пракручаныя і ўнутраныя станы не правяраліся. Натыўныя прылады і анімацыі па-за межамі T04.

## Second-pass rejected candidates

- Бачныя пераносы і скарачэнні тэксту на 320 × 640 пры ×1.5 не з'яўляюцца новай RULE: эквівалентныя кадры main і head маюць 0 адрозных пікселяў. Шрыфт Golos захаваны; назва гіда ў існым Alegreya. Новая геаметрыя або палітра не ўводзіліся.
- DT-4/DT-6: карта і застава не змяняюцца; правілы не пераглядаюцца. Няма падставы сцвярджаць парушэнне або ўхваляць новыя эталоны.
