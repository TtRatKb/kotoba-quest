# R1–R3 release-candidate acceptance gate

Branch: feature/journey-r0-r3, draft PR #63. This is NOT a cutover or deployment.

- Automated domain, simulated DOM and legacy regression tests run with `node --test tests/*.test.mjs`.
- `tests/browser/journey.cjs` serves only Journey modules on loopback. Browser requests to any other endpoint are rejected; synthetic legacy storage is seeded, then storage/network access monitored. It exercises quick/detailed placement, pause/resume, both UI languages, file save/reload/import/refusal/consent, unit/feedback/checkpoint, actual task controls (choice, text, synthetic IME composition, ordering, self-assessment), transcript fallback, review timing using an isolated clock, return to Home, and 360/1280px widths. Screenshots are synthetic.
- `.github/workflows/journey-acceptance.yml` provides reproducible real Chromium CI for changes to Journey.
- Local environment lacks the Chromium executable. A successfully executed CI run must be verified before claiming browser acceptance. Hardware keyboard/OS IME and actual Japanese voice playback require manual QA and are not represented by simulated IME events or unavailable-voice fallback.
- No production reads/writes; no old data or sync changes. Candidate remains file-only (40-session guard). Long-term storage, release approval and main hub cutover are separate gates.
