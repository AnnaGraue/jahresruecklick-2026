# Insel 2026 – Spielkonzept

## Die Idee in einem Satz
Meine Insel ist mein Jahr: Ich laufe einen Pfad durch zwölf Monatsbereiche, entdecke an jeder Station, was ich erlebt habe, sammle Stempel – und am Ende zeigt mir das Museum, wie viel das alles war.

## Kern-Schleife
1. Laufen (Tippen auf den Boden = hinlaufen; optional virtueller Joystick).
2. Station entdecken: Ein Wahrzeichen leuchtet/funkelt, wenn ich nah bin.
3. Interagieren: Sprechblase mit Datum, Titel, Highlights → Stempel „klatscht“ in den Reisepass.
4. Weiter zum nächsten Monat; die Jahreszeit ändert sich sichtbar.

## Die Insel (Aufbau)
- Runde Insel, Pfad im Uhrzeigersinn: Januar beginnt links vom Hafen, Dezember endet vor dem Hafen.
- **Mitte: Zuhause (Mannheim)** – Haus mit rotem Dach. Hier starten Spiel und jeder Besuch. Lokale Highlights (`kind: lokal`) stehen als kleine Objekte rund ums Haus, sortiert nach Monat.
- **Monatsbereiche**: Bodenfarbe, Bäume und Partikel passend zur Jahreszeit; ein Holzschild mit dem Monatsnamen am Eingang.
- **Reiseziele** (`places` mit `landmark`): als Wahrzeichen im jeweiligen Monatsbereich. Bei mehreren Besuchen (Berlin, Amsterdam) steht das Wahrzeichen im Monat des ersten Besuchs, später gibt es kleine Wegweiser dorthin.
  - Berlin → Fernsehturm mit blinkendem Licht
  - Amsterdam & Haarlem → Windmühle mit drehenden Flügeln
  - Stuttgart → pochendes Herz (Leah vor ihrer Weltreise)
  - Karlsruhe → Ruderboot am Teich (Arons Wettkampf) + Notenschlüssel (Konzert)
  - München → Discokugel (Events mit Daniel)
  - Genf → Zelt mit Fähnchen (Camping mit Hadi)
  - Chemnitz & Moosheim → Lagerfeuer
  - Barcelona & Girona → Palme mit Sonne, dazu ein Geburtstagskuchen
  - Dubrovnik → Segelboot am Strand
  - Zürich → verschneiter Berg („Du bist hier“, Stand heute)
  - Frankreich → Feuerwerk am Hafen (Silvester, „kommt noch“)
- **Hafen**: Steg mit Boot; von hier „Reise im Zeitraffer“ (Kamera fliegt alle Stationen ab, wie im Web-Journal).
- **Museum**: Jahresrückblick als Ausstellung (Zahlen als Exponate: 10 Orte, 5 Länder, 13.970 km, 138 Trainings, 43 Mentoring-Sessions, Stempelwand).
- **Herzbank** (Dezember-Bereich): Clemens, zusammen seit 2.11.2026.
- **Stiller Ort** (kleiner Hügel mit zwei Laternen): für Tom & Lars und den Hörsturz. Ruhige Musik, keine Punkte. Erst nach meiner Freigabe bauen.

## Figuren
- **Ich**: eigene Spielfigur (rundlich, große Augen, Rucksack). Später Kleidung je Jahreszeit.
- **Freund:innen** Paul, Moritz, Lara, Richard: eigene, originale Inselbewohner, die herumlaufen und bei Ansprache einen kurzen Satz sagen (Texte frage ich bei mir ab bzw. trage ich selbst ein).
- Keine Figuren aus anderen Spielen.

## Bedienung & UI
- Hochformat, Daumen-freundlich: große Buttons unten, nichts Wichtiges in den oberen 60 px (Notch).
- Oben: Monatsanzeige + Mini-Zeitleiste (12 Segmente), gesammelte Stempel.
- Reisepass-Button: aufgeschlagenes Pass-Doppelblatt mit allen Stempeln (Formen: Kreis, Rechteck, Sechseck; leicht gedreht).
- Sprechblase: Tippen = Text sofort ganz zeigen, nochmal Tippen = weiter. Gedrückt halten = Zeitraffer pausieren.
- Einstellungen: Ton an/aus, Musik leiser, Bewegung reduzieren (respektiert `prefers-reduced-motion`).

## Daten
`data/journal-2026.json`:
- `places`: Orte mit lon/lat, Land, `landmark`-Beschreibung.
- `items`: Erlebnisse mit `start`, `end`, `title`, `text`, `kind` (reise, konferenz, lokal, meilenstein, schwer), `place` (oder null), `soon` (liegt noch vor mir).
- `people`, `stats`, `timeHours`.
Neue Jahre kommen als weitere Datei dazu; das Spiel soll mehrere Jahre als mehrere Inseln unterstützen (später).

## Roadmap (Meilensteine)
- **M0 – Grundgerüst**: Vite/React/R3F/PWA-Setup, Toon-Licht, leere Insel mit Wasser, Rolling-Log-Kamera, 60 fps auf dem iPhone.
- **M1 – Vertical Slice (Januar)**: Spielfigur läuft per Tippen, Haus in der Mitte, Januar-Bereich mit Schnee, Berlin-Fernsehturm als Station, Sprechblase mit Schreibmaschinen-Text + Blip-Sound, erster Stempel. → Erst wenn das richtig schön ist, weiter.
- **M2 – Alle Monate**: 12 Bereiche, Jahreszeiten, alle Stationen und Wahrzeichen aus den Daten.
- **M3 – Reisepass & Museum**: Pass-Ansicht, Stempel-Animation, Museum mit Zahlen.
- **M4 – Menschen**: Freund:innen als Bewohner, Herzbank, stiller Ort (nach Rückfrage).
- **M5 – Zeitraffer & Feinschliff**: Hafen-Reise, Tageszeit, Musik, Partikel, Haptik.
- **M6 – Fotos**: pro Station eigene Fotos (Bilderrahmen an der Station / im Museum).
