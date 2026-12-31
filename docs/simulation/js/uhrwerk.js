/* Uhrwerk: übersetzt vergangene Uhrzeit in feste Takte und holt Lücken auf. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const A = knoten ? require('./automat.js') : root.SegmentUhr.automat;

  /** Längere Lücken (Tab im Hintergrund, Standby) werden nur ab hier nachgespielt. */
  const MAX_LUECKE_MS = 120000;

  /** Ab dieser Lücke gilt die Zeit als nachgeholt. */
  const AUFHOLEN_MS = 1000;

  /** Früher beginnt kein Umbau: die Hälfte der erlaubten 26 s und etwas Luft. */
  const VORLAUF_MS = 15000;

  /** So kurz vor dem Wechsel bleibt er in der Nähe: ein Ausflug zum Putzen und zurück samt halbem Umbau. */
  const RUHE_MS = 23000;

  /** Zielminute für den Zeitpunkt ms. Der Umbau beginnt um seine halbe Dauer vor dem Minutenwechsel. */
  function zielFuer(uhr, ms, tempo, minuteVon) {
    const minute = minuteVon(ms), naechste = (minute + 1) % 1440;
    const rest = 60000 - ms % 60000;
    if (rest > VORLAUF_MS) return minute;
    if (uhr.ziel === naechste) return naechste; // hat schon begonnen
    if (uhr.ziel !== minute || !A.istFertig(uhr)) return minute;
    // Der Automat merkt sich den Plan, deshalb ist die Frage in jedem Takt billig.
    const umbau = A.umbauMs(uhr, naechste);
    uhr.baldMs = Math.max(0, Math.floor(rest * tempo - umbau / 2)); // Der Transporter fährt schon los.
    return rest * 2 * tempo <= umbau ? naechste : minute;
  }

  function erzeuge(jetztMs) { return { zuletzt: jetztMs }; }

  /** Bringt die Uhr auf jetztMs. minuteVon(ms) liefert die Minute des Tages (0..1439). */
  function stelle(w, uhr, jetztMs, tempo, minuteVon) {
    if (jetztMs < w.zuletzt) w.zuletzt = jetztMs; // Uhr wurde zurückgestellt
    if (jetztMs - w.zuletzt > MAX_LUECKE_MS) w.zuletzt = jetztMs - MAX_LUECKE_MS;
    uhr.nachgeholt = jetztMs - w.zuletzt > AUFHOLEN_MS; // Diese Zeit hat niemand gesehen.
    const schritt = A.TAKT_MS / tempo;
    while (w.zuletzt + schritt <= jetztMs) {
      w.zuletzt += schritt;
      uhr.frist = Math.floor((60000 - w.zuletzt % 60000) * tempo);
      uhr.ruhe = (60000 - w.zuletzt % 60000) * tempo <= RUHE_MS;
      uhr.baldMs = 1 << 28;
      A.setzeZiel(uhr, zielFuer(uhr, w.zuletzt, tempo, minuteVon));
      A.takt(uhr);
    }
    A.setzeZiel(uhr, zielFuer(uhr, jetztMs, tempo, minuteVon));
  }

  const api = { MAX_LUECKE_MS, erzeuge, stelle };
  if (knoten) module.exports = api;
  else root.SegmentUhr.uhrwerk = api;
})(typeof window !== 'undefined' ? window : globalThis);
