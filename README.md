# Sprechfaden

**Diktieren, Gespräche nachhören und Zusagen als Aufgaben mitnehmen.** Version 1.0, deutschsprachige lokale Web-App.

## Start

ZIP vollständig entpacken und **index.html** in einem aktuellen Browser öffnen. Die danebenliegenden Dateien gehören dazu. Alternativ die separate Einzeldatei **Sprechfaden.html** öffnen. Zum Start sind weder Installation noch Anmeldung nötig. Auf kleinen Bildschirmen steckt das Archiv im Menü oben links.

1. **Diktat** für einen Text wählen oder **Besprechung** für ein Gespräch mit Protokoll. „Beispiel öffnen“ lädt ein frei erfundenes Gespräch ohne Ton. Zurücksetzen stellt die ursprünglichen Beispiele wieder her. Eigene Einträge bleiben getrennt.
2. **Aufnehmen** wählen, die Einwilligung aller Beteiligten bestätigen und Mikrofon erlauben. Im Vordergrund lassen. „Pause“ unterbricht das Mitschneiden, das Gerät bleibt verbunden. „Beenden“ schließt das Mikrofon. Alternativ Audio, TXT, SRT oder VTT importieren.
3. **Transkribieren** öffnet die Erkennung für die Aufnahme oder Audiodatei. Für die lokale Variante einmalig das Sprachmodell einrichten. Die Audioaufnahme funktioniert auch ohne Modell.
4. Eine Zeit antippen, um nachzuhören. Direkt in Sprechername und Text schreiben. „Zeit“ ändert Start und Ende. Bei Diktaten zeigt „Text bereinigen“ eine Vorschau. Die Regeln ersetzen beispielsweise „neue Zeile“, „Komma“ und „rot Korrektur blau“. Das persönliche Wörterbuch gilt beim Bereinigen. Der letzte Schritt ist bis zur nächsten Textänderung rückgängig zu machen.
5. Im **Protokoll** Vorschläge mit der Belegstelle vergleichen. „Prüfen & übernehmen“ öffnet die Korrektur. Erst nach „Speichern“ erscheinen Aufgaben und Entscheidungen im Export. Ein beliebiger Abschnitt lässt sich auch direkt als Aufgabe übernehmen.
6. Im Archiv nach einem Stichwort suchen. Ein Treffer springt zum passenden Abschnitt, sofern ein Beleg existiert. Die Suche prüft die eingegebenen Wörter innerhalb eines Eintrags oder eines einzelnen Abschnitts. Sie erzeugt keine freien Antworten.

## Lokale Erkennung und optionale Dienste

**Vosk** läuft im WebAssembly-Worker des Browsers. Unter „Sprachmodelle“ Deutsch (46,5 MB) oder Englisch USA (41,2 MB) auswählen. Nur zur Beschaffung die Verbindung zu alphacephei.com bestätigen und das Original-ZIP herunterladen. Falls der Browser automatisch entpackt, das Originalarchiv behalten. Mit „Vorhandenes ZIP prüfen“ einlesen. Auch eine bereits vorhandene Datei genügt. Größe und SHA-256 werden geprüft. Die App speichert das Modell in IndexedDB. Danach ist die Erkennung im selben Profil und am selben Ursprung ohne Netzwerk möglich. Bei gelöschten Browserdaten das ZIP erneut einlesen.

Zwei getrennte Stereospuren lassen sich einzeln transkribieren. Links und rechts sind Kanalbezeichnungen. Bei gemeinsamem Mikrofon sind die Namen von Hand einzutragen. Es gibt keine biometrische Identifizierung. Zeiten und Wörter können fehlerhaft sein. Sprecherwechsel, Fachbegriffe, Übersprechen und Pausen verdienen besondere Kontrolle.

Drei weitere Wege sind standardmäßig aus. Nur mit informierter Zustimmung nutzen.

- **Browser-Spracherkennung** lässt sich bei der Aufnahme zusätzlich aktivieren, sofern der Browser eine entsprechende Schnittstelle anbietet. Der Browseranbieter kann Ton über das Netz verarbeiten. Sprache Deutsch, nur live, Zeiten geschätzt. Die lokale Tonaufzeichnung läuft unabhängig weiter.
- **whisper.cpp** kann eine vollständige Mono-WAV auf einem eigenen Dienst verarbeiten. Beispiel für einen bereits installierten mehrsprachigen Server mit eigenem Modell `whisper-server --host 127.0.0.1 --port 8080 -m /Pfad/zum/ggml-tiny.bin -l de -nc`. Unter „Transkribieren“ die Option aufklappen und die Übertragung an den lokalen Dienst freigeben. Erwartet wird `POST /inference` mit `verbose_json`.
- **Ollama** kann im Protokoll eine Zusammenfassung vorschlagen. Eigenes lokales Modell vorab bereitstellen, Namen eintragen und die Übermittlung des Transkripts an `http://127.0.0.1:11434/api/generate` bestätigen. Modellantwort prüfen und bei Bedarf bearbeiten. Erst die Übernahme ändert die Zusammenfassung.

