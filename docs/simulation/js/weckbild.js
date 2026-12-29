/* Weckbild: was zu sehen ist, solange der Wecker klingelt. Eine reine Funktion der Zeit; die Uhr arbeitet dahinter weiter.
   Dazu die kleine Glocke neben der Tafel. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, haltung: H, licht: L, pinsel: P, himmel: Himmel, magier: M, bauarbeiter: BA, weckton: T } = root.SegmentUhr;
  const { rechteck, text, sprite, segment } = P, { teile, welle } = B, { FAUST, FINGER } = H.FORM;
  const GRUEN = '#3df2a0', GELB = '#ffd75e', WARNUNG = '#ffb020', FELD = '#1a2130', RAND = '#4a566c', HELL = '#dfe7f5', DUNKEL = '#262c3a', STAHL = '#aab6c8', HOLZ = '#8a5a34';
  const GOLD = { H: '#ffcc26', h: '#cf9412', L: '#fff3b0' }, MATT = { H: '#aab6c8', h: '#6f7b90', L: '#dfe7f5' };
  const GERADE = Array(7).fill(0);

  const GLOCKEN = {
    gross: [
      '............hhhh............',
      '...........hhhhhh...........',
      '...........hhhhhh...........',
      '.........HHHHHHHhhh.........',
      '........HHHHHHHHHhhh........',
      '.......HHHLLHHHHHHhhh.......',
      '......HHHLLHHHHHHHHhhh......',
      '......HHHLLHHHHHHHHhhh......',
      '.....HHHLLHHHHHHHHHHhhh.....',
      '.....HHHLLHHHHHHHHHHhhh.....',
      '.....HHHLLHHHHHHHHHHhhh.....',
      '....HHHLLHHHHHHHHHHHHhhh....',
      '....HHHLLHHHHHHHHHHHHhhh....',
      '....HHHLLHHHHHHHHHHHHhhh....',
      '....HHHLLHHHHHHHHHHHHhhh....',
      '....HHHLLHHHHHHHHHHHHhhh....',
      '...HHHLLHHHHHHHHHHHHHHhhh...',
      '...HHHLLHHHHHHHHHHHHHHhhh...',
      '..hhhhhhhhhhhhhhhhhhhhhhhh..',
      '.HHHHHHHHHHHHHHHHHHHHHHHhhh.',
      'HHHHHHHHHHHHHHHHHHHHHHHHhhhh',
      'HHHHHHHHHHHHHHHHHHHHHHHHhhhh',
    ],
    klein: ['...h...', '..HHh..', '.HLHHh.', '.HLHHh.', '.HHHHh.', 'HHHHHHh', '...h...'],
  };
  /** Mitte und Aufhängung der großen Glocke, Platz der Figur */
  const GLOCKE_X = 562, GLOCKE_Y = 14, FIGUR_X = 502;

  /** Neben der Tafel: Glocke und Weckzeit; wach = schlummert gerade, dann blinkt sie */
  function schild({ text: zeit, wach }, t) {
    rechteck(450, 1, 36, 34, RAND);
    rechteck(451, 2, 35, 32, FELD);
    sprite(GLOCKEN.klein, 461, 5, false, wach && teile(t, 500) % 2 ? MATT : GOLD, GERADE);
    let x = 452;
    for (const zeichen of zeit) {
      if (zeichen === ':') { // schmal, damit es zwischen Ziffer und Tafel passt
        rechteck(x, 25, 2, 2, HELL);
        rechteck(x, 29, 2, 2, HELL);
        x += 4;
      } else {
        text(zeichen, x, 23, 2, HELL);
        x += 8;
      }
    }
  }

  /** Alle Ziffern stimmen und blinken: Es ist so weit. */
  function ziffern(minute, t, li) {
    const masken = G.maskenFuer(minute), farbe = L.ziffer(li, teile(t, 400) % 2 ? GELB : GRUEN);
    for (let z = 0; z < 4; z++) for (let s = 0; s < 7; s++) {
      const l = G.lage(G.platz(z, s)), f = masken[z] & (1 << s) ? farbe : li.leer;
      segment(l.x, l.y, l.winkel, f, f);
    }
    rechteck(G.DOPPELPUNKT_X - 6, 62, 12, 12, farbe);
    rechteck(G.DOPPELPUNKT_X - 6, 102, 12, 12, farbe);
  }

  /** Sie schwingt um ihre Aufhängung, der Klöppel hinkt hinterher, zu beiden Seiten Schallwellen. */
  function glocke(t, seit) {
    const schwung = teile(welle(t, 400) * 10, 256), zeilen = GLOCKEN.gross.map((_, r) => teile(schwung * r, 21));
    const kloeppel = GLOCKE_X - teile(welle(t + 60, 400) * 9, 256), unten = GLOCKE_Y + 44;
    rechteck(GLOCKE_X - 1, 0, 3, GLOCKE_Y, DUNKEL);
    rechteck(kloeppel - 1, unten - 4, 3, 8, DUNKEL);
    rechteck(kloeppel - 4, unten + 3, 8, 6, GOLD.h);
    sprite(GLOCKEN.gross, GLOCKE_X - 28, GLOCKE_Y, false, GOLD, zeilen);
    if (seit >= 150) return;
    for (let i = 0; i < 2; i++) {
      const w = 36 + i * 8 + teile(seit, 30), h = 14 + i * 8;
      for (const s of [-1, 1]) rechteck(GLOCKE_X + s * w - 1, GLOCKE_Y + 24 - (h >> 1), 2, h, GELB);
    }
  }

  /** Magister Nibble schwebt und lässt die Glocke mit Bits läuten. */
  function zauberer(t, seit) {
    const y = 150 - teile(welle(t, 2600) * 3, 256), hebt = seit < 120 ? 4 : 0, hand = { x: 13, y: 24 - hebt };
    M.leuchten(FIGUR_X, y, 256, t);
    M.zeichneKoerper(FIGUR_X, y, { richtung: 1, haende: [{ x: -12, y: 38 }, hand], formen: [H.FORM.OFFEN, FINGER], schwebe: 256, neigung: 0, fahrt: 0, zeit: t, zu: false, blass: 0, sicht: G.FIGUR_H });
    const hx = FIGUR_X + hand.x, hy = y - G.FIGUR_H + hand.y - 6;
    for (let i = 0; i < 5; i++) {
      const p = (t + i * 80) % 400;
      M.funke(hx + teile((GLOCKE_X - 26 - hx) * p, 400), hy + teile((GLOCKE_Y + 34 - hy) * p, 400) - teile(p * (400 - p), 5000), i);
    }
    if (seit < 160) M.sechseck(GLOCKE_X, GLOCKE_Y + 24, 32 + 4 * teile(seit, 40), teile(seit, 80) % 2 ? M.VIOLETT : M.TUERKIS);
  }

  /** Polier Byte steht auf der Hebebühne und schlägt mit dem Hammer. */
  function bauarbeiter(t, seit) {
    const y = 92, trifft = seit < 90, hand = trifft ? { x: 13, y: 22 } : { x: 11, y: 14 };
    BA.zeichneKoerper(FIGUR_X, y, { richtung: 1, haende: [{ x: -11, y: 30 }, hand], formen: [FAUST, FAUST], schwebe: 256, neigung: 0, fahrt: 0, zeit: t, zu: seit < 60, blass: 0, sicht: G.FIGUR_H });
    const hx = FIGUR_X + hand.x, hy = y - G.FIGUR_H + hand.y;
    if (!trifft) {
      rechteck(hx - 1, hy - 16, 3, 18, HOLZ);
      rechteck(hx - 6, hy - 21, 13, 7, STAHL);
      return;
    }
    rechteck(hx - 2, hy - 1, 16, 3, HOLZ);
    rechteck(hx + 12, hy - 7, 7, 13, STAHL);
    for (let i = 0; i < 4; i++) rechteck(hx + 18 + teile(seit, 12) + i % 2 * 3, hy - 14 + i * 7, 3, 2, '#fff3cf');
  }

  /** Was man tun kann, kurz genug für die kleine Schrift */
  function hinweis() {
    rechteck(528, 118, 108, 34, RAND);
    rechteck(530, 120, 104, 30, FELD);
    text('TIPPEN +5 MIN', 531, 123, 2, HELL);
    text('HALTEN AUS', 531, 137, 2, HELL);
  }

  function rahmen(t) {
    if (teile(t, 400) % 2) return;
    rechteck(0, 0, G.BREITE, 3, WARNUNG);
    rechteck(0, G.HOEHE - 3, G.BREITE, 3, WARNUNG);
    rechteck(0, 0, 3, G.HOEHE, WARNUNG);
    rechteck(G.BREITE - 3, 0, 3, G.HOEHE, WARNUNG);
  }

  /** t = ms seit dem ersten Ton, minute = echte Uhrzeit, satz = Figurensatz, li = Licht, takte für die Sterne */
  function zeichne(kontext, { t, minute, satz, li, takte }) {
    const seit = T.seitSchlag(t);
    P.nimm(kontext);
    Himmel.belichte(li);
    Himmel.zeichne(li, takte);
    ziffern(minute, t, li);
    glocke(t, seit);
    (satz ? bauarbeiter : zauberer)(t, seit);
    hinweis();
    rahmen(t);
  }

  root.SegmentUhr.weckbild = { zeichne, schild };
})(window);
