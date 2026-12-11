# Prompts für Claude Code

## 1. Erster Prompt (im Projektordner einfügen)

```
Lies CLAUDE.md, docs/GAME_DESIGN.md, docs/ASSETS.md und data/journal-2026.json vollständig.

Wir bauen „Insel 2026“: ein gemütliches 3D-Handyspiel über mein Jahr. Starte im Plan Mode und zeig mir zuerst:
1. deine Projektstruktur (Ordner, wichtigste Komponenten, Zustands-Store),
2. wie du die Rolling-Log-Kamera und den Toon-Look umsetzt,
3. wie die Insel aus den Daten generiert wird (12 Monatsbereiche, Stationen),
4. welche Assets du für M0 und M1 brauchst und welche du selbst aus Grundformen baust.

Nach meinem OK: Baue M0 und danach M1 (Vertical Slice Januar) aus der Roadmap.
Prüfe jeden Schritt selbst mit Playwright-Screenshots im iPhone-Format (390×844) und achte auf 60 fps.
Committe nach jedem Meilenstein und sag mir kurz, wie ich es auf meinem iPhone teste.
```

## 2. Wenn M1 steht – Feedback-Runde
```
Mach 4 Screenshots vom aktuellen Stand (Start, Laufen, Sprechblase, Stempel) und bewerte sie ehrlich gegen den Stil in CLAUDE.md:
Was wirkt noch generisch oder steif? Schlag mir die 5 wirkungsvollsten Verbesserungen für Gemütlichkeit vor (Licht, Farben, Animationen, Sound) und setz sie nach meinem OK um.
```

## 3. Weitere Meilensteine
```
Weiter mit M2 aus docs/GAME_DESIGN.md. Gleiche Arbeitsweise: planen, bauen, selbst prüfen, committen, kurz berichten.
```

## 4. Fotos einbauen (später)
```
Ich habe Fotos in public/photos/ gelegt (Dateinamen enthalten das Datum). Ordne sie den Stationen aus data/journal-2026.json zu, zeig mir die Zuordnung als Liste zum Bestätigen und bau dann Bilderrahmen an den Stationen und eine Fotowand im Museum.
```

## Tipps
- Schick Claude Code Screenshots von deinem iPhone, wenn dir etwas nicht gefällt – Bilder helfen mehr als lange Beschreibungen.
- Sag lieber „das fühlt sich zu hektisch / zu leer / zu steril an“ als technische Anweisungen; Claude übersetzt das.
- Halte jede Anfrage auf einen Meilenstein fokussiert.