Beide Dienste müssen der Herkunft der App Zugriff erlauben. Einen eigenen lokalen Webursprung mit festem Port verwenden, falls der Browser Dateizugriffe blockiert. Keine allgemeine CORS-Freigabe einrichten. Ein lokal erreichbarer Dienst kann Daten speichern oder weiterleiten. Nur vertrauenswürdige Installationen einsetzen. Ohne Dienste stehen lokale Erkennung, regelbasierte Auszüge und Suche zur Verfügung.

## Weitergeben und sichern

„Ausgeben“ bietet TXT, Markdown, WebVTT, SRT, WAV bei vorhandenem Ton und Aufgaben-JSON bei bestätigten Aufgaben. Mit „Kopieren“ Text in eine andere App einfügen. Bei blockierter Zwischenablage den markierten Text manuell kopieren. „Teilen“ erscheint nur bei unterstützter Schnittstelle. Es gibt keine systemweite Tastatursteuerung.

- **arbeitsschritte/1** ist die Übergabe bestätigter Aufgaben. Die ID bleibt über Exporte hinweg gleich. Fristen sind lokale Kalenderdaten oder leer. Priorität 1 ist am höchsten. Das Projekt entspricht standardmäßig dem Aufnahmetitel.
- **sprechfaden/1** ist die eigene Sicherung unter „Einstellungen“. Sie enthält alle gespeicherten Texte, Audio und Wörterbuch. Beispiel, Modelle und Einstellungen sind ausgenommen. Reimport legt Kopien an und bewahrt vorhandene Begriffe. Die Sicherung ist unverschlüsselt. Vertraulich ablegen.
- Das Archiv gehört zum Browserprofil und zum Ursprung. Dateipfade, Browser, private Fenster und lokale Ports können verschiedene Speicherbereiche haben. Vor einem Wechsel sichern. Bei vollem Speicher wird eine Warnung angezeigt. Websitedaten können vom Browser gelöscht werden.
- Im Abstand von ungefähr einer Sekunde wird PCM-Ton gesichert. Nach Tababbruch im Archiv den offenen Stand wählen und eine Kopie öffnen. Der letzte ungesicherte Rest kann fehlen. Eine zweite Bearbeitung derselben Revision erzeugt bei einem Konflikt eine Kopie. Ein geöffnetes Dokument wird bei fremden Änderungen nicht ungefragt ersetzt.

## Grenzen und Bedienung

Die Standardaufnahme ist mono. Bei Audiodateien erfolgt eine Umwandlung zu 16-kHz-PCM mit höchstens zwei Kanälen. WAV enthält diese Arbeitsfassung. Die Quelldatei bleibt unverändert. Browserabhängige Formate, maximal 180 MB Audioimport und zwei Stunden pro Eintrag. Der Browser benötigt Arbeitsspeicher für die dekodierte Datei und das Sprachmodell. Auf mobilen Geräten besser kurze Stücke verwenden. TXT erhält geschätzte Zeiten je Zeile, SRT und VTT übernehmen Zeitmarken. Textimport bis 3 MB, höchstens 5.000 Abschnitte je Eintrag. Gesamtsicherung bis 220 MB PCM und 320 MB JSON. Frühzeitig exportieren.

Strg oder ⌘ mit K öffnet die Archivsuche. Strg oder ⌘ mit Eingabe öffnet im Studio die Einwilligung oder schaltet bei der Aufnahme die Pause um. Escape schließt Dialoge. Einstellungen bieten Erscheinungsbild und erhöhten Kontrast. Die Hilfe zeigt erkannte Browserfunktionen.

Bei verfügbarer WebMCP-Schnittstelle lässt sich **sprechfaden_entwurf** in den Einstellungen für diesen Tab freigeben. Ein Werkzeugaufruf mit `{"text":"Linde am Freitag prüfen"}` öffnet nur eine Vorschau. Erst „Als Diktat speichern“ legt einen Eintrag an. Die Schnittstelle liest weder Archiv noch Mikrofon aus. Widerruf in den Einstellungen oder Neuladen beendet die Freigabe.

[Prüfergebnisse](PRUEFUNG.md) · [Quellen und Lizenzen](THIRD_PARTY.md) · [Privates Projektziel auf GitHub](https://github.com/GodModeAI2025/sprechfaden)
