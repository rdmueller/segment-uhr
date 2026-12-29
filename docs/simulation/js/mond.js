/* Mond: Phase aus dem Datum, nur mit ganzen Zahlen. Winkelabstand von der Sonne nach Jean Meeus, Astronomical Algorithms,
   Kapitel 47 und 48, gekürzt auf die sechs größten Glieder. Bahn und Uhrzeiten des Mondes rechnet die Uhr nicht. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined', S = root.SegmentUhr;
  const K = knoten ? require('./kalender.js') : S.kalender;
  const teile = (a, b) => Math.trunc(a / b);
  const KREIS = 360000; // Winkel in tausendstel Grad

  /** Sinus in Zehntausendsteln, Näherung von Bhaskara, auf 0,4 % genau */
  function sinus(winkel) {
    const w = (winkel % KREIS + KREIS) % KREIS, x = w % (KREIS / 2), k = teile(x, 100) * teile(KREIS / 2 - x, 100);
    const s = teile(40000 * k, 4050000 - k);
    return w < KREIS / 2 ? s : -s;
  }
  const kosinus = (winkel) => sinus(winkel + KREIS / 4);

  /** Winkel zu einer Stunde nach dem 1.1.2000, 12 Uhr UTC; je Stunde in milliardstel Grad */
  const mittel = (beginn, jeStunde, stunden) => (beginn + teile(jeStunde * stunden, 1000000)) % KREIS;
  /** Abstand des Mondes von der Sonne in tausendstel Grad: 0 = Neumond, 90000 = erstes Viertel, 180000 = Vollmond */
  function abstand(stunden) {
    const d = mittel(297850, 507947880, stunden), mond = mittel(134963, 544374706, stunden), sonne = mittel(357529, 41066678, stunden);
    const breite = mittel(93272, 551222927, stunden); // Argument der Breite
    const summe = 6289 * sinus(mond) - 2100 * sinus(sonne) + 1274 * sinus(2 * d - mond) + 658 * sinus(2 * d) + 214 * sinus(2 * mond) - 114 * sinus(2 * breite);
    return ((d + teile(summe, 10000)) % KREIS + KREIS) % KREIS;
  }

  /** Winkel für das Bild, ganze Grad: Stand am Mittag, also zwischen zwei Nächten */
  const winkel = (tage) => teile(abstand(tage * 24), 1000);

  const NAMEN = ['Neumond', 'zunehmende Sichel', 'erstes Viertel', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'letztes Viertel', 'abnehmende Sichel'];
  /** Nummer in NAMEN. Neumond, Viertel und Vollmond heißt genau der Tag, an dem der Mond diesen Winkel erreicht. */
  function phase(tage) {
    const beginn = tage * 24 - (K.sommerzeit(tage) ? 14 : 13); // 0 Uhr Ortszeit
    const a = teile(abstand(beginn), KREIS / 4), b = teile(abstand(beginn + 24), KREIS / 4);
    return a === b ? 2 * a + 1 : 2 * b;
  }

  const api = { NAMEN, sinus, kosinus, abstand, winkel, phase };
  if (knoten) module.exports = api;
  else S.mond = api;
})(typeof window !== 'undefined' ? window : globalThis);
