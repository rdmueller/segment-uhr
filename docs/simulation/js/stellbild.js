/* Stellbild: malt das Menü für Uhrzeit und Wecker, im Aussehen der WLAN-Einrichtung. */
(function (root) {
  'use strict';
  const { geometrie: G, stellen: M, schrift: S, pinsel: P } = root.SegmentUhr;
  const { rechteck } = P, { schreibe, breite } = S, { ANSICHT } = M;
  const GRUND = '#0a0d14', FELD = '#1a2130', RAND = '#4a566c', HELL = '#dfe7f5', MATT = '#7c8798', GRAU = '#3a4456', GRUEN = '#3df2a0', GELB = '#ffb020', BLAU = '#6fc8ff';

  const UNGESTELLT = 'Klingelt erst, wenn die Uhr gestellt ist', UNGESTELLT_X = 5;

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

  function zeichne(kontext, m) {
    P.nimm(kontext);
    rechteck(0, 0, G.BREITE, G.HOEHE, GRUND);
    const menue = m.ansicht === ANSICHT.MENUE, wecker = m.ansicht === ANSICHT.WECKER;
    if (wecker && !m.gestellt) schreibe(UNGESTELLT, UNGESTELLT_X, 6, 2, GELB); // nimmt den Platz der Überschrift
    else schreibe(menue ? 'Einstellungen' : wecker ? 'Wecker stellen' : 'Uhr stellen', 8, 6, 2, GRUEN);
    if (menue) {
      schreibe('BOOT: weiter  PWR: wählen  BOOT lang: zurück', 372, 10, 1, MATT);
    } else {
      const farbe = wecker && !m.an ? GRAU : HELL;
      schreibe(M.zweistellig(m.stunde), 81, 42, 7, farbe);
      schreibe(M.zweistellig(m.minute), 325, 42, 7, farbe);
      rechteck(237, 52, 8, 8, farbe);
      rechteck(237, 78, 8, 8, farbe);
      if (!wecker) schreibe('OK startet bei Sekunde 0', 100, 134, 2, MATT);
      else if (!m.datum && m.gestellt) schreibe('Mo bis Fr: erst Uhrzeit per WLAN holen', 246, 10, 1, MATT);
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
