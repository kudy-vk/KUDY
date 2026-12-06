# Design QA — #480

- Verdict: INSUFFICIENT_EVIDENCE
- Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 3
- Scope: #480, base `f4c60962f07de1bf690873dfb19d800ee184403b`, source `bc809b783a772099999877e96b0edec9921f8b50`. Existing menu, Guides and Guide preview HTML mockups; no native changes.
- Sources: canon, transitions, decisions and exceptions at base SHA above; [visual canon §5](../../design/visual-language.md), [transitions](../../design/screens-and-transitions.md), accepted M4/M7/DT-4 in [decisions](../../design/brand/decisions.md), [exceptions](../exceptions.md).
- Environment: Chromium 153.0.8010.12, 1600×1200 desktop viewport, default mockup font scale, light/dark, nb/pl/da/nl/pt/be/en. [Capture manifest](../evidence/480/manifest.json).

## DIFF

| Surface/state | Approved baseline | Current PNG | Difference PNG | Region/threshold | Owner verdict |
|---|---|---|---|---|---|

## Verified behavior

`node --test test/design-480-labels-browser.test.mjs` completed successfully; see the linked Showboat demo for the captured results. On base, filter and preview label assertions fail. On the source commit, the 7 locales pass in both themes. Menu already passed on base; no menu changes. Fallback control labels have language metadata; the native app, existing design tokens, map styles and behavior are unchanged.

Evidence: [filters](../evidence/480/guides-filters.png), [paid](../evidence/480/preview-paid.png), [full map](../evidence/480/preview-map.png), [expanded](../evidence/480/preview-expanded.png), [verify](../evidence/480/preview-verify.png). Captures are nb only; automated DOM assertions cover all seven locales. [Showboat](../../demos/2026-12-06-guide-preview-labels.md) verification passed on Windows.

## Findings

- [NOT-VERIFIED] Matching approved pixel baselines and owner verdicts: no equivalent approved baseline/diff comparison performed; screenshots are evidence, not approved baselines.
- [NOT-VERIFIED] Pixel-level contrast, text clipping and screenshot coverage for other locales/device sizes: automated label assertions are not measurements of rendered pixels; matching captures and measurements needed.
- [NOT-VERIFIED] Native Android/iOS screen-reader announcement: HTML accessibility metadata was checked, not spoken output on physical devices.

## Second-pass rejected candidates

No proposed RULE. Do not flag light map styling in dark theme: accepted DT-4 and the exceptions register permit it. Do not infer native screen-reader behavior or visual approval from browser DOM results.