# 🎅 Save Christmas! – Die Weihnachts-Retro vom Nordpol

Gamifizierte Retrospektive für Scrum-Teams (5–8 Personen, 90 Minuten, vor Ort). Die Website begleitet das Team am Beamer durch fünf Missionen, die Moderation steuert sie über eine Konsole am Laptop. Alle Retro-Inhalte bleiben auf Papier; in die Website kommen nur die erreichten Keystones (Punkte).

**Live:** https://retro.mariosite.at/

| Fenster | Adresse | Zweck |
|---|---|---|
| Konsole | `#/` | Steuerung, Keystones, Moderationshinweise, Rätsel-Lösungen, Admin/Ranking |
| Beamer | `#/beamer` | Was das Team sieht (F = Vollbild). Wird aus der Konsole geöffnet. |
| Ein-Fenster-Modus | `#/solo` | Notlösung ohne zweiten Bildschirm (H blendet die Steuerung ein) |
| Zertifikat | `#/certificate/<id>` | Druckansicht A4 quer → als PDF speichern |

## Technologiestack

| Bereich | Technologie | Begründung |
|---|---|---|
| Sprache | **TypeScript 7** | Punkte-, Zeit- und Ranking-Logik ist fehleranfällig. Typen fangen Fehler früh ab (z. B. falsche Stations- oder Keystone-IDs im Inhalt). |
| UI | **Preact 11** (JSX) | React-Komponentenmodell, aber nur ~4 KB. Die gesamte App ist ~31 KB (gzip) und lädt auch über langsames Firmen-WLAN sofort. Für zwei Ansichten mit Animationen braucht es kein größeres Framework. |
| Build | **Vite 7** + `@preact/preset-vite` | Schneller Dev-Server, einfacher statischer Build. `base: './'` → läuft unter jedem Pfad (GitHub Pages, lokal, USB-Stick). |
| Offline | **vite-plugin-pwa** (Workbox) | Nach dem ersten Aufruf liegt alles inkl. Bilder und Ton im Cache. Fällt im Meetingraum das Netz aus, läuft die Retro weiter. |
| Zustand | Eigener **Reducer** (pure Funktion) mit Undo-Stack | Jede Aktion ist nachvollziehbar und rückgängig machbar (Z). Weil der Reducer keine Seiteneffekte hat, ist er vollständig mit Unit-Tests abdeckbar. Eine Bibliothek wie Redux wäre für diesen Umfang Overhead. |
| Speicherung | **localStorage** + JSON-Export/-Import | Kein Server, keine Datenbank, keine personenbezogenen Daten außer Fantasie-Elfennamen. Läuft auf dem Firmenlaptop ohne Freigaben. Export dient als Backup und zum Laptopwechsel. |
| Zwei Fenster | **BroadcastChannel** (Fallback: `storage`-Event) | Konsole und Beamer synchronisieren sich ohne Server in Echtzeit. Der Beamer ist rein lesend, Geheimnisse (Rätsel-Lösungen, Moderationstipps) erreichen ihn nie. |
| Grafik | **SVG** + CSS-Animationen | Schneemann, Sonne/Wolke, Rescue Meter und Konfetti skalieren verlustfrei auf jede Beamer-Auflösung. `prefers-reduced-motion` wird respektiert. Die Beamer-Ansicht ist eine feste 1920×1080-Bühne, die aufs Fenster skaliert wird, damit nichts verrutscht. |
| Ranking-Bild | **Canvas 2D** | Erzeugt das finale Ranking als PNG direkt im Browser zum Versenden, ohne Zusatzbibliothek. |
| Zertifikat | **Print-CSS** | „Als PDF drucken“ kann jeder Browser. Eine PDF-Bibliothek wäre schwer und unnötig. |
| Schriften | **Fraunces** (Überschriften, Bilderbuch-Charakter), **Nunito** (Text, gut lesbar am Beamer), selbst gehostet via `@fontsource-variable` | Keine Anfragen an Google Fonts oder andere Dritte (Datenschutz, funktioniert offline). |
| Ton | **HTML Audio** | Effekte und Sprecherstimme spielt das Konsolenfenster ab. Dort hat es eine Nutzerinteraktion gegeben, so greift die Autoplay-Sperre der Browser nicht. Fehlende Dateien werden still ignoriert. |
| Bilder | **Higgsfield** (GPT Image 2.6), als **WebP** ausgeliefert | Einheitlicher Bilderbuch-Stil passend zur Geschichte. WebP hält die 10 Illustrationen bei ~3,3 MB gesamt. Details: [docs/06-assets.md](docs/06-assets.md) |
| Stimme & Effekte | **ElevenLabs** (TTS „Nicholas“, Sound Effects) | Deutsche Weihnachtsmann-Stimme und passende Effekte, als fertige MP3 ausgeliefert. Kein API-Schlüssel in der App. |
| Unit-Tests | **Vitest 5** + `@vitest/coverage-v8` | Gleiche Konfiguration wie Vite, sehr schnell (< 1 s). Prüft Punkte, Schmelzbonus, Power-up, Secret-Santa-Kette, Zeitplan, Ranking, Undo, Speichern/Import. Abdeckung der Spiellogik ≈ 95 %. |
| E2E-Tests | **Playwright** + **axe-core** | Spielt echte Retros mit zwei Fenstern durch, prüft u. a. dass keine Geheimnisse am Beamer erscheinen, Neuladen, Offline-Betrieb, keine Anfragen an fremde Domains, Layout ohne Überlauf und Kontrast (Barrierefreiheit). |
| CI/CD | **GitHub Actions** → **GitHub Pages** (eigene Domain `retro.mariosite.at`, HTTPS erzwungen) | Bei jedem Push: Typprüfung, Unit-Tests, E2E-Tests. Veröffentlicht wird nur, wenn alles grün ist. Hosting ist kostenlos. HTTPS ist Pflicht, sonst funktionieren Offline-Modus (Service Worker) und Speicherung nicht zuverlässig. |

