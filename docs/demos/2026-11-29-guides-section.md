# Налады: раздзел «Гіды» — дэфолт мовы аўдыё і падказкі (issue #535)

*2026-11-29T04:02:14Z by Showboat 0.6.1*
<!-- showboat-id: 8c560652-c06d-4552-8f1f-5085d309ea43 -->

## Аўдыт перад зменай (§19)

Крыніца — GitHub main, c9555fc7 (спецыфікацыя раздзела «Гіды» з мержу PR #536). Кананічнае
вызначэнне: [docs/specifications/settings/2026-11-29-guides-section-definition.md](../specifications/settings/2026-11-29-guides-section-definition.md).
Блізкія змены: PR #528 (экран налад), PR #536 (спец).

- **ALREADY DONE** — ланцуг дэфолту мовы аўдыё «як у інтэрфейсе» (defaultAudioChoice ў
  controllers/catalog/previewController.ts, ADR G21.20/G21.21) і паверхня падказак R07
  (controllers/useNearbyController.ts, ADR G07.04). Змена іх не дакранаецца — толькі чытае.
- **MISSING** — раздзел «Гіды» з двума кантроламі на экране налад; стор налад гідаў з
  опцыйным дурным портам `settings`; невядомае значэнне → названая памылка (крытэрый 5);
  гейт падказак у Run; словы раздзела ў кананічным каталогу; smoke-кейс раздзела.
- **UNVERIFIED** — прыёмка на прыладзе (Android smoke запускаецца пасля мержу галіны;
  вынік фіксуецца ў PR). Шляхі вэб-прадукту — N/A (задача мабільнага экрана налад).

Мінімум змены: новы controllers/guideSettingsStore.ts (+тэсты); сэма ў sessionPorts.ts;
кампазіцыя ў createServices.ts/deviceServices.ts; порт guidesLanguage у прэв'ю;
hintsGate у hints-кантролеры; раздзел у app/(tabs)/my.tsx; 4 запісы native.chrome +
пераклады 42 лакаляў; e2e-кейс map-menu.

## Праверкі паводзін

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && node --test --experimental-strip-types --test-reporter=dot controllers/guideSettingsStore.test.ts
```

```output
.............
```

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && node --test --experimental-strip-types --test-reporter=dot --test-name-pattern "issue #535" controllers/catalog/previewController.test.ts controllers/useNearbyController.test.ts
```

```output
.....
```

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && npx jest app/my.test.tsx -t "guides section" 2>&1 | grep -E "^(Tests|Test Suites):"
```

```output
Test Suites: 1 passed, 1 total
Tests:       19 skipped, 4 passed, 23 total
```

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && node -e "const s=require('./contracts/ui-messages/source.json');const e=require('./contracts/ui-messages/translations/en.json');for(const id of ['guidesSection','guideLanguageLabel','guideLanguageAsUi','guideHintsLabel']){const k='native.chrome.'+id;console.log(k+' | be: '+s.records.find(r=>r.id===k).source+' | en: '+e.records.find(r=>r.id===k).value);}"
```

```output
native.chrome.guidesSection | be: Гіды | en: Guides
native.chrome.guideLanguageLabel | be: Мова гідаў | en: Guide language
native.chrome.guideLanguageAsUi | be: Як у інтэрфейсе | en: Same as interface
native.chrome.guideHintsLabel | be: Падказкі гідаў | en: Guide hints
```

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && npm run messages:generate:check 2>&1 | grep fresh && npm run messages:check 2>&1 | grep shipped
```

```output
generated messages: 52 files fresh
check-messages: shipped locales complete, reviewed and fresh
```

## Design-QA рэпарт (DQ-05, перад закрыццём задачы)

- **Verdict** NO_VERIFIED_RULE
- **Counts** RULE 0 · DIFF 0 · OPINION 1 · NOT-VERIFIED 3
- **Scope** PR з issue #535; база c9555fc7, глава — галіна zcode/535; змененыя паверхні:
  экран налад `app/(tabs)/my.tsx` — новы раздзел «Гіды» (загаловак, рада чыпаў мовы
  гідаў, рада ўключальніка падказак). Іншыя экраны не змененыя.
- **Sources** [візуальны канон](../design/visual-language.md) на c9555fc7;
  [рэестр рашэнняў](../design/brand/decisions.md) на c9555fc7;
  [выключэнні](../design-qa/exceptions.md) на c9555fc7. Спец раздзела —
  [вызначэнне 2026-11-29](../specifications/settings/2026-11-29-guides-section-definition.md)
  (рашэнні ўладара ў #524).
- **Environment** рэндэр-тэсты jest-expo (светлая тэма, маштабаваны шрыфт праз
  ScaledText); цёмная тэма пакрыта suite`ам dark-theme-render (экран /my у спісе).
  Прылада, TalkBack і візуальны базавы знимак раздзела — НЕАТРЫМАНЫЯ.

Токен-праверкі па зыходным кодзе: раздзел выкарыстоўвае толькі існыя стылі экрана
(`section`, `rowTitle`, `localeRow`/`localeChip`/`localeChipSelected` — ідыём рада мовы
G14.04.d) і токены палітры (`colorLine`/`colorAccent` для трэка ўключальніка) —
новых колераў, шрыфтаў і геаметрыі няма. Словы раздзела ідуць з кананічнага каталогу
(натхнельны блок вышэй), выдуманых радкоў у кампаненце няма.

    [OPINION] рада чыпаў «Мова гідаў» мае 15 чыпаў (як у інтэрфейсе + 14 адкрытых
    локаляў) — на вузкім экране рада пераносіцца ў некалькі радкоў; гэта той жа
    рэсёрч-выгляд, што і ў рады мовы інтэрфейсу (G21.15 пін дзяжыць дасяжнасць
    усіх чыпаў), але колькасць чыпаў стала большая. Прычына не ў каноне: правіла
    пра максімум чыпаў у радзе ў візуальным каноне няма. Не блакуе.

    [NOT-VERIFIED] прылада: раздзел не зняты на Android-прыладзе/эмулятары;
    патрэбны Android smoke (кейс map-menu пашыраны праверкамі my-guides-section і
    btn-guide-hints) і здымак экрана налад з раздзелам.

    [NOT-VERIFIED] TalkBack: пазнакі даступнасці (accessibilityLabel/State чыпаў і
    ўключальніка) верфікуюцца рэндэр-тэстамі праз props, сапраўдны прагляд
    TalkBack не праводзіўся.

    [NOT-VERIFIED] візуальны базавы знимак: approved baseline раздзела няма
    (новая паверхня), visual:check не запускаўся — параўнанне ніяк не праведзенае.

## Праверка на прыладзе (Android)

```bash
cd C:/Users/kamyl/vokProjects/KUDY.app && node --test --experimental-strip-types controllers/deviceServices.integration.test.ts 2>&1 | grep -E "^# (pass|fail)|^ℹ (tests|pass|fail)"
```

```output
ℹ tests 20
ℹ pass 20
ℹ fail 0
```
