Verdict: NO_VERIFIED_RULE
Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 2
Scope: PR #534, base `bcabdc9c4d0e8b2cbaca9b46b50cdf4d89821f00`, analyzed source head `d4d9ab0ddf5669e0731d8e4ff75db2ab2ab203e9`; canonical main-menu mockup, Settings tile ribbon and three icon candidates, with A selected in the [owner decision](https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471). Runtime integration remains separate in [the implementation issue](https://github.com/kudy-vk/KUDY/issues/537).
Sources: `docs/design/visual-language.md` blob `96750d5f95b0a769f4ec8027811c20cb278cba96` (§3, §6, token block); `docs/design/screens-and-transitions.md` blob `3ddb8cf5481c375b0b037af428ec7a5e1f856d41` (main menu); `docs/design/brand/decisions.md` blob `03ca5bf52958579015a02169d0945f00267142c8` (accepted rows only); `docs/design-qa/exceptions.md` blob `96737684fb19c5dc817309d9e4d023fdf4d9b058`.
Environment: Browser mockup, 390×844 viewport, Belarusian, normal text, light and dark themes; fixture is the canonical `docs/design/production/menu.html`. Android device/API capture: NOT-VERIFIED.

| surface/state | approved baseline | current PNG | difference PNG | region/threshold | owner verdict |
|---|---|---|---|---|---|

No equivalent approved screenshot baseline is available for the Settings ribbon with these candidate icons, so no pixel difference is claimed.

[NOT-VERIFIED] Pixel comparison for the Settings ribbon; no equivalent approved screenshot baseline exists. The owner selected icon A, but no baseline image exists for a pixel comparison.

[NOT-VERIFIED] Settings ribbon on an Android device; no device/API capture exists because this change only supplies a browser design proposal. Needed evidence: an exact-head Android capture if implementation or device acceptance is later requested.

## Second-pass rejected candidates

- Candidate RULE: the generated icon palette may differ from approved colors. Rejected: options B and C remain drafts, while A has a separate accepted provenance record; only explicitly accepted rows in `docs/design/brand/decisions.md` are rules, and no accepted token violation is established by the proposal images.
- Candidate RULE: the icon changes a runtime screen. Rejected: only the canonical browser mockup and design catalog changed; `app/` and production UI components are untouched.

The owner selected candidate A in [issue 523](https://github.com/kudy-vk/KUDY/issues/523#issuecomment-7249331471). This accepts the icon choice only; it does not create or accept a visual baseline.
