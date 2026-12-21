# Sprechfaden 1.0 · Prüfbericht

Lokale Prüfung am 21. Dezember 2026 mit Node 24, Playwright 1.66.0, Chromium 160.0.8195.19 und WebKit 27.2 auf macOS. Isolierte Browserkontexte, nacheinander, mit lokalem Dateiursprung und lokalem HTTP-Server auf einem automatisch vergebenen Port. Kein Cloudkonto, kein realer Gesprächsinhalt, kein externer Transkriptionsdienst. Die ZIP-Datei enthält die SHA-256-Werte der ausgelieferten Dateien.

## Belege

| Ziel | Probe und beobachtete Wirkung |
| --- | --- |
| Leerer Start und Beispiele | Leeres Archiv. Geänderten Beispieltitel zurückgesetzt. Keine Übernahme ins Archiv. |
| Layout und Bedienung | Studio in Hell und Dunkel bei 1360 × 920, zusätzlich 320 × 680, 390 × 844 und Querformat 740 × 340. Screenshots angesehen. Horizontale Breite automatisch kontrolliert. Auf 320 Pixeln das Umbrechen der Protokollüberschrift korrigiert, im Querformat Aufnahmebedienung neben die Welle gesetzt. Archiv per Tastatur, Menü und Escape sowie Kontrastumschaltung geprüft. |
| Modelle | Ohne Bestätigung ist der Herstellerdownload gesperrt. Auswahl beider Sprachen, falsches Modell abgewiesen, offizielles deutsches ZIP anhand Größe und SHA-256 eingelesen, nach Offline-Neuladen erneut für echte Transkription verwendet und entfernt. Das Hersteller-ZIP wurde vorab getrennt beschafft. Kein unbeaufsichtigter Download aus der App. |
| Ton zu Text | Die deutsche synthetische Probe unten ergab über Vosk in beiden Browsern dieselben Wörter und Abschnittsgrenzen. Links und rechts wurden getrennt erkannt. Zweite Zeitmarke gestartet, Playerposition und laufende Wiedergabe geprüft. |
| Aufnahme | Ohne Zustimmung kein Start. Chromium mit Dateieingabe als simuliertem Mikrofon. WebKit mit synthetischem Web-Audio-Medienstream und ersetztem getUserMedia. Pause mit stehender Aufnahmezeit, Fortsetzen, Stoppen, WAV, erneute Erkennung, bearbeitete Zusage, verantwortliche Teststimme, Suche und Aufgabenexport. |
| Absturzsicherung | Zweiten Tab bei laufender Aufnahme ohne regulären Stopp geschlossen. Offenen Stand als Kopie wiederhergestellt und WAV mit mindestens zwei Sekunden gesichertem Ton heruntergeladen. Dies simuliert einen Tabverlust. Stromausfall, Prozessabsturz und ein tatsächliches Speicherlimit sind nicht abgedeckt. |
| Diktat | TXT mit „ähm lese insel komma morgen punkt“ importiert, Wörterbuchregel eingetragen. Ergebnis „Leseinsel, morgen.“ und Rücknahme bis zum ursprünglichen Text überprüft. |
| Protokoll | Entscheidungs- und Aufgabenvorschlag aus synthetischem Text übernommen. Im Test ergab „Garten prüft den Zugang bis 2027-01-19.“ die verantwortliche Rolle Garten und das Datum 2027-01-19. Notiz ergänzt, Aufgabe abgehakt. Beleg über „Zugang“ im Archiv geöffnet. |
| Export | Echte Browserdownloads für TXT, Markdown, SRT, WebVTT, WAV, arbeitsschritte/1 und Sicherungs-JSON. Formatschlüssel, Aufgabenschema, Frist, Verantwortliche, Erledigt-Status, Untertitelzeiten und WAV-Header überprüft. WebKit meldete erfolgreichen Zwischenablagezugriff, Chromium zeigte im Testprofil die manuelle Kopierauswahl. |
| Wiederherstellung | Sicherung in ein neues leeres Profil eingelesen. WAV bytegleich und Aufgaben-JSON einschließlich stabiler ID identisch. Manipulierte Sicherung mit 31. Februar zurückgewiesen. |
| Schutz und Konflikte | TXT mit einem HTML-Tag blieb reiner Text. Ungültiges SRT mit negativem Intervall abgelehnt. Zwei Tabs bearbeiteten denselben Eintrag. Der zweite Tab erhielt eine Konfliktkopie. Aus beiden Fassungen getrennt heruntergeladene Texte A und B blieben erhalten. |
| Eigener Dienst | Tatsächlicher, nur für den Test gebauter whisper.cpp-Server 1.8.2 auf 127.0.0.1:8080, CPU, mehrsprachiges ggml-tiny.bin. Übermittlung erst nach Zustimmung. In einem Vorlauf war die Folgetranskription unvollständig. Der Dienst erhält nun no_context. Er lieferte danach wieder alle drei Sätze. |
| Optionales Sprachmodell für den Auszug | Ollama-Schnittstelle in Chromium über lokal abgefangene HTTP-Anfrage mit Testantwort. Ohne Zustimmung keine Anfrage. Nutzlast, Vorschau und explizite Übernahme geprüft. Kein laufendes Ollama-Modell zur Bewertung der Zusammenfassungsqualität verwendet. |
| WebMCP | Chromium mit experimentellen Webplattform-Funktionen. Echte Browser-API, ohne KI-Agent und ohne WebMCP-Testdouble. Vor Freigabe war die Werkzeugliste leer. Nach Freigabe im Tab fand document.modelContext.getTools() das Werkzeug sprechfaden_entwurf. executeTool mit {"text":"Linde am Freitag prüfen"} lieferte {"status":"Vorschau geöffnet"} als JSON-Text. Die sichtbare Vorschau wurde erst per Schaltfläche als Diktat gespeichert. Nach Widerruf war das Werkzeug aus der Liste entfernt. WebKit bot die Schnittstelle nicht an. |

