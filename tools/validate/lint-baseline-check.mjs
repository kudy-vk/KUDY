// The committed ESLint debt may shrink, never grow relative to the PR base.
// ESLint itself rejects unrecorded counts and unused suppressions.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const file = 'eslint-suppressions.json';
const base = process.env.LINT_BASE_SHA ?? 'origin/main';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function entries(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('invalid ESLint baseline');
  const result = new Map();
  for (const [path, rules] of Object.entries(data)) {
    if (!rules || typeof rules !== 'object' || Array.isArray(rules)) throw new Error(`invalid rules: ${path}`);
    for (const [rule, value] of Object.entries(rules)) {
      if (!Number.isSafeInteger(value?.count) || value.count <= 0) throw new Error(`invalid count: ${path} (${rule})`);
      result.set(JSON.stringify([path, rule]), value.count);
    }
  }
  return result;
}

try {
  if (base !== 'origin/main' && !/^[0-9a-f]{40}$/i.test(base)) throw new Error('invalid LINT_BASE_SHA');
  const sha = git('rev-parse', '--verify', `${base}^{commit}`);
  const current = entries(fs.readFileSync(file, 'utf8'));
  // The initial introduction is the only case where no older baseline exists.
  if (git('ls-tree', '--name-only', sha, '--', file)) {
    const previous = entries(git('show', `${sha}:${file}`));
    for (const [key, count] of current) {
      const limit = previous.get(key) ?? 0;
      if (count > limit) {
        const [path, rule] = JSON.parse(key);
        throw new Error(`${path} (${rule}): baseline grew from ${limit} to ${count}`);
      }
    }
  }
} catch (error) {
  console.error(`lint baseline: ${error.message}`);
  process.exitCode = 1;
}
