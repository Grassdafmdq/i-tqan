# Itqan
Koran-App zum Lesen, Verstehen und Auswendiglernen, auf Deutsch und Englisch. Statische Web-App ohne Build-Schritt, installierbar auf Handy und Computer, funktioniert nach dem ersten Öffnen auch offline.

**Installieren:** Seite auf dem Handy öffnen, dann „Zum Home-Bildschirm“ (iPhone, Safari) oder „App installieren“ (Android, Chrome).

**Lokal starten:** `python3 -m http.server` in diesem Ordner, dann `http://localhost:8000`.

## Aufbau
- `js/core.js` Daten, Speicher, Lernplan · `js/app.js` Ansichten · `js/verse.js` Versseite · `js/lesson.js` Lektionen · `js/plan.js` Tagesplan und Khatma
- `js/words.js` Wort für Wort, Tadschwid · `js/player.js` Rezitation, Hör-Schleife · `js/reciters.js` Liste der Rezitatoren · `js/mark.js` mitlaufende Füllung der Buchstaben (Zeiten in `data/wt/`) · `js/match.js`, `js/voice.js` Vorsagen
- `js/pwa.js`, `sw.js` Installation und Offline-Betrieb. Bei Änderungen in `data/` oder `fonts/` die Nummer von `DATA` in beiden Dateien erhöhen.
- `data/` JSON, mit gzip gepackt (außer `meta.json`)

## Khatt, die Kalligrafie-App
Eigenständige App im Ordner `kalligrafie/`: **https://grassdafmdq.github.io/i-tqan/kalligrafie/** (auf dem Handy öffnen und „Zum Home-Bildschirm“ oder „App installieren“). Setzt arabischen Text automatisch in Formen oder lässt frei zeichnen.
- `js/text.js` Schriften, Umrisse mit HarfBuzz, Dehnung · `js/kufi.js` Buchstaben des Quadrat-Kufi · `js/shapes.js` Formen · `js/layout.js` Anordnung · `js/paint.js` Farben, PNG und SVG · `js/app.js` Oberfläche
- `js/previews.js` enthält das Wort خط in jeder Schrift; bei einer neuen Schrift dort ergänzen. Neue Schriften zusätzlich in `STYLES` und in `sw.js` eintragen.
- Schriften und Lizenzen: `kalligrafie/fonts/LIZENZEN.md`
- Icon: das Wort خط in den unveränderten Buchstaben von Aref Ruqaa (arabischer Teil von dem Kalligrafen Abdullah Aref, OFL), nur eingefärbt. Kein KI-Bild.

## Klammer, die App zum Programmierenlernen
Eigenständige App im Ordner `klammer/`: **https://grassdafmdq.github.io/i-tqan/klammer/** (auf dem Handy „Zum Home-Bildschirm“ oder „App installieren“, am PC das Installieren-Zeichen in der Adressleiste). Python, C++, Luau und Web in 310 Leveln, davon 56 Prüfungen. Alle Programme laufen direkt im Browser.
- Kurse: `kurs/*.md`, jedes Level mit Erklärung, Beispiel, Frage, Aufgabe, Musterlösung und Prüfregeln (Format: `kurs/FORMAT.md`) · `kurs/spick.md` Spickzettel und Wörterbuch
- `engine/` lässt die Programme laufen: `py.js`, `cpp.js` und `cpprun.js`, `lua.js`, dazu eigene Nachbauten von pygame, turtle, ursina (`engine/py/`), raylib (`raylib.h`) und der Roblox-Welt (`roblox.luau`)
- `js/pruef.js` prüft Lösungen · `js/feld.js` Ergebnisfeld · `js/buehne.js` und `js/drei.js` 2D und 3D · `js/web.js` Webseiten · `js/ueben.js` Wiederholen · `js/app.js` Oberfläche
- Nach jeder Änderung an Kursen oder `engine/`: `cd klammer && node tools/pruefen.mjs py cpp lua web --schreib --bild` (braucht Playwright). Prüft jede Musterlösung, schreibt die Vergleichswerte nach `kurs/soll.json` und die Vorschaubilder nach `bild/`.
- Neue Dateien in `sw.js` eintragen und dort `V` hochzählen, bei Änderungen in `vendor/` auch `GROSS`.
- Fremde Bausteine und Lizenzen: `klammer/vendor/LIZENZEN.md`
- Icon: die Zeichen `{;}` aus JetBrains Mono (OFL), nur eingefärbt. Kein KI-Bild.

## Quellen
- Korantext und Schriften: König-Fahd-Komplex, Medina. Übersetzungen: Frank Bubenheim und Nadeem Elyas, Saheeh International. Der ganze Koran zusätzlich in eigener Übersetzung von Claude, nicht von Gelehrten geprüft.
- Tafsire und Hadithe werden in der App automatisch mit dem freien Google-Übersetzer übersetzt (inoffizielle Schnittstelle, ohne Schlüssel)
- Datensätze: fawazahmed0/quran-api, fawazahmed0/hadith-api, spa5k/tafsir_api, alquran.cloud, quran.com, Quranic Arabic Corpus
- Rezitationen werden von everyayah.com und mp3quran.net geladen und liegen nicht in diesem Repository.
- Wort-Zeitmarken: [cpfair/quran-align](https://github.com/cpfair/quran-align), Lizenz CC BY 4.0, für diese App umgeformt. Für al-Luhaidan durch eigenen Abgleich mit der Aufnahme von al-Husari berechnet
- Schriften Readex Pro und Noto Naskh Arabic: SIL Open Font License

Die Rechte an Texten, Übersetzungen, Tafsiren und Aufnahmen liegen bei ihren Urhebern.
