/* Reihenflug: Beim Hinflug nach links löst Magister Nibble die Klone, beim Rückflug nach rechts sammelt er sie ein.
   Er übernimmt die linke Ziffer und hält unterwegs nicht an. Zeiten in ms ab dem Abflug. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;

  const TAKT_MS = 20;
  /** Handzeichen im Flug: falten, Bitkette, Sechseck, Klatschen; danach darf sich der erste Klon lösen. */
  const ZAUBER_MS = 1650;
  /** Ein Klon: Hülle zur Seite schieben, füllen, dabei an seinen Platz gleiten (mindestens GLEIT_MS). */
  const HUELLE_MS = 250, FUELL_MS = 600, GLEIT_MS = 900;
  /** Abstand der Mitten, bei dem sich zwei Figuren samt Leuchten sicher nicht berühren. */
  const FREI = G.LEUCHT_B + 4;
  /** Einsammeln: Der Klon gleitet vor ihm her und löst sich dabei auf. */
  const SAMMEL_MS = 1000, SAMMEL_WEG = 60, VORSPRUNG = 50;

  /** Erster Takt, zu dem er auf d Punkten Weg mindestens s Punkte geschafft hat. */
  function zeitBei(s, d) {
    let t = 0;
    while (B.strecke(t, d, B.REIHE) < Math.min(s, d)) t += TAKT_MS;
    return t;
  }

  /** ziffern von links nach rechts. klone: von rechts nach links in der Reihenfolge, in der sie entstehen. */
  function plane(ziffern) {
    const n = ziffern.length, da = [0, 0, 0, 0], klone = [];
    if (n < 2) return { da, klone };
    const ziel = G.PLATZ_X[ziffern[0]], d = G.HEIM_X - ziel;
    da[ziffern[0]] = B.dauer(d, B.REIHE);
    for (let i = n - 1; i > 0; i--) {
      const platz = G.PLATZ_X[ziffern[i]];
      // Erst lösen, wenn er nah genug am Platz ist und der Klon davor nicht mehr im Weg steht
      let grenze = platz + 70 - FREI;
      if (i < n - 1) grenze = Math.min(grenze, G.PLATZ_X[ziffern[i + 1]] - 2 * FREI);
      const start = Math.max(ZAUBER_MS, zeitBei(G.HEIM_X - grenze, d));
      const s = B.strecke(start, d, B.REIHE), x = Math.max(platz, G.HEIM_X - s + FREI);
      const y = G.HEIM_Y + B.teile((G.PLATZ_Y - G.HEIM_Y) * s, d);
      const dauer = Math.max(GLEIT_MS, B.teile((x - platz) * 1000, 60));
      klone.push({ ziffer: ziffern[i], start, x, y, dauer });
      da[ziffern[i]] = start + dauer;
    }
    return { da, klone };
  }

  /** Rechteck der fliegenden Figur ms nach dem Abflug zur Ziffer, mit Spielraum fürs Schweben. */
  function flugUmriss(ziffer, ms) {
    const d = G.HEIM_X - G.PLATZ_X[ziffer], s = B.strecke(ms, d, B.REIHE);
    const y = G.HEIM_Y + B.teile((G.PLATZ_Y - G.HEIM_Y) * s, d);
    return { x: G.HEIM_X - s - G.FIGUR_B / 2, y: y - G.FIGUR_H - 8, b: G.FIGUR_B, h: G.FIGUR_H + 8 };
  }

  /** Wann sich der Klon auf platz beim Rückflug von x aus löst. */
  function sammelStart(platz, x) {
    return zeitBei(Math.max(0, platz - FREI - VORSPRUNG - x), G.HEIM_X - x);
  }

  const api = { ZAUBER_MS, HUELLE_MS, FUELL_MS, SAMMEL_MS, SAMMEL_WEG, FREI, plane, flugUmriss, sammelStart };
  if (knoten) module.exports = api;
  else root.SegmentUhr.reihe = api;
})(typeof window !== 'undefined' ? window : globalThis);
