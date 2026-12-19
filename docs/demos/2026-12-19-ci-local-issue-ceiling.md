# ci:local — мяжа цытат джобы tests

*2026-12-19T17:20:26Z by Showboat 0.6.1*
<!-- showboat-id: bc4c609c-d6b2-4ed3-a604-afa26ecee478 -->

Джоба `tests` у GitHub CI выводзіць мяжу цытат з API issues токенам, які чытае толькі issues: мяжа — нумар найноўшага issue, і цытата `#N` з нумарам pull request вышэй за яе роніць абодва матрычныя прогоны джобы. Токен распрацоўшчыка бачыць у тым самым спісе і pull request'ы, таму лакальны прагон са сваёй мяжой мог прайсці там, дзе CI падае (issue #635). `npm run ci:local` цяпер вырашае мяжу той жа логікай, выводзіць яе ў лог і перадае `npm test` як `KUDY_MAX_ISSUE_NUMBER`.

Ніжэй — дэтэрмінаваныя праверкі без сеткі: жывы запыт падменены заглушкай, крокі ранера ідуць праз production-функцыю `runStep` са спавам-заглушкай. Спіс issues з токенам распрацоўшчыка пачынаецца з pull request — люстэрка бярэ першы элемент, які не pull request:

```bash
node --input-type=module -e "const { newestIssueNumber } = await import('./tools/ci/ci-local.mjs'); console.log(newestIssueNumber([{ number: 641, pull_request: {} }, { number: 640 }, { number: 639 }]));"
```

```output
640
```

Значэнне, зададзенае ўручную, захоўваецца, а разыходжанне з найноўшым issue — папярэджанне ў логу, не спыненне:

```bash
KUDY_MAX_ISSUE_NUMBER=641 node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => '640' }); console.log(value); console.log(notes[0]);"
```

```output
641
WARNING: KUDY_MAX_ISSUE_NUMBER=641 is set by the caller, but the CI tests job sees 640 (the newest issue) — the two sides judge a citation between them differently; unset the variable to follow CI
```

Без зменнай люстэрка ідзе за найноўшым issue — як джоба `tests`:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => '640' }); console.log(value); console.log(notes[0]);"
```

```output
640
KUDY_MAX_ISSUE_NUMBER=640 — the newest issue, the ceiling the CI tests job sees (it reads issues only, so pull requests are filtered out)
```

Без `gh` ці сеткі — нататка пра прычыну і snapshot базлайна, як да гэтай змены:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => { throw new Error('gh: command not found'); } }); console.log(String(value)); console.log(notes[0]);"
```

```output
undefined
the newest issue was not resolved (gh: command not found) — npm test falls back to the offline baseline snapshot; sign in to gh or set KUDY_MAX_ISSUE_NUMBER to the newest issue number
```

Праз ранер: крок мяжы друкуе нататку і нічога не запускае, а крок `tests` атрымлівае мяжу ў асяроддзі `npm test`:

```bash
node --input-type=module -e "
import { buildSteps, runStep } from './tools/ci/ci-local.mjs';
const steps = buildSteps();
const base = { installed: new Set(), chromiumProbe: () => ({}), ceilingProbe: () => ({ value: '987654', notes: ['KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue'] }) };
runStep(steps.find((step) => step.ceiling === true), { ...base, spawn: () => { throw new Error('the mirror step must not spawn'); } });
runStep(steps.find((step) => step.id === 'tests'), { ...base, spawn: (command, options) => { console.log('spawned: ' + command + ' with KUDY_MAX_ISSUE_NUMBER=' + options.env.KUDY_MAX_ISSUE_NUMBER); return { status: 0 }; } });
"
```

```output
NOTE [tests/resolve current issue reference ceiling] KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue
RUN [tests] $ npm test
spawned: npm test with KUDY_MAX_ISSUE_NUMBER=987654
```

Гард цытат называе крыніцу мяжы: жывое значэнне — клас нумара pull request, snapshot базлайна — састарэлая мяжа:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module -e "
import { baselineViolations } from './test/issue-citations.mjs';
const hits = [{ file: 'docs/human-actions.md', line: 1, number: '634' }];
console.log(baselineViolations(hits, {}, 633, '633')[0]);
console.log(baselineViolations(hits, {}, 599)[0]);
"
```

```output
docs/human-actions.md: issue #634 occurs 1 time(s); baseline allows 0 — above the issue ceiling 633 (KUDY_MAX_ISSUE_NUMBER): the CI tests job counts issues only, so a pull request number above it fails there too — link the PR as [pull request N](url), not #N
docs/human-actions.md: issue #634 occurs 1 time(s); baseline allows 0 — above the issue ceiling 599, the offline baseline snapshot: it lags behind the repository, so an existing issue can land above it — npm run ci:local resolves the newest issue, or set KUDY_MAX_ISSUE_NUMBER
```
