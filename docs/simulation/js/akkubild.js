/* Akkubild: kleines Schild oben links, über den Ziffern und neben der Bahn von Sonne und Mond. Wird nach der Uhr gemalt. */
(function (root) {
  'use strict';
  const { pinsel: P, bahn: { teile }, akku: { SCHWACH }, ladung: { ART } } = root.SegmentUhr, { rechteck, text } = P;
  const RAND = '#4a566c', FELD = '#1a2130', RUHIG = '#aab6c8', ROT = '#ff5a4a', GELB = '#ffd75e';
  const BLITZ = [[28, 3, 4, 2], [26, 5, 4, 2], [24, 7, 10, 2], [27, 9, 4, 2], [25, 11, 4, 2], [23, 13, 4, 2]];

  /** prozent 0 bis 100; art = ART.AKKU Füllstand, LAEDT Blitz, KABEL Stecker; t = laufende Zeit in ms */
  function schild(kontext, { prozent, art }, t) {
    const schwach = prozent < SCHWACH, farbe = schwach ? ROT : RUHIG, betont = schwach && teile(t, 500) % 2 === 0;
    P.nimm(kontext);
    rechteck(12, 1, 62, 16, betont ? ROT : RAND);
    rechteck(13, 2, 60, 14, FELD);
    if (art === ART.LAEDT) {
      for (const [x, y, b, h] of BLITZ) rechteck(x, y, b, h, GELB);
    } else if (art === ART.KABEL) {
      rechteck(16, 8, 5, 2, farbe);
      rechteck(21, 4, 8, 10, farbe);
      rechteck(29, 6, 6, 2, farbe);
      rechteck(29, 10, 6, 2, farbe);
    } else {
      rechteck(16, 4, 20, 10, farbe);
      rechteck(17, 5, 18, 8, FELD);
      rechteck(36, 7, 2, 4, farbe);
      if (!schwach || betont) rechteck(18, 6, Math.max(1, teile(prozent * 16 + 50, 100)), 6, farbe);
    }
    const zahl = `${prozent}%`;
    text(zahl, 74 - 8 * zahl.length, 4, 2, farbe);
  }

  root.SegmentUhr.akkubild = { schild };
})(window);
