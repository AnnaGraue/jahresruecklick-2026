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
