# PR body CI gates — audit 2026-12-03

Base: origin/main a94e8733. Entry points: .github/workflows/required-checks.yml and guard-required-checks.yml; tools/ci/check-required-checks.mjs guards workflow wiring. The toolsLib pr-gates scripts provide the existing Retest focus and size heuristics; docs/agent-rules/showboat.md defines the proof threshold. Issue #458 is closed and records earlier missing PR metadata, not this implementation task. UI, animation and assets: N/A, this change only affects CI.

- MISSING: no PR workflow enforces Retest focus, size, or Showboat threshold; no tools/ci/pr-body-check.mjs exists.
- ALREADY DONE: guard-required-checks protects other CI wiring; it does not enumerate required status checks.
- MISSING: policy docs do not identify an enforcing script; production-path tests and live PR runs are needed.
- Minimum: add a gate and tests, its workflow, independent wiring guard, policy references and required executable proof. Preserve the existing Showboat rules beyond the mechanically checkable threshold.

Review follow-up 2026-12-03: MISSING — the PR workflow guard in tools/ci/check-required-checks.mjs matches text but accepts a skipped job or step. The owning entry points are pr-body-check.yml and guard-required-checks.yml. The pinned yaml package already exists in package.json. Minimum: add structural checks and negative tests; wire the existing dependency into the independent guard and its local CI parity runner. UI and assets remain N/A. Verify exact behavior, malformed inputs, existing suites, and actual CI install time; do not claim zero flakiness from one run.
