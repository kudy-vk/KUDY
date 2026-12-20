# ESLint прадуктовых зон: базавая лінія і брама

*2026-12-05T18:28:55Z by Showboat 0.6.1*
<!-- showboat-id: 5f579a13-d4e4-488c-84e1-c3b295e510ca -->

Аўдыт працягу, 2026-12-06 (`origin/main` — `ca719af8`): у базе `eslint.config.mjs` правяраў толькі інструменты, прадуктовай базавай лініі і кроку ESLint у job `lint` не было; тэкст `code-review.md` не меў спасылак на правілы. На WIP `5a5966e9` гэтыя часткі былі гатовыя для шасці зон, але `web/` не лінтаваўся, inline-выключэнне ў `app/feedback.tsx` хавала парушэнне, а лінію можна было падняць разам з лікамі ў тэсце. Дададзены web, забарона inline-выключэнняў і параўнанне лініі з базай PR. 64 існыя парушэнні: 53 колеры, 6 залежнасцей хукаў, 5 незачаканых Promise. UI, анімацыя і візуальныя рэсурсы — N/A (брама кода, не змяненне паводзін).

Аўдыт заўваг Voka да `a90f2659`: job `lint` прайшоў, але [web journeys](https://github.com/kudy-vk/KUDY/actions/runs/47586194544/job/145881721615) паў на трох існых hex-літаралах карты. Next.js 15 выклікае ESLint API без bulk suppressions, а абавязковы root ESLint ужо правярае `web/` з baseline. Патрэбная змена толькі ў камандзе зборкі Next, без змены колераў, канона ці архітэктуры. Другая заўвага: CLI-тэст ratchet не правярае пашкоджаны JSON, форму запісу і няправільны count. Патрэбныя адмоўныя выпадкі ў тым жа тэставым шляху. Judge-справаздачы для гэтага HEAD няма. UI і візуальныя рэсурсы — N/A (нязменныя).

Гарды брамы: правілы даходзяць да кожнай прадуктовай зоны, кожны пробнік называе сваё правіла, базавая лінія роўная лікам у тэсце, стужка ESLint (новае парушэнне — памылка; запіс без парушэння — таксама) і крок у job `lint`.

```bash
node --test --test-reporter=dot tools/validate/lint.test.mjs

```

```output
.........
```

Дрэва чыстае: парушэнні, якія існавалі да правіл, трымае базавая лінія `eslint-suppressions.json`, новага няма — код 0.

```bash
npm run lint 2>&1
echo "lint exit=$?"

```

```output

> kudy@0.1.0 lint
> node tools/validate/lint-baseline-check.mjs && eslint --no-warn-ignored --max-warnings=0 app components controllers contracts core services web tools

lint exit=0
```

Пробнік па-за `services/`: `fetch()` у файле, які лінтуецца як кампанента, — памылка з назвай правіла. Сам пробнік лежыць у `tools/validate/fixtures/product/` і трапляе ў праход толькі з `--no-ignore`.

```bash
node node_modules/eslint/bin/eslint.js --no-ignore tools/validate/fixtures/product/fetch-in-component.tsx 2>&1 | sed -E 's#^.*KUDY\.app[\\/]+##'
echo "probe exit=${PIPESTATUS[0]}"

```

```output

tools\validate\fixtures\product\fetch-in-component.tsx
  3:26  error  Unexpected use of 'fetch'. fetch() belongs in services/ — call a service function  no-restricted-globals

✖ 1 problem (1 error, 0 warnings)

probe exit=1
```

Новае парушэнне ў прадуктовай зоне руйнуе `npm run lint`: названы файл і правіла, код 1. Файл-пробнік ствараецца і выдаляецца ў межах блока.

```bash
probe=components/probe-fetch.ts
trap 'rm -f "$probe"' EXIT
printf "export const probe = () => fetch('/demo');\n" > "$probe"
npm run lint 2>&1 | sed -E 's#^.*KUDY\.app[\\/]+##'
echo "lint exit=${PIPESTATUS[0]}"
rm -f "$probe"
trap - EXIT
git status --porcelain -- "$probe" | wc -l | sed 's/^ */probe left in the tree: /'

```

```output

> kudy@0.1.0 lint
> node tools/validate/lint-baseline-check.mjs && eslint --no-warn-ignored --max-warnings=0 app components controllers contracts core services web tools


components\probe-fetch.ts
  1:28  error  Unexpected use of 'fetch'. fetch() belongs in services/ — call a service function  no-restricted-globals

✖ 1 problem (1 error, 0 warnings)

lint exit=1
probe left in the tree: 0
```
