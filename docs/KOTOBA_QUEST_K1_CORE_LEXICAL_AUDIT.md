# K1 — Core lexical quality audit (read-only)

30 Dec 2026 · baseline main d0836de · embedded pack kotoba-core-2000 / 3.1.0-full-frequency-rebalance · index.html Git blob af9116d486e740e69dbdace40aa3e9f2a78ec528. K0 P0 remains unresolved. This is an audit of **static catalog entries**, not of any saved user's cards, accepted synonyms, unlocked levels, review history or actual progress. No repair, migration, canonical data change, runtime change or new learning content in this increment.

## 1. Reproducible inventory

Run `node scripts/audit-core-lexical-quality.mjs` for concise counts, or add `--details` for every candidate group with packEntryId, word, reading, level, meaning, POS and displayed cue. The script parses the static JSON literal without evaluating the app and makes no writes. Tests bind counts/examples to the current snapshot.

| Check | Result | Interpretation |
|---|---:|---|
| Total / unique packEntryIds | 2,000 / 2,000 | Preserve IDs. |
| Exact normalized word + reading collision | 0 | Does not exclude orthographic variants. |
| Kana-folded word + reading collision | 9 groups / 18 entries | Candidates only; never auto-merge. |
| Same spelling (different readings) | 11 groups / 22 entries | Includes valid alternatives and kana-script variants. |
| Same exact reading | 58 groups / 120 entries | Includes genuine homophones; not duplicates. |
| Identical displayed first German cue | 175 groups / 372 entries | Risk of ambiguous active recall. |
| Within those: groups with different kana-folded readings | 164 groups / 350 entries | High-priority candidate set for contextual production cues. |
| Same first cue after case folding | 184 groups / 396 entries | Broader diagnostic, not exact displayed text. |
| Generic example template | 1,968 / 2,000 (98.4%) | Rehearses the word's form but not a meaningful everyday use. |
| Other examples | 32 | Not a quality guarantee. |
| Blank required lexical fields or missing meanings | 0 | Presence only, not correctness. |
| Readings with non-kana characters | 0 | Script check, not pronunciation verification. |
| Missing explicit register/frequency/collocation fields | 2,000 each | No actual frequency or register ranking can be certified from Core. |
| Production cue differing from joined meanings | 33 | Often intentional specification, not automatically a defect. |

The displayed cue is the first nonempty semicolon-separated segment of productionCue (fallback first meaning) in index.html:primaryProductionCue, rendered by the production view. The existing evaluateAnswer checks the item's word, reading and its accepted readings, not all plausible answers to a generic German prompt. Thus a collision is a **design risk**, not proof of an observed false rejection, and context might exist in a particular mode or user's saved alternatives. The audit approximates kana folding (NFKC and kana-script conversion), not full romaji, pitch accent or pronunciation equivalence. No changes proposed to the grader, synchronization, learned states or normalization.

## 2. Variant candidates — all nine kana-folded groups

Each pair differs in the script of the stored reading, while spelling and approximate meaning match. Some German meaning lists differ in order or synonym spelling. Do not delete, consolidate, pick a surviving ID, or assume two saved states belong to one card.

| Word | IDs | Readings |
|---|---|---|
| ノート | kc2k-0205 / kc2k-1548 | のーと / ノート |
| サービス | kc2k-0270 / kc2k-1377 | さーびす / サービス |
| スーパー | kc2k-0294 / kc2k-1052 | すーぱー / スーパー |
| コンビニ | kc2k-0295 / kc2k-1053 | こんびに / コンビニ |
| バス | kc2k-1070 / kc2k-0446 | バス / ばす |
| ホテル | kc2k-0465 / kc2k-1055 | ほてる / ホテル |
| タクシー | kc2k-0447 / kc2k-1071 | たくしー / タクシー |
| レストラン | kc2k-0704 / kc2k-1054 | れすとらん / レストラン |
| 消しゴム | kc2k-0208 / kc2k-1546 | けしごむ / けしゴム |

