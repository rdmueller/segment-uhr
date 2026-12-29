/* Kalender: Tage seit dem 1.1.2000, Wochentag, Schaltjahre, Sommerzeit. Nur ganze Zahlen, gültig für 2000 bis 2099. */
(function (root) {
  'use strict';
  const teile = (a, b) => Math.trunc(a / b);
  /** Wählbare Jahre; die Echtzeituhr des Geräts kennt nur zweistellige */
  const JAHR_AB = 2024, JAHR_BIS = 2099;
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  const tageImMonat = (jahr, monat) => (monat === 2 ? (jahr % 4 === 0 ? 29 : 28) : 30 + (monat + teile(monat, 8)) % 2);
  const gueltig = ({ jahr, monat, tag }) => jahr >= JAHR_AB && jahr <= JAHR_BIS && monat >= 1 && monat <= 12 && tag >= 1 && tag <= tageImMonat(jahr, monat);

  /** Tage seit dem 1.1.2000 */
  function tageVon({ jahr, monat, tag }) {
    let n = (jahr - 2000) * 365 + teile(jahr - 2000 + 3, 4) + tag - 1;
    for (let m = 1; m < monat; m++) n += tageImMonat(jahr, m);
    return n;
  }
  function datumVon(tage) {
    const jahr = 2000 + teile(tage * 4, 1461);
    let monat = 1, tag = tage - tageVon({ jahr, monat: 1, tag: 1 }) + 1;
    while (tag > tageImMonat(jahr, monat)) tag -= tageImMonat(jahr, monat++);
    return { jahr, monat, tag };
  }
  /** 0 = Sonntag */
  const wochentag = (tage) => (tage + 6) % 7;

  /** Letzter Sonntag eines Monats mit 31 Tagen */
  function letzterSonntag(jahr, monat) {
    const ende = tageVon({ jahr, monat, tag: 31 });
    return ende - wochentag(ende);
  }
  /** Gilt an diesem Tag nach der Umstellung Sommerzeit? EU-Regel: letzter Sonntag im März bis letzter Sonntag im Oktober */
  function sommerzeit(tage) {
    const { jahr } = datumVon(tage);
    return tage >= letzterSonntag(jahr, 3) && tage < letzterSonntag(jahr, 10);
  }

  /** "JJJJ-MM-TT" als Datum oder null */
  function lies(text) {
    const t = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || '');
    const d = t && { jahr: Number(t[1]), monat: Number(t[2]), tag: Number(t[3]) };
    return d && gueltig(d) ? d : null;
  }

  const TAG_MS = 86400000, NAH_MS = 2 * 3600000;
  /**
   * Um wie viele Tage sich das Datum ändert, wenn jemand die Uhr von einer Tageszeit auf eine andere stellt: Kleine Schritte bis
   * zwei Stunden (Gangfehler, Zeitumstellung) laufen auf dem kürzesten Weg über Mitternacht, bei größeren bleibt das Datum.
   */
  function tageswechsel(vonMs, nachMs) {
    const weg = ((nachMs - vonMs) % TAG_MS + TAG_MS + TAG_MS / 2) % TAG_MS - TAG_MS / 2, ziel = vonMs + weg;
    if (Math.abs(weg) > NAH_MS) return 0;
    return ziel < 0 ? -1 : ziel >= TAG_MS ? 1 : 0;
  }

  const zwei = (n) => String(n).padStart(2, '0');
  const alsText = (tage) => { const d = datumVon(tage); return `${d.jahr}-${zwei(d.monat)}-${zwei(d.tag)}`; };

  const api = { JAHR_AB, JAHR_BIS, TAGE, tageImMonat, gueltig, tageVon, datumVon, wochentag, sommerzeit, tageswechsel, lies, alsText };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.kalender = api;
})(typeof window !== 'undefined' ? window : globalThis);
