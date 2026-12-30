# K3 – Combat Prototype · 2026-12-30

Basis: main `dac6f93` (K2). K2-Nutzerreview nicht nachgewiesen; Nutzer hat Fortsetzung angefordert. Keine K4+-Implementierung. K0/P0 (Kanji-Verlust) weiterhin blockiert.

## Architektur und Umfang

- `dungeon-modes.html` bietet drei unabhängige Optionen. Daily-Dungeon-Link führt zur Auswahl; `dungeon.html` bleibt unter dem bisherigen Pfad erreichbar, mit neuem Rücklink zur Auswahl. Classic behält Engine, Quelladapter, Bridge, CSS, JS, Filter, alte IDs, Combo-/Equipment-Mechanik, Tastatur und vorhandene Run-/Camp-State-Flows. Keine Anpassung der Legacy-Persistenz.
- Zweistufiger taktischer Prototyp mit zehn Startkarten, neun konkreten Kartentypen einschließlich vier Draft-Optionen. 3 Energie/Runde, fünf Karten ziehen, echte Nachzieh-/Ablagestapel mit Mischen, HP, temporäre Schilde, angekündigte gegnerische Angriffe/Schilde, Vulnerable (+50 % auf zwei Treffer) und Weak (-4 beim nächsten Angriff). Nach erster Begegnung eine Karte hinzufügen oder überspringen, bis zu 12 HP erholen. Werte sind eigene Designannahmen und müssen spielerisch ausbalanciert werden.
- Tactical ohne Sprachprompt vollständig spielbar. Optionaler einmaliger +6-Schadensboost pro eindeutigem Ziel und höchstens eine Frage pro Runde. Experimentelles Language Combat benutzt dieselbe taktische Engine; separate Wahl, korrekte Zielantwort lädt einen besonderen Angriff, Grundaktionen/End Turn bleiben ohne Aufgaben zugänglich. Kein Quiz je Aktion.
- Lernprinzipien: Abruf vor Modell, JP–DE/DE–JP und Lesung, Kontextfeedback nach Antwort, begrenzte spätere Wiederholung eines verfehlten Ziels nach mindestens zwei anderen Versuchen, freiwilliges Skip; bloßes Aufdecken lädt nicht. Andere passende Antworten können existieren, nur vorgegebene Varianten werden gematcht. Keine automatische Wissensbehauptung aus Kampfsieg, keine SRS-Bewertung. Neun bestehende unabhängige redaktionelle Ausdrücke statt ungeklärter Nutzerdaten. Keine Story-/Character-Änderung; Character Bible respektiert (Fantasy-Dungeon getrennt vom Hero-Kanon).
- Ausschließlich Arbeitsspeicher der Seite. Reload/Abbruch verliert nur den neuen Prototyp-Run; keine neuen Speicherkeys, kein Laden des alten Dungeon/Cloud/SRS, keine Gold-/XP-/Skill-/Loot-/Bridge-Buchung. Originale Progression bleibt unangetastet. Gemeinsame Charakterprogression ist K4 und wegen P0-Schreibsperre nicht angebunden. Keine zusätzliche Migration, Reparatur oder manuelles Deployment.

## Verifikation und Status

| ID | Status | Nachweis / Rest |
|---|---|---|
| KQ-K3-CLASSIC | TEILWEISE | VM-Test der unveränderten echten Engine mit synthetischem Save: beide Richtungen, direkter Treffer, alte Historie/Equipment/Run-ID und Filter; echte Nutzerdaten, mobile/physische Tastaturprüfung und adaptive Verteilung nicht verifiziert. |
| KQ-K3-TACTIC | TEILWEISE | Vollständiger Sieg ohne Sprachfrage, legitime Kartenaktionen, Status, Karteninventar, Draft/Skip und Gegneraktionen getestet. Kein Nachweis realer Geräte oder ausbalancierten Langzeitspiels; keine gemeinsame Progression. |
| KQ-K3-LANG | TEILWEISE | Separater experimenteller Modus inklusive vollständigem Sieg, geladenem Angriff, Modellfeedback, Skip, verzögertem Retry und Einmal-Boost getestet. Persönliche Aufgaben, vollständige Sprach-/Geräte-QA und Wochenkompetenzen nicht nachgewiesen. |
| KQ-K3-FAIR | TEILWEISE | Echte Niederlage/Abbruch, Neustart und isolierte Legacy-Daten geprüft. Kein permanenter Verlust bzw. SRS-/Bridge-Schritt im neuen Code; reale Bestände ungeprüft. |

`node --test tests/*.test.mjs`: 233 Tests einschließlich zehn K3-Tests. Synthetischer DOM-Smoke für neue UI, echte Engine für Kampfabläufe und Legacy. `tests/browser/dungeon-tactical.cjs` ist ein isolierter ausführbarer Playwright-Smoke für 360/1280px, Keyboard, beide neuen Modi und blockierte Storage-/IDB-Zugriffe. Auf dem lokalen Executor **nicht ausführbar**: Chromium-Binary fehlt. Keine reale visuelle QA/Screenshots, keine Live-Session oder Nutzerkontodaten geprüft.

Nächster Schritt: tatsächliches Spielerlebnis der drei Modi (insbesondere Tactical mit und ohne Boost) prüfen, vor gemeinsamen persistenten Rewards/Equipment/Skill-Anbindung K0-Sicherheitsfreigabe einholen. K4 bleibt nicht implementiert.
