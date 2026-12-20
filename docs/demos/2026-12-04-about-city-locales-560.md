# «Пра горад» на пяці новых мовах (#560)

*2026-12-04T21:39:08Z by Showboat 0.6.1*
<!-- showboat-id: dfd33e7d-737d-4f1f-978c-abb1a6989610 -->

Слоўнікі pl, nb, da, pt і it праходзяць праверку пакрыцця і праверку на тэкст, скапіяваны з англійскага запаснога варыянту. Дзве апошнія праверкі даказваюць, што пропуск запісу і падмена англійскім тэкстам падаюць з іменем ключа.

```bash
node --test contracts/ui-messages/about-city-272-coverage.test.mjs 2>&1 | grep -E "^(✔|✖) ((pl|nb|da|pt|it) |issue #560)" | sed -E 's/ \([0-9.]+ms\)//'
```

```output
✔ pl provides every About City message
✔ pl carries no About City message copied from English
✔ nb provides every About City message
✔ nb carries no About City message copied from English
✔ da provides every About City message
✔ da carries no About City message copied from English
✔ pt provides every About City message
✔ pt carries no About City message copied from English
✔ it provides every About City message
✔ it carries no About City message copied from English
✔ issue #560: a missing translation fails the coverage check and names its key
✔ issue #560: a translation replaced by the English fallback fails and names its key alone
```

Генераваная проекцыя і агульны фармат кіламетраў: у пяці мовах адлегласць ідзе з дзесятковай коскай, назвы станцый захоўваюць афіцыйнае напісанне.

```bash
node --experimental-strip-types --input-type=module -e "import { ABOUT_CITY_STRINGS } from './components/about-city-strings.generated.ts'; import { formatMapKilometres } from './docs/design/production/about-map-geo.mjs'; for (const locale of ['pl', 'nb', 'da', 'pt', 'it']) { const strings = ABOUT_CITY_STRINGS[locale]; console.log(locale + ': ' + strings.head.airport + ' · ' + strings.tab.food + ' · ' + strings.zone.stop('Gdańsk Główny', formatMapKilometres(1240, locale))); }" 2>&1 | grep -v -E "MODULE_TYPELESS|Reparsing|To eliminate|trace-warnings"
```

```output
pl: Na lotnisko i z lotniska · Jedzenie i płatność · Gdańsk Główny: 1,2 km w linii prostej
nb: Til og fra flyplassen · Mat og betaling · Gdańsk Główny: 1,2 km i luftlinje
da: Til og fra lufthavnen · Mad og betaling · Gdańsk Główny: 1,2 km i fugleflugtslinje
pt: De e para o aeroporto · Comida e pagamento · Gdańsk Główny: 1,2 km em linha reta
it: Da e per l'aeroporto · Cibo e pagamento · Gdańsk Główny: 1,2 km in linea d'aria
```

Экран «Пра горад» выбірае ўласны слоўнік для кожнай з пяці моў; невядомая мова па-ранейшаму вяртае англійскі (рашэнне L1).

```bash
npx jest --config jest.config.js --runInBand app/city/about-city-locales-272.test.tsx --silent > /dev/null 2>&1 && printf "Экран выбірае ўласны слоўнік для pl, nb, da, pt, it\n"
```

```output
Экран выбірае ўласны слоўнік для pl, nb, da, pt, it
```
