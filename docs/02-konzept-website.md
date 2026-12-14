# Schritt 2: Konzept der Website

Grundlage: [`01-analyse.md`](01-analyse.md), [`01b-verfeinerung.md`](01b-verfeinerung.md)

---

## 1. Leitidee

Die Website ist **Bühne und Anzeigetafel** der Retro, kein Whiteboard. Inhalte entstehen auf Papier. Die Website liefert:

1. **Geschichte und Atmosphäre** (Bilder, Stimme, Sound)
2. **Struktur** (Missionen, Arbeitsschritte, Timer)
3. **Spiel** (Keystones, Punkte, Rescue Meter, Ranking)

Bedient wird sie ausschließlich von Mario.

---

## 2. Zwei Fenster: Beamer und Moderator

**Problem:** Bei gespiegeltem Bildschirm sieht das Team alles, was du siehst, also auch die Rätsellösung, die Hinweise und die Moderationsnotizen.

**Lösung:** Der Laptop läuft im Modus „Bildschirm erweitern“. Die Website öffnet zwei Fenster, die sich ohne Server synchronisieren (`BroadcastChannel`, gleicher Browser):

| Fenster | Wo | Inhalt |
|---|---|---|
| **Beamer-Ansicht** | Beamer, Vollbild | Geschichte, Fragen, Timer, Rescue Meter, Punkte-Animationen, Ranking |
| **Moderator-Konsole** | Laptop | Steuerung, Keystone-Checkboxen, Spickzettel (Moderationstext, Rätsellösung), Gesamtuhr Soll/Ist, Rückgängig |

**Fallback** (nur ein Bildschirm, z. B. wenn der Beamer zickt): Alles in einem Fenster, die Moderationsinhalte liegen in einer ausblendbaren Seitenleiste (Taste `H`).

---

## 3. Ablauf der Bildschirme

```
Setup ─► Notruf ─► Nordpol-Krimi ─► M1 ─► M2 ─► M3 ─► Überraschungskarte ─► M4 ─► M5 ─► Finale
  │                                                                                          │
  └─ Admin: Teams, Ranking, Export/Import, Einstellungen ◄─────────────────────────────────┘
```

Jede Mission folgt **demselben Muster** (dadurch lernt das Team den Rhythmus schnell, und der Code bleibt einfach):

| Phase | Beamer zeigt | Konsole zeigt |
|---|---|---|
| **A. Briefing** | Missionsbild, Geschichte (vorgelesen), **„So verdient ihr Geschenke“** (die Keystones) | Moderationstext |
| **B. Arbeit** | Aktuelle Frage(n), Timer pro Arbeitsschritt, Fortschritt der Schritte | Nächster Schritt, Gesamtuhr |
| **C. Missions-Check** | Keystones erscheinen einzeln, abgehakt mit Sound und hochzählenden Punkten | Checkboxen, Rückgängig |
| **D. Belohnung** | Rescue Meter steigt, Abzeichen, Station auf der Nordpol-Karte leuchtet auf | Weiter |

Phase C ist der von dir gewünschte **Meilenstein „Ergebnisse eintragen“**. Das Team sieht live, welche Keystones es erfüllt hat und was das bringt.

### Besondere Bildschirme

| Bildschirm | Besonderheit |
|---|---|
| **Setup** | Teamname, Anzahl Elfen, Elfennamen (Fantasie), Variante (90/75/60 Min.) |
| **Notruf** | Vollbild-Alarm, Santa-Stimme, Missionsannahme („Nehmt ihr die Mission an?“) |
| **Nordpol-Krimi** | Rätseltext groß, Timer, Knopf „Hinweis kaufen“ mit Kostenanzeige, Auflösung |
| **Überraschungskarte** | Gezogene Karte dreht sich um, 60-Sekunden-Timer |
| **Secret Santa** | Losanimation: Elfennamen werden zugelost (niemand zieht sich selbst), Geschenk-Galerie als Inspiration |
| **M5 Christmas Promise** | Checkliste der Promise-Felder (nur abhaken, ob erfüllt, Inhalt bleibt auf Papier) |
| **Finale** | Punktesumme, Teamtitel, Trommelwirbel, Ranking-Enthüllung von unten nach oben, Konfetti, Zertifikat zum Drucken |

