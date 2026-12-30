# K2 — Daily Experience (2026-12-30)

Basis: main `65d199e`, K1-Konsolidierung. Nutzerfreigabe für ein zusammenhängendes K2-Paket; K0/P0 (Kanji-Verlust) bleibt offen. Keine Freigabe für produktive Datenänderungen oder K3.

## Architektur und Lernprinzipien

- Bestehendes `daily.html` erweitern, nicht eine zweite Lernengine entwickeln. `daily-experience.mjs` plant reine, begrenzte Sessions; `daily-experience-view.mjs` zeigt den Einstieg; etablierter Daily-Renderer führt Aufgaben aus. Classic-, Short-, Refresh-, Guided-, Play-, Lab- und Voice-Wege bleiben erreichbar.
- Quick/Daily/Deep Dive: Richtwerte 5/15/30+ Minuten, bis 6/16/28 Prompts; keine gemessenen Zeiten, keine Countdown-Pflicht. Aktiver Abruf, Kontextvariationen, kurze Produktion und Modellvergleiche statt bloßem Wiedererkennen. Freiwillige Hilfen und Abbruch ermöglichen Autonomie; Comeback begrenzt Belastung. Keine Kompetenzbehauptung aus Modellansicht, Skip oder Spielzeit.
- Comeback: freiwilliger Modus; schon vertraute Wörter und abgeschlossene Guided-Ziele bevorzugen. Nur bereits gelesene lokale Momentaufnahme wird ausgewertet. Aktive Stages 1–8 mit endlicher numerischer Fälligkeit, eindeutige Quell-ID und genaue Wort-/Lesungs-/Stage-Übereinstimmung für Trainingsmatch. Älteste identifizierbare fällige Wörter zuerst, max. sechs persönliche Wörter, max. zehn Aufgaben insgesamt. Keine erfundenen Fälligkeiten, keine Bearbeitung der Queue. Nicht verifizierte Records separat kenntlich; tatsächliche Queue über bestehenden App-Link. Fehlt vertrautes Material, explizit unabhängige Probe von bis zu vier Aufgaben.
- Pausieren hält aktuellen Prompt, Eingabe, Antwort und Visual-Zustand nur im Arbeitsspeicher dieser Seite. Reload/Tab-Schließen beendet Vorschau. Neues Training erhält bewusst weder bisherige flüchtige Daily-Gutschrift noch persistente Rewards; bestehende Classic-Qualifikation unverändert.
- Keine neue Story, Charakterdarstellung oder Bindungsmechanik, daher kein Widerspruch zur Character Bible; keine vorgezogene K5-Implementierung. Die neue UI ist Englisch; weiterverwendete Übungstexte bleiben teilweise Deutsch.

## Status und Belege

| ID | Status | Test/Rest |
|---|---|---|
| KQ-K2-DAILY | TEILWEISE | Profile, Start/Pause/Resume/Entwurf/Skip/End und Navigation; kein Countdown. Mobile reale Browser-QA, vollständige englische UI, tatsächliche Dauer, neue Chats/Social offen. |
| KQ-K2-COME | TEILWEISE | Snapshot-Grenzfälle, Fälligkeitsreihenfolge, Limit und Fallback geprüft. Kein Reset; echte komplette Cloud-Queue, Erkennung einer Pause und dauerhafte Verteilung nicht nachgewiesen. |
| KQ-K2-TASK | TEILWEISE | Test für Vielfalt und vorhandene Modi; aktive Produktion, Kontext, Lesung, optionale Audio-Wiedergabe. Wochenabdeckung nicht getrackt, muttersprachliche Inhalts- und reale Geräte-/Audio-QA ausstehend. |
| KQ-K2-REWARD | BLOCKIERT | Neuer Modus ausgeschlossen von Questqualifikation, keine Daten-/Reward-Schreibwege. P0 blockiert persistente Rewards, Streak und Bridge; reale Bestände nicht überprüft. |

Automatisierte Regression: `node --test tests/*.test.mjs` (223 Tests inkl. sechs K2-Tests). UI-Smoke nutzt synthetisches DOM und Fixtures, **kein** realer Browser-/Gerätetest. Keine Anmeldung oder produktiven Prüf-/Reparaturzugriffe; kein Restore, keine Migration, keine neuen Nutzer-/Kanji-/SRS-/Story-/Dungeon-Daten. Keine Änderungen an index/cloud, Storage, Sync, bestehenden Engines oder Bridge.

Nächster sinnvoller Schritt: Nutzerreview der Daily-Startseite und Quick/Comeback im echten Browser. Vor einem produktiven Reward-/SRS-/Storage-/Kanji-Eingriff muss K0 separat mit verifizierten Beständen abgeschlossen werden.