Other same-spelling groups: 毎月 (kc2k-0832 まいつき, kc2k-1899 まいげつ) are alternate readings; 空く (kc2k-0388 あく, kc2k-0387 すく) needs distinct contexts. Neither is a kana-folded duplicate. Further orthographic candidates (not auto-detected by kana folding): きれい/綺麗 kc2k-0329/1781, みんな/皆 kc2k-foundation-0013/kc2k-0009, たぶん/多分 kc2k-foundation-0023/kc2k-1848, まずい/不味い kc2k-0663/1774. Review separately before any identity decision.

## 3. Source-checked lexical distinctions and proposed clarifications

Reference: Japanese Agency for Cultural Affairs, Council for Cultural Affairs, [「異字同訓」の漢字の使い分け例（報告）](https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/ijidokun_140221.pdf), 21 Feb 2014. It describes conventional orthographic distinctions, not exclusive laws of all usage, frequency rankings or JLPT levels. Additional [Digital Daijisen: 進める](https://kotobank.jp/word/進める-541893), [勧める](https://kotobank.jp/word/勧める-541894), [直る](https://kotobank.jp/word/直る-587521), [あく](https://kotobank.jp/word/明く-423269), [空く（すく）](https://kotobank.jp/word/空く-440755) checked 30 Dec 2026. All teaching examples below are original editorial examples; no dictionary definitions or examples are copied.

| Priority / existing ID(s) | Finding | Proposed teaching distinction (not applied) |
|---|---|---|
| High · kc2k-1404 進める | Existing secondary gloss "empfehlen" conflates spellings. | 進める = advance a task (準備を進める); 勧める = suggest an action; 薦める = recommend a person/thing. Source section 068. |
| High · kc2k-1917 速く; kc2k-1918 早く; kc2k-1767 速い; kc2k-0877 早い | "früh" on 速く confuses temporal and speed senses; 早い can also indicate short time elapsed, not exclusively early clock time. | 電車に間に合うように早く出る vs 速く泳ぐ. Section 108. |
| High · kc2k-0360 直る vs kc2k-0580 治る | Both currently include healing meanings; the dictionary acknowledges spelling variation, but recommended learning contexts distinguish the recovery of an object from health recovery. | パソコンが直った vs けがが治った. Section 094 and Daijisen. |
| High · kc2k-0388 空く（あく）, kc2k-0387 空く（すく）, kc2k-0364 開く（あく） | "sich öffnen" on 空く（あく） is too broad for teaching the written form; same-reading/same-spelling distinctions must remain. | 午後の予定が空く (free slot); 道が空く（すく, less busy）; 自動ドアが開く (opens). Section 004 and dictionary references above. |
| Context · kc2k-0666 温かい, kc2k-1772 暖かい | Both display "warm"; not a reason to reject either German translation. | 温かい飲み物 (warm drink), 暖かい季節 (warm season). Section 007. |
| Context · kc2k-0531 足, kc2k-0532 脚 | Overlapping leg/foot senses are legitimate; not a duplicate. | 足を洗う vs 長い脚; 足 can also refer to the whole leg. Section 005. |
| Context · kc2k-0399 飛ぶ, kc2k-1149 跳ぶ | "springen" can overlap; context differentiates usual spellings. | 飛行機が飛ぶ vs ロープを跳ぶ. Source entry とぶ. |
| Context · kc2k-0336 易しい, kc2k-0337 優しい | Both read やさしい; existing core meanings distinguish them, so preserve. | 易しい質問 vs 優しい友達. Section 124. |
| Context · kc2k-0393 止まる, kc2k-0464 泊まる, kc2k-0394 止める, kc2k-1093 泊める | Distinct homophones; intransitive/transitive contrasts. | バスが止まる / 車を止める vs 旅館に泊まる / 客を泊める. Source entry とまる・とめる. |

No deletion of accepted synonyms; these are teaching recommendations, not automatically invalidating existing translations. The above 22 entries are targeted source-backed checks of selected distinctions, not complete dictionary validation of their other senses or all 2,000 items.

## 4. Production prompt clarity — targeted editorial candidates

Examples illustrate what the prompt should communicate; not instructions to change productionCue or grading yet. The analysis is based on actual displayed first cue and existing meaning fields, not observed learner mistakes. Examples use ordinary application-specific German cues with original Japanese collocations.

| Visible cue | IDs / words | Suggested contexts |
|---|---|---|
| lernen | kc2k-1554 習う; kc2k-1556 覚える; kc2k-1553 学ぶ | Unterricht bei jemandem (先生に習う); sich ein Wort merken (単語を覚える); Wissen erwerben (歴史を学ぶ). [Daijisen 習う](https://kotobank.jp/word/習う-589962). |
| ankommen | kc2k-0407 着く; kc2k-1090 到着する; kc2k-1429 届く | Am Bahnhof ankommen (駅に着く); planmäßige Ankunft (予定どおり到着する); Paket wird zugestellt (荷物が届く). [Daijisen 到着](https://kotobank.jp/word/到着-580907), [届く](https://kotobank.jp/word/届く-583640). |
| verlieren | kc2k-0753 無くす; kc2k-1154 負ける | Etwas verlegen (鍵を無くす); ein Spiel verlieren (試合に負ける). |
| suchen | kc2k-0757 探す; kc2k-1302 検索する | Einen Gegenstand suchen (財布を探す); online recherchieren (住所を検索する). |
| ruhig | kc2k-1919 静かに; kc2k-1822 穏やか; kc2k-1799 静か | Leise handeln (静かに話す); besonnener Mensch/mild (穏やかな性格); stiller Ort (静かな部屋). |
| irgendwie | kc2k-1852 どうも; kc2k-1976 何とか; kc2k-1978 なんとなく; kc2k-1977 どうにか | Vager Eindruck (どうも変だ); es irgendwie schaffen (何とか間に合わせる / どうにか), ohne besonderen Grund (なんとなく歩きたい). Legitimate alternatives require self-check or contextual constraints; do not make a synonym the only valid answer. |
| Mittagessen / Abendessen / Frühstück | kc2k-0597 昼食 / kc2k-0594 昼ご飯; kc2k-0596 夕食 / kc2k-0595 晩ご飯; kc2k-0598 朝食 / kc2k-0593 朝ご飯 | Slightly more formal/written nominal labels vs ordinary conversational meal names; editorial register suggestions, not measured usage. |

These 23 entries are editorial screening of sample cue groups, not exhaustive verification of every meaning, collocation or register; the script lists all 175 groups for later systematic batches. The 164 groups with differing readings are the first priority for clarity. Test possible acceptable alternate responses only in isolated fixtures; no production grader or user data changes before K0 clearance.

## 5. Outstanding scope and safe next step

- All 2,000 screened structurally; only selected lexical distinctions and cue groups reviewed linguistically. Unverified readings, meaning senses, context quality, register and actual spoken/written frequency remain open. No official JLPT labels.
- Relevance for intermediate learners: prioritize ambiguous production prompts, then specific original contexts instead of generic templates. BCCWJ1/CEJC source and licensing checks from previous increment remain applicable; no measured corpus values or redistribution asserted. Mining unchanged.
- Create a **non-canonical, versioned candidate overlay** of reviewed examples and cue suggestions keyed by exact packEntryId + word/reading, only for isolated Lab preview if approved; validate identity and never apply to canonical answers or saved items until K0 backup/forensics and regression gates pass.
- KQ-K1-VOC remains PARTIAL. KQ-K1-GATE and KQ-K1-SRS safety blockers unchanged; KQ-K1-PROFILE/CONTROL unchanged. No later phases.

Tests: 4 new static audit tests; 206/206 full suite, Daily original-context validator and streak-isolation audit passed. No user DB access, no UI/runtime or app deployment changes required for this documentation/CLI-only audit. Browser QA of existing Lab still open.