---

## 4. Ständig sichtbare Elemente (Beamer)

- **Rescue Meter** (Fortschritt von Weihnachten, 0–100 %)
- **Geschenke-Zähler** (Punkte des Teams)
- **Timer** des aktuellen Arbeitsschritts
- **Nordpol-Karte** (Mini) mit erledigten und offenen Stationen

Bewusst **nicht** sichtbar während des Spiels: das Ranking und andere Teams (Überraschung, E11).

---

## 5. Bedienung

Große Schaltflächen in der Konsole **und** Tastenkürzel:

| Taste | Aktion |
|---|---|
| `→` / `←` | Weiter / zurück |
| `Leertaste` | Timer starten/pausieren |
| `1`–`9` | Keystone an/aus (im Missions-Check) |
| `Z` | Rückgängig |
| `M` | Ton an/aus |
| `F` | Vollbild |
| `H` | Moderationsinhalte ein/aus (Fallback-Modus) |

Ein Presenter (Klicker) funktioniert für Weiter/Zurück automatisch, weil er Pfeiltasten bzw. Bild↑/↓ sendet.

---

## 6. Daten und Speicherung

- **Alles lokal im Browser** (`localStorage`). Kein Server, kein Login, keine Daten bei Dritten.
- Gespeichert werden nur: Teamname, Elfennamen, erfüllte Keystones, Zeiten, Punkte. **Keine Retro-Inhalte.**
- **Autosave nach jeder Aktion.** Wenn der Browser abstürzt oder versehentlich neu lädt, geht es an derselben Stelle weiter.
- **Ranking** sammelt alle abgeschlossenen Teams. Voraussetzung: immer derselbe Laptop und Browser.
- **Export/Import** als JSON-Datei (Sicherung, Laptopwechsel).
- **Ranking als Bild** exportieren (für E14: finales Ranking an alle Teams).
- Teams lassen sich in der Admin-Ansicht korrigieren oder löschen (z. B. ein Probedurchlauf).

---

## 7. Technik

| Thema | Vorschlag | Begründung |
|---|---|---|
| Hosting | **GitHub Pages** aus dem Repo | Kostenlos, bewährt bei deinen anderen Tools |
| Offline | **PWA mit Service Worker** | Funktioniert auch bei schlechtem WLAN im Besprechungsraum, nachdem die Seite einmal geladen wurde |
| Framework | **Vite + TypeScript + Preact** | Klein, schnell, gut testbar. Komponenten helfen bei vielen ähnlichen Bildschirmen. |
| Spiellogik | Reine TypeScript-Module ohne UI (Punkte, Zustand, Auslosung) | Gut per Unit-Test abdeckbar |
| Tests | **Vitest** (Logik) + **Playwright** (Ende-zu-Ende, inkl. zwei Fenster) | Siehe Schritt 7 |
| Inhalte | Missionen, Keystones, Rätsel als **Konfigurationsdatei** | Texte und Punkte änderbar, ohne Code anzufassen |
| Assets | Bilder (Higgsfield), Stimme und Sound (ElevenLabs), optimiert (WebP, MP3/Opus) | Ladezeit, Offline-Cache |
| Darstellung | Ausgelegt auf 16:9 / 1920×1080, große Schrift, hoher Kontrast | Beamer in hellen Räumen sind kontrastschwach |

---

## 8. Risiken am Retro-Tag und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Kein/schlechtes WLAN | PWA offline-fähig; vorher einmal öffnen |
| Browser stürzt ab / Reload | Autosave, Fortsetzen an gleicher Stelle |
| Falsch geklickt | Rückgängig (`Z`), Keystones jederzeit korrigierbar |
| Beamer nur gespiegelt | Fallback-Modus mit ausblendbarem Spickzettel |
| Ton zu laut/leise oder kein Lautsprecher | Ton-Taste, Lautstärke in Einstellungen; alle Texte auch sichtbar |
| Zeit läuft davon | Gesamtuhr Soll/Ist + Kürzungsregeln als Knöpfe in der Konsole |
| Anderer Laptop | Export/Import des Rankings |
