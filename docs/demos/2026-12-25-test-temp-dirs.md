# Тэсты не пакідаюць часовыя каталогі (#640)

*2026-12-25T13:11:48Z by Showboat 0.6.1*
<!-- showboat-id: 05a19333-adf9-4f61-a025-ddd438eac59c -->

Гвард правярае хелпер `tools/testing/temp-dir.mjs`, закрыццё SQLite-баз у `tools/collector/testkit.mjs` і тое, што дзесяць файлаў са спіса задачы не клічуць `mkdtemp` самі. Захоплена 2026-12-25 на Windows 11, Node v24.13.0.

```bash
node --test --experimental-strip-types --test-reporter=tap test/temp-dir-cleanup.test.mjs | grep -E "^(ok|not ok|# pass|# fail)"
```

```output
ok 1 - a process that used tempDir leaves its temp directory empty
ok 2 - a process that dies on an error still removes its directories
ok 3 - the collector testkit closes a store left open before removing its directory
ok 4 - tools/arch/arch-check.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 5 - tools/build-bundle/build-bundle.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 6 - tools/build-bundle/leak-parity.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 7 - tools/collector/testkit.mjs makes its directories through tools/testing/temp-dir.mjs
ok 8 - tools/docs-ledger/ledger.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 9 - tools/e2e-android/visual-a11y.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 10 - tools/e2e-android/visual-check.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 11 - tools/validate/author-template.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 12 - tools/validate/authoring.test.mjs makes its directories through tools/testing/temp-dir.mjs
ok 13 - tools/validate/verify-audio.test.mjs makes its directories through tools/testing/temp-dir.mjs
# pass 13
# fail 0
```

Далей суіты з гэтых дзесяці файлаў ідуць з асобным пустым часовым каталогам, і каманда лічыць, што ў ім засталося. На `ba7913b7`, без выпраўлення, прагон тых самых суіт 2026-12-25 пакінуў 274 каталогі. Вынікі саміх тэстаў тут не друкуюцца: чатыры тэсты `visual-*` падаюць на Windows і без гэтай змены.

```bash
d=$(mktemp -d); TMPDIR="$d" TEMP="$d" TMP="$d" node --test --experimental-strip-types --experimental-test-module-mocks tools/arch/arch-check.test.mjs "tools/build-bundle/*.test.mjs" "tools/collector/*.test.mjs" tools/docs-ledger/ledger.test.mjs "tools/e2e-android/visual-*.test.mjs" tools/validate/author-template.test.mjs tools/validate/authoring.test.mjs tools/validate/verify-audio.test.mjs >/dev/null 2>&1; echo "left: $(ls -A "$d" | wc -l)"; rm -rf "$d"
```

```output
left: 0
```
