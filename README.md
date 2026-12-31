# Segment-Uhr und Pointer

Eine Uhr mit Siebensegment-Ziffern, die jede Minute umgebaut wird: Eine kleine Figur versetzt die Segmente von Ziffer zu Ziffer.
Dasselbe Gerät weckt morgens, zählt beim Arbeiten als Pomodoro-Timer mit und wird auf Knopfdruck zum Bluetooth-Pointer für Vorträge.

Entstanden auf dem 40. Chaos Communication Congress (**40C3**), 27. bis 30. Dezember 2026.

![Die Uhr zeigt 10:00, der Zauberer Magister Nibble und seine Klone setzen die letzten Segmente ein](docs/images/vorschau-uhr.png)

**Website:** <https://rdmueller.github.io/segment-uhr/>

- [Simulation im Browser](https://rdmueller.github.io/segment-uhr/simulation/index.html): läuft ohne Gerät, Wischen wechselt die Figur
- [Präsentation](https://rdmueller.github.io/segment-uhr/praesentation/deck.html): erklärt die Architektur in elf Minuten. Die Stimme ist
  KI-generiert (Ralf ex Machina, ElevenLabs).
- [Handbuch](https://rdmueller.github.io/segment-uhr/handbuch/handbuch.html)
- [Spezifikation](https://rdmueller.github.io/segment-uhr/spec/chapters/01_ueberblick.html)
- [Architektur nach arc42](https://rdmueller.github.io/segment-uhr/arc42/chapters/01_introduction_and_goals.html)

## Hardware

Waveshare ESP32-S3-Touch-LCD-3.49, Fassung V2: Farbdisplay mit 640 x 172 Punkten, Touch, Lagesensor und Lautsprecher.

## Quellcode

Hier liegt die fertige Website mit dem Code der Simulation. Der Quellcode der Firmware ist noch nicht öffentlich.

## Idee und Vorbild

Die Idee, dass eine kleine Figur eine Siebensegment-Uhr umbaut, stammt von der [Sulphon Clock](https://sulphon-clock.vercel.app/). Ihr Code
wurde nicht verwendet, Figuren und Abläufe sind hier selbst gemacht. Dieses Projekt steht in keiner Verbindung zu Sulphon.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Übernommene Teile und ihre Lizenzen stehen in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md), die der
Präsentation in [LICENSES/Praesentation.md](LICENSES/Praesentation.md). Für die Tonspur gelten die Nutzungsbedingungen von ElevenLabs.
