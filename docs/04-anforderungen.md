# Schritt 4: Anforderungsdokument „Save Christmas!“ Retro-Website

| | |
|---|---|
| **Version** | 0.1 (Entwurf zur gemeinsamen Überarbeitung) |
| **Stand** | 2026-12-14 |
| **Grundlagen** | [`01-analyse.md`](01-analyse.md), [`01b-verfeinerung.md`](01b-verfeinerung.md), [`02-konzept-website.md`](02-konzept-website.md), [`03-gamification.md`](03-gamification.md) |
| **Prioritäten** | **M** = Muss · **S** = Soll · **K** = Kann (MoSCoW) |

---

## 1. Zweck und Umfang

Die Website begleitet eine 90-minütige, gamifizierte Weihnachtsretrospektive für Scrum-Teams vor Ort. Sie wird über einen Beamer gezeigt und **ausschließlich vom Moderator** bedient. Sie liefert Geschichte, Struktur, Timer und ein Punktesystem mit Ranking über mehrere Teams.

**Nicht** Teil der Website: das Erfassen von Retro-Inhalten (Post-its, Aussagen, Experiment-Text). Diese bleiben auf Papier.

## 2. Begriffe

| Begriff | Bedeutung |
|---|---|
| **Station** | Ein Abschnitt der Retro (Notruf, Nordpol-Krimi, Mission 1–5, Überraschungskarte, Finale) |
| **Arbeitsschritt** | Teil einer Station mit eigenem Timer (z. B. „5 Min. stilles Schreiben“) |
| **Keystone** | Ja/Nein-Kriterium, das der Moderator im Missions-Check abhakt und das Geschenke bringt |
| **Geschenke 🎁** | Punkte, Grundlage des Rankings |
| **Rescue Meter** | Fortschrittsanzeige 0–100 %, steigt mit abgeschlossenen Stationen |
| **Elf** | Teilnehmende Person, vertreten durch einen selbst ausgedachten Fantasienamen |
| **Durchlauf** | Eine Retro eines Teams von Setup bis Finale |
| **Beamer-Ansicht / Konsole** | Die beiden Fenster der Anwendung (siehe FA-01) |

## 3. Rahmenbedingungen

- **RB-01** Vor Ort, ein Raum, Beamer + Laptop mit **erweitertem Bildschirm**.
- **RB-02** Mehrere Teams mit je 5–8 Personen, alle Retros kurz vor Weihnachten, **derselbe Laptop und Browser** für alle Durchläufe.
- **RB-03** Dauer 90 Minuten inkl. 5 Min. Puffer.
- **RB-04** Kein Server und kein Login. Alle Daten bleiben lokal im Browser.
- **RB-05** Hosting auf GitHub Pages (öffentliches Repo `xSkip/ChristmasRetro`).
- **RB-06** Sprache: Deutsch, Scrum-Begriffe auf Englisch wie im Team üblich.

---

## 4. Funktionale Anforderungen

### 4.1 Fenster und Synchronisation

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-01 | Die Anwendung hat eine **Beamer-Ansicht** und eine **Moderator-Konsole** in getrennten Fenstern. | M | Aus der Konsole lässt sich per Knopf die Beamer-Ansicht in einem neuen Fenster öffnen. |
| FA-02 | Beide Fenster synchronisieren sich ohne Server (BroadcastChannel). | M | Eine Aktion in der Konsole ist in < 200 ms in der Beamer-Ansicht sichtbar. |
| FA-03 | Die Beamer-Ansicht zeigt **niemals** moderatorinterne Inhalte (Rätsellösung, Hinweise vor dem Kauf, Moderationstexte). | M | Automatisierter Test prüft, dass diese Texte im Beamer-DOM nicht vorkommen. |
| FA-04 | **Einzelfenster-Modus** als Fallback: Moderationsinhalte in einer ausblendbaren Seitenleiste (Taste `H`). | S | Seitenleiste per `H` ein-/ausblendbar. Standard beim Start im Einzelfenster ist ausgeblendet. |
| FA-05 | Wird die Beamer-Ansicht neu geladen, übernimmt sie den aktuellen Zustand. | M | Nach Reload zeigt sie dieselbe Station und denselben Timerstand. |

