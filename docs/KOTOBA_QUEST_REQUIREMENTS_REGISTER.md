# Kotoba Quest Reimagined – Anforderungsregister
Stand 30.12.2026 · K0-Audit (Entwurf PR #45) / unabhängige K1–K7-Vorschau, K7-Basis main eaaa6c6 · P0-Sicherheitsfreigabe ausstehend

Nutzerentscheidungen sind verbindlich. Technische Details sind Entwürfe bis Audit/Tests. Alle IDs bleiben stabil. Status initial OFFEN; nur mit Codepfad, Testnachweis und ggf. visueller QA auf ERFÜLLT setzen. TEILWEISE, BLOCKIERT, UNGEPRÜFT explizit dokumentieren. K0-Gesamtfreigabe BLOCKIERT; Nutzerentscheidung: vollständige Forensik zurückgestellt, ausschließlich unabhängige K1–K7-Arbeiten ohne Speicher-/SRS-Änderung. K0-Belege liegen im Draft-PR #45 (https://github.com/TtRatKb/kotoba-quest/pull/45); K8 unverändert OFFEN. Keine Datenänderung. P0 ist Freigabesperre für betroffene Änderungen, nicht Auftrag zur Live-Reparatur. K3-LANG ist ein Assistentenvorschlag; Classic und Tactical sind verbindlich.

**K1-Abgleich:** [K1-Konsolidierung](KOTOBA_QUEST_K1_CONSOLIDATION.md) dokumentiert Live-Stichprobe, 217/217 Tests, verbleibende Akzeptanzlücken und größere Auslieferungspakete. K1 bleibt teilweise bzw. blockiert; K2 separat: [Daily Experience](KOTOBA_QUEST_K2_DAILY_EXPERIENCE.md); K3 separat: [Combat Prototype](KOTOBA_QUEST_K3_COMBAT_PROTOTYPE.md); K4 separat: [Build Camp](KOTOBA_QUEST_K4_RPG_PROGRESSION.md); K5 separat: [Hero Life](KOTOBA_QUEST_K5_HERO_LIFE.md); K6 separat: [Conversation Studio](KOTOBA_QUEST_K6_CONVERSATION_STUDIO.md); K7 separat: [Japanese Mastery](KOTOBA_QUEST_K7_JAPANESE_MASTERY.md); keine Freigabe für K8.

## KQ-K0-SAFE · P0
**Anforderung:** Vollständige Datensicherung und Kanji-Forensik nach Migration Handoff §§3–8.

**Akzeptanz:** Rohdaten aller Storage-/IndexedDB-/Cloud-/Vault-/Bridge-Bestände mit Hash, IDs, Stages, Due-Times sichern; echte Records je Datenfluss vergleichen; isolierte Testkopie; Freigabe vor Reparatur/Deploy.

**Nicht erfüllt:** Nur UI-Counts, Event-basierte erfundene Kanji, Live-Reset oder ungeprüfter Restore.

**Implementierungsort:** docs/KOTOBA_QUEST_K0_AUDIT.md §§2–5; storage/kotoba-durable-storage.js; cloud.html; kotoba-backup-export.mjs; sync/*; tests/k0-forensics.test.mjs. **Status:** BLOCKIERT (P0). **Nachweis:** 4 synthetische Beobachtungstests; reale Rohdaten, vollständige Hash-/ID-/Stage-/Due-Sicherung, Zweitkopie, Recordvergleich und isolierter Restore fehlen. Bestands-Recovery synthetisiert teilweise Kanji-Records aus Events (Nicht-Erfüllung B4); nicht ausgelöst oder repariert. Keine Live-Resets, Restore, Deploy; aggregierte Counts nicht als wiederhergestellte Records gewertet.

## KQ-K0-AUDIT · P0
**Anforderung:** Aktuellen Commit und tatsächlichen Build prüfen; historische Bugs einzeln reproduzieren.

**Akzeptanz:** Commit, Datenfluss, Feature-Inventar, Regressionstestmatrix und offene Blocker dokumentiert; Safari/Cloud/Performance/Cache geprüft soweit Zugriff.

**Nicht erfüllt:** Oktober-Stand als aktuell ausgeben; große Rewrite ohne Audit.

**Implementierungsort:** docs/KOTOBA_QUEST_K0_AUDIT.md §§1–5; tests/k0-forensics.test.mjs; tests/browser/k0-storage-audit.cjs. **Status:** TEILWEISE. **Nachweis:** main 322ae9f, fünf öffentliche Dateien bytegleich; Datenfluss/Feature-Inventar, B1–B6, Matrix, 168 Node-Tests (164 Bestand + 4 Beobachtungen). Nicht alle historischen Bugs reproduziert; echte Browser-/Safari-/Cloud-/Cache-/Performance- und visuelle QA UNGEPRÜFT (Chromium-Binary fehlt; Produktivboot gesperrt). Oktober-Stand nicht als aktuell dargestellt, kein Rewrite.

## KQ-K0-ARCH · P0
**Anforderung:** Architekturentscheidung inkrementell vs parallele Oberfläche.

**Akzeptanz:** Begründete Entscheidung nach Audit; bestehende Origin, UID, Datenhoheit und Legacy-Zugriff bleiben; neue Oberfläche nur kompatibel.

**Nicht erfüllt:** Neue Datenbank als Ersatz oder ungefragter Domainwechsel.

**Implementierungsort:** docs/KOTOBA_QUEST_K0_AUDIT.md §6. **Status:** ERFÜLLT (Entscheidungsartefakt, keine neue UI). **Nachweis:** inkrementelle Module + additive parallele Oberfläche auf gleicher Origin, ein kanonischer bestehender Host, Firebase/UID/Legacy/SRS-Hoheit unverändert; keine neue Datenbank als Ersatz, kein Domainwechsel. Kompatibilitäts- und Rollbacktests für spätere Umsetzung explizit offen; Aktivierung erst nach K0-Sicherheitsfreigabe.

## KQ-K1-VOC · P0
**Anforderung:** Core-Katalog auf Relevanz, Dubletten, Lesung, Bedeutung, Frequenz und Register prüfen; N3/N2 priorisieren.

**Akzeptanz:** Audit mit Quellen und Beispielen; Foundation-Lücken, Intermediate, Natural Japanese, Expressions, Mining, Themen; stabile lexikalische IDs.

**Nicht erfüllt:** Core löschen, bloß umsortieren nach Index, 私 als Pflichtneuwort für bekannte Grundlagen.

**Implementierungsort:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md; language-lab.*; language-lab-ui.mjs; content/language/expressions-v1.mjs; tests/language-lab.test.mjs. **Status:** TEILWEISE. **Nachweis:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md, content/language/expressions-v1.mjs, language-lab.mjs, language-lab.html; 30 Originalausdrücke, 2.000 Core-Einträge strukturell auditiert, exakter lexikalischer Match, optionale Foundation, Intermediate/Natural/Expressions/Themen. 12 zusätzliche Originaldialoge mit Grammatikhinweisen und kontextuellen Modellantworten (content/language/situations-v1.mjs); keine weiteren kanonischen Vokabeln. Weitere 6 Original-Mini-Gespräche (18 produktive Gesprächsschritte; content/language/conversations-v1.mjs); keine neuen kanonischen IDs. 36 ergänzende kontextuelle Transferaufgaben zu 18 bestehenden Gesprächsschritten (content/language/conversation-transfer-v1.mjs), lokale IDs, kein Import kanonischer Vokabeln. 32 weitere Originalausdrücke (62 Lab-Einträge gesamt, 58 empfohlen), 21 Gebrauchshinweise, 5 exakte Core-Matches und 27 ohne exakten Treffer; Core-Mehrdeutigkeiten wie 進める/勧める nur dokumentiert, nicht repariert. BCCWJ1/CEJC Quellenprüfung dokumentiert (expressions-v2.mjs; tests/language-vocab-expansion.test.mjs, 202/202 Tests); keine gemessenen Frequenzen, keine JLPT-Klassifizierung. Read-only Core-Qualitätsaudit (docs/KOTOBA_QUEST_K1_CORE_LEXICAL_AUDIT.md; scripts/audit-core-lexical-quality.mjs): alle 2.000 strukturell gescreent, 9 kana-äquivalente Gruppen (18 Einträge), 175 identische angezeigte deutsche Abruffragen (372 Einträge; 164 Gruppen mit verschiedenen gefalteten Lesungen), 1.968 generische Beispiele, fehlende Register/Frequenz/Kollokationsfelder. 22 Einträge in gezielten quellenbasierten Unterscheidungen, 23 in redaktionellen Cue-Stichproben; 206/206 Tests. Isolierter Core-Kontext-Pilot (language-lab-core-context.*, content/language/core-context-v1.mjs): 16 Original-Modellbeispiele in 7 Kontrastgruppen, statisches Matching von Pack-ID/Version/packEntryId/Wort/Lesung mit Fail-closed, Abruf vor Lösung, neutraler Selbstvergleich, keine kanonischen Änderungen; 211/211 Tests inkl. simulierter UI. Weitere 16 Original-Kontexte für dieselben 16 IDs als optionale Varianten (content/language/core-context-retry-v1.mjs), 215/215 Tests; keine neuen kanonischen Einträge. Native Prüfung und echter Browser-Smoke offen. Keine automatische Dublettenbereinigung oder Änderung der akzeptierten Bedeutungen. Mining unverändert; vollständige Bedeutungs-, Lesungs-, Register-/Frequenzprüfung, Corpus-Nachweise und native QA offen. Kein Core-Löschen/Umordnen.

## KQ-K1-GATE · P0
**Anforderung:** Guru-Levelbarriere entfernen; adaptiver Intermediate-Einstieg.

**Akzeptanz:** Zwei offene Wörter blockieren keine neuen Inhalte; alte Stage/Guru/Placement-Daten unverändert; kein kompletter Pflicht-Einstufungstest.

**Nicht erfüllt:** Guru künstlich setzen oder Level durch Reset freischalten.

**Implementierungsort:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md; language-lab.*; language-lab-ui.mjs; content/language/expressions-v1.mjs; tests/language-lab.test.mjs. **Status:** TEILWEISE (nur unabhängiges Language Lab). **Nachweis:** selectExpressions, keine Guru-Barriere im Pilot, Foundation nicht standardmäßig ausgewählt. Core-Level-Barriere bewusst unverändert; tatsächliche Entfernung und SRS-Regressionsnachweis BLOCKIERT.

## KQ-K1-SRS · P0
**Anforderung:** Bestehendes SRS schützen; beide Richtungen und gelockte erste Richtung erhalten.

**Akzeptanz:** Erste Richtung pro Item persistiert; beide Richtungen korrekt vor autorisiertem Commit; Fehler/Varianten/Due-Times nach bestehender Logik; idempotent; freie Übung standardmäßig ohne Writeback.

**Nicht erfüllt:** Ein Treffer im Dungeon erhöht Stage; doppelte Commits; stiller Algorithmuswechsel.

**Implementierungsort:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md; language-lab.*; language-lab-ui.mjs; content/language/expressions-v1.mjs; tests/language-lab.test.mjs. **Status:** BLOCKIERT für produktive Änderungen. **Nachweis:** tests/language-lab.test.mjs prüft isolierten Non-write-Pilot; kein Review-Commit, keine Änderung der bisherigen Richtung/Stage/Due, keine neue Formel. Kanonischer Vertrag und volle Sicherheitsabnahme offen.

## KQ-K1-PROFILE · P1
**Anforderung:** Erkennen, Hören, aktiver Abruf und Kontextgebrauch als getrennte Evidenz erfassen.

**Akzeptanz:** Unbekannt bleibt unbekannt; adaptive Auswahl nach belegten Schwächen, Relevanz, Zeit und Fälligkeit; keine vier Pflichtreviews pro Wort.

**Nicht erfüllt:** XP als Sprachkompetenz oder erfundene Prozentwerte.

**Implementierungsort:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md; language-lab.*; language-lab-ui.mjs; content/language/expressions-v1.mjs; tests/language-lab.test.mjs. **Status:** TEILWEISE. **Nachweis:** Guided Practice: language-practice.mjs / language-practice-ui.mjs; 4 getrennte selbstberichtete Stränge (Bedeutung, aktiver Abruf, Kontext-Cloze mit optionalem Transfer, lokale synthetische Hörbeispiele bei Verfügbarkeit); unbekannt bleibt unbekannt. 4/8/12 Ausdrücke, adaptive Wahl nach Schwächen/Priorität und verzögerte begrenzte Retry-Aufgaben. Keine XP/Kompetenzwerte. Situationsdialoge ergänzen Verständnis und freie Produktion mit Modellvergleich; Mixed/Expressions/Situations, 184/184 Tests (tests/language-situations.test.mjs). Mini-Gespräche ergänzen mehrschrittige freie Kontextproduktion, Modellvergleich und freiwillige Selbsteinschätzung (tests/language-conversation.test.mjs, 189/189 Gesamt). Skript folgt Modellantwort, keine automatische Gesprächsinterpretation; kein Scheduling oder Kompetenznachweis. Mini-Gespräche zusätzlich opt-in Listening first: lokale synthetische Stimme, Text/Antwortintention erst nach Selbstcheck oder Hilfe, Wiederholen, getrennte freiwillige Hör-Selbsteinschätzung (tests/language-conversation-listening.test.mjs, 193/193 Tests). Keine Einschätzung durch TTS allein. Optionaler Gesprächstransfer: explizite Hörschwierigkeit → schriftliches Verständnis im neuen Kontext, Produktionsschwierigkeit → freie Produktion, keine Diagnose einzelner Wörter; getrennte flüchtige Selbsteinschätzung und begrenzte Retry-Logik (tests/language-conversation-transfer.test.mjs, 198/198 Tests). Konsolidierungs-QA: Live-Quick-Runde inkl. verzögertem Retry, Modellvergleich und nicht verfügbarer lokaler Stimme geprüft; 217/217 Tests inkl. Modulintegration. Core-Kontext-Pilot: explizite Markierung nach Modellabruf, bis zu vier alternative Kontexte nach zwei weiteren unterschiedlichen aufgedeckten Modellantworten, keine automatische Schwächendiagnose oder Kompetenzmessung (215/215 Tests). Reale Geräte-Hörtests, evidenzbasierte Langzeitmessung, persistente Evidenz, tatsächliche Fälligkeit, verlässlicher Transfer offen.

## KQ-K1-CONTROL · P1
**Anforderung:** Automatische Vorschläge mit Skip, Priorisieren und Ausschluss bekannter Wörter.

**Akzeptanz:** Skip/Ausschluss reversibel, keine Löschung; Mining und alte IDs bleiben; bekannte Wörter nur gezielt prüfen.

**Nicht erfüllt:** Skip als Burned markieren oder Karte löschen.

**Implementierungsort:** docs/KOTOBA_QUEST_K1_LANGUAGE_LAB.md; language-lab.*; language-lab-ui.mjs; content/language/expressions-v1.mjs; tests/language-lab.test.mjs. **Status:** TEILWEISE. **Nachweis:** selectExpressions/setChoice, UI und 6 Tests; reversible Priorität/Skip/Known nur innerhalb geöffneter Session, keine Löschung/Stage-Änderung. Guided Practice übernimmt Filter/Skip/Priorität, wählt schwächere oder noch nicht geprüfte Stränge und lässt frühes Beenden zu. Freie Fokuswahl und Themenfilter für Situationen; situationsspezifische Priorisierung/Ausschlüsse noch nicht angeboten. Mini-Gespräche frei wählbar, überspringbar, wiederholbar, vorzeitig beendbar; keine Evidenz für übersprungene/unvollendete Schritte. Hörmodus optional, unbegrenztes erneutes Abspielen, Text-/Übersetzungshilfe ohne falsche Hörevidenz, und unbewertetes Fortsetzen möglich. Vorgeschlagene Transferaufgaben oder alle tatsächlich aufgedeckten Gesprächsschritte freiwillig übbar; bloße Hilfe/Skip/unbekannt erzeugt keine automatische Schwierigkeitsevidenz. Neuer Lernpfad für das zweite Vokabelset mit Themenfilter, Priorität und reversiblem Ausschluss. Geführter Einstieg priorisiert, aktuelle Filtermenge/Leerzustand sichtbar, andere Modi während Übungen ausgeblendet und danach wieder erreichbar. Core-Kontext: reversible Markierung nach Lösung, freiwillige begrenzte Wiederholungsrunde in neuem Kontext, Überspringen/Beenden ohne Folgepflicht; nicht angebotene Markierungen transparent, keine Speicherung. Alle Entscheidungen bleiben reversibel bzw. flüchtig, persistente Vorschläge/Ausschlüsse und tatsächliche Fortschrittsanbindung offen.

## KQ-K2-DAILY · P1
**Anforderung:** Englische UI, mobile Daily Experience mit Quick/Daily/Deep Dive.

**Akzeptanz:** Richtwerte 5/15/30+ min, frei beenden/fortsetzen; Training, Chats, Dungeon, Challenges direkt erreichbar; keine Countdown-Anzeige.

**Nicht erfüllt:** Pflichtsession, versteckte Navigation, rote Review-Schuld als Hauptansicht.

**Implementierungsort:** daily.html; daily.css; daily.js; daily-experience-view.mjs; tests/daily-experience.test.mjs. **Status:** TEILWEISE. **Nachweis:** drei wählbare Zeitrichtwerte (keine Timer), Pause/Fortsetzen inkl. Entwurf innerhalb der Seite, Skip/End, direkte Links zu Training, Gesprächschallenge, Dungeon, Lab und Voice Cards; keine Pflichtsession oder rote Schuldansicht. Ältere Übungstexte teilweise Deutsch, eigenständige Chat-/Social-Funktionen nicht angebunden; mobile echte Browser-QA und Zeiten ungeprüft.

## KQ-K2-COME · P1
**Anforderung:** Comeback Mode und begrenzte Wiederholungslast.

**Akzeptanz:** Nach Pause fällige Items priorisieren und verteilen; neue Inhalte reduzieren; vollständige Queue bleibt einsehbar; kein Reset.

**Nicht erfüllt:** Backlog löschen oder alles auf einmal erzwingen.

**Implementierungsort:** daily-experience.mjs; daily-experience-view.mjs; tests/daily-experience.test.mjs. **Status:** TEILWEISE. **Nachweis:** freiwilliger Comeback-Schalter, exakt zuordenbare fällige Wörter zuerst, höchstens sechs persönliche Wörter plus bereits abgeschlossener Lernpfad (maximal zehn Aufgaben); bei fehlenden vertrauten Daten ausdrücklich unabhängige Kurzprobe. Alle identifizierbaren lokalen fälligen Wörter einsehbar, Link zur bestehenden Queue. Kein Löschen/Reset/Zwang. Vollständigkeit des produktiven Backlogs, automatische Pausenerkennung, kalenderübergreifende Verteilung und echte Fälligkeiten ungeprüft bzw. nicht implementiert.

## KQ-K2-TASK · P1
**Anforderung:** Abwechslungsreiche Übungen für Vokabeln, Grammatik, Partikel, Kanji, Listening, Produktion.

**Akzeptanz:** Aktiver Abruf, Kontextwechsel, natürliche Ausdrücke, Feedback, Hilfen optional; vier Lernstränge über Woche berücksichtigen; bestehende Modi erhalten.

**Nicht erfüllt:** Nur Multiple Choice oder identische Übersetzungsfragen mit neuer Optik.

**Implementierungsort:** daily-experience.mjs; daily.js; content/language/daily-revisions-v1.mjs; tests/daily-experience.test.mjs. **Status:** TEILWEISE. **Nachweis:** aktiver Abruf in beiden Richtungen, Kontextlücke, Kanji-Lesung bei geeigneten Wörtern, vorhandene geführte Grammatik-/Partikelfolgen, visuelle Aufgaben, Situationsproduktion, Modellvergleich und optionales lokales TTS; Hilfen, Skip und alte Modi erhalten. Keine reine Multiple-Choice-Oberfläche. Keine nachgewiesene Wochenabdeckung, muttersprachliche Inhalts-QA oder reale Hör-/Geräte-QA; keine neue Kompetenz- oder Kanji-Evidenz.

## KQ-K2-REWARD · P1
**Anforderung:** Streaks, Daily Quests und Life-RPG-Rewards ohne Zwang.

**Akzeptanz:** Kurze sinnvolle Lernaktivität zählt; Pause ohne permanenten Verlust; bestehende Rewards/IDs bleiben; Bridge dedupliziert.

**Nicht erfüllt:** Spielzeit als Sprachleistung oder doppelte XP.

**Implementierungsort:** daily.js; daily-completion.mjs (unverändert); tests/daily-experience.test.mjs. **Status:** BLOCKIERT (P0 für persistente Änderungen). **Nachweis:** neuer Trainingsmodus ausdrücklich uncredited, keine Persistenz, keine XP/Bridge-/SRS-Events; simulierte UI und Regressionstests bestätigen keine Seiten-Quest-Gutschrift. Bestehende flüchtige Classic-Quest bleibt; dauerhafte kurze Aktivität, Streak-Pause, Reward-ID-Erhalt im echten Datenbestand und produktive Bridge-Deduplikation ungeprüft/nicht implementiert. Keine Spielzeit als Kompetenznachweis.

## KQ-K3-CLASSIC · P0
**Anforderung:** Bestehenden direkten Vokabelkampf als eigenständige Wahl erhalten.

**Akzeptanz:** Richtige Antwort = direkter Hit; adaptive Auswahl, beide Richtungen, Combo optional; Tastatur und mobile Bedienung; alter Dungeon-Fortschritt bleibt.

**Nicht erfüllt:** Classic nur als Tutorial oder durch Kartenkampf ersetzt.

**Implementierungsort:** dungeon-modes.html; dungeon.html; bestehende dungeon-engine.js, dungeon.js, dungeon-source.js (unverändert); tests/dungeon-tactical.test.mjs. **Status:** TEILWEISE. **Nachweis:** Classic eigenständiger direkter Einstieg, nicht Tutorial; echte Engine im isolierten Fixture geprüft: richtiger direkter Hit, JP→DE und DE→JP einschließlich Lesung, beibehaltene Run-ID, Equipment, Historie, Core-Filter. Vorhandenes Schwächen-/Stage-Gewicht, Combo-Equipment, weitere Filter, Tastatur-/Mobile-Code unverändert. Reale mobile Bedienung, adaptives Verhalten im echten Datenbestand und produktiver Fortschritt ungeprüft.

## KQ-K3-TACTIC · P1
**Anforderung:** Eigenständiger taktischer Deckbuilding-Kampf.

**Akzeptanz:** Kartenhand, Nachzieh-/Ablagestapel, Energie, HP, Schild, Gegnerabsicht, Runden, Status, Entscheidungen; optionale Language Boosts; ohne Sprachfrage spielbar.

**Nicht erfüllt:** Jede Aktion erzwingt Vokabelabfrage; statische Karten ohne Taktik.

**Implementierungsort:** dungeon-tactical.html; dungeon-tactical-engine.mjs; dungeon-tactical-view.mjs; dungeon-tactical.js; dungeon-tactical.css; tests/dungeon-tactical.test.mjs. **Status:** TEILWEISE. **Nachweis:** tatsächliche Hand, Energie, Nachziehen/Ablage/Mischen, HP/Schild, Angriff, gegnerische Absicht, Vulnerable/Weak, End Turn, zwei Begegnungen, Deck-Draft oder Skip, Sieg/Niederlage; deterministische vollständige Expedition ohne Sprachaufgaben bestanden. Optionaler einmaliger +6-Boost je Ziel; keine Pflichtfrage pro Aktion. Spielbalance, reale Geräte-/Browser-QA und gemeinsame persistente Progression aus K4 ungeprüft/nicht implementiert.

## KQ-K3-LANG · P1
**Anforderung:** Dritter Modus Language Combat als vorgeschlagene Erweiterung.

**Akzeptanz:** Taktische Fähigkeiten über Sprachaufgaben aktivieren; Fehlerfeedback und faire Wiederholung; separat wählbar.

**Nicht erfüllt:** Classic durch diesen Modus ersetzen.

**Implementierungsort:** dungeon-modes.html; dungeon-tactical-language.mjs; dungeon-tactical-engine.mjs; dungeon-tactical-view.mjs; tests/dungeon-tactical.test.mjs. **Status:** TEILWEISE (optionaler Vorschlag). **Nachweis:** separater experimenteller Modus, Spezialangriffe benötigen eine einmalige Ladung durch aktiven Abruf; Basisaktionen jederzeit spielbar. Getesteter vollständiger Sieg, Fehlerfeedback inkl. Modell/Beispiel, spätere begrenzte Wiederholung, keine Energie-/HP-Strafe für Sprachfehler und kein wiederholter Boost für dasselbe Ziel. Kuratierte unabhängige Zielausdrücke, keine persönliche adaptive SRS-Anbindung, keine muttersprachliche/neue Browser-QA. Classic bleibt eigenständig.

## KQ-K3-FAIR · P1
**Anforderung:** Taktisch anspruchsvoll ohne permanente Verluste.

**Akzeptanz:** Niederlage verliert keine permanenten Items, XP, Skills, Lernstände; kein Sprachfehler als unverhältnismäßige Strafe.

**Nicht erfüllt:** Inventarverlust oder SRS-Strafe bei Niederlage.

**Implementierungsort:** dungeon-tactical-engine.mjs; dungeon-tactical-language.mjs; tests/dungeon-tactical.test.mjs; bestehende Classic-Engine unverändert. **Status:** TEILWEISE. **Nachweis:** tatsächliche Niederlage, Abbruch, Neustart, unveränderte synthetische Classic-Save-Daten und keine Speicher-/Bridge-Aufrufe der neuen Modi. Keine permanenten Verluste, keine XP/Items/Skills/SRS-Mutation, keine HP-/Energiestrafe bei Sprachfehler. Reale vorhandene Nutzerbestände und Balance der neuen Kämpfe nicht verifiziert; keine gemeinsamen persistenten Rewards bis K0-Freigabe bzw. K4.

## KQ-K4-BUILD · P1
**Anforderung:** Gemeinsame Charakterentwicklung, Deckbuilding, Equipment, Skill Trees.

**Akzeptanz:** Mehrere viable Builds, sammelbare Karten, sinnvolle Synergien; Equipment wirkt auch in Classic; gemeinsames Inventar und Level.

**Nicht erfüllt:** Drei getrennte Progressionssysteme oder kosmetische Skills ohne Effekt.

**Implementierungsort:** dungeon-camp.html; dungeon-rpg-profile.mjs; dungeon-rpg-effects.mjs; dungeon-rpg-classic.mjs; dungeon-rpg-view.mjs; dungeon-rpg.js; dungeon-rpg.css; dungeon-tactical-engine.mjs; tests/dungeon-rpg.test.mjs. **Status:** TEILWEISE / produktive Anbindung BLOCKIERT (P0). **Nachweis:** ein gemeinsames flüchtiges Camp-Profil für drei Trials, sechs tatsächlich unterschiedliche Builds (deterministische Siege aller sechs), Skill-Tree mit Voraussetzungen und Rückerstattung, Level/XP, zwei Equipment-Slots, sammelbare Karten und Deckbearbeitung mit Limits. Momentum-Gauntlets und weitere Effekte in realen Engineaktionen getestet, auch im ausdrücklich unabhängigen Classic-Direkttreffer-Trial. Originaler Classic-Engine-/Save-/Bridge-Code unverändert; echte Ausrüstungseffekte im produktiven Classic, persistentes gemeinsames Inventar/Level, Übernahme alter IDs, echte Geräte-QA und Spielspaß-/Balancebewertung nicht erfüllt bzw. ungeprüft. Kein separates persistentes Progressionssystem und keine rein kosmetischen Skills.

## KQ-K4-LOOT · P1
**Anforderung:** Seltene Drops und Sammlungen.

**Akzeptanz:** Echte spielmechanische Effekte, transparente Belohnung; kein Modus von seltenem Loot ausgeschlossen; Balancing nach Zeit/Aufwand.

**Nicht erfüllt:** Rare Loot nur im Tactical-Modus oder Doppelbuchung.

**Implementierungsort:** dungeon-rpg-profile.mjs; dungeon-rpg-effects.mjs; dungeon-rpg-view.mjs; tests/dungeon-rpg.test.mjs. **Status:** TEILWEISE / persistente Belohnungsbuchung BLOCKIERT (P0). **Nachweis:** identische XP-/Karten-Drops je besiegtem Gegner in allen drei Trials; 25% ungesammelte Rare-Chance nach Finalgegner und garantierter Drop spätestens nach vier Finalsiegen ohne Rare, solange Items fehlen. Vier seltene Items mit nachgewiesenen Effekten; keine Duplikat-Rares, idempotente Claim-ID je Trial/Encounter im flüchtigen Profil. Tests spielen echte Siege in allen drei Modi durch, prüfen Dropchance mittels injizierter Zufallswerte, Pity, Dedupe, keine Buchung vor Sieg, keine Verluste bei Niederlage. Kein Modus von Rare ausgeschlossen innerhalb der Vorschau; Zeit-/Aufwandsvergleich, fein austariertes Loot-Balancing, dauerhafte Deduplikation, echte Legacy-Classic-Drops, reale Bestände ungeprüft/nicht implementiert.

## KQ-K5-WORLD · P1
**Anforderung:** Hero-Welt und Fantasy-Dungeons getrennt, aber verbunden.

**Akzeptanz:** Gemeinsames Lernprofil und Progression; Fantasy muss nicht Hero-Kanon werden; vorhandene Story bleibt.

**Nicht erfüllt:** Quirk oder etablierte Ereignisse ungefragt ändern.

**Implementierungsort:** hero-life.html; hero-life-core.mjs; hero-life-view.mjs; daily-experience-view.mjs; content/hero/side-stories-v1.mjs; tests/hero-life.test.mjs. **Status:** TEILWEISE / echte gemeinsame Progression BLOCKIERT (P0). **Nachweis:** vorhandene zehn Kapitel und Social Memories aus cloud.html selektiv geprüft; eigenständige DynaRiot-Side-Story-Vorschau, getrennte Links zu Training/Fantasy-Dungeon und bisheriger Anwendung. Keine Quirk-Änderung, keine Umschreibung der bestehenden Kapitel oder freigeschalteter Beziehungen, keine Speicher-/Bridge-Änderung. Gemeinsames kanonisches Lernprofil, persistente Story-Verbindung und reale Bestandsprüfung nicht erfüllt/ungeprüft; neue Szenen nicht als kanonisch eingefügt.

## KQ-K5-SOCIAL · P1
**Anforderung:** Private Chats, Gruppenchats, spontane Nachrichten, Dates, Unternehmungen, Freundschaften und Slow-Burn-Romance.

**Akzeptanz:** Kurze interaktive Szenen mit japanischen Dialogen, optional Furigana/Übersetzung/Audio; Entscheidungen ändern Verlauf; Character Bible und Kontinuität eingehalten.

**Nicht erfüllt:** Lange Pflichtlesetexte, Love Meter, beliebige Charakterstimmen.

**Implementierungsort:** content/hero/side-stories-v1.mjs; hero-life-core.mjs; hero-life-view.mjs; hero-life.js; hero-life.css; tests/hero-life.test.mjs. **Status:** TEILWEISE. **Nachweis:** 12 kurze interaktive Szenen (3 Agency, 4 private, 1 Gruppe, 4 Unternehmungen inkl. optionaler Zeit zu zweit); alle Antwortzweige getestet, beobachtbare Memories, spätere Dialogvarianten auf Basis abgeschlossener Entscheidungen, Freundschaft mit Mina eigenständig, Absage/Gruppe/Solo ohne Beziehungspunkte oder erzwungene Romance. Character Bible vollständig gelesen, redaktionell beachtet; keine Love Meter, keine Pflichtlektüre. Japanisch, optionale Furigana/deutsche Übersetzung, getrennte freiwillige Modellvergleich-Übung ohne Story-Wertung, lokale japanische Geräte-TTS nur falls verfügbar (Mock getestet). Realer Browser-/Geräte-/Audio-Nachweis, muttersprachliche QA, weitere langfristige Beziehungsentwicklung und tatsächliche kanonische Einbindung/Bestand nicht verifiziert.

## KQ-K5-TIME · P1
**Anforderung:** Tägliche Nachrichten, Story im eigenen Tempo.

**Akzeptanz:** Optionale Events rotieren; wichtige Events bleiben verfügbar; Story durch Mischung von Aktivitäten ohne starre Lernbarrieren.

**Nicht erfüllt:** Verpasste Hauptstory oder 200 Reviews als Pflicht für Chat.

**Implementierungsort:** hero-life-core.mjs; hero-life-view.mjs; hero-life.js; tests/hero-life.test.mjs. **Status:** TEILWEISE / persistente Anbindung BLOCKIERT (P0). **Nachweis:** drei rotierende Nachrichten und eine rotierende optionale Unternehmung pro lokalem Kalendertag; alle 12 Szenen ohne Verfall im Archiv/Plans verfügbar, Agency-Szenen jederzeit sichtbar, keine SRS-/Reviewzahl-/Energiebarriere. Pause/Fortsetzen und Entscheidungen innerhalb geöffneter Seite; erneutes Öffnen verändert getroffene Wahl nicht. Keine echte Hintergrundzustellung, keine dauerhafte Inbox/Story, keine kanonische Freischaltung durch gemischte Aktivitäten (nur Navigation); reale Zeitzonen-/Geräte-QA und Bestandsprüfung offen. Keine verpasste Hauptstory, keine Reviewpflicht.

## KQ-K6-AUDIO · P1
**Anforderung:** Natürliche Stimmen, Listening, Shadowing, eigene Aufnahmen.

**Akzeptanz:** Mehrere Stimmen soweit lizenzierbar; TTS als Fallback gekennzeichnet; Aufnahme abspielen; Mikro bleibt bei Richtungswechsel aktiv soweit Plattform erlaubt; kein sichtbarer Timer; manuelle Alternative.

**Nicht erfüllt:** Mic ständig an/aus; falsche Erkennung als Wissensfehler; synthetische Stimme als authentisch ausgeben.

**Implementierungsort:** conversation-studio.html; conversation-studio.js; conversation-studio-core.mjs; conversation-studio-view.mjs; conversation-recorder.mjs; tests/conversation-studio.test.mjs. **Status:** TEILWEISE. **Nachweis:** sechs bestehende Dialoge/18 Turns, Listening/Shadowing mit optionalem Text/Übersetzung/Modell; Auswahl lokaler japanischer synthetischer Geräte-Stimmen und Tempo, keine authentischen Stimmen behauptet; explizite Mikrofonfreigabe, mehrere Takes auf demselben Stream, Aufnahmestopp beim Prompt-/Moduswechsel ohne Track-Neustart, Audio-Playback und optionaler lokaler Download/Löschung, kein sichtbarer Timer, manuelle Alternative. Controller-Tests für Berechtigungsverweigerung, ausstehende Berechtigung, Freigabe, Dispose und Speicherlimit. Keine ASR-Treffer-/Wissens-/Aussprachewertung; vorhandene Voice-Cards- und deutsche Erkennungs-Regressionsprüfungen unverändert grün, echte DE/JP-ASR, Sprachewechsel- und Geräteprüfung, authentische/lizenzierte Medien, reale Stimme/Aufnahme-Kompatibilität ausstehend. Kein automatischer Upload, keine persistente Audioablage.

## KQ-K6-CONV · P1
**Anforderung:** Gesprochene Gespräche, Alltagssimulationen, Schreiben und Korrektur.

**Akzeptanz:** Vorgefertigte Dialoge lokal; freie Gespräche via ChatGPT Text/Voice Export; Import mit Vorschau, Schema, Validierung, Dedupe und Zustimmung; keine Pflicht-API.

**Nicht erfüllt:** Freie lokale KI behaupten; importierte KI-Bewertung setzt SRS automatisch.

**Implementierungsort:** conversation-studio.html; conversation-studio.js; conversation-quest.mjs; conversation-studio-core.mjs; conversation-studio-view.mjs; tests/conversation-studio.test.mjs. **Status:** TEILWEISE. **Nachweis:** lokale vorgefertigte Alltagssituationen und getrennte freie ChatGPT-Text/Voice/Writing-Aufgaben; editierbare versionierte Quest mit ID, Situation, Charakter/Rolle, Zielniveau, Lernzielen, Ausdrücken/Feedback-Anweisung; Copy/JSON-Download nur nach expliziter Aktion, keine Draft-/Audioübertragung. JSON-Feedback mit Schema, exakter Quest-ID, qualitativen Beobachtungen inkl. Unsicherheit, Korrekturen/Vorschlägen; strikte Feld-/Größenprüfung, Originalquest registrierbar nach Reload, Vorschau, Zustimmung, Dedupe je Quest/Feedback-ID innerhalb Seite. Keine behauptete lokale freie KI oder automatische SRS-Stufen. Dauerhafte Dedupe/Importhistorie und echte externe ChatGPT-Roundtrip-/Geräte-/Inhalts-QA ungeprüft/nicht implementiert; persistente Lern-/Reward-Anbindung bleibt P0-blockiert.

## KQ-K7-MASTERY · P1
**Anforderung:** Tatsächliche Sprachkompetenz und praktische Challenges sichtbar machen.

**Akzeptanz:** Vergleichbare Standorttests, neue Transferaufgaben, getrennte Kompetenzbereiche, Evidenz/Unsicherheit; keine offizielle JLPT-Zertifizierung behaupten.

**Nicht erfüllt:** Review-Anzahl als Kompetenzscore oder frei erfundene Werte.

**Implementierungsort:** `japanese-mastery.html`, `japanese-mastery{.js,-core.mjs,-view.mjs,.css}`, `content/mastery/forms-v1.mjs`; Daily/Language Lab Navigation. **Status:** TEILWEISE. **Nachweis:** [K7](KOTOBA_QUEST_K7_JAPANESE_MASTERY.md), `tests/japanese-mastery.test.mjs`. Zwei originäre editorial parallele Transferformen; sechs getrennte Evidenzbereiche, Datum, Bedingungen, Unsicherheit, keine erfundenen Werte oder Review-/XP-Kompetenzscores und keine JLPT-Zertifizierung. Sprechen/Schreiben Selbstbericht, Hörverstehen nur lokale TTS bei unabhängiger Aufgabe. Vergleich begrenzter Aufgabenbeobachtungen, keine validierte Kompetenzmessung. Fünf Challenges separat. Report-Export/Import explizit, rein seitenlokal. Nicht erfüllt/ungeprüft: validierter langfristiger Kompetenzgewinn, externe Bewertung offener Aufgaben, reale Audio-/Browser-/Geräte-QA und persistente Integration (P0 gesperrt).

## KQ-K8-QA · P0
**Anforderung:** Mobile/Desktop QA, Life-RPG-Integration und Regression.

**Akzeptanz:** Tatsächliche visuelle QA und Interaktion, Screenshots, Save/Reload/Offline/Reconnect, Bridge-Idempotenz, alle Altfeatures und drei Kampfmodi; offene Tests markieren.

**Nicht erfüllt:** Nur Build grün oder Screenshot ohne Interaktion als vollständig erfüllt.

**Implementierungsort:** K8 gemäß Spec; konkreten Dateipfad nach K0 eintragen. **Status:** OFFEN. **Nachweis:** —.
