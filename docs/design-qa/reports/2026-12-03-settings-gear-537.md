Verdict: NO_VERIFIED_RULE
Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 4
Scope: issue #537, base `82aca4741e03d909a23c1cea063d25f67b2060f1`, runtime head `8be40dd`; native settings ribbon.
Sources: `docs/design/visual-language.md`, `docs/design/screens-and-transitions.md`, `docs/design/brand/decisions.md`, `docs/design-qa/exceptions.md`, all at base `82aca4741e03d909a23c1cea063d25f67b2060f1`. The owner selected the image in the [selection record](https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471); the image is reused without modification.
Environment: Realme RMX3840, Android 16, dark theme, Belarusian, debug APK and Metro from runtime head `8be40dd`; [capture](../evidence/537/menu-dark.png). The gear appears beside the caption; tapping the ribbon opened the settings screen.

| surface/state | approved baseline | current PNG | difference PNG | region/threshold | owner verdict |
|---|---|---|---|---|---|

[NOT-VERIFIED] Pixel comparison: no equivalent approved native screenshot baseline.
[NOT-VERIFIED] Light theme and larger text: no device captures.
[NOT-VERIFIED] TalkBack and iOS: not exercised.
[NOT-VERIFIED] Physical drag: the attempted swipe did not establish a held drag; the existing automated responder tests passed.

## Second-pass rejected candidates

- No proposed RULE violation was supported by a measured contradiction of accepted canon.
