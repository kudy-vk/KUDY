#!/usr/bin/env node
// Adapted from toolsLib ai/agents/skills/pr-gates/{retest-focus,pr-size}.mjs,
// commit 8b279005729e846521308959347650949a37d728 (2026-11-28).
import { spawnSync } from 'node:child_process';
import os from 'node:os';

const [base, head] = process.argv.slice(2);
if (!base || !head || !/^[0-9a-f]{40}$/i.test(base) || !/^[0-9a-f]{40}$/i.test(head) || process.env.PR_BODY === undefined) {
  console.error('error: expected base and head commit SHAs and PR_BODY');
  process.exit(2);
}
function git(args) {
  const result = spawnSync('git', args, {
    encoding: 'utf8', timeout: 30000, maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, GIT_NO_REPLACE_OBJECTS: '1', GIT_GRAFT_FILE: os.devNull },
  });
  if (result.error || result.status !== 0) {
    console.error(`error: git ${args[0]} failed: ${result.error?.message || result.stderr.trim()}`);
    process.exit(2);
  }
  return result.stdout;
}
const mergeBase = git(['merge-base', base, head]).trim();
const entries = git(['diff', '--no-ext-diff', '--no-textconv', '--numstat', '-z', '-M', mergeBase, head, '--']).split('\0');
const files = [];
let lines = 0;
for (let i = 0; i < entries.length && entries[i]; i++) {
  const m = /^(\d+|-)\t(\d+|-)\t(.*)$/s.exec(entries[i]);
  if (!m) { console.error('error: invalid git numstat'); process.exit(2); }
  const renamed = m[3] === '';
  const old = renamed ? entries[++i] : m[3];
  const name = renamed ? entries[++i] : old;
  if (!name || !old) { console.error('error: invalid git rename'); process.exit(2); }
  const count = m[1] === '-' || m[2] === '-' ? 0 : Number(m[1]) + Number(m[2]);
  lines += count;
  files.push({ name, old, count, renamed });
}
const isTest = (p) => p.includes('.test.') || p.includes('.spec.') || /(^|\/)(tests|test|__tests__)\//.test(p) || /(^|\/)test_[^/]*\.py$|_test\.py$/.test(p);
const isRuntime = (f) => !f.renamed && !isTest(f.name) && !/^(docs|tests|test|\.github)\//.test(f.name)
  && !/(^|\/)(__tests__|__snapshots__|generated|fixtures)\//.test(f.name)
  && /\.(?:[cm]?[jt]sx?|py|java|kt|swift|go|rs)$/.test(f.name)
  && !/(?:^|\/)(?:[^/]*\.config\.[^/]+|.*\.d\.ts)$/.test(f.name);
const body = process.env.PR_BODY;
const runtime = files.filter(isRuntime);
const runtimeLines = runtime.reduce((sum, f) => sum + f.count, 0);
const namesAtHead = new Set(git(['diff', '--no-ext-diff', '--name-only', '-z', '--diff-filter=ACMRT', mergeBase, head, '--']).split('\0'));
const proof = [...namesAtHead].some((name) => /^docs\/demos\/[^/]+\.md$/.test(name));
const errors = [];
if (files.some((f) => isTest(f.name) || isTest(f.old)) && !/^[ \t]*(?:[-*][ \t]+)?Retest focus:[ \t]*\S.*$/m.test(body)) errors.push('Retest focus: add a nonempty retest recipe');
if (lines > 400 && !/^[ \t]*(?:[-*][ \t]+)?PR size exception:[ \t]*\S.*$/m.test(body)) errors.push('PR size exception: explain why the PR cannot be split');
if ((runtime.length >= 3 || runtimeLines >= 100) && !proof) errors.push('Showboat: add a changed docs/demos/*.md proof');
console.log(`lines=${lines} runtime_files=${runtime.length} runtime_lines=${runtimeLines} demo=${proof ? 'present' : 'absent'}`);
if (errors.length) { for (const error of errors) console.error(error); process.exit(1); }
console.log('pr_body_check=pass');
