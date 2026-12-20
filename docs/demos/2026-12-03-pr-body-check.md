# PR body checks

*2026-12-03T01:34:58Z by Showboat 0.6.1*
<!-- showboat-id: c7bf1b4c-92e8-47ed-b22e-b6bd70c653df -->

```powershell
node --test --test-reporter=dot tools/ci/pr-body-check.test.mjs
```

```output
............
```

The independent guard rejects disabled jobs and malformed workflow definitions.

```powershell
node --test --test-reporter=dot --test-name-pattern='PR workflow' tools/ci/windows-android-build-guard.test.mjs
```

```output
.............
```

```powershell
node --test --test-reporter=dot --test-name-pattern='required guard runs PR body' tools/ci/windows-android-build-guard.test.mjs
```

```output
.
```
