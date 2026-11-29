Verdict: NO_VERIFIED_RULE
Counts: RULE 0 · DIFF 0 · OPINION 0 · NOT-VERIFIED 2
Scope: PR #534, base `bcabdc9c4d0e8b2cbaca9b46b50cdf4d89821f00`, analyzed code head `f6355dc5f7ff45d17e73bda547cfac1e2201ff7c`; canonical main-menu mockup, Settings tile ribbon and three draft icon candidates. The report is added in a follow-up documentation commit.
Sources: `docs/design/visual-language.md` blob `96750d5f95b0a769f4ec8027811c20cb278cba96` (§3, §6, token block); `docs/design/screens-and-transitions.md` blob `3ddb8cf5481c375b0b037af428ec7a5e1f856d41` (main menu); `docs/design/brand/decisions.md` blob `03ca5bf52958579015a02169d0945f00267142c8` (accepted rows only); `docs/design-qa/exceptions.md` blob `96737684fb19c5dc817309d9e4d023fdf4d9b058`.
Environment: Browser mockup, 390×844 viewport, Belarusian, normal text, light and dark themes; fixture is the canonical `docs/design/production/menu.html`. Android device/API capture: NOT-VERIFIED.

| surface/state | approved baseline | current PNG | difference PNG | region/threshold | owner verdict |
|---|---|---|---|---|---|

No equivalent approved screenshot baseline is available for the Settings ribbon with these candidate icons, so no pixel difference is claimed.

[NOT-VERIFIED] Pixel comparison for the Settings ribbon; no equivalent approved screenshot baseline exists. Needed evidence: an owner-approved baseline captured in the same context.

[NOT-VERIFIED] Settings ribbon on an Android device; no device/API capture exists because this change only supplies a browser design proposal. Needed evidence: an exact-head Android capture if implementation or device acceptance is later requested.

## Second-pass rejected candidates

- Candidate RULE: the generated icon palette may differ from approved colors. Rejected: the candidate images remain drafts, and only explicitly accepted rows in `docs/design/brand/decisions.md` are rules; no accepted token violation is established by these proposal images.
- Candidate RULE: the icon changes a runtime screen. Rejected: only the canonical browser mockup and design catalog changed; `app/` and production UI components are untouched.

Owner choice among the three candidates remains pending in [issue 523](https://github.com/kudy-vk/KUDY/issues/523); this report does not accept a visual baseline.