### 4.2 Setup und Durchlauf

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-10 | Neuen Durchlauf anlegen: **Teamname** und **Elfennamen** (3–12 Einträge, eindeutig). | M | Ohne Teamname oder mit weniger als 3 Elfen kann nicht gestartet werden. Doppelte Namen werden abgelehnt. |
| FA-11 | Elfennamen können auch noch in der Station „Notruf“ eingegeben werden (das Team stellt sich dort vor). | S | Die Eingabe ist bis zum Ende der Station „Notruf“ möglich. |
| FA-12 | *Optional:* Zufallsgenerator für Elfennamen als Hilfe | K | Knopf schlägt einen Namen vor, z. B. „Zimtzapfen Funkelbart“. |
| FA-13 | Ein unterbrochener Durchlauf wird beim Öffnen fortgesetzt. | M | Nach Browserneustart: Frage „Durchlauf von Team X fortsetzen?“ |
| FA-14 | Durchlauf als **Probelauf** markierbar (zählt nicht im Ranking). | S | Probeläufe erscheinen nicht im Ranking. |

### 4.3 Navigation und Bedienung

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-20 | Weiter/Zurück zwischen Stationen und Arbeitsschritten | M | Pfeiltasten, Bild↑/↓ (Presenter) und Knöpfe funktionieren. |
| FA-21 | Tastenkürzel laut Konzept (Leertaste, 1–9, Z, M, F, H) | M | Alle Kürzel funktionieren in der Konsole und lösen nichts aus, solange ein Eingabefeld fokussiert ist. |
| FA-22 | **Rückgängig** für die letzte Aktion (mind. 20 Schritte) | M | Abgehakter Keystone, gekaufter Hinweis und Stationswechsel lassen sich rückgängig machen. |
| FA-23 | Sprung zu beliebiger Station über die Konsole | S | Auswahlliste in der Konsole. Punkte bleiben erhalten. |
| FA-24 | **Gesamtuhr** in der Konsole: Ist-Zeit, Soll-Zeit laut Plan, Abweichung | M | Abweichung > 3 Min. wird farblich hervorgehoben. |
| FA-25 | **Kürzungsregeln** als Hinweis in der Konsole, wenn der Zeitplan in Verzug ist (Reihenfolge laut 01b, Abschnitt 5) | S | Bei Verzug > 3 Min. erscheint der passende nächste Kürzungsvorschlag. |

### 4.4 Stationen (gemeinsames Muster)

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-30 | Jede Mission durchläuft die Phasen **Briefing → Arbeit → Missions-Check → Belohnung**. | M | Phasen erscheinen in dieser Reihenfolge, der Moderator schaltet weiter. |
| FA-31 | **Briefing** zeigt Missionsbild, Geschichte und die Keystones als „So verdient ihr Geschenke“. | M | Alle Keystones der Mission sind sichtbar, mit Punktwert. |
| FA-32 | **Arbeit** zeigt die aktuelle Frage bzw. Aufgabe, den Timer des Arbeitsschritts und die Liste der Arbeitsschritte mit Markierung des aktuellen. | M | – |
| FA-33 | **Missions-Check:** Moderator hakt Keystones ab, Beamer zeigt jeden Haken mit Animation, Sound und hochzählenden Geschenken. | M | Haken und Punkte erscheinen in der Beamer-Ansicht. Rücknahme eines Hakens zieht die Punkte wieder ab. |
| FA-34 | **Belohnung:** Rescue Meter steigt animiert, Station auf der Nordpol-Karte leuchtet, neu verdiente Abzeichen werden gezeigt. | M | – |
| FA-35 | Inhalte aller Stationen (Texte, Fragen, Schritte, Zeiten, Keystones, Punkte) stehen in **einer Konfigurationsdatei**. | M | Änderung eines Texts oder Punktwerts erfordert keine Code-Änderung. |

