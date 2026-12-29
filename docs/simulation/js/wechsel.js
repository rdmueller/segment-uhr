/* Wechsel der Figuren: Eine schiebt sich in Wischrichtung hinaus, die andere herein. Die Uhr arbeitet unberührt weiter. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const DAUER_MS = 500;

  /** satz = gewählter Figurensatz (0, 1), alt = der hinausgehende, wartet = Richtung eines Wischens während des Wechsels */
  function erzeuge(satz) { return { satz, alt: satz, richtung: 0, ms: DAUER_MS, wartet: 0 }; }

  const laeuft = (w) => w.ms < DAUER_MS;

  function starte(w, richtung) {
    w.alt = w.satz;
    w.satz = 1 - w.satz;
    w.richtung = richtung;
    w.ms = 0;
    w.wartet = 0;
  }

  /** richtung = 1 nach rechts, -1 nach links. Mitten im Wechsel merkt er sich das Wischen; ein zweites hebt es wieder auf. */
  function wische(w, richtung) {
    if (laeuft(w)) w.wartet = w.wartet ? 0 : richtung;
    else starte(w, richtung);
  }

  function stelle(w, vergangenMs) {
    w.ms = Math.min(DAUER_MS, w.ms + vergangenMs);
    if (!laeuft(w) && w.wartet) starte(w, w.wartet);
  }

  /** Die Figurensätze im Bild mit ihrer Verschiebung in Punkten. */
  function lagen(w) {
    if (!laeuft(w)) return [{ satz: w.satz, dx: 0 }];
    const weg = B.teile(G.BREITE * B.weich(w.ms, DAUER_MS), 256);
    return [{ satz: w.alt, dx: w.richtung * weg }, { satz: w.satz, dx: w.richtung * (weg - G.BREITE) }];
  }

  /** Der Satz, der Tafel, Seile und schwebende Segmente bestimmt: ab der Hälfte der neue. */
  const haupt = (w) => (w.ms * 2 < DAUER_MS ? w.alt : w.satz);

  /** Der Satz, der übrig bleibt, wenn alles Gewischte abgearbeitet ist. */
  const endlich = (w) => (w.wartet ? 1 - w.satz : w.satz);

  const api = { DAUER_MS, erzeuge, endlich, laeuft, wische, stelle, lagen, haupt };
  if (knoten) module.exports = api;
  else root.SegmentUhr.wechsel = api;
})(typeof window !== 'undefined' ? window : globalThis);
