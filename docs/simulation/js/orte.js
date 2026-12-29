/* Orte: Städte für den Sonnenstand, Breite und Länge in hundertstel Grad (Nord, Ost). Alle rechnen mit derselben Uhrzeit wie Berlin. */
(function (root) {
  'use strict';
  const ORTE = [
    { name: 'Basel', breite: 4756, laenge: 759 },
    { name: 'Berlin', breite: 5252, laenge: 1341 },
    { name: 'Bern', breite: 4695, laenge: 745 },
    { name: 'Bremen', breite: 5308, laenge: 880 },
    { name: 'Dresden', breite: 5105, laenge: 1374 },
    { name: 'Frankfurt', breite: 5011, laenge: 868 },
    { name: 'Genf', breite: 4620, laenge: 614 },
    { name: 'Graz', breite: 4707, laenge: 1544 },
    { name: 'Hamburg', breite: 5355, laenge: 999 },
    { name: 'Hannover', breite: 5237, laenge: 973 },
    { name: 'Innsbruck', breite: 4727, laenge: 1140 },
    { name: 'Kassel', breite: 5131, laenge: 948 },
    { name: 'Kiel', breite: 5432, laenge: 1012 },
    { name: 'Köln', breite: 5094, laenge: 696 },
    { name: 'Leipzig', breite: 5134, laenge: 1237 },
    { name: 'München', breite: 4814, laenge: 1158 },
    { name: 'Nürnberg', breite: 4945, laenge: 1108 },
    { name: 'Rostock', breite: 5409, laenge: 1210 },
    { name: 'Salzburg', breite: 4781, laenge: 1306 },
    { name: 'Stuttgart', breite: 4878, laenge: 918 },
    { name: 'Wien', breite: 4821, laenge: 1637 },
    { name: 'Zürich', breite: 4738, laenge: 854 },
  ];

  /** Schreibt ohne Umlaute und klein, damit auch „Muenchen“ passt. */
  const einfach = (text) => text.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  /** Nummer des Ortes oder -1 */
  const finde = (name) => ORTE.findIndex((o) => einfach(o.name) === einfach(name || ''));
  /** Mitte Deutschlands, bis jemand etwas anderes wählt */
  const VORGABE = finde('Kassel');

  const api = { ORTE, VORGABE, finde };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.orte = api;
})(typeof window !== 'undefined' ? window : globalThis);