### 4.5 Timer und schmelzender Zeitbonus

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-40 | Jeder Arbeitsschritt hat einen Timer (Start/Pause/Reset), groß in der Beamer-Ansicht. | M | – |
| FA-40a | Zurück und wieder vor setzt den Timer eines Schritts **nicht** zurück: Der Schritt läuft mit der bisher verbrauchten Zeit weiter (Reset bleibt manuell möglich). | M | Rätselfragen 2 Min., zurück, wieder vor, 1 Min. → Countdown zeigt 3:00 Restzeit. |
| FA-41 | Akustisches Signal 30 Sekunden vor Ende und bei Ablauf | S | Abschaltbar über Ton aus. |
| FA-42 | Pro Mission gibt es einen **Timebox-Bonus**, dargestellt als **Schneemann**. Die Timebox einer Mission ist die Summe ihrer Arbeitsschritte. | M | – |
| FA-43 | Nach Ablauf der Missions-Timebox **schmilzt** der Bonus linear über eine einstellbare Dauer (Standard 2 Min.) auf 0. | M | Nach 1 Min. Überzug sind noch 50 % übrig (auf 5 gerundet). Die Animation zeigt den Schneemann schmelzen. Während der Mission kommt am Beamer eine Sonne hinter einer Wolke hervor (statt einer Missions-Uhr); ganz draußen = Timebox vorbei. Die Konsole zeigt die Restzeit bis Schmelzbeginn als Zahl. |
| FA-44 | Der Bonus wird beim Wechsel in den Missions-Check eingefroren und dort automatisch als Keystone angezeigt. | M | Der Moderator kann ihn nicht manuell setzen. |
| FA-45 | Pausierte Timer zählen nicht als Überzug. | M | – |
| FA-46 | **Timebox nach Teamgröße:** Reihum-Schritte (M1 Inventur, M1 Vorstellen & Clustern, M2 Austausch, M3 Vorlesen & Clustern) bekommen pro Person über 4 zusätzliche Zeit (Standard 30 Sek., im Admin-Bereich einstellbar, 0 = aus). Schritt-Countdown, Schrittliste, Sonne und Schneemann rechnen mit der verlängerten Zeit. | S | 8 Personen → M1-Timebox 17 statt 13 Min. Kleinere Teams bekommen keinen Abzug. |

### 4.6 Station „Notruf vom Nordpol“

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-50 | Vollbild-Alarm mit Sound und vorgelesener Notrufnachricht (Santa-Stimme) | M | Der Notruf startet erst auf Knopfdruck (Browser blockiert Autoplay mit Ton). |
| FA-51 | Spielregeln kurz erklären: Rescue Meter, Geschenke, Keystones. **Das Ranking wird nicht erwähnt.** | M | Kein Hinweis auf andere Teams oder Ranking vor dem Finale. |
| FA-52 | „Nehmt ihr die Mission an?“ → Bestätigung setzt das Rescue Meter auf **10 %** und vergibt den Keystone „Mission angenommen“. | M | – |

### 4.7 Station „Nordpol-Krimi“ (Aufwärmspiel)

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-60 | **Ein festes Rätsel für alle Teams**, konfigurierbar | M | Alle Durchläufe verwenden dasselbe Rätsel. |
| FA-61 | Beamer zeigt Rätseltext und Timer (6 Min.). Konsole zeigt Lösung und Hinweise. | M | Siehe FA-03 |
| FA-62 | **Hinweis kaufen:** max. 2 Hinweise, je −30 🎁. Der gekaufte Hinweis erscheint am Beamer. | M | Kosten werden vor dem Kauf am Beamer angezeigt. |
| FA-63 | **Gelöst** oder **Aufgeben/Zeit abgelaufen** → Auflösung mit Animation am Beamer | M | – |
| FA-64 | Restzeit-Bonus: 10 🎁 pro volle verbleibende Minute, nur wenn gelöst. Wird beim Lösen von Rätsel 1 **eingefroren**. | M | Gelöst bei 3:40 Restzeit → 30 🎁 |
| FA-64a | „Gelöst“ bzw. „Auflösen“ ist auch im Missions-Check noch möglich (falls vergessen). Gezählt wird die echte Restzeit der Fragerunde, nicht die volle Zeit. | M | – |
| FA-65 | **Bonusrätsel** „Die doppelte Werkstatt“: wird angeboten, wenn Rätsel 1 mit **≥ 2 Min. Restzeit** (im Admin-Bereich einstellbar) gelöst wurde. Läuft nur in der verbleibenden Zeit (die Station wird nicht länger). Keine Hinweise. Gelöst = +50 🎁, nicht gelöst = 0. | M | Bei 1:59 Restzeit kein Bonusrätsel. Restzeit-Bonus bleibt unverändert. |

