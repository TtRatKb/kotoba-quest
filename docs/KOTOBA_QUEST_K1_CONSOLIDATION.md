# K1 pilot consolidation — 30 December 2026

Baseline main 8029087 (#55); K0 audit remains in [draft PR #45](https://github.com/TtRatKb/kotoba-quest/pull/45), not a completed safety gate. Ten K1 increments (#46–55) delivered an independent pilot but did not change the main learning engine. Stop subdividing isolated exercises into further feature PRs.

## Integrated QA and targeted improvement

Public [Language Lab](https://ttratkb.github.io/kotoba-quest/language-lab.html) observed in cloud Chrome on 30 December, with no login and only synthetic practice in standalone memory-only pages. Live UI matched the #55 feature (not a byte/hash verification of all deployed assets). Observed:
- Recommended pool displayed 58 expressions; no Japanese local voice reported on that browser (listening correctly omitted).
- Guided Quick: 4 prompts, 遠慮する meaning reveal showed neutral comparison, explicit need-more-practice increased queue to 5; after two intervening skipped prompts the delayed retry appeared. End summary correctly reported 1 self-check, 2 skips, 0 completed retries, listening not practised.
- Core context navigated from the summary, verified static catalog and 16 prompts. First model reveal 習う, mark, two subsequent model reveals, skip remaining 13; summary showed 3 viewed, 13 skipped, 1 marked available. The final optional-round activation action timed out in the browser tool, so actual alternate-model display not live verified. Unit and simulated UI tests cover it.
- Mini conversation/transfer, Foundation/exclusion interaction in real browser, real device TTS, Safari/mobile, IME and full source/nonce verification remain untested. No account data read, no Daily or legacy host executed.

Observed UX issue: active guided task still displayed the two separate-mode cards and large intro above it, while filtering behind the launch was not obvious. This PR puts the guided launcher first, shows current filtered material counts/empty state, compacts two optional routes, hides intro/other modes during active guided practice and restores them on summary or return. Static catalog fetch also omits credentials on both Lab routes. No new learning content, no new mode. Updated simulated navigation/empty-pool tests and transitive script boundary/link/ID checks (heuristic static guard, not a proof of runtime isolation). 217/217 tests; Daily original-context and streak-isolation checks passed. Actual rendering of the changed layout still needs browser verification after publication; local Chromium binary absent.

## K1 requirement disposition

| ID | Evidence and scope | Still missing |
|---|---|---|
| KQ-K1-VOC (partial) | 62 expressions, 12 situational dialogues, 6 mini conversations (18 turns), 36 transfer tasks, 32 context examples for 16 Core IDs. 2,000 static entries structurally screened; stable exact matches, optional Foundation, themes; no deletion/reorder. | Full semantic/reading/register/frequency/corpus review, native QA, Mining read integration; no canonical changes. |
| KQ-K1-GATE (partial) | Lab can be entered directly without Guru/placement, no artificial progress. | Real Core barrier removal, old-state regression, safety approval. |
| KQ-K1-SRS (blocked) | Isolated free practice no write-back; dependency guard and prior tests. | Authenticated backup, record-level preservation, direction lock/commit/due/accepted-variant/idempotency regressions on isolated data. No runtime change or new formula. |
| KQ-K1-PROFILE (partial) | Separate self-reported strands, no invented XP/proficiency, adaptive in-memory guided practice, optional contextual transfer. | Actual listening device validation, durable evidence, personal due/weekly balance, long-term transfer. |
| KQ-K1-CONTROL (partial) | Session priority/skip/restore, optional retry/early end, filters and alternative modes. | Persisted reversible preferences and actual known-state selection. No deletion or Burned marking. |

## Next delivery packages (proposal; no later-phase implementation in this PR)

1. Complete one coherent **K2 Daily Experience pilot** (home/Today's Training, Quick/Daily/Deep Dive, Comeback presentation, existing training links, mobile/keyboard; no real queue mutations, rewards, streak or bridge writes until cleared). Keep existing Daily features; use current code rather than replacing them. One PR and user review, explicit partial status for blocked items.
2. **K0 safety clearance + canonical K1 connection** as one separate safety workstream if the user later agrees to authenticated backup/access and isolated comparison. No bypass or reset; until clearance, true adaptive due times, Guru removal and production commits remain blocked. Do not spend repeated micro-PRs on a substitute engine.
3. **K3 playable combat package**, then K4/K5/K6/K7/K8 in their specified order with explicit approvals, existing safety constraints and user checkpoints. No implementation here.

These packages are delivery boundaries, not re-conceptualization or a waiver of acceptance criteria. The user can elect an independent read-only pilot of later phases while K0 is deferred, but the canonical acceptance gate remains unchanged. This QA pass closes the current standalone K1 increment, not K1 as a complete phase.
