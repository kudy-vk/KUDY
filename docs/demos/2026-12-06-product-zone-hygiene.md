# Гігіена прадуктавых зон

*2026-12-06T03:01:11Z by Showboat 0.6.1*
<!-- showboat-id: cc9ea3ff-9187-464f-9432-07035239585e -->

Архітэктурная праверка і рэгрэсійныя тэсты правяраюць забароны.

```python
import subprocess, sys
result = subprocess.run(['node', '--test', '--test-reporter=dot', 'test/product-zone-hygiene.test.mjs', 'tools/arch/arch-check.test.mjs', 'tools/ci/test-discovery.test.mjs'], capture_output=True, text=True, encoding='utf-8')
if result.returncode:
    raise RuntimeError(result.stdout + result.stderr)
sys.stdout.buffer.write(result.stdout.strip().encode('utf-8') + b'\n')
```

```output
....................
....................
...
```
