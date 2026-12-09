# Werbe-Videos neu erzeugen

1. `node marketing/capture.cjs <B> <H> <dpr> <de|en> <name>` – nimmt echte Spielszenen Bild für Bild auf (braucht den lokalen Server auf Port 8793).
   Hochkant: `432 768 2.5`, Feed 4:5: `432 540 2.5`, Quer: `1280 720 1.5`; Name z. B. `v-de`, `f-en`, `l-de`.
2. `python3 marketing/music.py 16 track30.wav` (30 s) bzw. `8 track15.wav` (15 s) – eigene Musik, 128 BPM.
3. `python3 marketing/compose.py <v|f|l> <de|en> <15|30>` – Schnitt im Takt, Texte, Abspann, Ton auf −14 LUFS.
   `CLEAN=1` davor: reines Gameplay ohne Texte.
