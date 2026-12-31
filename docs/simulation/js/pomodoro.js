/* Pomodoro: Runden aus Arbeit und Pause. Nur Ablauf, kennt weder Bild noch Ton. ms = laufende Zeit seit dem Start, nie die
   gestellte Uhrzeit: Uhr stellen, Netzzeit und Zeitumstellung ändern darum nichts. */
(function (root) {
  'use strict';
  const { teile } = typeof module !== 'undefined' ? require('./bahn.js') : root.SegmentUhr.bahn;
  /** BEREIT: Die Pause ist vorbei, die nächste Runde wartet auf ein Tippen oder BOOT. */
  const PHASE = { AUS: 0, ARBEIT: 1, PAUSE: 2, LANG: 3, BEREIT: 4 };
  /** Was gerade zu Ende ging */
  const EREIGNIS = { KEINS: 0, PAUSE: 1, ARBEIT: 2 };
  /** Was in einem Durchgang aus vier Runden entsteht; der nächste baut das andere. */
  const BAU = { BRUECKE: 0, BAHN: 1 };
  const RUNDEN = 4, LANG_MIN = 15, ARBEIT_MAX = 90, PAUSE_MAX = 30, MINUTE_MS = 60000;
  /** So lange ist das Ende einer Phase auffällig zu sehen. */
  const ZEICHEN_MS = 4000;

  function erzeuge() {
    return { arbeit: 25, pause: 5, phase: PHASE.AUS, haelt: false, runde: 1, rest: 0, dauer: 0, um: 0, zeichen: 0, ereignis: EREIGNIS.KEINS, bauwerk: BAU.BRUECKE };
  }

  /** Welches Bauwerk der laufende oder nächste Durchgang baut */
  function setzeBau(p, bauwerk) { p.bauwerk = bauwerk === BAU.BAHN ? BAU.BAHN : BAU.BRUECKE; }

  /** Längen in Minuten; ungültige bleiben ohne Wirkung. */
  function stelleEin(p, arbeit, pause) {
    if (!(arbeit >= 1 && arbeit <= ARBEIT_MAX && pause >= 1 && pause <= PAUSE_MAX)) return false;
    p.arbeit = arbeit;
    p.pause = pause;
    return true;
  }
  /** Die lange Pause ist nie kürzer als die kurze. */
  const langePause = (pause) => Math.max(LANG_MIN, pause);

  const laeuft = (p) => p.phase >= PHASE.ARBEIT && p.phase <= PHASE.LANG && !p.haelt;

  function beginneArbeit(p, ms) {
    Object.assign(p, { phase: PHASE.ARBEIT, haelt: false, rest: p.arbeit * MINUTE_MS, dauer: p.arbeit * MINUTE_MS, um: ms, zeichen: 0 });
  }
  function starte(p, ms) {
    p.runde = 1;
    p.ereignis = EREIGNIS.KEINS;
    beginneArbeit(p, ms);
  }
  function beende(p) { Object.assign(p, { phase: PHASE.AUS, haelt: false, runde: 1, rest: 0, dauer: 0, zeichen: 0, ereignis: EREIGNIS.KEINS }); }
  function halteAn(p) { if (laeuft(p)) p.haelt = true; }
  /** Weiter nach dem Anhalten oder in die nächste Runde */
  function weiter(p, ms) {
    if (p.phase === PHASE.BEREIT) beginneArbeit(p, ms);
    p.haelt = false;
  }
  /** Tippen oder BOOT in der Uhr: startet nur die wartende Runde, sonst geschieht nichts. */
  function bestaetige(p, ms) {
    if (p.phase !== PHASE.BEREIT) return false;
    beginneArbeit(p, ms);
    return true;
  }

  function wechsle(p) {
    p.zeichen = ZEICHEN_MS;
    if (p.phase === PHASE.ARBEIT) {
      p.phase = p.runde === RUNDEN ? PHASE.LANG : PHASE.PAUSE;
      p.dauer = (p.phase === PHASE.LANG ? langePause(p.pause) : p.pause) * MINUTE_MS;
      p.rest += p.dauer;
      p.ereignis = EREIGNIS.PAUSE;
    } else {
      if (p.phase === PHASE.LANG) p.bauwerk = 1 - p.bauwerk; // Durchgang fertig
      p.phase = PHASE.BEREIT;
      p.runde = p.runde % RUNDEN + 1;
      p.rest = p.dauer = 0;
      p.ereignis = EREIGNIS.ARBEIT;
    }
  }

  /** In jedem Bild aufrufen. */
  function stelle(p, ms) {
    const vergangen = (ms - p.um) >>> 0; // die laufende Zeit darf überlaufen
    p.um = ms;
    p.zeichen = Math.max(0, p.zeichen - vergangen);
    if (!laeuft(p)) return;
    p.rest -= vergangen;
    while (laeuft(p) && p.rest <= 0) wechsle(p);
  }

  /** Liefert das Ende einer Phase einmal. */
  function nimmEreignis(p) {
    const e = p.ereignis;
    p.ereignis = EREIGNIS.KEINS;
    return e;
  }

  /** Was Uhr, Pointer und Menü zeigen; rest in Sekunden, vergangen und dauer der Phase in ms. Bis die nächste erste Runde beginnt, bleibt
      das fertige Bauwerk stehen. */
  const stand = (p) => ({ phase: p.phase, haelt: p.haelt, runde: p.runde, rest: teile(p.rest + 999, 1000), zeichen: p.zeichen > 0,
    bauwerk: p.phase === PHASE.BEREIT && p.runde === 1 ? 1 - p.bauwerk : p.bauwerk, vergangen: p.dauer - p.rest, dauer: p.dauer });

  // --- Vorführung: ein Durchgang mit 25 und 5 min in gut zwei Minuten, unabhängig vom echten Timer ---
  const RAFFER = 60, RAFFER_WARTET_MS = 1500, RAFFER_ENDE_MS = 4000;

  const erzeugeRaffer = () => ({ p: erzeuge(), um: 0, uhr: 0, wartet: 0 });
  function starteRaffer(r, ms, bauwerk) {
    Object.assign(r, { p: erzeuge(), um: ms, uhr: 0, wartet: 0 });
    setzeBau(r.p, bauwerk);
    starte(r.p, 0);
  }
  /** In jedem Bild aufrufen; am Ende des Durchgangs ist die Phase wieder AUS. */
  function stelleRaffer(r, ms) {
    const vergangen = (ms - r.um) >>> 0;
    r.um = ms;
    if (r.p.phase === PHASE.AUS) return;
    if (r.p.phase !== PHASE.BEREIT) {
      r.uhr += vergangen * RAFFER;
      r.wartet = 0;
      stelle(r.p, r.uhr);
      return;
    }
    r.wartet += vergangen;
    if (r.p.runde === 1 && r.wartet >= RAFFER_ENDE_MS) beende(r.p);
    else if (r.p.runde > 1 && r.wartet >= RAFFER_WARTET_MS) bestaetige(r.p, r.uhr);
  }

  const api = { PHASE, EREIGNIS, BAU, RUNDEN, ARBEIT_MAX, PAUSE_MAX, ZEICHEN_MS, erzeuge, setzeBau, stelleEin, langePause, starte, beende, halteAn, weiter, bestaetige, stelle, nimmEreignis, stand, erzeugeRaffer, starteRaffer, stelleRaffer };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.pomodoro = api;
})(typeof window !== 'undefined' ? window : globalThis);
