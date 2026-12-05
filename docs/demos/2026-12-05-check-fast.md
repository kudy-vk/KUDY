# check:fast — хуткі цыкль праверак

*2026-12-05T14:51:20Z by Showboat 0.6.1*
<!-- showboat-id: f85fcfd4-c629-45a8-9291-030f42492e9b -->

Гарды праверкі: выбар сьютаў, хвалі запуску, пропускі з прычынай, базавы спіс хоста і праводка ў package.json, tsconfig і AGENTS.md.

```bash
node --test --test-reporter=dot tools/ci/check-fast.test.mjs tools/ci/test-discovery.test.mjs

```

```output
....................
....................
.....
```

Зменена адна кампанента. check:fast бярэ змененыя файлы адносна базы (тут HEAD праз CHECK_FAST_BASE; без яе — origin/main), ганяе інкрэментальны tsc разам з arch:check, потым толькі тыя jest-суіты, якія імпартуюць зменены файл напрамую, потым суіты node --test, якія яго імпартуюць або называюць. Друкуюцца статусныя радкі і выбраныя суіты; час і SHA базы нармалізаваныя ў выводзе, код выхаду — сапраўдны. Для гэтай кампаненты выбраныя суіты не перакрываюцца з базавым спісам хоста, таму вывод аднолькавы на любым хосце.

```bash
trap 'git checkout -- components/walk-progress.tsx' EXIT
printf '\n// demo probe\n' >> components/walk-progress.tsx
CHECK_FAST_BASE=HEAD npm run check:fast 2>&1 | grep -E '^(check:fast:|RUN |ok |SKIP |FAIL )|^      [a-z]+/' | grep -v 'host baseline' | sed -E 's/ [0-9]+\.[0-9]+ s/ N s/g; s/base [0-9a-f]{7,40} —/base <sha> —/; s/— [0-9]+ changed file\(s\)/— N changed file(s)/'
echo "check:fast exit=${PIPESTATUS[0]}"
git checkout -- components/walk-progress.tsx
trap - EXIT
git status --porcelain -- components/walk-progress.tsx | wc -l | sed 's/^ */walk-progress.tsx uncommitted changes: /'

```

```output
check:fast: base <sha> — N changed file(s) relative to HEAD
RUN  [tsc] npm run typecheck
RUN  [arch] npm run arch:check
ok   [tsc] N s
ok   [arch] N s
RUN  [jest] jest --runTestsByPath (1 suite(s) import a changed file directly)
      components/walk-progress.test.tsx
ok   [jest] N s
RUN  [node] node --test (1 test file(s))
      test/run-map-contrast.test.mjs
ok   [node] N s
check:fast: OK — 4 step(s) green, 0 skipped, N s — a loop, not the gate: run the full checks before a PR
check:fast exit=0
walk-progress.tsx uncommitted changes: 0
```

Памылка тыпу ў змененым файле: check:fast паказвае памылку першай хвалі, усё роўна ганяе астатнія крокі — каб адразу бачыць усе памылкі, — і завяршаецца з кодам 1.

```bash
trap 'git checkout -- components/section-header.tsx' EXIT
printf '\nexport const demoProbe: number = "text";\n' >> components/section-header.tsx
CHECK_FAST_BASE=HEAD npm run check:fast 2>&1 | grep -E '^(check:fast:|RUN |ok |SKIP |FAIL )|error TS[0-9]+' | grep -v 'host baseline' | sed -E 's/ [0-9]+\.[0-9]+ s/ N s/g; s/base [0-9a-f]{7,40} —/base <sha> —/; s/— [0-9]+ changed file\(s\)/— N changed file(s)/; s/\([0-9]+,[0-9]+\): error/(L,C): error/'
echo "check:fast exit=${PIPESTATUS[0]}"
git checkout -- components/section-header.tsx
trap - EXIT
git status --porcelain -- components/section-header.tsx | wc -l | sed 's/^ */section-header.tsx uncommitted changes: /'

```

```output
check:fast: base <sha> — N changed file(s) relative to HEAD
RUN  [tsc] npm run typecheck
RUN  [arch] npm run arch:check
FAIL [tsc] exit 2 — N s
components/section-header.tsx(L,C): error TS2322: Type 'string' is not assignable to type 'number'.
ok   [arch] N s
RUN  [jest] jest --runTestsByPath (1 suite(s) import a changed file directly)
ok   [jest] N s
SKIP [node] no node --test suite imports or names a changed file
check:fast: FAIL — tsc (1 of 3 step(s)) in N s
check:fast exit=1
section-header.tsx uncommitted changes: 0
```

Змена ў дакументацыі распрацоўкі: праверка тыпу, arch:check і jest прапускаюцца са сваімі прычынамі — код не змяняўся, — а ідуць суіты node --test, якія называюць зменены файл: гарды чытаюць дакументы.

```bash
trap 'git checkout -- docs/development_setup.md' EXIT
printf '\nDemo probe.\n' >> docs/development_setup.md
CHECK_FAST_BASE=HEAD npm run check:fast 2>&1 | grep -E '^(check:fast:|RUN |ok |SKIP |FAIL )|^      [a-z]+/' | grep -v 'host baseline' | sed -E 's/ [0-9]+\.[0-9]+ s/ N s/g; s/base [0-9a-f]{7,40} —/base <sha> —/; s/— [0-9]+ changed file\(s\)/— N changed file(s)/'
echo "check:fast exit=${PIPESTATUS[0]}"
git checkout -- docs/development_setup.md
trap - EXIT
git status --porcelain -- docs/development_setup.md | wc -l | sed 's/^ */development_setup.md uncommitted changes: /'

```

```output
check:fast: base <sha> — N changed file(s) relative to HEAD
SKIP [tsc] no TypeScript, JavaScript or JSON file changed
SKIP [arch] no changed file in an arch:check zone
SKIP [jest] no TypeScript, JavaScript or JSON file changed
RUN  [node] node --test (5 test file(s))
      services/safe-path.test.ts
      test/app-router-purity.test.mjs
      test/dangling-issue-citations.test.mjs
      tools/ci/android-e2e-local.test.mjs
      tools/metro-config/metro-config.test.mjs
ok   [node] N s
check:fast: OK — 1 step(s) green, 3 skipped, N s — a loop, not the gate: run the full checks before a PR
check:fast exit=0
development_setup.md uncommitted changes: 0
```
