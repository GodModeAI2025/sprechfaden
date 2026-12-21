# Quellen und Lizenzen

Sprechfaden 1.0. Die Oberfläche, die Bedienung und die Texte wurden eigens entwickelt. Als inhaltliche Referenz diente [Eintrag 2 im Produktivitätsvergleich](https://wisprflow.ai/notetaker/best-productivity-apps-for-entrepreneurs). Es werden keine Wispr-Assets eingebunden.

## Lokale Laufzeit

- [vosk-browser 0.0.8](https://www.npmjs.com/package/vosk-browser/v/0.0.8) von Ciaran O’Reilly, [Quellprojekt](https://github.com/ccoreilly/vosk-browser). Apache License 2.0, siehe [Lizenztext](vendor/Apache-2.0.txt). In vendor/vosk.js steckt der aus dem eingebetteten Worker extrahierte Emscripten-Loader einschließlich WASM, neu als Zeichenkette verpackt. Weitere Copyright- und Lizenzangaben stehen in [NOTICE](vendor/NOTICE.txt). Der ursprüngliche Download- und Worker-Code ist durch die eigene lokale Verarbeitung in sound.js ersetzt. Grundlage ist [Vosk API](https://github.com/alphacep/vosk-api), Copyright Alpha Cephei Inc., mit [Kaldi](https://github.com/kaldi-asr/kaldi) und OpenFst, Apache 2.0.
- [fflate 0.8.4](https://github.com/101arrowz/fflate), Copyright Arjun Barrett, [MIT](vendor/fflate-LICENSE.txt). Unveränderter UMD-Code als Zeichenkette für das Entpacken des geprüften Modellarchivs im Worker.
- [Vosk-Sprachmodelle und Lizenzangaben](https://alphacephei.com/vosk/models) von Alpha Cephei. Beide optionalen Modelle stehen unter Apache 2.0 und sind nicht Bestandteil dieser Ausgabe. Die ZIP-Dateien enthalten ihre eigenen Lizenztexte.

| Modell | Byte | SHA-256 |
| --- | ---: | --- |
| vosk-model-small-de-0.15 | 46499967 | b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43 |
| vosk-model-small-en-us-0.15 | 41205931 | 30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498 |

## Schnittstellen

- [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet), [MediaDevices](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) und [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).
- [whisper.cpp Server](https://github.com/ggml-org/whisper.cpp/tree/master/examples/server) und [Ollama generate](https://docs.ollama.com/api/generate). Getrennt einzurichtende optionale Dienste mit eigenen Lizenzen. Keine Einbindung in die Auslieferung.
- [Chrome WebMCP Imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api) für die optionale Entwurfsvorschau.
