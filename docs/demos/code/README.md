# Дэманстрацыйны код

Гэтыя сцэнары не ўваходзяць у прадуктавыя зоны. Запуск з кораня рэпазіторыя:

- `node --experimental-strip-types docs/demos/code/demo-g0601b-button.mjs`
- `node --experimental-strip-types docs/demos/code/demo-g0601b-preview.mjs`
- `node --experimental-strip-types docs/demos/code/demo-g0804.ts`

`sampleController.ts` выкарыстоўваецца толькі ў інтэграцыйным тэставанні кампазіцыйнага кораня; яго тэсты застаюцца ў `npm test`.

Серверныя дэма і іх агульны harness — у `supabase/`; яны запускаюцца асобна ад прадуктавага кода з ранейшымі залежнасцямі Deno.