### 4.8 Station „Überraschungskarte“

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-70 | Zufällige Karte aus 4 (konfigurierbar), Umdreh-Animation, 60-Sekunden-Timer | S | – |
| FA-71 | Station lässt sich überspringen (Kürzungsregel 1). | M | Übersprungen = 0 🎁, kein Einfluss auf das Rescue Meter |

### 4.9 Mission 4 „Secret Santa“

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-80 | **Wichtel-Auslosung:** Jeder Elf beschenkt genau einen anderen und wird genau einmal beschenkt, niemand sich selbst. | M | Unit-Test über 10.000 Auslosungen für 3–12 Elfen, keine Verletzung |
| FA-81 | Animierte Auslosung am Beamer, danach Liste „Schenker → Beschenkter“ | M | – |
| FA-82 | **Geschenk-Galerie** (ca. 12 Geschenke mit Bild und Stärke, z. B. Kompass = Orientierung) | S | – |
| FA-83 | Während der Übergabe: Jede Übergabe kann abgehakt werden, aktuelles Paar wird hervorgehoben. | S | – |
| FA-84 | Sind alle beschenkt (Keystone), wird das **Power-up ×1,5** für Mission 5 aktiviert und sichtbar gefeiert. | M | Power-up-Anzeige bleibt während Mission 5 sichtbar. |

### 4.10 Mission 3 „Wunschzettel“ und Mission 5 „Rettungsplan“

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-90 | Mission 3: **Schlitten** mit 3 Plätzen. Der Keystone „Top 3 auf dem Schlitten“ belädt ihn, danach hebt er ab. | S | – |
| FA-91 | Mission 5: Promise-Checkliste (Problem, Experiment, Erfolg messbar, Verantwortlich, Review-Termin, Start nächste Woche, Konsens) als Keystones | M | – |
| FA-92 | Mission 5: Geschenke werden mit Power-up ×1,5 multipliziert (aufgerundet auf ganze Zahlen). | M | Basis 320 → 480 mit Power-up |

### 4.11 Finale

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-100 | „Mission Accomplished“: Rescue Meter 100 %, Santa-Stimme, Konfetti | M | – |
| FA-101 | **Zusammenfassung:** Geschenke je Station, Abzeichen, Teamtitel | M | – |
| FA-102 | **Ranking-Enthüllung:** Trommelwirbel, Teams von unten nach oben aufgedeckt, aktuelles Team hervorgehoben | M | Bei nur einem Team: Platz 1 mit Hinweis „vorläufig, weitere Teams folgen“ |
| FA-103 | Ranking zeigt zusätzlich **„Alle Teams zusammen haben X Geschenke gerettet“**. | S | – |
| FA-104 | Positive Rahmung: keine roten Farben, kein „Letzter Platz“, jeder Platz mit Teamtitel | M | – |
| FA-105 | Check-out-Fragen am Beamer; Keystone „Jede Person hat teilgenommen“. **Reihenfolge im Finale:** Mission Accomplished → Check-out → Bilanz → Ranking → Abschluss | M | Punktzahl steht vor der Ranking-Enthüllung fest. |
| FA-106 | **Zertifikat „Christmas Promise“** druckbar (A4 quer): Teamname, Titel, Elfennamen, Geschenke, Abzeichen, **leere Linien** für das Experiment zum Ausfüllen von Hand | S | Druckvorschau passt auf eine Seite. |
| FA-107 | Abschluss-Folie „Nordpol-Schweigegelübde“ (Rätsellösung nicht verraten) | K | – |

### 4.12 Ranking, Daten und Verwaltung

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-110 | Abgeschlossene Durchläufe werden im **Ranking** gespeichert (Teamname, Titel, Geschenke, Abzeichen, Datum). | M | – |
| FA-111 | Sortierung nach Geschenken. **Gleichstand = gleicher Platz.** | M | – |
| FA-112 | **Admin-Ansicht:** Ranking ansehen, Durchlauf löschen/umbenennen, Einstellungen | M | Löschen nur mit Bestätigung |
| FA-113 | **Export/Import** aller Daten als JSON | M | Export → Daten löschen → Import ergibt identisches Ranking. |
| FA-114 | **Ranking als Bild** (PNG, 1920×1080) exportieren | S | – |
| FA-114a | Ranking-Bild und Admin-Tabelle zeigen die **Teamgröße** (👥). | S | – |
| FA-115 | Autosave nach jeder Aktion in `localStorage` | M | Nach Reload an beliebiger Stelle gehen keine Daten verloren. |
| FA-116 | Einstellungen: Lautstärke, Schmelzdauer, Sprachausgabe an/aus | S | – |
| FA-117 | *Follow-up „Nachweihnachts-Bonus“:* Pro Team nachträglich „Experiment umgesetzt“ markieren → Bonus (Standard 150 🎁), Ranking aktualisiert | K | – |
| FA-118 | **Korrektur ±** pro Team im Admin-Bereich: Punkte mit Grund nachträglich ändern; Korrekturen werden angezeigt, zählen im Ranking, Bild und Urkunde und lassen sich wieder entfernen. | S | −60 mit Grund „Rätsel irrtümlich gewertet“ → Ranking sinkt um 60. |

