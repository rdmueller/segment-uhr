# Fremde Bestandteile

Der eigene Code steht unter der MIT-Lizenz (`LICENSE`). Diese Teile stammen von anderen oder sind daraus abgeleitet:

| Teil | Herkunft | Lizenz |
|---|---|---|
| `firmware/src/anzeige.cpp`: Startbefehle, QSPI-Rahmen und Blockübertragung des Displays, verkleinert und ohne LVGL neu gefasst | [waveshareteam/ESP32-S3-Touch-LCD-3.49-V2](https://github.com/waveshareteam/ESP32-S3-Touch-LCD-3.49-V2), Commit `d614cfc`: `lvgl_port.c` und `esp_lcd_axs15231b.c` (Copyright 2021-2024 Espressif Systems (Shanghai) CO LTD) | Apache-2.0, `LICENSES/Waveshare-Apache-2.0.txt` |
| `firmware/src/platine.h`, `firmware/src/sensoren.h`, `firmware/lib/zeiger/touch.h`: Pins, Adressen, Register und Touch-Protokoll | Beispiele und Schaltplan aus demselben Repository | Apache-2.0, wie oben |
| `firmware/src/ton.cpp`: Registerfolge des Audio-Bausteins ES8311 | dasselbe Repository, `esp_codec_dev/device/es8311/es8311.c` (Copyright 2023 Espressif Systems (Shanghai) CO LTD) | Apache-2.0, wie oben |
| `firmware/lib/einrichtung/schrift.cpp` und `simulation/js/schrift.js`: Schrift 5x7, einzelne Zeichen geändert, Umlaute ergänzt | [Adafruit GFX](https://github.com/adafruit/Adafruit-GFX-Library), `glcdfont.c` (Copyright 2012 Adafruit Industries) | BSD-2-Clause, `LICENSES/Adafruit-GFX-BSD-2-Clause.txt` |
| `firmware/test_host/fremd/qrcodegen.*`: QR-Encoder, nur für die Tests am PC | [QR Code generator, Project Nayuki](https://github.com/nayuki/QR-Code-generator) v1.8.0 | MIT, Text in der Datei |
| `dtcw`: Startskript für die Dokumentation | [docToolchain](https://github.com/docToolchain/docToolchain), Ralf D. Müller und Mitwirkende | MIT, Hinweis in der Datei |

PlatformIO lädt den Arduino-Kern für den ESP32 und seine Bibliotheken beim Bauen. Sie liegen nicht in diesem Repository und
behalten ihre eigenen Lizenzen. Wer fertige Firmware-Dateien weitergibt, muss auch deren Hinweise beilegen.
