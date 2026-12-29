/* Geometrie und Segmentmodell. Reine Daten und Rechnung, wird nach C++ portiert. */
(function (root) {
  'use strict';

  const BREITE = 640, HOEHE = 172;
  const BODEN_Y = 162;
  const SEG_LAENGE = 60, SEG_DICKE = 12;
  const ZIFFER_X = [4, 112, 264, 372];
  const ZIFFER_Y = 18, ZIFFER_BREITE = 76, ZIFFER_HOEHE = 140;
  const DOPPELPUNKT_X = 226;
  /** Heimatplatz zwischen letzter Ziffer und Lager; alle Figurenplätze sind Mitte und Unterkante. */
  const HEIM_X = 475, HEIM_Y = 162;
  /** Umriss der Figur und Breite ihres Leuchtens, das hinter den Ziffern darüber hinausreicht. */
  const FIGUR_B = 32, FIGUR_H = 56, LEUCHT_B = 40;
  /** Arbeitsplatz je Ziffer: Die Lücken neben den Ziffern sind genau so breit wie eine Figur. */
  const PLATZ_X = [96, 204, 248, 356], PLATZ_Y = 124;
  /** Heck des Transporters: parkt rechts der letzten Ziffer, wartet ganz außerhalb des Bildes. */
  const PARK_X = 456, TOR_X = 664;
  const STAPEL_X = [532, 597];
  const STAPEL_RASTER = 13;
  /** Alle Segmente, die es gibt: 08:08 braucht 26, dann ist das Lager leer. */
  const VORRAT = 26;

  // Bit 0..6 = Segment a..g
  const ZIFFERN = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

  // Mitte relativ zur Ziffer und Lage
  const SEGMENTE = [
    { x: 38, y: 6, senkrecht: false }, // a
    { x: 70, y: 38, senkrecht: true }, // b
    { x: 70, y: 102, senkrecht: true }, // c
    { x: 38, y: 134, senkrecht: false }, // d
    { x: 6, y: 102, senkrecht: true }, // e
    { x: 6, y: 38, senkrecht: true }, // f
    { x: 38, y: 70, senkrecht: false }, // g
  ];

  function zaehleBits(m) {
    let n = 0;
    for (; m; m >>= 1) n += m & 1;
    return n;
  }

  function maskenFuer(minute) {
    const h = Math.floor(minute / 60), m = minute % 60;
    return [ZIFFERN[Math.floor(h / 10)], ZIFFERN[h % 10], ZIFFERN[Math.floor(m / 10)], ZIFFERN[m % 10]];
  }

  function zaehleSegmente(masken) {
    let n = 0;
    for (let z = 0; z < 4; z++) n += zaehleBits(masken[z]);
    return n;
  }

  /** Ein Ort ist ein Segmentplatz in einer Ziffer oder ein Platz auf dem Stapel. */
  function platz(ziffer, segment) { return { stapel: false, ziffer, segment, index: -1 }; }
  function stapelplatz(index) { return { stapel: true, ziffer: -1, segment: -1, index }; }

  /** Mitte und Winkel des Segments an diesem Ort: 0 = waagrecht, 16 = senkrecht. */
  function lage(ort) {
    if (ort.stapel) {
      return {
        x: STAPEL_X[ort.index % 2],
        y: BODEN_Y - 7 - Math.floor(ort.index / 2) * STAPEL_RASTER,
        winkel: 0,
      };
    }
    const s = SEGMENTE[ort.segment];
    return { x: ZIFFER_X[ort.ziffer] + s.x, y: ZIFFER_Y + s.y, winkel: s.senkrecht ? 16 : 0 };
  }

  function zeitText(minute) {
    const h = Math.floor(minute / 60), m = minute % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  const api = {
    BREITE, HOEHE, BODEN_Y, SEG_LAENGE, SEG_DICKE, ZIFFER_X, ZIFFER_Y, ZIFFER_BREITE, ZIFFER_HOEHE,
    DOPPELPUNKT_X, HEIM_X, HEIM_Y, FIGUR_B, FIGUR_H, LEUCHT_B, PARK_X, TOR_X, PLATZ_X, PLATZ_Y, STAPEL_RASTER, VORRAT, ZIFFERN,
    zaehleBits, maskenFuer, zaehleSegmente, platz, stapelplatz, lage, zeitText,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else (root.SegmentUhr = root.SegmentUhr || {}).geometrie = api;
})(typeof window !== 'undefined' ? window : globalThis);
