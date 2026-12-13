# Insel 2026 – Starter-Paket

Alles, was Claude Code braucht, um dein Jahr als gemütliches Handyspiel zu bauen.

## Inhalt
- `CLAUDE.md` – Projektregeln (Technik, Stil, harte Regeln, Arbeitsweise). Claude Code liest sie automatisch.
- `docs/GAME_DESIGN.md` – Spielkonzept, Inselaufbau, Figuren, Roadmap M0–M6.
- `docs/ASSETS.md` – Quellen für 3D-Modelle, Animationen, Schriften, Sounds (mit Lizenzhinweisen).
- `docs/PROMPTS.md` – erster Prompt und Folge-Prompts.
- `data/journal-2026.json` – deine Erlebnisse, Orte, Menschen und Zahlen aus dem Reise-Journal.

## So startest du
1. **Vorbereiten**: Claude-Abo mit Claude Code (Pro oder Max), Node.js (LTS) und Git installieren, kostenloses GitHub-Konto anlegen.
2. **Claude Code installieren**: Anleitung unter https://docs.claude.com (Bereich Claude Code). Alternativ im Claude-Desktop-Programm den Code-Bereich nutzen.
3. **Projektordner anlegen**: Diesen Ordner entpacken, z. B. nach `~/Projekte/insel-2026`.
4. **Privates Repo**: Im Ordner `git init`, danach auf GitHub ein **privates** Repository anlegen und verbinden (Claude Code kann das für dich erledigen).
5. **Loslegen**: Im Ordner `claude` starten und den ersten Prompt aus `docs/PROMPTS.md` einfügen.
6. **Auf dem iPhone testen**: Wenn der Dev-Server läuft (`npm run dev -- --host`), die angezeigte Network-Adresse im selben WLAN in Safari öffnen, später „Zum Home-Bildschirm“.

## Wichtig
- Die Daten enthalten Privates (Gesundheit, Freundschaften). Repo privat halten; online nur mit Passwortschutz.
- Stil: gemütlich wie Insel-Spiele, aber alles eigen – keine Nintendo-Inhalte.
- Visuelle Vorlage für Farben und Stimmung: dein Reise-Journal auf claude.ai.

## Entwickeln & Testen

```bash
npm install
npm run dev -- --host      # Dev-Server; die „Network“-Adresse im selben WLAN auf dem iPhone öffnen
npm run build              # fertige App in dist/
```

- `?debug` an die Adresse hängen zeigt fps, Draw Calls und Dreiecke.
- Welche Monate Stationen zeigen, steht in `src/config.ts` (`CONTENT_MONTHS`).
- Neue Wahrzeichen: Komponente in `src/scene/landmarks/`, Eintrag in `src/scene/Stations.tsx` (`LANDMARKS`) und Maße in `src/world/landmarkMeta.ts`.
  Bewegte Teile mit `userData={{ dynamic: true }}` markieren – alles andere wird automatisch zusammengefasst (`StaticMerge`).

## Stand

- **M0 – Grundgerüst**: Vite/React/R3F/PWA, Toon-Licht mit bläulichen Schatten, Insel mit Meer, Rolling-Log-Kamera.
- **M1 – Januar**: Spielfigur läuft per Tippen, Haus in der Mitte, Januar mit Schnee, Fernsehturm (Berlin) und Herz (Stuttgart),
  kleine Erinnerungen ums Haus, Sprechblase mit Schreibmaschinen-Text und Blips, Stempel mit Animation, Einstellungen.
- **Look**: Kantenlicht („Knete“), bläuliche Schatten, Grasbüschel, Wind in Bäumen und Blumen, sanfte Hügel,
  Figur mit großem Kopf, die sich im Stehen umschaut, Schmetterlinge.
- **M2 – Alle Monate**: alle 12 Bereiche mit Stationen aus den Daten. Wahrzeichen: Fernsehturm, Herz, Teich mit Ruderboot
  und Noten, Discokugel, Windmühle, Lagerfeuer, Palme mit Sonne und Geburtstagskuchen, Segelboot, Zelt, verschneiter Berg,
  Feuerwerk. Spätere Besuche als Wegweiser, Erlebnisse ohne Ort als Laternen, „Du bist hier“ (heute) und „Bald“ (kommt noch).
  Schnee, Kirschblüten und Herbstlaub als Partikel.

## Geschenk-Spiel „Unsere Insel"

Eigene kleine App im selben Repo (Konzept: `docs/GESCHENK_KONZEPT.md`). Sie teilt sich Technik und Look mit Insel 2026, enthält aber nichts aus dem Jahres-Journal.

- Code: `src/gift/`, Startseite: `unsere-insel.html`
- Inhalte: `data/unsere-insel/spiel.json` (Figuren, feste Texte) und `data/unsere-insel/<jahr>.json` (Kapitel, nach Datum sortiert). Ein neues Jahr ist eine weitere Datei.
- Fotos: `public/unsere-insel/fotos/`
- Orte und ihre Viertel (Haus, Kulissen, Plätze für Erinnerungen, Einrichtung): `src/gift/quarters.ts`
- Landform (Halbinseln, Fluss, Brücke, kleine Inseln): `src/gift/world.ts`; Musik: `src/gift/music.ts`
- Vorschaubilder: `vorschau/`
- Entwickeln: `npm run dev:geschenk`, dann `/unsere-insel.html` öffnen (`?debug` zeigt Draw Calls)
- Bauen: `npm run build:geschenk` → `dist-geschenk/`

Stand: Grundgerüst mit Platzhalter-Kapiteln (Ankunft, Anna treffen, Post, Herzspur, Karte, Kamera-Tasten, Gespräch mit Antworten, Häuschen freischalten, Foto, Herzen und Level, begehbares Zuhause). Dazu das Inselleben: Figuren mit gezeichneten Gesichtern, Tasche mit drei Werkzeugen (Gießkanne, Angel, Schaufel), Beete gießen, Garten bepflanzen, Bäume schütteln, Muscheln am Strand, Angeln, Anna beschenken, Sammlung und 16 Stempel (siehe Konzept, Abschnitt 14). Noch offen: echte Kapitel und Fotos, Annas Zettel und Flaschenpost, Musik, Begleitfiguren, Finale.