### 4.13 Sound und Sprache

| ID | Anforderung | Prio | Akzeptanzkriterium |
|---|---|:-:|---|
| FA-120 | Soundeffekte: Alarm, Haken/Punkte, Mission erfüllt, Timer-Warnung, Schmelzen, Hinweis gekauft, Trommelwirbel, Fanfare | M | – |
| FA-121 | **Sprachausgabe** (vorproduziert) für Notruf, Missionsgeschichten, Rätsel, Auflösung, Finale. Start per Knopf/Taste, nie automatisch über Moderation hinweg | S | Jede Sprachausgabe lässt sich stoppen. |
| FA-122 | *Optional:* leise Hintergrundmusik in Arbeitsphasen | K | Getrennt regelbar |
| FA-123 | Alles, was gesprochen wird, steht auch als Text da. | M | – |

---

## 5. Punktesystem (verbindlich, Version 0.1)

Einheit 🎁. Werte sind in der Konfiguration änderbar (FA-35). ⏳ = schmelzender Timebox-Bonus (FA-43).

| Station | Keystone | 🎁 |
|---|---|---:|
| **Notruf** | Mission angenommen, alle Elfennamen vergeben | 50 |
| **Nordpol-Krimi** | Rätsel gelöst | 100 |
| | Jede Person hat mindestens eine Frage gestellt | 50 |
| | Restzeit-Bonus (10/Min., max. 6 Min.) | ≤ 60 |
| | Bonusrätsel gelöst (nur bei ≥ 2 Min. Restzeit) | 50 |
| | Hinweis gekauft (je, max. 2) | −30 |
| **M1 Geschenkfabrik** | Jede Person hat einen Stress-Zettel geschrieben | 50 |
| | Bei jeder unfertigen Spielsache steht der Grund | 30 |
| | Post-its geclustert | 30 |
| | Größter Engpass in einem Satz formuliert | 80 |
| | Engpass mit konkretem Beispiel belegt | 40 |
| | ⏳ Timebox | ≤ 40 |
| **M2 Rentiere** | Mind. ein Beispiel guter Zusammenarbeit | 30 |
| | Mind. ein Beispiel für Reibung, ohne Schuldzuweisung | 40 |
| | Gemeinsamer Satz vollständig | 80 |
| | Daumen-Check: alle stimmen zu | 40 |
| | ⏳ Timebox | ≤ 40 |
| **M3 Wunschzettel** | Jede Person hat mindestens einen Wunsch geschrieben | 50 |
| | Format „Ich wünsche mir, dass wir …“ | 30 |
| | Alle haben abgestimmt | 30 |
| | Top 3 auf dem Schlitten | 80 |
| | Mind. ein Wunsch liegt in der Hand des Teams | 50 |
| | ⏳ Timebox | ≤ 40 |
| **Überraschungskarte** | Gemeinsame Antwort in 60 Sek. | 50 |
| **M4 Secret Santa** | Jede Person wurde beschenkt → **Power-up** | 80 |
| | Geschenke mit konkreter Situation begründet | 40 |
| | ⏳ Timebox | ≤ 30 |
| **M5 Rettungsplan** (×1,5) | Problem beschrieben | 30 |
| | Experiment formuliert | 50 |
| | Erfolg messbar/beobachtbar | 50 |
| | Verantwortliche Person benannt | 40 |
| | Review-Termin festgelegt | 40 |
| | Start spätestens nächste Woche | 30 |
| | Alle stimmen zu | 40 |
| | ⏳ Timebox | ≤ 40 |
| **Finale** | Jede Person hat am Check-out teilgenommen | 50 |
| | Serienbonus „Rentier-Formation“: alle ⏳ vollständig erhalten | 100 |

