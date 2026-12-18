// #204: keep the recorded owner decision and its follow-up gates in sync.
// Dragon option A, the decisions after DR4: keep the owner's answers of
// 2026-12-18 recorded as accepted — #622 (the departures from the accepted
// motion), #629 (a file name that does not exist) — and no live copy of the
// record calling DR4 pending; the design-QA report counts only the findings
// that outlived the answers. Rows added after the quiz are held to the same
// rules with their own date and record.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));

// A Windows checkout can hand these files with CRLF; every split below is LF-only.
function readText(path) {
  return readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
}

const decisions = readText('docs/design/brand/decisions.md');
const catalog = readText('docs/design/catalog.md');
const demo = readText('docs/demos/2026-11-30-dragon-overlay-integration.md');
const report = readText('docs/design-qa/reports/2026-11-30-dragon-overlay-option-a.md');
const overlay = readText('components/dragon-overlay.tsx');
const controller = readText('controllers/dragon/dragonOverlayController.ts');
const humanActions = readText('docs/human-actions.md');

const dragonHeading = '## <a id="dragon-option-a"></a>';
// The owner's answers to the eight open questions — the record every decision row after DR3 cites.
const answersRecord = 'issuecomment-7854204063';
// One sentence without its end (no pipe, full stop, semicolon or exclamation mark)
// and the words that wait for a decision (JS \w knows no Cyrillic — \p{L} does).
const sentence = '[^|.;!?]{0,60}?';
const waiting = 'чака\\p{L}* рашэння|pending|await\\w*';
// A text that still waits for the owner about the departures: DR4 and a waiting
// word in one sentence (either order), or a decision «чакае рашэння ўладара».
// The filter is by example: another wording («рашэнне за ўладарам»), another
// case of «чакае рашэнне» or a gap over 60 characters is not caught — a full
// revert of the record is still caught by the positive pins.
const callsDr4Pending = new RegExp(`DR4${sentence}(?:${waiting})|(?:${waiting})${sentence}DR4|чака(?:е|юць) рашэння ўладара`, 'ui');

// The dragon section of the registry, without the leading spaces of its lines —
// a table row may carry them and must be seen like any other.
function dragonSection() {
  return (decisions.split(dragonHeading)[1]?.split('\n## ')[0] ?? '').replace(/^[ \t]+/gm, '');
}

// A decision row by its id — dotted ids and missing spaces around the pipes are allowed.
function dragonRow(id) {
  const pattern = new RegExp(`^\\|\\s*${id.replace('.', '\\.')}\\s*\\|`);
  return dragonSection().split('\n').find((line) => pattern.test(line)) ?? '';
}

// Every decision row id of the section, so that a row added later is checked too.
function dragonRows() {
  return [...dragonSection().matchAll(/^\|\s*(DR\d+(?:\.\d+)?)\s*\|/gmu)].map((match) => match[1]);
}

// Cells of a decision row: id, status, decision, source, handover.
function cells(id) {
  return dragonRow(id).trim().replace(/^\|/, '').replace(/\|$/, '').split(/\s*\|\s*/);
}

const sourceOf = (id) => cells(id)[3] ?? '';
const rowNumber = (id) => Number(id.slice(2));
// A row starts with the status «Прынята <date>» — bold or a bracketed note may follow.
const acceptedOn = (id, date) =>
  new RegExp(`^\\|\\s*${id.replace('.', '\\.')}\\s*\\|\\s*(?:\\*\\*)?Прынята ${date}(?:\\*\\*)?[^|]*\\|`);

// A top-level section of a document, from its exact heading line to the next one.
function section(text, heading) {
  return text.split(`\n${heading}\n`)[1]?.split('\n## ')[0] ?? '';
}

