/* Akku: aus der Spannung wird eine ruhige Prozentzahl. Rechnet nur mit ganzen Zahlen, kennt kein Bild. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined', { teile } = knoten ? require('./bahn.js') : root.SegmentUhr.bahn, Ladung = knoten ? require('./ladung.js') : root.SegmentUhr.ladung;
  /**
   * Restladung in Prozent bei 3,2 V, 3,3 V, ... 4,2 V. Mittel der drei Spalten (Sanyo 2600 mAh, Panasonic CGR18650CH, Panasonic
   * NCR18650B) aus "Estimated remaining capacity", https://lygte-info.dk/info/BatteryChargePercent%20UK.html, gemessen eine Stunde
   * nach dem Entladen. Welche Zelle im Gerät steckt, weiß die Uhr nicht: Um 3,7 V liegen die drei 40 Punkte auseinander.
   */
  const KURVE = [0, 0, 2, 8, 19, 38, 55, 70, 82, 93, 100], AB_MV = 3200, SCHRITT_MV = 100;
  /** Jede Messung zählt ein Sechzehntel: bei einer alle zwei Sekunden folgt die Anzeige in etwa einer halben Minute. */
  const TRAEGHEIT = 16;
  /** So viele Messungen ohne Akku in Folge, bis er als fehlend gilt */
  const FEHLT_AB = 3;
  /** Unter LEER_MV warnt die Tafel, ab GUT_MV nicht mehr; unter SCHWACH Prozent fällt das Symbol auf. */
  const LEER_MV = 3400, GUT_MV = 3500, SCHWACH = 15;

  function prozentVon(mv) {
    const ab = mv - AB_MV, i = teile(ab, SCHRITT_MV);
    if (ab <= 0) return 0;
    if (i >= KURVE.length - 1) return 100;
    return KURVE[i] + teile((KURVE[i + 1] - KURVE[i]) * (ab % SCHRITT_MV) + teile(SCHRITT_MV, 2), SCHRITT_MV);
  }

  /** prozent = -1: kein Akku messbar */
  const erzeuge = () => ({ summe: 0, prozent: -1, leer: false, fehlt: 0, ladung: Ladung.erzeuge() });
  /** Geglättete Spannung in mV ohne den Aufschlag des Ladens, 0 = kein Akku */
  const millivolt = (a) => teile(a.summe, TRAEGHEIT);

  /** mv = neue Messung, 0 = kein Akku messbar */
  function miss(a, mv) {
    if (mv <= 0) {
      if (++a.fehlt >= FEHLT_AB) Object.assign(a, erzeuge(), { fehlt: FEHLT_AB });
      return;
    }
    a.fehlt = 0;
    const erste = a.prozent < 0, ruhig = Ladung.miss(a.ladung, mv);
    if (!erste && ruhig <= 0) return;
    a.summe = erste ? mv * TRAEGHEIT : a.summe + ruhig - millivolt(a);
    const glatt = millivolt(a), neu = prozentVon(glatt);
    a.leer = glatt < (a.leer ? GUT_MV : LEER_MV);
    // Einen Punkt Abstand lässt die Zahl stehen, sonst wechselte sie an jeder Grenze hin und her
    if (erste || neu === 0 || neu === 100) a.prozent = neu;
    else if (neu > a.prozent + 1) a.prozent = neu - 1;
    else if (neu < a.prozent - 1) a.prozent = neu + 1;
  }

  const api = { KURVE, SCHWACH, FEHLT_AB, prozentVon, erzeuge, millivolt, miss };
  if (knoten) module.exports = api;
  else root.SegmentUhr.akku = api;
})(typeof window !== 'undefined' ? window : globalThis);