**Bewusst nicht verwendet:** Backend/Datenbank (nicht nötig, Datenschutz), UI-Komponentenbibliothek (eigener Bilderbuch-Look), CSS-Framework (eine Stylesheet-Datei reicht), Tracking/Analytics.

## Projektstruktur

```
src/
  content/content.ts   Alle Texte: Stationen, Schritte, Keystones, Rätsel, Karten, Geschenke
  game/                Reine Spiellogik ohne UI (Reducer, Punkte, Zeit, Ranking, Speicher)
  ui/                  Preact-Komponenten: Konsole, Beamer, Setup, Admin, Zertifikat, Ton
public/img, public/audio   Generierte Bilder, Stimme, Soundeffekte
tests/                 Unit-Tests (Vitest)
e2e/                   Browser-Tests (Playwright)
scripts/               Screenshot-Durchlauf, WebP-Konvertierung
docs/                  Analyse, Konzept, Gamification, Anforderungen, Moderationsplan, Assets, Testprotokoll
```

Texte ändern sich nur in `src/content/content.ts`. Spiellogik und Darstellung bleiben davon unberührt.

## Entwicklung

Voraussetzung: Node.js 24.

```bash
npm ci
npm run dev            # Entwicklungsserver
npm test               # Unit-Tests
npm run test:coverage  # mit Abdeckung
npm run e2e            # Browser-Tests (baut vorher automatisch)
npm run build          # Typprüfung + Produktions-Build nach dist/
node scripts/screenshots.mjs http://127.0.0.1:4173/ /tmp/shots 2   # alle Beamer-Bildschirme fotografieren
```

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [00 Idee](docs/00-idee-original.md) | Ursprüngliche Retro-Idee |
| [01 Analyse](docs/01-analyse.md), [01b Verfeinerung](docs/01b-verfeinerung.md) | Analyse und getroffene Entscheidungen |
| [02 Konzept Website](docs/02-konzept-website.md) | Aufbau der Website |
| [03 Gamification](docs/03-gamification.md) | Spielmechaniken und ihre psychologische Wirkung |
| [04 Anforderungen](docs/04-anforderungen.md) | Anforderungen, Punktesystem |
| [05 Moderationsplan](docs/05-moderationsplan.md) | Ablauf, Moderationstexte, Stolpersteine |
| [06 Assets](docs/06-assets.md) | Herkunft von Bildern, Stimme, Effekten |
| [07 Testprotokoll](docs/07-testprotokoll.md) | Automatische und manuelle Tests |
