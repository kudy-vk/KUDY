# Design QA — #217, HTML preview

- Verdict: INSUFFICIENT_EVIDENCE
- Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 4
- Scope: local draft, base 13c3cf7a734814c711854a01acad1ead53c768fa, no committed head or PR. Guides mockup only.
- Sources: canon, decisions and exceptions at base; [owner verdict](https://github.com/kudy-vk/KUDY/issues/217#issuecomment-7478174078), #214 header.
- Environment: Linux, Chromium 158.0.8127.107 via Python Playwright; 320/360/390/430 px; both themes; scales 1 and 1.5; Belarusian layout assertions; 13 board locales render. Author fixture not published.

## DIFF

| Surface/state | Approved baseline | Current PNG | Difference PNG | Region/threshold | Owner verdict |
|---|---|---|---|---|---|

## Evidence

[Light and dark](../evidence/217-preview/both-390.png), [no ad](../evidence/217-preview/light-390-no-ad.png), [filters](../evidence/217-preview/light-390-filters.png), [320 px / 1.5×](../evidence/217-preview/light-320-bigfont.png). DOM checks covered centered header, real authored duration and stop count, vignette, filter visibility and actual result changes, empty/cache states, paused walk control and panorama fit. No horizontal overflow in the 16 tested viewport/theme/font combinations. Catalog registry: 12/12 static tests passed.

## Findings

- [NOT-VERIFIED] Real route photograph; no source photo in the inspected route data.
- [NOT-VERIFIED] Native app, Android/iOS, TalkBack and VoiceOver; HTML preview only.
- [NOT-VERIFIED] Approved pixel baseline, pixel contrast and every locale/state screenshot; no equivalent baseline available.
- [NOT-VERIFIED] Native-speaker review and full project checks; check:fast failed for missing tsc/yaml in the isolated worktree.

## Second-pass rejected candidates

No proposed RULE. Do not claim a native match or owner acceptance from the HTML captures.
