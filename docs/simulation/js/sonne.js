/* Sonne: Auf- und Untergang in Minuten des Tages, Uhrzeit wie in Berlin samt Sommerzeit.
   Rechenweg des NOAA Solar Calculator (https://gml.noaa.gov/grad/solcalc/calcdetails.html) nach Jean Meeus, Astronomical
   Algorithms. Nur hier rechnet die Uhr mit Gleitkomma; heraus kommen zwei ganze Minuten. */
(function (root) {
  'use strict';
  const K = typeof module !== 'undefined' ? require('./kalender.js') : root.SegmentUhr.kalender;
  const GRAD = 3.14159265358979323846 / 180;
  /** Mitte der Sonne beim Auf- und Untergang: halber Durchmesser und mittlere Lichtbrechung unter dem Horizont */
  const ZENIT = 90.833;
  /** So oft wird der Sonnenstand zum gefundenen Zeitpunkt neu berechnet. */
  const RUNDEN = 3;

  /** Zeitgleichung in Minuten und Deklination in Bogenmaß; t = julianische Jahrhunderte seit 1.1.2000, 12 Uhr */
  function stand(t) {
    const laenge = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360 * GRAD;
    const anomalie = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * GRAD;
    const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const mitte = (Math.sin(anomalie) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * anomalie) * (0.019993 - 0.000101 * t)
      + Math.sin(3 * anomalie) * 0.000289) * GRAD;
    const knoten = (125.04 - 1934.136 * t) * GRAD;
    const scheinbar = laenge + mitte - (0.00569 + 0.00478 * Math.sin(knoten)) * GRAD;
    const schiefe = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(knoten)) * GRAD;
    const wurzel = Math.sin(schiefe / 2) / Math.cos(schiefe / 2), y = wurzel * wurzel;
    const gleichung = y * Math.sin(2 * laenge) - 2 * e * Math.sin(anomalie) + 4 * e * y * Math.sin(anomalie) * Math.cos(2 * laenge)
      - 0.5 * y * y * Math.sin(4 * laenge) - 1.25 * e * e * Math.sin(2 * anomalie);
    return { gleichung: 4 * gleichung / GRAD, deklination: Math.asin(Math.sin(schiefe) * Math.sin(scheinbar)) };
  }

  /** Minuten nach 0 Uhr UTC; seite = 1 Aufgang, -1 Untergang */
  function ereignis(tage, breite, laenge, seite) {
    const b = breite * GRAD;
    let minuten = 720;
    for (let i = 0; i < RUNDEN; i++) {
      const { gleichung, deklination } = stand((tage - 0.5 + minuten / 1440) / 36525);
      const winkel = Math.acos(Math.cos(ZENIT * GRAD) / (Math.cos(b) * Math.cos(deklination)) - Math.sin(b) / Math.cos(b) * (Math.sin(deklination) / Math.cos(deklination)));
      minuten = 720 - 4 * (laenge + seite * winkel / GRAD) - gleichung;
    }
    return minuten;
  }

  /** tage seit dem 1.1.2000, ort mit Breite und Länge in hundertstel Grad; genau = Minuten ungerundet, nur für Tests */
  function zeiten(tage, ort) {
    const versatz = K.sommerzeit(tage) ? 120 : 60;
    const genau = [1, -1].map((seite) => ereignis(tage, ort.breite / 100, ort.laenge / 100, seite) + versatz);
    return { auf: Math.floor(genau[0] + 0.5), unter: Math.floor(genau[1] + 0.5), genau };
  }

  const api = { zeiten };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.sonne = api;
})(typeof window !== 'undefined' ? window : globalThis);