## Sprachprobe mit Zeitbezug

Die macOS-Stimme Anna sprach die Testdatei mit 152 Wörtern pro Minute und eingesetzten Pausen. FFmpeg erzeugte 16-kHz-PCM und trennte die Stimme bei fünf Sekunden auf zwei Kanäle. Gesamtdauer etwa 11,68 Sekunden. Die Wiedergabe wurde im Browser an der zweiten Fundstelle angesteuert. Es gab keine vorgefertigten Untertitel für die Erkennung.

| Beginn – Ende | Kanal | Tatsächlicher Vosk-Text |
| --- | --- | --- |
| 0,03 – 3,57 s | Links | guten morgen wir haben heute eine wichtige besprechung |
| 5,37 – 8,16 s | Rechts | wir treffen uns morgen um zehn uhr im garten |
| 9,45 – 11,46 s | Rechts | vielen dank und auf wiedersehen |

Der kurze Aufnahmeversuch mit absichtlich unterbrochenem Eingang enthielt je nach Lauf Wortfehler, etwa „stellung“ am Ende einer abgeschnittenen Äußerung. Die Kanalprüfung nutzt eine Stimme mit bekannten Abschnitten. Daraus folgt keine Aussage über automatische Personenidentifikation, Erkennungsqualität in echten Räumen oder paralleles Sprechen.

## Reproduktion im Quellprojekt

- Node 24 mit `node tests/core.cjs` für Parser, Korrekturen, Datumsregeln, JSON und negative Prüffälle.
- Playwright 1.66.0 in `.work/node_modules` mit passenden Browsern bereitstellen. Temporäres Verzeichnis unter `.work/tmp` wählen. `zsh tests/fixtures.sh` erzeugt synthetische Dateien mit lokalem say und FFmpeg. Modellarchive gemäß THIRD_PARTY.md als `.work/de.zip` und `.work/en.zip` ablegen.
- `node tests/run.cjs` startet die serielle Browserprüfung an beiden Ursprüngen. Optional prüft `WHISPER=1` einen zuvor eigens gestarteten lokalen Testserver. Keine Kontodaten verwenden.
- `python3 tests/package.py` erzeugt die HTML-Einzeldatei und das ZIP, prüft die CRC und vergleicht alle entpackten Nutzdateien mit der Quelle. `node tests/options.cjs` prüft ergänzende Fälle aus der entpackten Ausgabe.
- Prüfgrenzen bleiben echte Geräte und Mikrofone, Hintergrundbetrieb eines Mobilgeräts, lange Besprechungen, alle Codecvarianten, Assistenztechnik, eine formale Barrierefreiheitsprüfung, echte Freigabe an externe Apps und der Live-Betrieb von Browser-Spracherkennungsdiensten. Deren Vorhandensein im Browser ist keine Zusicherung erfolgreicher Erkennung.

## Nachtests der Ausgabe

Alle vier vollständigen Läufe von tests/run.cjs bestanden, jeweils mit Downloads, Tababbruch, Wiederherstellung und Neuladen im Offline-Modus. Bei HTTP lief ein Service Worker. Bei geöffneten Dateien kamen alle Ressourcen von der Platte. Unter Chromium mit file-Ursprung griff bei der Aufnahme der ältere ScriptProcessor-Fallback. Das Schließen des Testtabs hinterließ in allen vier Fällen einen wiederhergestellten Mono-WAV-Download mit 65.580 Byte.

Nach Entpacken lief die eigenständige index.html in Chromium und WebKit zusätzlich von Anfang an offline. Die zweite synthetische Probe wurde mit dem englischen Vosk-Modell erkannt. Dabei wurde „at ten“ zu „and ten“. Ausgewählte und abgelegte Dateien, Abbruch der Erkennung, direkte Aufgabenübernahme, Prioritätsgrenzen, Löschen, manuelle Entscheidung und das Verhalten bei gesperrtem Speicher und verweigertem Mikrofonzugriff wurden geprüft. Die zusätzliche Einzeldatei Sprechfaden.html bestand den deutschen Durchlauf in Chromium und die englische Offline-Probe in WebKit. Keine HTTP-Anfragen im Offline-Optionstest.

Für Browser-Spracherkennung und Teilen verwendete der Optionstest ausdrücklich Testdoubles. Die Browseranbindung verarbeitete den eingespeisten Text, die simulierte Freigabe erhielt die manuelle Entscheidung. Ein echter Sprachdienst und eine Übermittlung an eine andere App wurden nicht ausgelöst. Die simulierten Eingabegeräte belegen keine Hardwarefreigabe. Die Tests ersetzen keine vollständige Prüfung aller Geräte-, Rechte-, Speicher- und Fehlerzustände.
