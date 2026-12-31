/* Stellbild: malt das Menü für Uhrzeit, Datum, Wecker, Ort und Pomodoro, im Aussehen der WLAN-Einrichtung. */
(function (root) {
  'use strict';
  const { geometrie: G, stellen: M, schrift: S, pinsel: P, kalender: K, orte: Orte, pomodoro: Pomo } = root.SegmentUhr;
  const { rechteck } = P, { schreibe, breite } = S, { ANSICHT } = M;
  const GRUND = '#0a0d14', FELD = '#1a2130', RAND = '#4a566c', HELL = '#dfe7f5', MATT = '#7c8798', GRAU = '#3a4456', GRUEN = '#3df2a0', GELB = '#ffb020', BLAU = '#6fc8ff';

  const UNGESTELLT = 'Klingelt erst, wenn die Uhr gestellt ist', UNGESTELLT_X = 5;

  const TITEL = { [ANSICHT.AUS]: '', [ANSICHT.MENUE]: 'Einstellungen', [ANSICHT.UHR]: 'Uhr stellen', [ANSICHT.WECKER]: 'Wecker stellen', [ANSICHT.DATUM]: 'Datum stellen', [ANSICHT.ORT]: 'Ort für den Sonnenstand', [ANSICHT.POMODORO]: 'Pomodoro' };

  const mittig = (t, x, y, groesse, farbe) => schreibe(t, x - (breite(t, groesse) >> 1), y, groesse, farbe);

  function knopf(m, k, i) {
    const unten = i === m.gedrueckt, groesse = k.text === '+' || k.text === '-' ? 6 : k.text === 'OK' ? 4 : 2;
    rechteck(k.x + 1, k.y + 1, k.b - 2, k.h - 2, unten ? GELB : i === m.fokus ? BLAU : RAND);
    if (!unten) rechteck(k.x + 3, k.y + 3, k.b - 6, k.h - 6, FELD);
    const zeilen = k.text.split('\n'), schritt = (S.ZEICHEN_H + 2) * groesse;
    let y = k.y + ((k.h - (zeilen.length * schritt - 3 * groesse)) >> 1);
    for (const zeile of zeilen) {
      mittig(zeile, k.x + (k.b >> 1), y, groesse, unten ? GRUND : HELL);
      y += schritt;
    }
  }

  function pomodoro(m) {
    const { phase, haelt, rest, runde } = m.pomodoro;
    if (phase === Pomo.PHASE.AUS) {
      mittig(M.zweistellig(m.arbeit), 119, 42, 7, HELL);
      mittig(M.zweistellig(m.pause), 363, 42, 7, HELL);
      mittig('Minuten Arbeit', 119, 120, 2, HELL);
      mittig('Minuten Pause', 363, 120, 2, HELL);
      mittig(`Nach ${Pomo.RUNDEN} Runden ${Pomo.langePause(m.pause)} Minuten Pause`, 241, 146, 2, MATT);
      return;
    }
    const arbeit = phase === Pomo.PHASE.ARBEIT, bereit = phase === Pomo.PHASE.BEREIT;
    mittig(bereit ? 'Pause vorbei' : arbeit ? 'Arbeit' : phase === Pomo.PHASE.LANG ? 'Lange Pause' : 'Pause', 126, 36, 3, arbeit || bereit ? GELB : BLAU);
    mittig(`${M.zweistellig(Math.floor(rest / 60))}:${M.zweistellig(rest % 60)}`, 126, 72, 6, haelt ? GRAU : HELL);
    mittig(`Runde ${runde} von ${Pomo.RUNDEN}`, 126, 138, 2, MATT);
  }

  function zeichne(kontext, m) {
    P.nimm(kontext);
    rechteck(0, 0, G.BREITE, G.HOEHE, GRUND);
    const wecker = m.ansicht === ANSICHT.WECKER;
    if (wecker && !m.gestellt) schreibe(UNGESTELLT, UNGESTELLT_X, 6, 2, GELB); // nimmt den Platz der Überschrift
    else schreibe(TITEL[m.ansicht], 8, 6, 2, GRUEN);
    if (m.ansicht === ANSICHT.MENUE) {
      schreibe('BOOT: weiter  PWR: wählen  BOOT lang: zurück', 372, 10, 1, MATT);
    } else if (m.ansicht === ANSICHT.DATUM) {
      const tag = K.TAGE[K.wochentag(K.tageVon(m))];
      schreibe(tag, 476 - breite(tag, 2), 6, 2, HELL);
      mittig(M.zweistellig(m.tag), 74, 28, 4, HELL);
      mittig(M.zweistellig(m.monat), 242, 28, 4, HELL);
      mittig(String(m.jahr), 410, 28, 4, HELL);
      rechteck(156, 50, 6, 6, HELL);
      rechteck(324, 50, 6, 6, HELL);
    } else if (m.ansicht === ANSICHT.ORT) {
      mittig(Orte.ORTE[m.ort].name, 241, 56, 4, HELL);
      mittig(m.sonne ? `Sonne heute ${M.zeittext(m.sonne.auf)} bis ${M.zeittext(m.sonne.unter)}` : 'Sonnenzeiten erst mit Datum', 241, 134, 2, MATT);
    } else if (m.ansicht === ANSICHT.POMODORO) {
      pomodoro(m);
    } else {
      const farbe = wecker && !m.an ? GRAU : HELL;
      schreibe(M.zweistellig(m.stunde), 81, 42, 7, farbe);
      schreibe(M.zweistellig(m.minute), 325, 42, 7, farbe);
      rechteck(237, 52, 8, 8, farbe);
      rechteck(237, 78, 8, 8, farbe);
      if (!wecker) schreibe('OK startet bei Sekunde 0', 100, 134, 2, MATT);
      else if (!m.datum && m.gestellt) schreibe('Mo bis Fr: erst das Datum stellen', 270, 10, 1, MATT);
    }
    M.knoepfe(m).forEach((k, i) => knopf(m, k, i));
  }

  /** Kurz vor dem Ausschalten mit gestelltem Wecker. zeit = Weckzeit, null = er schlummert gerade */
  function zeichneAus(kontext, zeit) {
    P.nimm(kontext);
    rechteck(0, 0, G.BREITE, G.HOEHE, GRUND);
    mittig(zeit ? `Wecker ${zeit} klingelt nicht,` : 'Der Wecker klingelt nicht mehr,', G.BREITE >> 1, 52, 3, GELB);
    mittig('solange das Gerät aus ist.', G.BREITE >> 1, 92, 3, HELL);
  }

  root.SegmentUhr.stellbild = { UNGESTELLT, UNGESTELLT_X, zeichne, zeichneAus };
})(window);
