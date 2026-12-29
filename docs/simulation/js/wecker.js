/* Wecker: wann er klingelt, schlummert und endet. Kennt weder Bild noch Ton. ms = laufende Zeit seit dem Start. */
(function (root) {
  'use strict';
  const { teile } = typeof module !== 'undefined' ? require('./bahn.js') : root.SegmentUhr.bahn;
  const ZUSTAND = { RUHT: 0, KLINGELT: 1, SCHLUMMERT: 2 };
  /** Wiederholung; WERKTAGS = Montag bis Freitag */
  const ART = { EINMAL: 0, TAEGLICH: 1, WERKTAGS: 2 };
  const SCHLUMMER_MS = 5 * 60000, HOECHSTENS_MS = 10 * 60000;
  /** Sprünge bis zu so vielen Minuten sind ein Abgleich der Uhr, kein Stellen: Die Weckzeit dazwischen zählt. */
  const SPRUNG_MIN = 2;
  /** Der nächtliche Abgleich darf so weit springen: Zeitumstellung und etwas Gangfehler. */
  const NACHT_SPRUNG_MIN = 62;
  /** Lautstärke in Promille beim ersten Ton, volle nach so langer Zeit */
  const LEISE = 30, LAUTER_MS = 45000;

  function erzeuge() {
    return { an: false, minute: 7 * 60, art: ART.TAEGLICH, zustand: ZUSTAND.RUHT, seit: 0, probe: false, letzte: -1, geklingelt: false, geklingeltUm: 0, nacht: false, sperreMin: SPRUNG_MIN + 1 };
  }

  /** Neue Einstellung; beendet Klingeln und Schlummern. */
  function setze(w, an, minute, art) {
    w.an = an;
    w.minute = minute;
    w.art = art;
    w.zustand = ZUSTAND.RUHT;
    w.geklingelt = false;
  }

  function klingle(w, ms) {
    w.zustand = ZUSTAND.KLINGELT;
    w.seit = ms;
  }

  /** Klingelt sofort, ohne an der Einstellung etwas zu ändern. */
  function probiere(w, ms) {
    w.probe = true;
    klingle(w, ms);
  }

  function schlummere(w, ms) {
    if (w.zustand !== ZUSTAND.KLINGELT) return;
    w.zustand = ZUSTAND.SCHLUMMERT;
    w.seit = ms;
  }

  function stelleAb(w) {
    w.zustand = ZUSTAND.RUHT;
    w.probe = false;
  }

  /** Jemand hat die Uhr von Hand gestellt: Was dabei übersprungen oder getroffen wird, klingelt nicht. */
  function gestellt(w, minute) { w.letzte = minute; }

  /**
   * Der nächste Aufruf von stelle bringt die Uhrzeit aus dem nächtlichen Abruf. Springt sie um die Zeitumstellung vor, holt
   * der Wecker eine übersprungene Weckzeit sofort nach; springt sie zurück, klingelt er für dieselbe Weckzeit nicht noch einmal.
   */
  function nachtabgleich(w) { w.nacht = true; }

  function erreicht(w, vorher, minute, sprung) {
    if (vorher < 0) return minute === w.minute; // Neustart in der Weckminute
    const weg = (minute - vorher + 1440) % 1440;
    return weg <= sprung && (minute - w.minute + 1440) % 1440 < weg;
  }

  /** In jedem Bild aufrufen. minute = echte Uhrzeit, -1 = nicht gestellt; tag = 0 (Sonntag) bis 6, -1 = Datum unbekannt */
  function stelle(w, minute, tag, ms) {
    if (w.zustand === ZUSTAND.SCHLUMMERT && ms - w.seit >= SCHLUMMER_MS) klingle(w, ms);
    if (w.zustand === ZUSTAND.KLINGELT && ms - w.seit >= HOECHSTENS_MS) stelleAb(w);
    const vorher = w.letzte, sprung = w.nacht ? NACHT_SPRUNG_MIN : SPRUNG_MIN, zurueck = (vorher - minute + 1440) % 1440;
    if (w.nacht && vorher >= 0 && zurueck <= NACHT_SPRUNG_MIN) w.sperreMin = zurueck + SPRUNG_MIN + 1;
    w.nacht = false;
    w.letzte = minute;
    if (!w.an || minute < 0 || !erreicht(w, vorher, minute, sprung)) return;
    if (w.art === ART.WERKTAGS && (tag === 0 || tag === 6)) return;
    if (w.geklingelt && ms - w.geklingeltUm < w.sperreMin * 60000) return; // Uhr lief zurück
    w.geklingelt = true;
    w.geklingeltUm = ms;
    w.sperreMin = SPRUNG_MIN + 1;
    w.probe = false;
    if (w.art === ART.EINMAL) w.an = false; // erledigt, auch wenn das Gerät jetzt ausgeht
    klingle(w, ms);
  }

  /** Sekunden, bis er nach dem Schlummern wieder klingelt */
  const schlummerrest = (w, ms) => Math.max(0, teile(SCHLUMMER_MS - (ms - w.seit) + 999, 1000));

  /** Lautstärke in Promille, ms nach dem ersten Ton */
  function pegel(ms) {
    const p = teile(Math.min(ms, LAUTER_MS), 100), voll = teile(LAUTER_MS, 100);
    return LEISE + teile(p * p * (1000 - LEISE), voll * voll); // quadratisch: Das Ohr hört den Anstieg so gleichmäßiger
  }

  const api = { ZUSTAND, ART, SCHLUMMER_MS, HOECHSTENS_MS, erzeuge, setze, probiere, schlummere, stelleAb, gestellt, nachtabgleich, stelle, schlummerrest, pegel };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.wecker = api;
})(typeof window !== 'undefined' ? window : globalThis);
