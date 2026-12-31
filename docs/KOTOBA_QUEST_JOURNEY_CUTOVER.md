# Journey R1–R3 launch cutover

2026-12-31: user approved the main-hub cutover after the successful R1–R3 Chromium CI run [52870956637](https://github.com/TtRatKb/kotoba-quest/actions/runs/52870956637).

- Repository directory URL routes to Journey; manifest start_url points to Journey and retains the existing installed identity, icon set and scope. The previous exact homescreen launch URL also routes to Journey.
- Top-level launch guard precedes legacy scripts; transient script/connect/worker/frame policy blocks outgoing legacy initialization while the redirect loads. No redirects for explicit index.html or cloud.html, other query/hash routes, or embedded documents. Old Core loader APP_URL remains index.html.
- Legacy pages contain additive Journey navigation. No storage, Firebase, sync, SRS or service-worker code changed. No user-data reads or writes for release.
- The independent profile remains file-only, requires explicit save/import, retains its 40-session safety guard. Real audio/OS IME and installed PWA update behavior on individual devices remain manual QA.
- Release requires fresh cutover CI at the exact PR head and verification on main and Pages, not just the previous candidate smoke.
