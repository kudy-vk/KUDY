// Issue numbers share a sequence with pull requests. The offline snapshot is
// refreshed explicitly; CI passes the live maximum from the repository API.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASELINE = 'test/fixtures/future-issue-citations.json';
export const SCANNED = ['*.ts', '*.tsx', '*.mts', '*.cts', '*.js', '*.jsx', '*.mjs', '*.cjs', '*.md', '*.html', '*.css', '*.json', '*.yml', '*.yaml', ':(exclude)tools/docs-ledger/**'];
const PRODUCT = /^(app|components|controllers|core|services|contracts|web|supabase|modules)\//;
const git = (args, root = ROOT) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

export function trackedPaths(root = ROOT, patterns = []) {
  return [...new Set(git(['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...patterns], root)
    .split('\0').filter(file => file && fs.existsSync(path.join(root, file))))].sort();
}

export function demoFiles(files) {
  return files.filter(file => PRODUCT.test(file) && /(?:^|\/)(?:demo-[^/]+|sampleController(?:\.test)?)\.(?:[cm]?[jt]sx?)$/.test(file));
}

// Skip quoted source strings when looking for comment delimiters. A URL
// inside a string must not turn a following colour into a comment citation.
function inInlineComment(line, index, file) {
  const yaml = /\.ya?ml$/i.test(file);
  const tokens = yaml
    ? /"(?:\\.|[^"\\])*"|'(?:''|[^'])*'|(?:^|\s)#.*$/g
    : /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/.*$|\/\*[\s\S]*?(?:\*\/|$)|<!--[\s\S]*?(?:-->|$)/g;
  for (const token of line.matchAll(tokens)) {
    if (token.index > index) break;
    if (index >= token.index + token[0].length) continue;
    return yaml ? /^\s*#/.test(token[0]) : /^(?:\/\/|\/\*|<!--)/.test(token[0]);
  }
  return false;
}

// A standalone quoted hex literal in source/data or a CSS colour value is
// not an issue citation. Comments and Markdown prose remain scanned, even
// when a citation is quoted. A number embedded in a longer hex token cannot
// match the numeric-citation regex in the first place.
function colorLiteral(line, match, file) {
  if (![3, 4, 6, 8].includes(match[1].length)) return false;
  if (/\.md$/i.test(file)) return match[1].length >= 6 && /(?:колер|фарб|глін|гліна|бурштын|color|colour|palette|hex)/i.test(line) && !/\b(?:issue|PR)\s*#\d+/i.test(line);
  if (/^\s*(?:\/\/|\/\*|\*|<!--)/.test(line)) return false;
  const before = line.slice(0, match.index);
  const after = line.slice(match.index + match[0].length);
  const quote = before.at(-1);
  const quoted = (quote === '"' || quote === "'") && after.startsWith(quote);
  const css = /(?:[\w-]*color|fill|stroke|background|border|shadow|--[\w-]+)\s*:[^;{}]*$/i.test(before)
    && /^(?:[\s;,)\]}"']|$)/.test(after);
  return (quoted || css) && !inInlineComment(line, match.index, file);
}

export function findFuture(text, ceiling, file) {
  const hits = [];
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    for (const match of line.matchAll(/#([1-9]\d*)(?![0-9A-Za-z])/g)) {
      if (Number(match[1]) > ceiling && !colorLiteral(line, match, file)) {
        hits.push({ file, line: index + 1, number: match[1] });
      }
    }
  }
  return hits;
}

export function scanFuture(ceiling, root = ROOT) {
  return trackedPaths(root, SCANNED).flatMap(file => findFuture(fs.readFileSync(path.join(root, file), 'utf8'), ceiling, file));
}

export function countsOf(hits) {
  const entries = {};
  for (const { file, number } of hits) {
    entries[file] ??= {};
    entries[file][number] = (entries[file][number] ?? 0) + 1;
  }
  return entries;
}