**Maximum:** 1.920 🎁 (davon Mission 5 mit Power-up: 480 = 25 %).

### Rescue Meter

| Ereignis | Meter |
|---|---:|
| Mission angenommen | 10 % |
| Nordpol-Krimi abgeschlossen | 20 % |
| M1 / M2 / M3 / M4 abgeschlossen | 35 / 50 / 65 / 80 % |
| M5 abgeschlossen | 100 % |

Das Meter hängt nur am Abschluss der Station, nicht an den Punkten.

### Abzeichen

| Abzeichen | Bedingung |
|---|---|
| 🔍 Meisterdetektive | Rätsel ohne Hinweis gelöst |
| ⏱️ Punktlandung | Serienbonus erreicht |
| 🧝 Elfen-Allianz | Alle „Jede Person …“-Keystones erfüllt |
| 🛷 Schlitten voll beladen | Alle Keystones in M3 |
| ⚡ Power-up | Secret Santa vollständig |
| ⭐ Meisterplan | Alle Keystones in M5 |

### Teamtitel

Ergibt sich aus dem ersten zutreffenden Abzeichen in folgender Reihenfolge: ⭐ → ⏱️ → 🧝 → 🔍 → 🛷 → ⚡. Ohne Abzeichen: „🎄 Die Weihnachtsretter“. Titeltexte sind konfigurierbar.

---

## 6. Inhalte

| ID | Inhalt | Quelle | Status |
|---|---|---|---|
| IN-01 | Missionstexte, Fragen, Arbeitsschritte | `00-idee-original.md` + `01b` | vorhanden |
| IN-02 | Mission 3 „Wunschzettel“ | `01b`, Abschnitt 3 | freigegeben |
| IN-03 | Nordpol-Krimi: „Die Nachtschicht“ + Bonusrätsel „Die doppelte Werkstatt“ | `01b`, Abschnitt 2 | freigegeben |
| IN-04 | 4 Überraschungskarten | Original | vorhanden |
| IN-05 | 12 Geschenke für die Galerie | neu | zu erstellen |
| IN-06 | Moderationstexte für die Konsole | Schritt 5 (Moderationsplan) | zu erstellen |
| IN-07 | Check-out-Fragen | Original | vorhanden |

## 7. Assets

| ID | Asset | Werkzeug | Prio |
|---|---|---|:-:|
| AS-01 | Einheitlicher Illustrationsstil **Bilderbuch** (Aquarell/Gouache, warm). `docs/stilproben/1-bilderbuch.png` dient als Stilreferenz für alle weiteren Bilder. | Higgsfield | M |
| AS-02 | Bilder: Notruf, 5 Missionen, Rätsel, Finale (je 1, 16:9) | Higgsfield | M |
| AS-03 | Nordpol-Karte mit 8 Stationen | Higgsfield + SVG-Overlay | S |
| AS-04 | 12 Geschenk-Icons | Higgsfield | S |
| AS-05 | Schneemann (Schmelzstufen), Schlitten, Rentiere als UI-Elemente | SVG/CSS (selbst gebaut) | M |
| AS-06 | Santa-Stimme: Notruf, Finale | ElevenLabs TTS | S |
| AS-07 | Erzählerstimme: Missionsgeschichten, Rätsel, Auflösung | ElevenLabs TTS | S |
| AS-08 | Soundeffekte (FA-120) | ElevenLabs Sound Effects | M |
| AS-09 | *Optional:* kurzer Notruf-Clip | Higgsfield Video | K |

Voraussetzung für AS-06 bis AS-08: eigener ElevenLabs-API-Key (Text to Speech, Sound Effects, Voices read). Higgsfield: vor jeder Serie Kostenschätzung (Budget ca. 176 Credits).

---

## 8. Nicht-funktionale Anforderungen

