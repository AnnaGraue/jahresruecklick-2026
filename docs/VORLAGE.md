# Ein zweites Spiel auf dieser Grundlage

Kurze Anleitung für eine neue Sitzung, die aus „Unsere Insel“ ein Spiel für einen anderen Menschen macht (zum Beispiel für Annas Bruder).

## Vorgehen

1. Neues, privates Repo anlegen und den Stand von „Unsere Insel“ hineinkopieren (ganzes Repo, nicht nur `src/gift`). Das Spiel für Clemens bleibt in seinem eigenen Repo unberührt.
2. Alle privaten Inhalte von Clemens entfernen, bevor etwas Neues dazukommt: `data/unsere-insel/*.json` leeren bis auf das Gerüst, `public/unsere-insel/fotos/` leeren.
3. Erst die Inhalte sammeln (Stationen, Menschen, Fotos, Tonfall), dann umbauen. Bei Texten über echte Menschen immer Anna fragen.

## Was Inhalt ist und was Technik

| Inhalt (wird neu gemacht) | Wo |
|---|---|
| Alle Texte, Sätze, Briefe, Wünsche, Pläne, Levelnamen | `data/unsere-insel/spiel.json` |
| Stationen, Erinnerungen, Fragen, Fotos je Station | `data/unsere-insel/2026.json`, Fotos in `public/unsere-insel/fotos/` |
| Aussehen der Figuren (Haare, Kleidung, Farben) | `spiel.json` → `spieler`, `anna`, `personen[].look`; Bauteile in `Figure.tsx`, `hair.ts`, `face.ts` |
| Orte auf der Insel (Lage, Häuser, Gegenstände) | `quarters.ts` (Lage und Stücke), `Quarters.tsx` (Bauformen), `Rooms.tsx` (Innenräume) |
| Orte in der Ferne | `vorfreude.ts`, `Vorfreude.tsx` |
| Minispiele je Station | `ui/Games.tsx`, Aufruf in `actions.ts` |

Technik, die gleich bleiben kann: Welt und Wege (`world.ts`), Kamera, Steuerung, Himmel und Wetter, Garten, Angeln, Fundstücke, Reisekasse, Karte, Album, Musik und Töne.

## Was für ein Geschwister-Spiel anders sein muss

Das Spiel ist als Liebesgeschichte gebaut. Für einen Bruder müssen diese Teile raus oder umgedeutet werden:

- Aktionen zu zweit: Kuss, Hand in Hand, Umarmen (`store.ts` → `DUO`, `actions.ts`). Bleiben können: Reden, Schenken, Hinsetzen, Tanzen, Selfie, Kopfstand.
- Levelnamen („Total verknallt“ …), Liebesbriefe, Tageswünsche mit Kuss, Sätze mit Kosenamen: alles in `spiel.json`.
- Herzen als Währung: können bleiben (Herz = Zuneigung) oder zu Sternen werden (`ui/Icons.tsx`, `ui/Hud.tsx`, `Trail.tsx`).
- Die Wohnung als Zuhause, die Pläne „für uns“ und die Vorfreude-Orte sind sehr persönlich und brauchen neue Ideen.

## Technisches zum Umbenennen

- Speicherstand: `store.ts` → `name: 'unsere-insel'` ändern, sonst teilen sich zwei Spiele unter derselben Adresse einen Spielstand.
- Pfade `data/unsere-insel` und `public/unsere-insel` stehen in `story.ts`; Titel und Symbole in `unsere-insel.html` und `vite.gift.config.ts`.
- Regeln aus `CLAUDE.md` gelten weiter (keine fremden Spiel-Inhalte, Repo privat, Budget für Handys, Tests mit Playwright).