export function parseBaseline(json) {
  const data = JSON.parse(json);
  if (!Number.isSafeInteger(data?.maxIssueNumber) || data.maxIssueNumber <= 0 || !data.entries || Array.isArray(data.entries) || typeof data.entries !== 'object') {
    throw new Error('invalid issue citation baseline');
  }
  for (const [file, entries] of Object.entries(data.entries)) {
    if (!file || !entries || Array.isArray(entries) || typeof entries !== 'object' || Object.keys(entries).length === 0) throw new Error('invalid issue citation baseline path: ' + file);
    for (const [number, count] of Object.entries(entries)) {
      if (!/^[1-9]\d*$/.test(number) || Number(number) <= data.maxIssueNumber || !Number.isSafeInteger(count) || count <= 0) {
        throw new Error('invalid issue citation baseline entry: ' + file + ' ' + number);
      }
    }
  }
  return data;
}

export function resolveCeiling(snapshot, live) {
  if (live === undefined) return snapshot;
  if (!/^[1-9]\d*$/.test(live) || !Number.isSafeInteger(Number(live)) || Number(live) < snapshot) throw new Error('invalid or stale KUDY_MAX_ISSUE_NUMBER');
  return Number(live);
}

// Where the ceiling comes from decides what a citation above it means (#635).
// A live value (CI, ci:local, the caller) is the newest number the CI tests
// job counts — issues and pull requests alike, its token reads both — so with
// the ceiling the job resolves, the number does not exist yet and fails
// there too. The offline snapshot lags behind the repository, so an existing
// issue or pull request can land above it.
function ceilingHint(ceiling, live) {
  return live === undefined
    ? ' — above the issue ceiling ' + ceiling + ', the offline baseline snapshot: it lags behind the repository, so an existing issue or pull request can land above it — npm run ci:local resolves the newest number, or set KUDY_MAX_ISSUE_NUMBER'
    : ' — above the issue ceiling ' + ceiling + ' (KUDY_MAX_ISSUE_NUMBER): the CI tests job counts issues and pull requests, so with the ceiling it resolves this number does not exist yet and fails there too';
}

// `live` is the KUDY_MAX_ISSUE_NUMBER the run was given (undefined — the
// snapshot decided); past the violations it only names the ceiling's source.
export function baselineViolations(hits, entries, ceiling, live = process.env.KUDY_MAX_ISSUE_NUMBER) {
  const actual = countsOf(hits);
  const violations = [];
  for (const [file, numbers] of Object.entries(actual)) {
    for (const [number, count] of Object.entries(numbers)) {
      const limit = entries[file]?.[number] ?? 0;
      if (count > limit) violations.push(file + ': issue ' + '#' + number + ' occurs ' + count + ' time(s); baseline allows ' + limit + ceilingHint(ceiling, live));
    }
  }
  for (const [file, numbers] of Object.entries(entries)) {
    for (const [number, count] of Object.entries(numbers)) {
      if (Number(number) > ceiling && (actual[file]?.[number] ?? 0) < count) violations.push(file + ': remove stale baseline entry for issue ' + '#' + number);
    }
  }
  return violations;
}

export function baselineGrowth(current, previous) {
  const violations = [];
  for (const [file, numbers] of Object.entries(current)) {
    for (const [number, count] of Object.entries(numbers)) {
      if (count > (previous[file]?.[number] ?? 0)) violations.push(file + ': issue citation baseline grew for ' + '#' + number);
    }
  }
  return violations;
}

export function previousBaseline(root = ROOT, base = process.env.KUDY_ISSUE_BASE_SHA ?? 'origin/main') {
  if (base !== 'origin/main' && !/^[0-9a-f]{40}$/i.test(base)) throw new Error('invalid issue citation base revision');
  const sha = git(['rev-parse', '--verify', base + '^{commit}'], root).trim();
  if (!git(['ls-tree', '--name-only', sha, '--', BASELINE], root).trim()) return null;
  return parseBaseline(git(['show', sha + ':' + BASELINE], root));
}
