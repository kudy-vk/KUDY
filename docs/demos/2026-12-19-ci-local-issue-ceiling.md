# ci:local — мяжа цытат джобы tests

*2026-12-20T00:32:59Z by Showboat 0.6.1*
<!-- showboat-id: 09bba028-3657-406d-bc44-aecaeb41a55e -->

Джоба `tests` у GitHub CI выводзіць мяжу цытат са спіса issues праз `gh api`. Права `pull-requests: read` дае токену джобы бачыць у гэтым спісе і pull request'ы (issue #635), таму мяжа — найноўшы нумар у рэпазітарыі, issue ці pull request. `npm run ci:local` робіць той самы запыт, выводзіць мяжу ў лог і перадае яе `npm test` як `KUDY_MAX_ISSUE_NUMBER`.

Ніжэй — дэтэрмінаваныя праверкі без сеткі: жывы запыт падменены заглушкай, крокі ранера ідуць праз production-функцыю `runStep` са спавам-заглушкай.

Права ў workflow і люстэрка пінутыя разам: тэст `the mirror follows the workflow` параўноўвае правы джобы `tests` з чаканым наборам і запыт люстэрка з крокам workflow. Ніжэй — той самы assert на сапраўдным файле workflow і на яго копіі без радка права:

```bash
node --input-type=module <<'JS'
import fs from 'node:fs';
import assert from 'node:assert/strict';
import YAML from 'yaml';
const text = fs.readFileSync('.github/workflows/required-checks.yml', 'utf8');
const expected = { contents: 'read', issues: 'read', 'pull-requests': 'read' };
for (const [label, source] of [['with the scope', text], ['scope line removed', text.replace(/^ *pull-requests: read\n/m, '')]]) {
  const actual = YAML.parse(source).jobs.tests.permissions;
  try {
    assert.deepEqual(actual, expected);
    console.log(`${label}: pass — ${JSON.stringify(actual)}`);
  } catch (error) {
    console.log(`${label}: ${error.name} — ${JSON.stringify(actual)}`);
  }
}
JS

```

```output
with the scope: pass — {"contents":"read","issues":"read","pull-requests":"read"}
scope line removed: AssertionError — {"contents":"read","issues":"read"}
```

Люстэрка бярэ першы элемент спіса — issue ці pull request, як і крок workflow:

```bash
node --input-type=module -e "const { newestReferenceNumber } = await import('./tools/ci/ci-local.mjs'); console.log(newestReferenceNumber([{ number: 641, pull_request: {} }, { number: 640 }, { number: 639 }]));"

```

```output
641
```

Значэнне, зададзенае ўручную, захоўваецца, а разыходжанне з найноўшым нумарам — папярэджанне ў логу, не спыненне:

```bash
KUDY_MAX_ISSUE_NUMBER=640 node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => '641' }); console.log(value); console.log(notes[0]);"

```

```output
640
WARNING: KUDY_MAX_ISSUE_NUMBER=640 is set by the caller, but the CI tests job sees 641 (the newest issue or pull request) — the two sides judge a citation between them differently; unset the variable to follow CI
```

Без зменнай люстэрка ідзе за найноўшым нумарам — як джоба `tests`:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => '641' }); console.log(value); console.log(notes[0]);"

```

```output
641
KUDY_MAX_ISSUE_NUMBER=641 — the newest issue or pull request, the ceiling the CI tests job sees (its token reads both)
```

Пашкоджаны адказ GitHub — не JSON або не спіс — трапляе ў нататку сваёй прычынай, а не паведамленнем парсера. Запыт падменены заглушкай і ідзе праз production-функцыі `issueCeiling` і `liveIssueCeiling`:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module <<'JS'
import { issueCeiling, liveIssueCeiling } from './tools/ci/ci-local.mjs';
for (const page of ['<html>Sign in</html>', '{"message":"Not Found"}', 'null']) {
  const resolveLive = () => liveIssueCeiling({ run: (command) => (command === 'git' ? 'git@github.com:kudy-vk/KUDY.git' : page) });
  const { value, notes } = issueCeiling({ resolveLive });
  console.log(`${page} -> ${String(value)}: ${notes[0].split(' — ')[0]}`);
}
JS

```

