# check:fast — хуткі цыкль праверак

*2026-12-05T13:22:41Z by Showboat 0.6.1*
<!-- showboat-id: e54651d1-e1da-4113-918a-4de711d30820 -->

Гарды праверкі: выбар сьютаў, хвалі запуску, пропускі з прычынай, базавы спіс хоста і праводка ў package.json, tsconfig і AGENTS.md.

```bash
node --test --test-reporter=dot tools/ci/check-fast.test.mjs tools/ci/test-discovery.test.mjs

```

```output
....................
...................
```

Зменена адна кампанента. check:fast бярэ змененыя файлы адносна базы (тут HEAD праз CHECK_FAST_BASE; без яе — origin/main), ганяе інкрементальны tsc разам з arch:check, потым толькі тыя jest-сьюты, якія імпартуюць зменены файл напрамую, потым node --test сьюты, якія яго імпартуюць або называюць. Час і SHA базы нармалізаваныя ў выводзе; код выхаду — сапраўдны.

```bash
trap 'git checkout -- components/guide-card.tsx' EXIT
printf '\n// demo probe\n' >> components/guide-card.tsx
CHECK_FAST_BASE=HEAD npm run check:fast 2>&1 | grep -E '^(check:fast:|RUN |ok |SKIP |FAIL )|^      [a-z]+/' | grep -v 'host baseline' | sed -E 's/ [0-9]+\.[0-9]+ s/ N s/g; s/base [0-9a-f]{7,40} —/base <sha> —/; s/— [0-9]+ changed file\(s\)/— N changed file(s)/'
echo "check:fast exit=${PIPESTATUS[0]}"
git checkout -- components/guide-card.tsx
trap - EXIT
git status --porcelain -- components/guide-card.tsx | wc -l | sed 's/^ */guide-card.tsx uncommitted changes: /'

```

```output
check:fast: base <sha> — N changed file(s) relative to HEAD
RUN  [tsc] npm run typecheck
RUN  [arch] npm run arch:check
ok   [tsc] N s
ok   [arch] N s
RUN  [jest] jest --runTestsByPath (2 suite(s) import a changed file directly)
      app/navigation.test.tsx
      components/guide-card.test.tsx
ok   [jest] N s
RUN  [node] node --test (1 test file(s))
      test/map-05-specimen.test.mjs
ok   [node] N s
check:fast: OK — 4 step(s) green, 0 skipped, N s — a loop, not the gate: run the full checks before a PR
check:fast exit=0
guide-card.tsx uncommitted changes: 0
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

Змена ў дакументацыі распрацоўкі: крокі, якіх яна не тычаецца, прапускаюцца — кожны са сваёй прычынай.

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
SKIP [node] no node --test suite imports or names a changed file
check:fast: OK — 0 step(s) green, 4 skipped, N s — a loop, not the gate: run the full checks before a PR
check:fast exit=0
development_setup.md uncommitted changes: 0
```
