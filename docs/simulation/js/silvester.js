/* Silvester: Countdown ins neue Jahr, jedes Jahr nach Datum und Uhrzeit. Die Phase folgt allein aus der Zeit, darum schaden weder
   Zeitsprünge noch ein Neustart. Gemerkt ist nur, was schon zu hören war und ob jemand das Feuerwerk weggetippt hat. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const { teile } = knoten ? require('./bahn.js') : root.SegmentUhr.bahn, K = knoten ? require('./kalender.js') : root.SegmentUhr.kalender;
  const { klang } = knoten ? require('./pomoton.js') : root.SegmentUhr.pomoton;

  /** SCHILD = gewöhnliche Uhr mit kleinem Schild; GROSS, ZAHL und FEUER füllen das Bild */
  const PHASE = { AUS: 0, SCHILD: 1, GROSS: 2, ZAHL: 3, FEUER: 4 };
  const TON = { KEINER: 0, TICK: 1, JUBEL: 2 };
  /** Beginn der Phasen in ms ab Mitternacht */
  const AB_SCHILD = -6 * 3600000, AB_GROSS = -600000, AB_ZAHL = -10000, ENDE = 300000;
  const PROBE_AB = -20000, PROBE_BIS = 20000, PROBE_SPERRE = -60000;
  const TAG_MS = 86400000, FERN = -TAG_MS, JAHR_OHNE_DATUM = 2027;
  /** So spät darf ein Ton noch kommen; danach entfällt er. */
  const TICK_BIS = 700, JUBEL_BIS = 2000;
  /** So lange zählt Tippen noch nicht: Ein Finger, der um Mitternacht gerade loslässt, soll das Feuerwerk nicht beenden. */
  const TIPPEN_AB = 2000;

  function erzeuge() {
    return { an: true, probe: false, probeSeit: 0, probeJahr: 0, echtMs: FERN, getoent: 0, beendet: false, phase: PHASE.AUS, ms: FERN, jahr: 0 };
  }

  const phaseVon = (ms) => (ms < AB_SCHILD || ms >= ENDE ? PHASE.AUS : ms < AB_GROSS ? PHASE.SCHILD : ms < AB_ZAHL ? PHASE.GROSS : ms < 0 ? PHASE.ZAHL : PHASE.FEUER);
  /** Sekunden bis Mitternacht, aufgerundet: 23:50:00 = 600, die letzte Sekunde = 1 */
  const restVon = (ms) => teile(999 - ms, 1000);

  function beendeProbe(s) { s.probe = false; s.getoent = 0; s.phase = PHASE.AUS; }

  /** In jedem Bild: tage seit dem 1.1.2000 und ms des Tages aus demselben Augenblick, beide -1, solange Uhr oder Datum fehlen; ms = laufende Zeit */
  function stelle(s, tage, tagMs, ms) {
    s.echtMs = FERN;
    let jahr = 0;
    if (tage >= 0 && tagMs >= 0) {
      const d = K.datumVon(tage);
      if (d.monat === 12 && d.tag === 31) { s.echtMs = tagMs - TAG_MS; jahr = d.jahr + 1; }
      if (d.monat === 1 && d.tag === 1) { s.echtMs = tagMs; jahr = d.jahr; }
    }
    const echt = s.an ? phaseVon(s.echtMs) : PHASE.AUS, gelaufen = (ms - s.probeSeit) >>> 0;
    if (s.probe && (gelaufen >= PROBE_BIS - PROBE_AB || echt >= PHASE.ZAHL)) beendeProbe(s);
    if (s.probe) {
      s.ms = PROBE_AB + gelaufen;
      s.jahr = s.probeJahr;
      s.phase = phaseVon(s.ms);
      return;
    }
    if (echt < PHASE.ZAHL) { s.getoent = 0; s.beendet = false; } // auch, wenn jemand die Uhr zurückstellt
    s.ms = s.echtMs;
    s.jahr = jahr;
    s.phase = echt === PHASE.FEUER && s.beendet ? PHASE.AUS : echt;
  }

  /** Probe starten (true) oder beenden; kurz vor und nach dem echten Jahreswechsel gibt es keine (null). */
  function probiere(s, tage, ms) {
    if (s.probe) { beendeProbe(s); return false; }
    if (s.an && s.echtMs >= PROBE_SPERRE && s.echtMs < ENDE) return null;
    Object.assign(s, { probe: true, probeSeit: ms, probeJahr: tage < 0 ? JAHR_OHNE_DATUM : K.datumVon(tage).jahr + 1, getoent: 0 });
    return true;
  }

  /** Tippen beendet das Feuerwerk; false = Der Countdown braucht das Tippen nicht. */
  function tippe(s) {
    if (s.phase !== PHASE.FEUER || s.ms < TIPPEN_AB) return false;
    if (s.probe) beendeProbe(s);
    else { s.beendet = true; s.phase = PHASE.AUS; }
    return true;
  }

  /** Der Ton, der jetzt fällig ist, jeder nur einmal. Nur aufrufen, wenn der Countdown im Bild und der Lautsprecher frei ist. */
  function nimmTon(s) {
    if (s.phase < PHASE.ZAHL) return TON.KEINER;
    const zahl = s.phase === PHASE.ZAHL ? restVon(s.ms) : 0, nr = 11 - zahl;
    if (nr <= s.getoent) return TON.KEINER;
    s.getoent = nr;
    if (zahl > 0) return s.ms + zahl * 1000 < TICK_BIS ? TON.TICK : TON.KEINER;
    return s.ms < JUBEL_BIS ? TON.JUBEL : TON.KEINER;
  }

  // --- Töne: Beginn in ms, Frequenz in Hz, Dauer in ms; eigene Melodie ---
  const FOLGE = {
    [TON.TICK]: [[0, 1760, 110]],
    [TON.JUBEL]: [[0, 1760, 190], [200, 2217, 190], [400, 2637, 190], [600, 2217, 190], [800, 2349, 190], [1000, 2637, 190], [1200, 3520, 560],
      [1800, 2637, 190], [2000, 2960, 190], [2200, 2637, 190], [2400, 2349, 190], [2600, 2217, 190], [2800, 1976, 190], [3000, 2217, 190], [3200, 2637, 190], [3400, 3520, 900]],
  };
  const LAENGE_MS = { [TON.TICK]: 110, [TON.JUBEL]: 4300 }, LAUT = { [TON.TICK]: 120, [TON.JUBEL]: 220 };
  /** Abtastwert n, 0 nach dem Ende */
  const wert = (ton, n) => klang(FOLGE[ton], LAUT[ton], n);

  const api = { PHASE, TON, AB_GROSS, ENDE, LAENGE_MS, erzeuge, stelle, probiere, tippe, nimmTon, restVon, wert };
  if (knoten) module.exports = api;
  else root.SegmentUhr.silvester = api;
})(typeof window !== 'undefined' ? window : globalThis);
