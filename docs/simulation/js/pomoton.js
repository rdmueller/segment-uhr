/* Pomoton: kurze, leise Tonfolge am Ende einer Phase, gerechnet wie der Weckton. Zur Pause geht sie abwärts, zur Arbeit aufwärts. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const { teile } = knoten ? require('./bahn.js') : root.SegmentUhr.bahn, { RATE, sinus } = knoten ? require('./weckton.js') : root.SegmentUhr.weckton;
  const { EREIGNIS } = knoten ? require('./pomodoro.js') : root.SegmentUhr.pomodoro;
  /** Beginn in ms, Frequenz in Hz, Dauer in ms */
  const FOLGE = { [EREIGNIS.PAUSE]: [[0, 2637, 170], [180, 1760, 420]], [EREIGNIS.ARBEIT]: [[0, 1760, 140], [150, 2217, 140], [300, 2637, 300]] };
  const LAENGE_MS = 600, ANSCHLAG_MS = 8, JE_MS = RATE / 1000;
  /** Lautstärke in Promille; der Wecker erreicht 1000 */
  const LAUT = 150;

  /** Abtastwert n einer Folge aus [Beginn, Frequenz, Dauer], 0 nach dem Ende; laut in Promille */
  function klang(folge, laut, n) {
    for (const [ab, hz, dauer] of folge) {
      const k = n - ab * JE_MS, lang = dauer * JE_MS;
      if (k < 0 || k >= lang) continue;
      const rest = teile((lang - k) * 1000, lang), rand = Math.min(1000, teile(k * 1000, ANSCHLAG_MS * JE_MS));
      const huelle = teile(teile(rest * rest, 1000) * rand, 1000); // klingt aus wie ein Glöckchen
      return teile(teile(sinus(k * hz) * huelle, 1000) * laut, 1000);
    }
    return 0;
  }
  const wert = (ereignis, n) => klang(FOLGE[ereignis], LAUT, n);

  const api = { LAENGE_MS, wert, klang };
  if (knoten) module.exports = api;
  else root.SegmentUhr.pomoton = api;
})(typeof window !== 'undefined' ? window : globalThis);