// The document without its review-round histories («## Раўнд …») — the wording that must be current.
function withoutRounds(text) {
  return text.split(/\n(?=## )/).filter((chunk) => !chunk.startsWith('## Раўнд ')).join('\n');
}

// The piece of a document that starts with the given «## » heading, up to the next one.
function piece(text, heading) {
  return text.split(/\n(?=## )/).find((chunk) => chunk.startsWith(heading)) ?? '';
}

// The comment block of the module header that restates the departures — the
// wording of the record; the code below it is not read.
function departureNote() {
  const lines = overlay.split('\n');
  const start = lines.findIndex((line) => line.includes('Where the code departs from the accepted motion'));
  const block = [];
  for (const line of start < 0 ? [] : lines.slice(start)) {
    if (block.length > 0 && !line.startsWith('//')) break;
    block.push(line);
  }
  return block.join('\n');
}

// A live copy of the departure record exists and no longer waits for the owner.
function liveCopy(name, text) {
  assert.ok(text, `${name} is missing or empty`);
  assert.ok(!callsDr4Pending.test(text), `${name} still calls DR4 a pending decision`);
}

test('#204 owner decision remains recorded with its dates and limits', () => {
  const heading = '## Рашэнне ўладара 2026-11-11 — дракон застаецца';
  assert.ok(decisions.includes(heading), 'missing accepted dragon decision');
  const decision = decisions.split(heading)[1].split('\n## ')[0];

  assert.match(decision, /Дракон \*\*застаецца ў дадатку\*\*/);
  assert.match(decision, /2026-11-11.*issuecomment-6807470086/);
  assert.match(decision, /2026-11-17.*issuecomment-6934182636/);
  assert.match(decision, /#205.*толькі па рэшце часу/);
  assert.match(decision, /пасля прадугледжанага ёю ўзгаднення дызайну/);
  assert.match(decision, /#206.*не трэба распрацоўваць|не трэба распрацоўваць.*#206/);
  assert.match(decision, /не ўхваляе позы G25\.03/);
});

test('#204 catalogue does not revert to an undecided dragon status', () => {
  const row = catalog.split('\n').find((line) => line.startsWith('| Дракон |'));
  assert.ok(row, 'missing dragon row');
  const columns = row.split('|').slice(1, -1).map((value) => value.trim());
  assert.equal(columns.length, 4, 'dragon row must preserve the catalogue columns');
  const [, assets, status, followUp] = columns;

  assert.match(assets, /dragon-paths\.json/);
  assert.match(assets, /позы G25\.03.*толькі прапановы/);
  assert.match(status, /^Прынята: дракон застаецца/);
  assert.match(status, /2026-11-11.*2026-11-17/);
  assert.match(status, /issues\/204/);
  assert.match(followUp, /issues\/205.*толькі па рэшце часу і пасля ўзгаднення дызайну/);
  assert.match(followUp, /issues\/206.*не патрэбная/);
});

test('#622: the departures from the accepted motion stay an accepted owner decision', () => {
  const row = dragonRow('DR4');
  assert.match(row, acceptedOn('DR4', '2026-12-18'));
  assert.match(row, /адзінаццаць адхіленняў .* прыняты як рашэнне/);
  assert.ok(sourceOf('DR4').includes(answersRecord), "DR4 does not cite the owner's answers in its source cell");
});

test('quiz 2026-12-18: DR5–DR11 are recorded as accepted with a traceable source', () => {
  const quiz = ['DR5', 'DR6', 'DR7', 'DR8', 'DR9', 'DR10', 'DR11'];
  const rows = dragonRows();
  for (const id of quiz) {
    assert.ok(rows.includes(id), `${id} is not in the registry`);
    assert.match(dragonRow(id), acceptedOn(id, '2026-12-18'), `${id} is not recorded as accepted`);
    assert.ok(sourceOf(id).includes(answersRecord), `${id} does not cite the owner's answers in its source cell`);
  }
  // A row added after the quiz is an accepted decision with its own date and record.
  for (const id of rows.filter((row) => rowNumber(row) >= 5 && !quiz.includes(row))) {
    assert.match(dragonRow(id), acceptedOn(id, '\\d{4}-\\d{2}-\\d{2}'), `${id} is not recorded as an accepted decision`);
    assert.match(sourceOf(id), /issuecomment-\d+|\/issues\/\d+/, `${id} does not cite a record in its source cell`);
  }
});

test('every decision row of the section is reached by the row scan', () => {
  const started = dragonSection().split('\n').filter((line) => /^\|\s*DR\d/.test(line));
  assert.equal(dragonRows().length, started.length, 'a row that starts with DR is not matched by the row scan');
});

test('no dragon decision row after DR3 still waits for a decision', () => {
  for (const id of dragonRows().filter((row) => rowNumber(row) >= 4)) {
    assert.ok(!dragonRow(id).includes('чакае рашэння'), `${id} still waits for a decision`);
  }
});

test('#629: every repository path the dragon rows name exists', () => {
  // Any `dir/…/name.ext` in backticks is a repository path, whatever its root and
  // whatever anchor follows it; `local-design/` is the one directory that lives
  // outside the repository (#554). Not seen — the accepted cost: a Cyrillic
  // anchor, an upper-case extension, a link that starts with `./`.
  const paths = [
    ...dragonSection().matchAll(/`((?:[A-Za-z0-9_.-]+\/)+[A-Za-z0-9_.-]+\.[a-z]+(?:#[\w-]+)?)`/gu),
  ]
    .map((match) => match[1].split('#')[0])
    .filter((path) => !path.startsWith('local-design/'));
  assert.ok(paths.includes('components/dragon-overlay-paths.ts'), 'the paths module is not named in the dragon rows');
  for (const path of paths) {
    assert.ok(existsSync(join(root, path)), `${path} is named in the dragon rows but does not exist`);
  }
});

test('relative links in the dragon decision section resolve', () => {
  const links = [...dragonSection().matchAll(/\]\((\.\.\/[^)#\s]+)\)/gu)].map((match) => match[1]);
  assert.ok(links.length >= 3, 'the dragon rows link to the demo, the design-QA report and the baselines README');
  for (const link of links) {
    assert.ok(existsSync(join(root, 'docs/design/brand', link)), `${link} does not resolve`);
  }
});

test('#622: no copy of the departure record still calls DR4 pending', () => {
  // The live wording: the demo outside its round histories, the report's verdict
  // and DIFF note, the departure note of the module header. The round histories
  // and the findings keep their original text under a dated note of the decision.
  liveCopy('the demo outside its round histories', withoutRounds(demo));
  liveCopy('«Вердыкт і лічбы»', section(report, '## Вердыкт і лічбы'));
  liveCopy('«DIFF-табліца (пустая)»', section(report, '## DIFF-табліца (пустая)'));
  liveCopy('the departure note of the module header', departureNote());
  // And the live texts state the accepted decision.
  assert.match(
    withoutRounds(demo),
    /пералічаны ў загалоўку модуля; усе прынятыя ўладарам як\s+рашэнне 2026-12-18 \(DR4\)/,
    'the demo intro does not state the accepted decision',
  );
  assert.match(
    section(report, '## DIFF-табліца (пустая)'),
    /прынятыя ўладарам як рашэнне 2026-12-18 \(DR4\)/,
    'the DIFF note does not state the accepted decision',
  );
  assert.match(
    overlay,
    /owner's accepted decision of 2026-12-18\s+\/\/ \(decisions\.md, DR4/,
    'the module header does not state the accepted decision',
  );
});

test('#622: the design-QA report counts only the findings that outlived the decisions', () => {
  const answers = section(report, '## Рашэнні ўладара 2026-12-18 — квіз па пытаннях 1–8');
  assert.ok(answers, 'the report has no section with the answers to questions 1–8');
  // One answer per question of «Пытанні ўладара», in the quiz order.
  const questions = [...answers.matchAll(/^\d+\. \*\*[^\n]*\(пытанне (\d+)\)\*\*/gmu)]
    .map((match) => Number(match[1]));
  assert.deepEqual(questions, [1, 2, 3, 4, 5, 6, 7, 8], 'the answers do not cover questions 1–8 once each');
  assert.ok(answers.includes(answersRecord), 'the answers do not cite the record of the quiz');

  // design-qa.md: the counts are surviving findings only. An OPINION survives when its
  // block carries no closure note; the tallies kept in the round histories are not read here.
  const findings = section(report, '## Findings');
  const opinions = findings.split(/\n\s*\n/).filter((block) => block.includes('[OPINION]'));
  const open = opinions.filter((block) => !block.includes('OPINION закрыты')).length;
  const unverified = findings.split('[NOT-VERIFIED]').length - 1;
  const tally = /RULE \d+ · DIFF \d+ · OPINION \d+ · NOT-VERIFIED \d+/gu;
  const header = (section(report, '## Вердыкт і лічбы').match(tally) ?? [])[0] ?? '';
  const closing = (answers.match(tally) ?? [])[0] ?? '';
  assert.equal(header, `RULE 0 · DIFF 0 · OPINION ${open} · NOT-VERIFIED ${unverified}`, 'the verdict counts differ from the findings');
  assert.equal(closing, header, 'the closing tally disagrees with the verdict section');
  // The DIFF note says the same in words.
  const note = section(report, '## DIFF-табліца (пустая)');
  assert.equal(
    note.match(/заста(?:ўся|лося) ([^\s.,;:)]+)/)?.[1],
    ['нуль', 'адзін', 'два', 'тры', 'чатыры'][open],
    'the DIFF note disagrees with the open OPINION count',
  );
});

test('#622: the findings the decisions resolved carry a dated note in the design-QA report', () => {
  const findings = section(report, '## Findings');
  const opinion = (opening) => findings.split(/\n\s*\n/).find((block) => block.includes(opening)) ?? '';
  const notVerified = (opening) => findings.split('[NOT-VERIFIED]').find((entry) => entry.includes(opening)) ?? '';

  // Two OPINIONs are closed by the decisions — the surviving count relies on it.
  assert.match(
    opinion('Выходная анімацыя'),
    /Рашэнне ўладара 2026-12-18: стан прыняты як ёсць\s*\(DR5\) — OPINION закрыты/,
    'the exit OPINION is not marked closed by DR5',
  );
  assert.match(
    opinion('Рэалізацыя адхіляецца ад прынятага мака руху'),
    /Развязка 2026-12-18: уладар прыняў усе адзінаццаць адхіленняў \(DR4\) —\s*OPINION закрыты/,
    'the departures OPINION is not marked closed by DR4',
  );
  // Two NOT-VERIFIED entries stay open and name the decision that bounds them.
  assert.match(
    notVerified('свядомае выключэнне з базлайнаў'),
    /Рашэнне ўладара\s+2026-12-18:[\s\S]*\(DR7\)/,
    'the baseline NOT-VERIFIED does not cite DR7',
  );
  assert.match(
    notVerified('выхад накладкі'),
    /стан прыняты як ёсць \(DR5\)[\s\S]*застаецца NOT-VERIFIED/,
    'the exit NOT-VERIFIED does not keep its pending frames under DR5',
  );
  // The question list hands over to the answers.
  assert.ok(
    section(report, '## Пытанні ўладара').includes('Усе восем пытанняў вырашаныя ўладаром 2026-12-18'),
    'the question list does not say the questions are answered',
  );
  // The first-pass controls mention the exit too — under the same dated note.
  const controls = section(report, '## Правераныя канонічныя кантролі (першы праход)');
  assert.ok(controls, 'the report has no section with the first-pass controls');
  assert.match(
    controls,
    /Рашэнне ўладара 2026-12-18:\s+стан прыняты як ёсць \(DR5\); здымка\s+застаецца NOT-VERIFIED/,
    'the first-pass controls still leave the exit with the owner',
  );
});

test('#622: the demo gives the «?!» values in code units and finishes its phrase', () => {
  const row = demo.split('\n').find((line) => line.startsWith('| «?!» — 13u '));
  assert.ok(row, 'the «?!» rule row does not state its values in code units');
  assert.ok(
    row.startsWith('| «?!» — 13u ад правага краю і 350u знізу '),
    'the «?!» rule row does not give both values in code units',
  );
  assert.match(row, /адзінках кода — рамкі 344×618/);
  assert.match(row, /гэта 342 px знізу/, 'the «?!» rule row lost the 342 px recalculation');
  assert.ok(!demo.includes('іх правы ўваходзяць у гэты код'), 'the unfinished phrase is back');
});

test('#622: the round-6 histories of the demo and the report point at the decision that resolved them', () => {
  const pointer =
    /Развязка 2026-12-18: уладар прыняў усе адзінаццаць адхіленняў як рашэнне —\s+код і анімацыя не мяняюцца \(`docs\/design\/brand\/decisions\.md`, DR4\)/;
  // The pointer must stand in the round-6 history itself, not elsewhere in the document.
  for (const [name, text] of [['demo', demo], ['design-QA report', report]]) {
    const history = piece(text, '## Раўнд 6 ');
    assert.ok(history, `the ${name} has no round-6 history`);
    assert.match(history, pointer, `the round-6 history of the ${name} does not point at the decision`);
  }
});

test('DR6: the controller note no longer offers the assembled-menu stand-in', () => {
  assert.ok(!controller.includes('if the owner prefers it as the stand-in'), 'the stand-in is offered again');
  assert.match(
    controller,
    /owner declined the stand-in of the\s+\/\/ assembled menu on 2026-12-18 — decisions\.md, DR6/,
    'the note does not record the declined stand-in',
  );
});

test('no comment of the overlay calls a departure put to the owner', () => {
  // The module and its test name each departure as the owner's accepted decision (DR4).
  // A comment breaks its lines anywhere — even inside the phrase.
  const putToTheOwner = /put(?:\s*\/\/\s*|\s+)to(?:\s*\/\/\s*|\s+)the(?:\s*\/\/\s*|\s+)owner/;
  for (const path of ['components/dragon-overlay.tsx', 'components/dragon-overlay.test.tsx']) {
    assert.ok(!putToTheOwner.test(readText(path)), `${path} still calls a departure put to the owner`);
  }
});

test('the eight answered dragon questions are no longer a human action', () => {
  // One anchor per answered question, in the quiz order — the dragon-specific wording of the old line.
  for (const question of [
    'да якой падзеі прывязваць ланцуг сакрэта',
    'каміціць прыняты набор `local-design/dragon-overlay-2026-11-29/`',
    'ствараць visual:check базлайны для фінальных пазаў накладкі',
    'PR #551 дастаўляе для галоўнага экрана',
    'выносіць мадэль руху дракона',
    'што рабіць з выхадам накладкі',
    'уносіць тоны дракона ў канон',
    'вырашы пра адхіленні рэалізацыі ад прынятага мака руху',
  ]) {
    assert.ok(!humanActions.includes(question), `the answered question «${question}» is back in human-actions`);
  }
  // The one step that stays names its PR (AGENTS.md), for as long as the entry exists.
  const exitEntry = humanActions.split('\n').find((line) => line.includes('кадры выхаду накладкі дракона'));
  if (exitEntry) {
    assert.match(exitEntry, /https:\/\/github\.com\/kudy-vk\/KUDY\/pull\/\d+/, 'the exit-frames entry has no PR link');
  }
  // The step about the single source of the departures counts the copies this
  // record leaves (#632 named six; this file no longer carries the list).
  const sourceEntry = humanActions.split('\n').find((line) => line.includes('кананічнае месца спісу адхіленняў'));
  if (sourceEntry) {
    assert.match(sourceEntry, /ці звесці пяць копій у адну крыніцу/, 'the single-source step does not count five copies');
  }
  // The steps this record added write each word in one script.
  for (const line of humanActions.split('\n').filter((text) => /kudy-vk\/KUDY\/issues\/63[025]\)/.test(text))) {
    assert.ok(!/[A-Za-z]+'[а-яёўіА-ЯЁЎІ]/.test(line), `a word mixes scripts in «${line.slice(0, 40)}…»`);
  }
});

test('each decision row keeps the substance the owner decided', () => {
  // One phrase per decision that cannot change without a new owner decision.
  const substance = {
    DR4: ['код і анімацыя не мяняюцца', 'першы прадукцыйны трыгер'],
    DR5: ['240 мс', '12 % вышыні экрана'],
    DR6: ['сакрэтных кропак B10'],
    DR7: ['пакуль у дракона няма прадукцыйнага трыгера'],
    DR8: ['каміціцца толькі прынятае варыянту А'],
    DR9: ['`color.dragon.*` — усе 14'],
    DR10: ['якая першай закране код дракона'],
    DR11: ['крытэры 2, 4 і 7 выкананыя PR #551'],
  };
  for (const [id, phrases] of Object.entries(substance)) {
    const row = dragonRow(id);
    for (const phrase of phrases) {
      assert.ok(row.includes(phrase), `${id} no longer says «${phrase}»`);
    }
  }
});
