/* Pinsel: gefüllte Rechtecke, Schrift, Sprites und Segmente. Der ESP hat dieselben Werkzeuge. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, figur: F } = root.SegmentUhr;
  const PIXEL = 2;

  /** Je Schriftzeile (drei Bits): Anfang und Breite des ersten Stücks, dazu bei 101 ein zweites ganz rechts. */
  const ZEILE = [[0, 0, 0], [2, 1, 0], [1, 1, 0], [1, 2, 0], [0, 1, 0], [0, 1, 1], [0, 2, 0], [0, 3, 0]];

  let ctx, oberste = 0, unterste = G.HOEHE, schub = 0, decke = G.HOEHE;
  function nimm(kontext) { ctx = kontext; }
  /** Bis zum nächsten Aufruf werden nur die Zeilen von oben bis unter unten gemalt; ohne Angabe wieder alle. */
  function begrenze(oben = 0, unten = G.HOEHE) {
    oberste = Math.max(0, oben);
    unterste = Math.min(G.HOEHE, unten);
  }

  /** Bis zum nächsten Aufruf rückt alles um dx Punkte nach rechts: So schieben sich beim Wechsel die Figuren durchs Bild. */
  function verschiebe(dx) { schub = dx; }

  /** Bis zum nächsten Aufruf fällt weg, was ab Zeile unten käme, auch innerhalb von begrenze(); ohne Angabe nichts. */
  function kappe(unten = G.HOEHE) { decke = unten; }

  /** Was über den Bildrand oder die Begrenzung hinausragt, fällt weg. */
  function rechteck(x, y, b, h, farbe) {
    const links = Math.max(0, x + schub), oben = Math.max(oberste, y);
    const rechts = Math.min(G.BREITE, x + schub + b), unten = Math.min(unterste, decke, y + h);
    if (rechts <= links || unten <= oben) return;
    ctx.fillStyle = farbe;
    ctx.fillRect(links, oben, rechts - links, unten - oben);
  }

  function text(str, x, y, groesse, farbe) {
    for (const zeichen of str) {
      const zeilen = F.SCHRIFT[zeichen] || F.SCHRIFT['?'];
      for (let r = 0; r < 5; r++) {
        const [s, b, zweites] = ZEILE[Number(zeilen[r])];
        if (b > 0) rechteck(x + s * groesse, y + r * groesse, b * groesse, groesse, farbe);
        if (zweites) rechteck(x + 2 * groesse, y + r * groesse, groesse, groesse, farbe);
      }
      x += 4 * groesse;
    }
  }

  /** Malt gleichfarbige Nachbarn in einem Zug. versatz = Verschiebung jeder Zeile in Punkten */
  function sprite(zeilen, x, y, gespiegelt, palette, versatz) {
    const breite = zeilen[0].length;
    for (let r = 0; r < zeilen.length; r++) {
      const farbeBei = (s) => palette[zeilen[r][gespiegelt ? breite - 1 - s : s]];
      for (let s = 0; s < breite;) {
        const farbe = farbeBei(s);
        let ende = s + 1;
        while (ende < breite && farbeBei(ende) === farbe) ende++;
        if (farbe) rechteck(x + versatz[r] + s * PIXEL, y + r * PIXEL, (ende - s) * PIXEL, PIXEL, farbe);
        s = ende;
      }
    }
  }

  // Streifen eines Segments quer zur Länge: Abstand vom Rand, Dicke, Kürzung an jedem Ende
  const STREIFEN = [[0, 2, 5], [2, 2, 3], [4, 4, 1], [8, 2, 3], [10, 2, 5]];

  /** Segment mit Mitte (mx, my); winkel 0 = waagrecht, 16 = senkrecht. Außen die Farbe rand, innen kern. */
  function segment(mx, my, winkel, rand, kern) {
    const L = G.SEG_LAENGE, D = G.SEG_DICKE;
    if (winkel > 0 && winkel < 16) { // schräg: Kette aus Klötzen
      const a = B.achse(winkel, (L - D) / 2);
      for (const [r, farbe] of [[6, rand], [4, kern]]) {
        for (let i = -3; i <= 3; i++) rechteck(mx + B.teile(a.x * i, 3) - r, my + B.teile(a.y * i, 3) - r, 2 * r, 2 * r, farbe);
      }
      return;
    }
    for (const [ab, dick, kurz] of STREIFEN) { // angespitzte Enden
      const farbe = ab === 0 || ab === D - 2 ? rand : kern, l = L - 2 * kurz;
      if (winkel) rechteck(mx - D / 2 + ab, my - l / 2, dick, l, farbe);
      else rechteck(mx - l / 2, my - D / 2 + ab, l, dick, farbe);
    }
  }

  root.SegmentUhr.pinsel = { nimm, begrenze, verschiebe, kappe, rechteck, text, sprite, segment };
})(window);
