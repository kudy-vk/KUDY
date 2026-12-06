# English fallback status language (#518)

*2026-12-06T19:13:27Z by Showboat 0.6.1*
<!-- showboat-id: ed5bf46a-3861-4052-9be3-2f4c3a6a65bc -->

The Settings browser regression checks the language of the visible English fallback status. The command fails if the language attribute is removed. Actual screen-reader pronunciation is not verified.

```python
import subprocess
r = subprocess.run(['node', '--test', '--test-name-pattern=issue #509', 'test/design-fallback-language-browser.test.mjs'], capture_output=True, text=True, check=True)
assert 'pass 1' in r.stdout and 'skipped 0' in r.stdout, r.stdout
print('Browser regression: 1 passed, 0 skipped')
```

```output
Browser regression: 1 passed, 0 skipped
```
