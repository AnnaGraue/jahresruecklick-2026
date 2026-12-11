# Insel 2026 – Projektregeln für Claude Code

Ein gemütliches 3D-Handyspiel, in dem ich (Anna) mein Jahr 2026 als eigene Insel erkunde.
Ziel: An müden Tagen sehen, wie viel Schönes ich erlebt habe. Gefühl: warm, verspielt, stolz, nie bewertend.

Lies vor jeder größeren Aufgabe `docs/GAME_DESIGN.md`. Alle Inhalte kommen aus `data/journal-2026.json`.

## Technik (fest)
- Vite + TypeScript + React + **React Three Fiber** + `@react-three/drei`; Zustand für den Spielzustand.
- Als **PWA** (`vite-plugin-pwa`): auf dem iPhone über „Zum Home-Bildschirm“ installierbar, Hochformat zuerst.
- Kein Backend. Fortschritt (gesammelte Stempel, Einstellungen) in `localStorage`, immer mit try/catch.
- Ziel: flüssige 60 fps auf einem iPhone der letzten 4 Jahre. Budget: < 150 Draw Calls, < 300k Dreiecke, Texturen ≤ 1024 px, Modelle als `.glb` (Draco/meshopt komprimiert), `instancedMesh` für Bäume/Blumen/Steine.
- Keine Login-, Tracking- oder Analytics-Bibliotheken.

## Look & Feel (Stil inspiriert von gemütlichen Insel-Spielen, aber komplett eigen)
- Weiche Toon-Optik: `MeshToonMaterial` oder eigener Gradient-Shader, runde Formen, satte Pastellfarben, weiche Schatten.
- **„Rolling Log“-Kamera**: leicht geneigte Verfolger-Kamera; der Horizont krümmt sich nach hinten weg (Vertex-Shader-Biegung der Welt abhängig von der Distanz zur Kamera).
- Jahreszeiten pro Monatsbereich: Schnee (Dez–Feb), Kirschblüten (Mär–Mai), Sommergrün (Jun–Aug), Herbstlaub (Sep–Nov). Partikel: Schnee, Blütenblätter, Blätter, Glühwürmchen nachts.
- Tageszeit folgt der echten Uhrzeit (Morgen/Tag/Abend/Nacht-Himmel).
- UI: cremefarbene, stark abgerundete Sprechblase mit orangem Namensschild (schräg), Schreibmaschinen-Text, hüpfendes Dreieck „weiter“. Schriften: **Fredoka** (Titel/Dialog) + **Nunito** (Text).
- Dialog-Sound: kurze, gepitchte Silben-„Blips“ pro Buchstabe (eigene Synthese mit Web Audio, keine fremden Samples).
- Jede Interaktion bekommt Feedback: Squash-and-Stretch, kleine Partikel, Sound. Nie etwas ohne Animation erscheinen lassen.
- Palette: Meer #3b8fe3, Wiese #8fd16a, Gold #ffd23f, Koralle #ff4f6d, Creme #fff8e4, Holz #c98b4a, Text braun #6b5434.

## Harte Regeln
- **Keine Inhalte von Nintendo oder Animal Crossing**: keine Figuren, Modelle, Texturen, Logos, Schriften, Musik, Sounds oder Namen. Nur den allgemeinen gemütlichen Stil aufgreifen. Alle Figuren sind eigene Designs.
- Nur Assets mit klarer Lizenz (siehe `docs/ASSETS.md`); Quelle + Lizenz jedes Assets in `public/assets/CREDITS.md` eintragen.
- Private Daten: Das Repo bleibt **privat**. Eine öffentliche Online-Version nur nach Rückfrage bei mir (dann mit Passwort-Schutz oder ohne die privaten Einträge).
- Einträge der Art `schwer` (z. B. Hörsturz) und das Thema Tom & Lars: leise und respektvoll darstellen, nie mit Punkten, Konfetti oder Witzen.
- Texte im Spiel auf Deutsch, Du-Form, warm und kurz (max. 2 Zeilen pro Sprechblase).

## Arbeitsweise
- Erst planen (Plan Mode), dann in kleinen Meilensteinen bauen (siehe Roadmap in `docs/GAME_DESIGN.md`). Nach jedem Meilenstein: läuft, ist committed, kurze Zusammenfassung für mich.
- Nach jeder sichtbaren Änderung selbst prüfen: Dev-Server starten, mit Playwright im iPhone-Format (390×844) Screenshots machen und anschauen, Konsole auf Fehler prüfen.
- Testen auf meinem iPhone: `npm run dev -- --host`, dann die Network-URL im selben WLAN öffnen.
- Bei Geschmacksfragen (Farben, Figuren, Texte über echte Menschen) mich fragen, statt zu raten.
- Code: kleine Komponenten, Daten nie hart codieren, sondern aus `data/journal-2026.json` lesen, damit 2027 einfach dazukommt.
