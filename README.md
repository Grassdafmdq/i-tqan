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
Eigenständige App im Ordner `kalligrafie/`. Gestaltet arabische Kalligrafien aus Ebenen: Text, Rahmen, Ornamente, Bilder und Federstriche. Startet mit fertigen Vorlagen, speichert als PNG und SVG.
- `js/text.js` Schriften, Umrisse mit HarfBuzz, Dehnung · `js/kufi.js` Buchstaben des Quadrat-Kufi · `js/shapes.js` Formen · `js/layout.js` Anordnung, darunter Istif · `js/ornaments.js` Rahmen, Motive, Zeichen, Muster · `js/paint.js` Farben und Federstriche · `js/doc.js` Ebenen, Effekte, Ausgabe als Canvas und SVG · `js/templates.js` Vorlagen · `js/app.js` Oberfläche
- Neue Dateien in `js/` auch in `sw.js` eintragen und dort `V` erhöhen, sonst fehlen sie ohne Internet.
- `js/previews.js` enthält das Wort خط in jeder Schrift; bei einer neuen Schrift dort ergänzen. Neue Schriften zusätzlich in `STYLES` und in `sw.js` eintragen.
- Schriften und Lizenzen: `kalligrafie/fonts/LIZENZEN.md`
- Icon: das Wort خط in den unveränderten Buchstaben von Aref Ruqaa (arabischer Teil von dem Kalligrafen Abdullah Aref, OFL), nur eingefärbt. Kein KI-Bild.

## Quellen
- Korantext und Schriften: König-Fahd-Komplex, Medina. Übersetzungen: Frank Bubenheim und Nadeem Elyas, Saheeh International. Der ganze Koran zusätzlich in eigener Übersetzung von Claude, nicht von Gelehrten geprüft.
- Tafsire und Hadithe werden in der App automatisch mit dem freien Google-Übersetzer übersetzt (inoffizielle Schnittstelle, ohne Schlüssel)
- Datensätze: fawazahmed0/quran-api, fawazahmed0/hadith-api, spa5k/tafsir_api, alquran.cloud, quran.com, Quranic Arabic Corpus
- Rezitationen werden von everyayah.com und mp3quran.net geladen und liegen nicht in diesem Repository.
- Wort-Zeitmarken: [cpfair/quran-align](https://github.com/cpfair/quran-align), Lizenz CC BY 4.0, für diese App umgeformt. Für al-Luhaidan durch eigenen Abgleich mit der Aufnahme von al-Husari berechnet
- Schriften Readex Pro und Noto Naskh Arabic: SIL Open Font License

Die Rechte an Texten, Übersetzungen, Tafsiren und Aufnahmen liegen bei ihren Urhebern.
