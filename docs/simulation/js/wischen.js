/* Wischen: erkennt einen kurzen, waagerechten Strich. Punkte in Bildpunkten, Zeiten in ms; kennt weder Maus noch Touch. */
(function (root) {
  'use strict';
  const WEG_PX = 100, HOECHSTENS_MS = 700;
  /** Höchstens ein Drittel des Wegs darf es dabei auf oder ab gehen. */
  const STEIL = 3;
  /** Halten: so lange, dabei höchstens so weit vom Anfang weg */
  const HALT_MS = 1000, RUHIG_PX = 16;

  function beginne(x, y, t) { return { x0: x, y0: y, t0: t, x, t, ausschlag: 0, weit: 0 }; }

  /** Neuer Punkt des Strichs; der größte Abstand von der Anfangshöhe zählt, nicht nur der letzte. */
  function bewege(s, x, y, t) {
    s.x = x;
    s.t = t;
    s.weit = Math.max(s.weit, Math.abs(x - s.x0));
    s.ausschlag = Math.max(s.ausschlag, Math.abs(y - s.y0));
  }

  /** Beim Loslassen: 1 = nach rechts, -1 = nach links, 0 = kein Wischen. gedreht = das Bild steht um 180 Grad gedreht */
  function erkenne(s, gedreht) {
    const weg = s.x - s.x0, weit = Math.abs(weg), dauer = s.t - s.t0;
    if (weit < WEG_PX || dauer < 0 || dauer > HOECHSTENS_MS || s.ausschlag * STEIL > weit) return 0;
    return (weg > 0) !== Boolean(gedreht) ? 1 : -1;
  }

  /** Liegt der Finger seit einer Sekunde ruhig? jetzt in derselben Zeit wie die Punkte; der Finger muss noch aufliegen. */
  const haelt = (s, jetzt) => jetzt - s.t0 >= HALT_MS && s.weit <= RUHIG_PX && s.ausschlag <= RUHIG_PX;

  const api = { WEG_PX, HOECHSTENS_MS, STEIL, HALT_MS, RUHIG_PX, beginne, bewege, erkenne, haelt };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.wischen = api;
})(typeof window !== 'undefined' ? window : globalThis);