| ID | Anforderung | Prio | Messung |
|---|---|:-:|---|
| NFA-01 | **Beamer-Lesbarkeit:** Fließtext ≥ 32 px, Fragen ≥ 48 px, Timer ≥ 120 px bei 1920×1080, Kontrast ≥ 7:1 | M | Automatisierte Kontrastprüfung (axe) + Sichtprüfung |
| NFA-02 | Layout für 16:9, auch bei 1280×720 und 1920×1200 ohne Scrollen | M | Playwright-Screenshots in 3 Auflösungen |
| NFA-03 | **Offline-fähig** nach dem ersten Laden (PWA) | M | Test mit deaktiviertem Netzwerk |
| NFA-04 | Browser: aktuelle Versionen von Chrome und Edge | M | E2E-Tests in Chromium |
| NFA-05 | Gesamtgröße ≤ 25 MB (Bilder WebP, Audio komprimiert) | S | Build-Report |
| NFA-06 | Erster Ladevorgang ≤ 3 s, Stationswechsel ≤ 300 ms | S | – |
| NFA-07 | **Datenschutz:** keine Analytics, keine externen Requests zur Laufzeit, keine echten Namen | M | Test: keine Requests an fremde Domains |
| NFA-10 | **Bilderbuch-Stil am Beamer:** Text nie direkt auf hellen Bildflächen, sondern auf dunklen, leicht transparenten Tafeln (Tannengrün/Weinrot mit cremeweißer Schrift). Bilder mit leichter Vignette, damit Ränder am Beamer nicht ausbleichen. | M | Kontrastprüfung NFA-01 auf den Tafeln |
| NFA-11 | Schriften und alle Assets **selbst gehostet** (keine Google-Fonts-Requests, vgl. NFA-07) | M | Test aus NFA-07 |
| NFA-08 | Bewegungsreduktion: Animationen bei `prefers-reduced-motion` abgeschwächt | K | – |
| NFA-09 | Keine Datenverluste bei Reload/Absturz (siehe FA-115) | M | E2E-Test |

## 9. Testanforderungen

| ID | Anforderung |
|---|---|
| TA-01 | **Unit-Tests (Vitest)** für Spiellogik: Punkteberechnung, Schmelzbonus, Power-up, Abzeichen, Teamtitel, Ranking inkl. Gleichstand, Wichtel-Auslosung, Rückgängig, Zustandsmigration. Ziel ≥ 90 % Abdeckung der Logikmodule. |
| TA-02 | **E2E-Tests (Playwright):** vollständiger Durchlauf eines Teams; zwei Fenster synchron; Reload-Fortsetzung; Export/Import; Ranking über 3 Teams; Beamer-Ansicht enthält keine Moderatorinhalte; Offline. |
| TA-03 | **Konfigurationsvalidierung:** Test prüft die Inhaltsdatei (alle Stationen vollständig, Punkte = Maximum laut Abschnitt 5). |
| TA-04 | **Visuelle Prüfung:** Screenshots aller Stationen in 1920×1080 zur manuellen Abnahme. |
| TA-05 | **Manueller Testlauf** (Generalprobe) nach Moderationsplan mit Zeitmessung, Checkliste in Schritt 7. |
| TA-06 | Tests laufen in GitHub Actions bei jedem Push. Deployment nur bei grünen Tests. |

## 10. Nicht im Umfang

- Eingaben oder Abstimmungen über Geräte der Teilnehmenden
- Remote- oder Hybrid-Betrieb
- Speicherung von Retro-Inhalten
- Synchronisation zwischen verschiedenen Laptops/Browsern (nur Export/Import)
- Mehrsprachigkeit

## 11. Offene Punkte

| # | Punkt | Wer |
|---|---|---|
| ~~OP-1~~ | ~~Review Mission 3~~ → freigegeben | erledigt |
| ~~OP-2~~ | ~~Rätselauswahl~~ → Nachtschicht + Bonusrätsel | erledigt |
| ~~OP-3~~ | ~~ElevenLabs-API-Key~~ → allgemeiner Server-Key vorhanden | erledigt |
| ~~OP-4~~ | ~~**Firmenlaptop:**~~ → läuft auf dem Firmenlaptop, github.io erreichbar. Alt: Welcher Browser? Ist `xskip.github.io` erreichbar, oder blockt die Firmen-IT? (Sonst: lokale Kopie als Fallback einplanen) | Mario |
| ~~OP-5~~ | ~~Illustrationsstil~~ → **Bilderbuch** (2026-12-14) | erledigt |
| OP-6 | Punktewerte nach Generalprobe nachjustieren | gemeinsam |
