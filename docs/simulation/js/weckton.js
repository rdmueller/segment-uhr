/* Weckton: ein heller Dreiklang, vollständig gerechnet. Kein fremdes Tonmaterial. Gestimmt für einen kleinen Lautsprecher:
   Unter etwa 1 kHz gibt er wenig ab, zwischen 2 und 4 kHz hört das Ohr am besten. Es klingt immer nur ein Ton, so darf jeder
   fast den ganzen Wertebereich nutzen. */
(function (root) {
  'use strict';
  const { teile } = typeof module !== 'undefined' ? require('./bahn.js') : root.SegmentUhr.bahn;
  const RATE = 24000, LAENGE_MS = 2400, ANSCHLAG_MS = 4, SCHLUSS_MS = 8;
  /** Anschläge: Beginn in ms, Frequenz in Hz (A6, Cis7, E7, A7, zweimal), Dauer in ms. Weckbild schlägt im selben Takt. */
  const NOTEN = [[0, 1760, 200], [200, 2217, 200], [400, 2637, 200], [600, 3520, 400], [1000, 1760, 200], [1200, 2217, 200], [1400, 2637, 200], [1600, 3520, 700]];
  /** Vielfaches der Frequenz, Anteil in Prozent. Der dritte Teilton drückt die Spitzen flach: zusammen höchstens 95 %, aber lauter. */
  const TEILTOENE = [[1, 110], [3, 18]];
  /** So viel Promille verliert ein Ton, während er klingt. */
  const ABFALL = 450;
  const FEIN = 1024, SINUS = Array.from({ length: FEIN }, (_, i) => Math.floor(Math.sin(2 * Math.PI * i / FEIN) * 32000 + 0.5));
  /** Schwingung nach so vielen Abtastwerten mal Hertz, -32000 bis 32000 */
  const sinus = (phase) => SINUS[teile(phase % RATE * FEIN, RATE)];
  const JE_MS = RATE / 1000, N = LAENGE_MS * JE_MS;

  /** Abtastwert n, -32000 bis 32000; die Schleife wiederholt sich nach LAENGE_MS. */
  function wert(n) {
    const i = n % N;
    for (const [ab, hz, dauer] of NOTEN) {
      const k = i - ab * JE_MS, klang = dauer * JE_MS;
      if (k < 0 || k >= klang) continue;
      const rand = Math.min(1000, teile(k * 1000, ANSCHLAG_MS * JE_MS), teile((klang - k) * 1000, SCHLUSS_MS * JE_MS)); // ohne Knacken
      const huelle = teile(rand * (1000 - teile(k * ABFALL, klang)), 1000);
      let summe = 0;
      for (const [mal, anteil] of TEILTOENE) {
        summe += teile(teile(sinus(k * hz * mal) * huelle, 1000) * anteil, 100);
      }
      return summe;
    }
    return 0;
  }

  /** ms seit dem letzten Anschlag */
  function seitSchlag(ms) {
    const t = ms % LAENGE_MS;
    let seit = t;
    for (const [ab] of NOTEN) if (t >= ab) seit = t - ab;
    return seit;
  }

  const api = { RATE, LAENGE_MS, NOTEN, sinus, wert, seitSchlag };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.weckton = api;
})(typeof window !== 'undefined' ? window : globalThis);
