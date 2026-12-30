# K1 — independent Language Lab pilot

30.12.2026 · Current main 322ae9f. User chose to defer full K0 forensics given limited existing progress; **this permits only independent non-writing work**, not a change to Core hydration, SRS gates, storage, imports, or Firebase. K0 safety acceptance remains blocked ([audit draft PR #45](https://github.com/TtRatKb/kotoba-quest/pull/45)).

## Catalog findings

Static EMBEDDED_CORE_PACK (3.1.0-full-frequency-rebalance) has 2,000 entries, 2,000 unique packEntryIds and exact normalized word+reading pairs; no blank word/reading/meaning fields by structural check. 1,968 of 2,000 examples contain the same generic template (98.4%); 32 other examples, not proof of quality. E.g. 私 level 5, 遠慮 level 49 (noun; not same lexical item as 遠慮する), 気になる level 72. Examples include 間に合う (kc2k-0390, level 39), but 念のため, 余裕 and 見直す have no exact matches. These observations support an additive path not tied to Core levels. No frequency rankings, semantic accuracy of all entries or near-duplicate variants have been verified. Repro: tests/language-lab.test.mjs, script audit-example-context.mjs.

Sources for later evidence:
- NINJAL [BCCWJ1 word list](https://clrd.ninjal.ac.jp/bccwj/en/freq-list.html) — written Japanese, free for research/education per source; verify public redistribution rights before incorporating data.
- NINJAL [CEJC short-unit frequency data 202209](https://www2.ninjal.ac.jp/conversation/cejc/cejc-wc.html) — spoken everyday Japanese, helpful to contrast actual usage vs written frequency; verify licenses, version, attribution and segmentation. A multiword expression is not automatically equivalent to a short lexical unit.
- No corpus rows, existing example sentences or third-party content imported. Original editorial examples in content/language/expressions-v1.mjs, 30 entries, all tagged original, measured frequency null. Approximate learner relevance (not N3/N2 official vocabulary lists, no measured corpus frequency). Native/editorial review and actual corpus comparison remain open.

## Implemented

- Standalone English UI (language-lab.html/css/ui.mjs), directly accessible from Kotoba Daily. Japanese examples, German meanings, register, collocation, situation, exact-target cloze, explicit comparison rather than falsely rejecting alternate natural answers, optional transfer production and self-check. No ASR judgement, no artificial mastery metric, no timer.
- 11 intermediate, 8 natural Japanese, 7 expressions, 4 optional Foundation, 4 practical themes. Recommended excludes Foundation, no placement/guru bar. Choices and typed answers are held in memory only, reset on leaving/reload. Priority and known/skip are reversible in this session; no deletion, no fake Burned stage.
- Core match is exact normalized word+reading; packEntryId shown by engine as reference, no mapping by numerical index, no writes, no new canonical vocabulary IDs. Lab IDs are only display/curation IDs (kql-v1-*). The standalone page only fetches static index.html **as text**, parses the catalog literal, never executes the app or reads a user save. If fetch fails it shows unknown. Mining not read/imported/changed; corpus comparison and actual learned-state prioritization deferred.
- No changes to index.html, cloud.html, Firebase, storage, bridge, SRS, or existing content. One additive navigation link in daily.html. A separate verified authority remains required for any real review, two-direction lock, valid due dates, feedback and event idempotence. No change to existing scheduler or Guru-gating.
- Current UX is independent practice, not claimed to be a complete Language Engine: no audio yet, no persistent preferences, no due/weakness/weekly selection using personal data, no official review results. Audio, delayed retrieval and two-direction canonical commit need later safe integration. Open production prompt is intentionally self-check rather than automatic scoring.

## Validation

Node 170/170 (164 baseline + 6 new). The new tests check actual embedded catalog audit, strict lexical matching, exact cloze recombination, content integrity/metadata, reversible choices/track filter, forbidden persistence APIs, and a synthetic DOM smoke (filter, recall, reveal, skip, restore, priority, next). The mock is not proof of browser rendering or IME behavior. Chromium binary unavailable on this executor; mobile/Safari visual QA and Japanese input in real browser remain open. No user DB was read or written. No data migration. User can try preview when published; no claims of complete K1 acceptance.
