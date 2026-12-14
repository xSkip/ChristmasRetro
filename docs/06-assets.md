# Assets

## Bilder (`public/img/*.webp`)
- Generiert mit Higgsfield, Modell GPT Image 2.6, 2k, Qualität medium, 16:9.
- Stilreferenz: `docs/stilproben/1-bilderbuch.png`.
- Prompts pro Station: `docs/asset-prompts.tsv` plus gemeinsamer Stil-Zusatz (Bilderbuch-Aquarell, oberes Drittel ruhig, kein Text).
- Konvertiert auf 1920 px Breite, WebP 80 %: `node scripts/towebp.cjs <id…>` (liest `/tmp/gen/<id>.png`).

## Stimme (`public/audio/voice-*.mp3`)
- ElevenLabs, `eleven_multilingual_v2`, Stimme „Klaus Santa – Supreme Storyteller“ (Voice Library, Deutsch).
- Text = `story` der jeweiligen Station in `src/content/content.ts`. Bei Textänderungen neu erzeugen.
- Alternative zum Probehören: „Nicholas – Gentle Santa Claus“ (ruhiger).

## Soundeffekte (`public/audio/sfx-*.mp3`)
- ElevenLabs Sound Effects, 1–4,5 s, Namen siehe `src/ui/sound.ts`.