```output
<html>Sign in</html> -> undefined: the newest issue or pull request was not resolved (the issue listing is not JSON)
{"message":"Not Found"} -> undefined: the newest issue or pull request was not resolved (the issue listing is not a list)
null -> undefined: the newest issue or pull request was not resolved (the issue listing is not a list)
```

Без `gh` ці сеткі — нататка пра прычыну і snapshot базлайна, як да гэтай змены:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module -e "const { issueCeiling } = await import('./tools/ci/ci-local.mjs'); const { value, notes } = issueCeiling({ resolveLive: () => { throw new Error('gh: command not found'); } }); console.log(String(value)); console.log(notes[0]);"

```

```output
undefined
the newest issue or pull request was not resolved (gh: command not found) — npm test falls back to the offline baseline snapshot; sign in to gh or set KUDY_MAX_ISSUE_NUMBER to the newest issue or pull request number
```

Праз ранер: крок мяжы друкуе нататку і нічога не запускае, а крок `tests` атрымлівае мяжу ў асяроддзі `npm test`:

```bash
node --input-type=module <<'JS'
import { buildSteps, runStep } from './tools/ci/ci-local.mjs';
const steps = buildSteps();
const base = { installed: new Set(), chromiumProbe: () => ({}), ceilingProbe: () => ({ value: '987654', notes: ['KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue or pull request'] }) };
runStep(steps.find((step) => step.ceiling === true), { ...base, spawn: () => { throw new Error('the mirror step must not spawn'); } });
runStep(steps.find((step) => step.id === 'tests'), { ...base, spawn: (command, options) => { console.log('spawned: ' + command + ' with KUDY_MAX_ISSUE_NUMBER=' + options.env.KUDY_MAX_ISSUE_NUMBER); return { status: 0 }; } });
JS

```

```output
NOTE [tests/resolve current issue reference ceiling] KUDY_MAX_ISSUE_NUMBER=987654 — the newest issue or pull request
RUN [tests] $ npm test
spawned: npm test with KUDY_MAX_ISSUE_NUMBER=987654
```

Гард цытат называе крыніцу мяжы: жывое значэнне — нумар, якога яшчэ няма ні сярод issue, ні сярод pull request'аў; snapshot базлайна — састарэлая мяжа:

```bash
env -u KUDY_MAX_ISSUE_NUMBER node --input-type=module <<'JS'
import { baselineViolations } from './test/issue-citations.mjs';
const hits = [{ file: 'docs/human-actions.md', line: 1, number: '634' }];
console.log(baselineViolations(hits, {}, 633, '633')[0]);
console.log(baselineViolations(hits, {}, 599)[0]);
JS

```

```output
docs/human-actions.md: issue #634 occurs 1 time(s); baseline allows 0 — above the issue ceiling 633 (KUDY_MAX_ISSUE_NUMBER): the CI tests job counts issues and pull requests, so with the ceiling it resolves this number does not exist yet and fails there too
docs/human-actions.md: issue #634 occurs 1 time(s); baseline allows 0 — above the issue ceiling 599, the offline baseline snapshot: it lags behind the repository, so an existing issue or pull request can land above it — npm run ci:local resolves the newest number, or set KUDY_MAX_ISSUE_NUMBER
```

Праверка прыёмкі на гэтым pull request: гэты файл цытуе нумар уласнага pull request — [pull request #647](https://github.com/kudy-vk/KUDY/pull/647), а issue з такім нумарам у рэпазітарыі няма. Без права `pull-requests: read` джоба `tests` падае на гэтай цытатаце; з правам яна бачыць pull request у спісе, і мяжа даходзіць да яго нумара.

