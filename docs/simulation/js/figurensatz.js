/* Figurensätze: alles, worin sich Zauberer und Bauarbeiter unterscheiden. Ablauf, Bahnen und Dauern kennen sie nicht.
   In C++ wird daraus eine Tabelle mit Funktionszeigern. */
(function (root) {
  'use strict';
  const { figur: F, figurBau: FB, automat: A, transporter: T, magier: M, zauber: Zauber, pflege: Pflege, gesten: Gesten, strom: S,
    bauarbeiter: BA, baustelle: BS, bauPausen: Pausen } = root.SegmentUhr;
  const nichts = () => {};

  const ZAUBERER = {
    name: 'zauberer', titel: 'Magister Nibble', texte: F,
    palette: [0, 1, 1, 1],                                                  // Figur -> Palette
    lage: (u, i, rest) => (A.istDa(u, i) ? { ...A.figurOrt(u, i, rest), sicht: u.figuren[i].sicht, rollt: 0 } : null),
    dahinter: false, transporter: nichts,                                   // Figuren vor oder hinter den Ziffern
    koerper: (...a) => M.zeichneKoerper(...a),
    schein: (...a) => M.leuchten(...a),
    verbinde: (...a) => S.zeichne(...a),                                    // Original -> Klon
    seile: nichts,                                                          // hinter den Ziffern
    teil: Zauber.teil, eingesetzt: Zauber.eingesetzt,                       // schwebendes Segment, Einrasten
    ruft: Zauber.klonzauber, kommt: Zauber.huelle, geht: Zauber.heimkehr,   // Klone holen, entstehen, vergehen
    handzeichen: Zauber.handzeichen, bemerkt: Pflege.ausruf, waschen: Pflege.buerste, geste: Gesten.zeichne,
  };
  const BAUARBEITER = {
    name: 'bau', titel: 'Polier Byte', texte: FB,
    palette: [0, 1, 2, 3],
    lage: BA.lage, dahinter: true, transporter: T.zeichne,
    koerper: BA.zeichneKoerper, schein: nichts, verbinde: BS.funkwellen, seile: BS.seile,
    teil: BS.teil, eingesetzt: BS.eingesetzt,
    ruft: nichts, kommt: nichts, geht: nichts,                              // Kollegen bringt der Transporter: wagen.js
    handzeichen: BS.handzeichen, bemerkt: BS.warnschild, waschen: BS.hochdruck, geste: Pausen.zeichne,
  };

  const SAETZE = [ZAUBERER, BAUARBEITER];
  /** Nummer des Satzes mit diesem Namen, sonst der Zauberer. */
  const nummer = (name) => Math.max(0, SAETZE.findIndex((s) => s.name === name));

  root.SegmentUhr.figurensatz = { SAETZE, nummer };
})(window);
