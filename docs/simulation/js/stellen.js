/* Stellen: Menü für Uhrzeit und Wecker. Nur Ablauf, gemalt wird in stellbild.js. Touch in Bildpunkten, ms = laufende Zeit. */
(function (root) {
  'use strict';
  const ANSICHT = { AUS: 0, MENUE: 1, UHR: 2, WECKER: 3 };
  const TIPP = { DRUCK: 1, ZIEHT: 2, LOS: 3 };
  const KNOPF = { UHR: 1, WECKER: 2, ZURUECK: 3, STUNDE_MINUS: 4, STUNDE_PLUS: 5, MINUTE_MINUS: 6, MINUTE_PLUS: 7, OK: 8, ABBRECHEN: 9, AN: 10, ART: 11 };
  const ARTEN = ['einmal', 'täglich', 'Mo bis Fr'];
  const RUHE_MS = 30000;
  /** Halten auf Plus und Minus: erster Schritt nach WARTE_MS, dann alle so viele ms, je länger, desto schneller. */
  const WARTE_MS = 450, SCHRITTE = [[1500, 160], [3000, 80], [0, 40]];

  function erzeuge() {
    return { ansicht: ANSICHT.AUS, stunde: 0, minute: 0, an: false, art: 1, datum: false, gestellt: true, uhrMinute: 0, wecker: null, fokus: 0, gedrueckt: -1, start: -1,
      beruehrt: false, jetzt: 0, eingabeUm: 0, druckUm: 0, gezaehltUm: 0, ergebnis: null };
  }

  const zweistellig = (n) => `${n < 10 ? '0' : ''}${n}`;
  const zeittext = (minute) => `${zweistellig(Math.floor(minute / 60))}:${zweistellig(minute % 60)}`;

  /** x, y, b, h, text, kennung; zuerst kommt, was BOOT zuerst erreicht. */
  function knoepfe(m) {
    const k = (x, y, b, h, text, kennung) => ({ x, y, b, h, text, kennung });
    if (m.ansicht === ANSICHT.AUS) return [];
    if (m.ansicht === ANSICHT.MENUE) {
      return [k(8, 34, 204, 130, 'Uhr stellen', KNOPF.UHR),
        k(218, 34, 204, 130, `Wecker\n${m.wecker.an ? zeittext(m.wecker.minute) : 'aus'}`, KNOPF.WECKER),
        k(428, 34, 204, 130, 'Zurück', KNOPF.ZURUECK)];
    }
    const alle = [k(8, 28, 64, 84, '-', KNOPF.STUNDE_MINUS), k(166, 28, 64, 84, '+', KNOPF.STUNDE_PLUS),
      k(252, 28, 64, 84, '-', KNOPF.MINUTE_MINUS), k(410, 28, 64, 84, '+', KNOPF.MINUTE_PLUS)];
    if (m.ansicht === ANSICHT.WECKER) alle.push(k(8, 118, 222, 48, m.an ? 'Wecker an' : 'Wecker aus', KNOPF.AN), k(252, 118, 222, 48, ARTEN[m.art], KNOPF.ART));
    alle.push(k(488, 6, 144, 77, 'OK', KNOPF.OK), k(488, 89, 144, 77, 'Abbrechen', KNOPF.ABBRECHEN));
    return alle;
  }

  function zeige(m, ansicht) {
    m.ansicht = ansicht;
    m.fokus = 0;
    m.eingabeUm = m.jetzt;
    stoere(m);
  }

  /** Lässt los, ohne etwas zu wählen: Das Bild hat sich gedreht, oder der Wecker klingelt. */
  function stoere(m) {
    m.gedrueckt = m.start = -1;
    m.beruehrt = false;
    m.eingabeUm = m.jetzt;
  }

  /** uhrMinute = gezeigte Uhrzeit, wecker = { an, minute, art }, datum = Ist der Wochentag bekannt?, gestellt = Ist es die Uhr? */
  function oeffne(m, ms, uhrMinute, wecker, datum, gestellt = true) {
    m.jetzt = ms;
    m.uhrMinute = uhrMinute;
    m.wecker = { an: wecker.an, minute: wecker.minute, art: wecker.art };
    m.datum = datum;
    m.gestellt = gestellt;
    m.ergebnis = null;
    zeige(m, ANSICHT.MENUE);
  }

  function zaehle(m, kennung) {
    if (kennung === KNOPF.STUNDE_PLUS) m.stunde = (m.stunde + 1) % 24;
    if (kennung === KNOPF.STUNDE_MINUS) m.stunde = (m.stunde + 23) % 24;
    if (kennung === KNOPF.MINUTE_PLUS) m.minute = (m.minute + 1) % 60;
    if (kennung === KNOPF.MINUTE_MINUS) m.minute = (m.minute + 59) % 60;
    if (m.ansicht === ANSICHT.WECKER) m.an = true; // Wer eine Weckzeit wählt, will geweckt werden.
  }
  const zaehlt = (kennung) => kennung >= KNOPF.STUNDE_MINUS && kennung <= KNOPF.MINUTE_PLUS;

  function druecke(m, kennung) {
    if (zaehlt(kennung)) return zaehle(m, kennung);
    const minute = m.stunde * 60 + m.minute;
    switch (kennung) {
      case KNOPF.UHR:
      case KNOPF.WECKER: {
        const start = kennung === KNOPF.UHR ? m.uhrMinute : m.wecker.minute;
        m.stunde = Math.floor(start / 60);
        m.minute = start % 60;
        m.an = m.wecker.an;
        m.art = m.wecker.art;
        return zeige(m, kennung === KNOPF.UHR ? ANSICHT.UHR : ANSICHT.WECKER);
      }
      case KNOPF.AN:
        m.an = !m.an;
        return undefined;
      case KNOPF.ART:
        m.art = (m.art + 1) % (m.datum ? 3 : 2);
        return undefined;
      case KNOPF.OK:
        m.ergebnis = m.ansicht === ANSICHT.UHR ? { ansicht: m.ansicht, minute } : { ansicht: m.ansicht, an: m.an, minute, art: m.art };
        return zeige(m, ANSICHT.AUS);
      default: return brichAb(m); // Zurück, Abbrechen
    }
  }

  /** Einen Schritt zurück, ohne etwas zu ändern (BOOT lang). */
  function brichAb(m) { zeige(m, m.ansicht === ANSICHT.MENUE || m.ansicht === ANSICHT.AUS ? ANSICHT.AUS : ANSICHT.MENUE); }

  const knopfAn = (liste, x, y) => liste.findIndex((k) => x >= k.x && x < k.x + k.b && y >= k.y && y < k.y + k.h);

  /** Plus und Minus zählen beim Drücken, alles andere wirkt beim Loslassen auf dem Knopf, auf dem der Finger begann. */
  function beruehre(m, art, x, y) {
    if (m.ansicht === ANSICHT.AUS) return;
    m.eingabeUm = m.jetzt;
    const liste = knoepfe(m), k = knopfAn(liste, x, y);
    if (art === TIPP.DRUCK) {
      m.beruehrt = true;
      m.start = k;
      m.druckUm = m.gezaehltUm = m.jetzt;
      if (k >= 0 && zaehlt(liste[k].kennung)) zaehle(m, liste[k].kennung);
    }
    if (!m.beruehrt) return;
    m.gedrueckt = k === m.start ? k : -1;
    if (art !== TIPP.LOS) return;
    const gewaehlt = m.gedrueckt;
    m.gedrueckt = -1;
    m.beruehrt = false;
    if (gewaehlt >= 0 && !zaehlt(liste[gewaehlt].kennung)) druecke(m, liste[gewaehlt].kennung);
  }

  /** BOOT kurz */
  function weiter(m) {
    m.eingabeUm = m.jetzt;
    const n = knoepfe(m).length;
    if (n) m.fokus = (m.fokus + 1) % n;
  }
  /** PWR kurz */
  function waehle(m) {
    m.eingabeUm = m.jetzt;
    const liste = knoepfe(m);
    if (liste.length) druecke(m, liste[m.fokus].kennung);
  }

  /** Regelmäßig aufrufen: zählt beim Halten weiter und schließt nach langer Ruhe. */
  function zeit(m, ms) {
    m.jetzt = ms;
    if (m.ansicht === ANSICHT.AUS) return;
    if (m.beruehrt) m.eingabeUm = ms;
    if (ms - m.eingabeUm >= RUHE_MS) return zeige(m, ANSICHT.AUS);
    if (m.gedrueckt < 0) return;
    const { kennung } = knoepfe(m)[m.gedrueckt], seit = ms - m.druckUm;
    if (!zaehlt(kennung) || seit < WARTE_MS) return;
    let schritt = SCHRITTE[2][1];
    for (let i = 1; i >= 0; i--) if (seit < SCHRITTE[i][0]) schritt = SCHRITTE[i][1];
    if (ms - m.gezaehltUm < schritt) return;
    m.gezaehltUm = ms;
    zaehle(m, kennung);
  }

  /** Was mit OK bestätigt wurde, einmal; sonst null */
  function nimmErgebnis(m) {
    const e = m.ergebnis;
    m.ergebnis = null;
    return e;
  }

  const api = { ANSICHT, TIPP, KNOPF, RUHE_MS, erzeuge, knoepfe, oeffne, stoere, beruehre, weiter, waehle, brichAb, zeit, nimmErgebnis, zweistellig, zeittext };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.stellen = api;
})(typeof window !== 'undefined' ? window : globalThis);
