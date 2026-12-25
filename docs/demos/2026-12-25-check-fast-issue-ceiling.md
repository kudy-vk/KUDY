# check:fast вызначае мяжу цытат

*2026-12-25T00:52:50Z by Showboat 0.6.1*
<!-- showboat-id: f16a93ef-7bf0-47c7-b022-aa3b34f285f9 -->

Калі сярод выбраных сюіт ёсць гард цытат, check:fast вызначае KUDY_MAX_ISSUE_NUMBER гэтак жа, як ci:local, і перадае яе сюітам. Тэсты правяраюць перадачу асяроддзя, значэнне выканаўцы з папярэджаннем, офлайнавы выпадак і адсутнасць запыту без гарда. Яны не звяртаюцца ў GitHub.

```bash
node --test --experimental-strip-types --test-name-pattern="#641" --test-reporter=tap tools/ci/check-fast.test.mjs | grep -E "^(ok|not ok|# pass|# fail)"
```

```output
ok 1 - run: the citation guard gets the resolved ceiling, and the log says which (\#641)
ok 2 - run: a caller-set ceiling wins with a mismatch warning; offline leaves the guard its snapshot (\#641)
ok 3 - run: without the citation guard in the selection nothing asks GitHub (\#641)
# pass 3
# fail 0
```
