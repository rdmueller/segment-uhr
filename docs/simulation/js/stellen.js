/* Stellen: Menü für Uhrzeit, Datum, Wecker, Ort und Pomodoro. Nur Ablauf, gemalt wird in stellbild.js. Touch in Bildpunkten, ms = laufende Zeit. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined', S = root.SegmentUhr;
  const K = knoten ? require('./kalender.js') : S.kalender, Orte = knoten ? require('./orte.js') : S.orte, Sonne = knoten ? require('./sonne.js') : S.sonne;
  const Pomo = knoten ? require('./pomodoro.js') : S.pomodoro;
  const ANSICHT = { AUS: 0, MENUE: 1, UHR: 2, WECKER: 3, DATUM: 4, ORT: 5, POMODORO: 6 };
  const TIPP = { DRUCK: 1, ZIEHT: 2, LOS: 3 };
  const KNOPF = { UHR: 1, WECKER: 2, ZURUECK: 3, STUNDE_MINUS: 4, STUNDE_PLUS: 5, MINUTE_MINUS: 6, MINUTE_PLUS: 7, OK: 8, ABBRECHEN: 9, AN: 10, ART: 11,
    DATUM: 12, ORT: 13, TAG_MINUS: 14, TAG_PLUS: 15, MONAT_MINUS: 16, MONAT_PLUS: 17, JAHR_MINUS: 18, JAHR_PLUS: 19, ORT_MINUS: 20, ORT_PLUS: 21,
    ARBEIT_MINUS: 22, ARBEIT_PLUS: 23, PAUSE_MINUS: 24, PAUSE_PLUS: 25, POMODORO: 26, STARTEN: 27, ANHALTEN: 28, WEITER: 29, BEENDEN: 30 };
  const ARTEN = ['einmal', 'täglich', 'Mo bis Fr'];
  /** Hier beginnt die Auswahl, solange das Datum unbekannt ist. */
  const ANFANG = { jahr: 2027, monat: 1, tag: 1 };
  const RUHE_MS = 30000;
  /** Halten auf Plus und Minus: erster Schritt nach WARTE_MS, dann alle so viele ms, je länger, desto schneller. */
  const WARTE_MS = 450, SCHRITTE = [[1500, 160], [3000, 80], [0, 40]];

  function erzeuge() {
    return { ansicht: ANSICHT.AUS, stunde: 0, minute: 0, an: false, art: 1, tag: 1, monat: 1, jahr: 2027, ort: Orte.VORGABE, uhrOrt: Orte.VORGABE, sonne: null, datum: null, gestellt: true, uhrMinute: 0, wecker: null, fokus: 0, gedrueckt: -1, start: -1,
      beruehrt: false, jetzt: 0, eingabeUm: 0, druckUm: 0, gezaehltUm: 0, ergebnis: null,
      arbeit: 25, pause: 5, uhrArbeit: 25, uhrPause: 5, pomodoro: { phase: Pomo.PHASE.AUS, haelt: false, runde: 1, rest: 0 } };
  }

  const zweistellig = (n) => `${n < 10 ? '0' : ''}${n}`;
  const zeittext = (minute) => `${zweistellig(Math.floor(minute / 60))}:${zweistellig(minute % 60)}`;

  /** Zweite Zeile im Menü */
  function kurzstand({ pomodoro: { phase, haelt, rest }, uhrArbeit, uhrPause }) {
    if (phase === Pomo.PHASE.AUS) return `${uhrArbeit} / ${uhrPause} min`;
    if (phase === Pomo.PHASE.BEREIT) return 'wartet';
    return haelt ? 'angehalten' : `${phase === Pomo.PHASE.ARBEIT ? 'Arbeit' : 'Pause'} ${zweistellig(Math.floor(rest / 60))}:${zweistellig(rest % 60)}`;
  }

  /** x, y, b, h, text, kennung; zuerst kommt, was BOOT zuerst erreicht. */
  function knoepfe(m) {
    const k = (x, y, b, h, text, kennung) => ({ x, y, b, h, text, kennung });
    if (m.ansicht === ANSICHT.AUS) return [];
    if (m.ansicht === ANSICHT.MENUE) {
      const d = m.datum;
      return [k(8, 28, 205, 68, 'Uhr\nstellen', KNOPF.UHR),
        k(217, 28, 205, 68, `Datum\n${d ? `${zweistellig(d.tag)}.${zweistellig(d.monat)}.${zweistellig(d.jahr % 100)}` : 'unbekannt'}`, KNOPF.DATUM),
        k(426, 28, 205, 68, `Wecker\n${m.wecker.an ? zeittext(m.wecker.minute) : 'aus'}`, KNOPF.WECKER),
        k(8, 100, 205, 68, `Ort\n${Orte.ORTE[m.uhrOrt].name}`, KNOPF.ORT),
        k(217, 100, 205, 68, `Pomodoro\n${kurzstand(m)}`, KNOPF.POMODORO),
        k(426, 100, 205, 68, 'Zurück', KNOPF.ZURUECK)];
    }
    if (m.ansicht === ANSICHT.POMODORO) {
      const { phase, haelt } = m.pomodoro;
      if (phase === Pomo.PHASE.AUS) {
        return [k(8, 28, 64, 84, '-', KNOPF.ARBEIT_MINUS), k(166, 28, 64, 84, '+', KNOPF.ARBEIT_PLUS), k(252, 28, 64, 84, '-', KNOPF.PAUSE_MINUS),
          k(410, 28, 64, 84, '+', KNOPF.PAUSE_PLUS), k(488, 6, 144, 77, 'Starten', KNOPF.STARTEN), k(488, 89, 144, 77, 'Abbrechen', KNOPF.ABBRECHEN)];
      }
      const oben = phase === Pomo.PHASE.BEREIT ? ['Arbeit starten', KNOPF.WEITER] : haelt ? ['Weiter', KNOPF.WEITER] : ['Anhalten', KNOPF.ANHALTEN];
      return [k(252, 28, 222, 66, ...oben), k(252, 100, 222, 66, 'Beenden', KNOPF.BEENDEN), k(488, 28, 144, 138, 'Zurück', KNOPF.ABBRECHEN)];
    }
    const fertig = [k(488, 6, 144, 77, 'OK', KNOPF.OK), k(488, 89, 144, 77, 'Abbrechen', KNOPF.ABBRECHEN)];
    if (m.ansicht === ANSICHT.DATUM) {
      return [k(8, 62, 64, 104, '-', KNOPF.TAG_MINUS), k(76, 62, 64, 104, '+', KNOPF.TAG_PLUS), k(176, 62, 64, 104, '-', KNOPF.MONAT_MINUS),
        k(244, 62, 64, 104, '+', KNOPF.MONAT_PLUS), k(344, 62, 64, 104, '-', KNOPF.JAHR_MINUS), k(412, 62, 64, 104, '+', KNOPF.JAHR_PLUS), ...fertig];
    }
    if (m.ansicht === ANSICHT.ORT) return [k(8, 28, 64, 84, '-', KNOPF.ORT_MINUS), k(410, 28, 64, 84, '+', KNOPF.ORT_PLUS), ...fertig];
    const alle = [k(8, 28, 64, 84, '-', KNOPF.STUNDE_MINUS), k(166, 28, 64, 84, '+', KNOPF.STUNDE_PLUS),
      k(252, 28, 64, 84, '-', KNOPF.MINUTE_MINUS), k(410, 28, 64, 84, '+', KNOPF.MINUTE_PLUS)];
    if (m.ansicht === ANSICHT.WECKER) alle.push(k(8, 118, 222, 48, m.an ? 'Wecker an' : 'Wecker aus', KNOPF.AN), k(252, 118, 222, 48, ARTEN[m.art], KNOPF.ART));
    return [...alle, ...fertig];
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

  /** uhrMinute = gezeigte Uhrzeit, wecker = { an, minute, art }, datum = { jahr, monat, tag } oder null, gestellt = Ist es die Uhr?, ort = Nummer der Stadt */
  function oeffne(m, ms, uhrMinute, wecker, datum, gestellt = true, ort = Orte.VORGABE) {
    m.jetzt = ms;
    m.uhrMinute = uhrMinute;
    m.wecker = { an: wecker.an, minute: wecker.minute, art: wecker.art };
    m.datum = datum;
    m.gestellt = gestellt;
    m.uhrOrt = ort;
    m.ergebnis = null;
    zeige(m, ANSICHT.MENUE);
  }

  /** Stand des Timers (Pomodoro.stand) und seine gespeicherten Längen; vor dem Öffnen und in jedem Bild. */
  function stellePomodoro(m, stand, arbeit, pause) {
    const andere = stand.phase !== m.pomodoro.phase || stand.haelt !== m.pomodoro.haelt;
    m.pomodoro = stand;
    m.uhrArbeit = arbeit;
    m.uhrPause = pause;
    if (!andere || m.ansicht !== ANSICHT.POMODORO) return;
    m.fokus = 0; // Die Knöpfe haben gewechselt: Was schon gedrückt ist, zählt nicht.
    stoere(m);
  }

  /** Auf- und Untergang in der gewählten Stadt, solange das Datum bekannt ist */
  function waehleOrt(m, ort) {
    m.ort = ort;
    m.sonne = m.datum ? Sonne.zeiten(K.tageVon(m.datum), Orte.ORTE[ort]) : null;
  }

  function zaehle(m, kennung) {
    const letzter = K.tageImMonat(m.jahr, m.monat), jahre = K.JAHR_BIS - K.JAHR_AB + 1, orte = Orte.ORTE.length;
    if (kennung === KNOPF.TAG_PLUS) m.tag = m.tag % letzter + 1;
    if (kennung === KNOPF.TAG_MINUS) m.tag = (m.tag + letzter - 2) % letzter + 1;
    if (kennung === KNOPF.MONAT_PLUS) m.monat = m.monat % 12 + 1;
    if (kennung === KNOPF.MONAT_MINUS) m.monat = (m.monat + 10) % 12 + 1;
    if (kennung === KNOPF.JAHR_PLUS) m.jahr = K.JAHR_AB + (m.jahr - K.JAHR_AB + 1) % jahre;
    if (kennung === KNOPF.JAHR_MINUS) m.jahr = K.JAHR_AB + (m.jahr - K.JAHR_AB + jahre - 1) % jahre;
    m.tag = Math.min(m.tag, K.tageImMonat(m.jahr, m.monat)); // aus dem 31. wird der 30., aus dem 29. Februar der 28.
    if (kennung === KNOPF.ORT_PLUS) waehleOrt(m, (m.ort + 1) % orte);
    if (kennung === KNOPF.ORT_MINUS) waehleOrt(m, (m.ort + orte - 1) % orte);
    if (kennung === KNOPF.STUNDE_PLUS) m.stunde = (m.stunde + 1) % 24;
    if (kennung === KNOPF.STUNDE_MINUS) m.stunde = (m.stunde + 23) % 24;
    if (kennung === KNOPF.MINUTE_PLUS) m.minute = (m.minute + 1) % 60;
    if (kennung === KNOPF.MINUTE_MINUS) m.minute = (m.minute + 59) % 60;
    if (kennung === KNOPF.ARBEIT_PLUS) m.arbeit = m.arbeit % Pomo.ARBEIT_MAX + 1;
    if (kennung === KNOPF.ARBEIT_MINUS) m.arbeit = (m.arbeit + Pomo.ARBEIT_MAX - 2) % Pomo.ARBEIT_MAX + 1;
    if (kennung === KNOPF.PAUSE_PLUS) m.pause = m.pause % Pomo.PAUSE_MAX + 1;
    if (kennung === KNOPF.PAUSE_MINUS) m.pause = (m.pause + Pomo.PAUSE_MAX - 2) % Pomo.PAUSE_MAX + 1;
    if (m.ansicht === ANSICHT.WECKER) m.an = true; // Wer eine Weckzeit wählt, will geweckt werden.
  }
  const zaehlt = (kennung) => (kennung >= KNOPF.STUNDE_MINUS && kennung <= KNOPF.MINUTE_PLUS) || (kennung >= KNOPF.TAG_MINUS && kennung <= KNOPF.PAUSE_PLUS);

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
      case KNOPF.DATUM:
        ({ jahr: m.jahr, monat: m.monat, tag: m.tag } = m.datum || ANFANG);
        return zeige(m, ANSICHT.DATUM);
      case KNOPF.ORT:
        waehleOrt(m, m.uhrOrt);
        return zeige(m, ANSICHT.ORT);
      case KNOPF.POMODORO:
        m.arbeit = m.uhrArbeit;
        m.pause = m.uhrPause;
        return zeige(m, ANSICHT.POMODORO);
      case KNOPF.STARTEN:
      case KNOPF.ANHALTEN:
      case KNOPF.WEITER:
      case KNOPF.BEENDEN:
        m.ergebnis = { ansicht: m.ansicht, tat: kennung, arbeit: m.arbeit, pause: m.pause };
        return zeige(m, ANSICHT.AUS);
      case KNOPF.AN:
        m.an = !m.an;
        return undefined;
      case KNOPF.ART:
        m.art = (m.art + 1) % (m.datum ? 3 : 2);
        return undefined;
      case KNOPF.OK:
        m.ergebnis = {
          [ANSICHT.UHR]: { ansicht: m.ansicht, minute },
          [ANSICHT.WECKER]: { ansicht: m.ansicht, an: m.an, minute, art: m.art },
          [ANSICHT.DATUM]: { ansicht: m.ansicht, datum: { jahr: m.jahr, monat: m.monat, tag: m.tag } },
          [ANSICHT.ORT]: { ansicht: m.ansicht, ort: m.ort },
        }[m.ansicht];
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

  const api = { ANSICHT, TIPP, KNOPF, RUHE_MS, erzeuge, knoepfe, oeffne, stellePomodoro, stoere, beruehre, weiter, waehle, brichAb, zeit, nimmErgebnis, zweistellig, zeittext };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.stellen = api;
})(typeof window !== 'undefined' ? window : globalThis);
