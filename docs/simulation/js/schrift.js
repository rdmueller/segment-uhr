/* Schrift 5x7 der Menüs, dieselben Bilder wie firmware/lib/einrichtung/schrift.cpp. Vorlage ist die verbreitete Schrift aus
   Adafruit GFX (glcdfont.c, BSD-Lizenz, Copyright 2012 Adafruit Industries), einzelne Zeichen sind geändert. */
(function (root) {
  'use strict';
  const { pinsel: P } = root.SegmentUhr;
  const ZEICHEN_B = 6, ZEICHEN_H = 8; // samt Abstand, mal Größe

  // Je Zeichen ab dem Leerzeichen fünf Spalten in Hexadezimalziffern, niedrigstes Bit oben
  const ASCII = [
    '0000000000', '00005f0000', '0007000700', '147f147f14', '242a7f2a12', '2313086462', '3649562050', '0000070000',
    '001c224100', '0041221c00', '2a1c7f1c2a', '08083e0808', '0050300000', '0808080808', '0060600000', '2010080402',
    '3e5149453e', '00427f4000', '7249494946', '2141494d33', '1814127f10', '2745454539', '3c4a494931', '4121110907',
    '3649494936', '464949291e', '0036360000', '0056360000', '0008142241', '1414141414', '4122140800', '0201590906',
    '3e415d594e', '7c1211127c', '7f49494936', '3e41414122', '7f4141413e', '7f49494941', '7f09090901', '3e41415173',
    '7f0808087f', '00417f4100', '2040413f01', '7f08142241', '7f40404040', '7f021c027f', '7f0408107f', '3e4141413e',
    '7f09090906', '3e4151215e', '7f09192946', '2649494932', '03017f0103', '3f4040403f', '1f2040201f', '3f4038403f',
    '6314081463', '0304780403', '6151494543', '007f414141', '0204081020', '4141417f00', '0402010204', '8080808080',
    '0003070800', '2054547840', '7f28444438', '3844444428', '384444287f', '3854545418', '00087e0902', '18a4a49c78',
    '7f08040478', '00447d4000', '2040403d00', '7f10284400', '00417f4000', '7c04780478', '7c08040478', '3844444438',
    'fc18242418', '18242418fc', '7c08040408', '4854545424', '04043f4424', '3c4040207c', '1c2040201c', '3c4030403c',
    '4428102844', '4c9090907c', '4464544c44', '0008364100', '00007f0000', '0041360800', '0201020402',
  ];
  const UMLAUTE = { Ä: '7914121479', Ö: '3d4242423d', Ü: '3d4040403d', ä: '2055547940', ö: '3845444538', ü: '3c4140217c', ß: '7e01495620' };
  const KAESTCHEN = '7f4141417f';
  const bildVon = (zeichen) => UMLAUTE[zeichen] || ASCII[zeichen.codePointAt(0) - 32] || KAESTCHEN;

  function schreibe(str, x, y, groesse, farbe) {
    for (const zeichen of str) {
      const bild = bildVon(zeichen);
      for (let s = 0; s < 5; s++) {
        const spalte = parseInt(bild.slice(2 * s, 2 * s + 2), 16);
        for (let z = 0; z < 8; z++) { // senkrechte Läufe zusammenfassen
          if (!(spalte >> z & 1)) continue;
          let bis = z;
          while (bis < 8 && spalte >> bis & 1) bis++;
          P.rechteck(x + s * groesse, y + z * groesse, groesse, (bis - z) * groesse, farbe);
          z = bis;
        }
      }
      x += ZEICHEN_B * groesse;
    }
  }

  /** Breite in Punkten ohne den Abstand hinter dem letzten Zeichen */
  const breite = (str, groesse) => (str ? ([...str].length * ZEICHEN_B - 1) * groesse : 0);

  root.SegmentUhr.schrift = { ZEICHEN_B, ZEICHEN_H, schreibe, breite };
})(window);
