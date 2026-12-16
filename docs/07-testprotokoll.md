# Testprotokoll

Stand: 14.12.2026, Version auf https://retro.mariosite.at/

## Automatisiert (läuft bei jedem Push, Deploy nur wenn grün)

| Ebene | Umfang | Ergebnis |
|---|---|---|
| Typprüfung | `tsc --noEmit` | ✅ |
| Unit (Vitest) | 76 Tests: Punkte, Schmelzbonus, Power-up, Secret-Santa-Kette, Zeitplan, Ranking, Undo, Speichern/Import | ✅, Abdeckung ≈ 95 % der Spiellogik |
| E2E (Playwright) | 11 Szenarien: komplette Retro mit zwei Fenstern, keine Geheimnisse am Beamer, Neuladen, Überspringen/Timer, Ranking mit 3 Teams + Probelauf, Export/Import, PNG, Urkunde, keine fremden Requests, offline, Ein-Fenster-Modus, Kontrast | ✅ |
| Live-Smoke-Test | Screenshot-Durchlauf aller 56 Bildschirme gegen github.io | ✅ |

## Manuell durch Claude geprüft

- Alle 56 Beamer-Bildschirme visuell durchgesehen (1920×1080): Text passt, keine Überläufe, Bilder ohne Schrift, Rätsel-Lösung nirgends sichtbar.
- Bilder, Sprecherstimme (8 Dateien, per Spracherkennung auf Vollständigkeit geprüft) und 14 Soundeffekte vorhanden.

## Offen – nur vor Ort prüfbar (Mario)

- [ ] Firmenlaptop: https://retro.mariosite.at/ erreichbar? (Bisher war nur github.io geprüft, eine neue Domain kann vom Firmen-Proxy anders eingestuft werden.) Einmal komplett laden lassen, danach offline nutzbar.
- [ ] Falls schon echte Retros auf xskip.github.io gespeichert sind: dort im Admin-Bereich JSON exportieren und auf der neuen Domain importieren.
- [ ] Erweiterter Bildschirm: Konsole am Laptop, „Beamer öffnen“ → Fenster auf den Beamer ziehen, F für Vollbild.
- [ ] Ton über Raumlautsprecher: Lautstärke von Stimme und Effekten, ggf. 🔇 in der Konsole.
- [ ] Lesbarkeit am echten Beamer aus der letzten Reihe.
- [ ] Probelauf mit „Probelauf“-Häkchen (zählt nicht im Ranking), danach im Admin-Bereich löschen.
- [x] Stimme: Nicholas gewählt.
