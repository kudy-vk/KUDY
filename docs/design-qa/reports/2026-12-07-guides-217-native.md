# Design QA — #217, native Guides

- Verdict: INSUFFICIENT_EVIDENCE
- Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 5
- Scope: #217, branch chatgpt/217; base 13c3cf7a734814c711854a01acad1ead53c768fa; approved design d80896d7e4527c591d4dd22c4539166866af33bf. Head is the implementation containing this report (no PR number at authoring time).
- Sources: canon, decision register and exceptions at base; [owner approval](https://github.com/kudy-vk/KUDY/issues/217#issuecomment-7478569205); [HTML preview evidence](2026-12-07-guides-217-preview.md).
- Environment: Linux, Node/Jest synthetic route fixtures. Native device/API/font/theme: NOT-VERIFIED.

## DIFF

| Surface/state | Approved baseline | Current PNG | Difference PNG | Region/threshold | Owner verdict |
|---|---|---|---|---|---|

## Evidence and findings

Source and targeted tests cover shared header, conditional filter visibility/results, photo error fallback, published route metadata, locale-empty and cached states, and panorama fit. No native capture or matched pixel baseline was produced.

- [NOT-VERIFIED] Native Android/iOS captures at 320/360/390/430 dp, both themes, large font and all mockup switch states; capture on exact PR head.
- [NOT-VERIFIED] Equivalent pixel baseline, rendered contrast and clipping; compare actual device capture with approved design.
- [NOT-VERIFIED] Real published route cover and real loaded-ad state; synthetic image references and no-ad path only.
- [NOT-VERIFIED] TalkBack/VoiceOver spoken labels and tap geometry; device UI tree and screen-reader run needed.
- [NOT-VERIFIED] Independent native-speaker translation review; contract validation and author review are not independent review.

## Second-pass rejected candidates

No RULE candidate asserted. HTML captures are not evidence of native visual parity; absent captures do not establish a DIFF. Existing localized duration format is retained; unknown facts are omitted rather than replaced by mock values.
