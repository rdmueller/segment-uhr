/* Himmel: malt den Hintergrund zum Licht. Himmel, Lichtbahnen, Sonne oder Mond, Boden und Sterne, nur aus Rechtecken. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, licht: L, pinsel: P, figur: F, figurBau: FB } = root.SegmentUhr;
  const { mische, himmel, streifen } = L, { rechteck } = P, { teile } = B;

  /** Lichtbahnen fallen vom Gestirn schräg durchs Bild, morgens nach rechts, abends nach links. */
  const BAHNEN = 4, SCHRITT = 4, STERNE = 34;
  const breiteVon = (k) => 30 + (k % 2) * 16;
  /** Linker Rand der Bahn k in der Zeile y. */
  const bahnX = (s, k, y) => s.x - 126 + k * 84 + teile((y - s.y) * (s.dauer - 2 * s.lauf) * 13, 10 * s.dauer);
  /** Halbe Breite eines Kreises mit Halbmesser r in den Zeilen dy und dy + 1. */
  function halb(r, dy) {
    const n = r * r - (dy + 1) * (dy + 1);
    let k = 0;
    while ((2 * k + 1) * (2 * k + 1) <= n) k++;
    return 2 * k;
  }

  function scheibe(x, y, r, farbe) {
    for (let dy = -r; dy < r; dy += 2) rechteck(x - halb(r, dy), y + dy, 2 * halb(r, dy), 2, farbe);
  }

  function bahnen(l, s) {
    const staerke = teile(l.staerke * s.rand, 1000);
    if (staerke === 0) return;
    for (let y = 0; y < G.BODEN_Y; y += SCHRITT) {
      if (y < s.y - 4) continue;
      const farbe = mische(himmel(l, streifen(y)), l.bahn, teile(staerke * (450 + teile(550 * y, G.BODEN_Y)), 1000));
      for (let k = 0; k < BAHNEN; k++) rechteck(bahnX(s, k, y), y, breiteVon(k), SCHRITT, farbe);
    }
  }

  function gestirn(l, s) {
    const grund = himmel(l, Math.max(0, Math.min(s.y, G.BODEN_Y))), blende = (farbe) => mische(farbe, grund, l.grau);
    if (s.tag) {
      const kern = mische('#ff8a3c', '#fff3b8', Math.min(1000, teile(s.hoehe * 13, 10)));
      scheibe(s.x, s.y, 26, blende(mische(grund, kern, 140)));
      scheibe(s.x, s.y, 20, blende(mische(grund, kern, 280)));
      scheibe(s.x, s.y, 14, blende(kern));
    } else {
      scheibe(s.x, s.y, 16, blende(mische(grund, '#cfdcff', 140)));
      scheibe(s.x, s.y, 11, blende('#d5def5'));
      rechteck(s.x - 5, s.y - 5, 4, 4, blende('#aab6d6'));
      rechteck(s.x + 2, s.y + 1, 5, 4, blende('#aab6d6'));
    }
  }

  function boden(l, s) {
    rechteck(0, G.BODEN_Y, G.BREITE, G.HOEHE - G.BODEN_Y, l.boden);
    rechteck(0, G.BODEN_Y, G.BREITE, 2, l.kante);
    const staerke = teile(l.staerke * s.rand * 13, 10000);
    if (staerke === 0) return;
    for (let k = 0; k < BAHNEN; k++) { // Lichtflecken
      rechteck(bahnX(s, k, G.BODEN_Y), G.BODEN_Y, breiteVon(k), G.HOEHE - G.BODEN_Y, mische(l.boden, l.bahn, staerke));
    }
  }

  /** Liegt der Punkt hinter einer Lichtbahn oder dem Gestirn? */
  function verdeckt(l, s, x, y) {
    const r = s.tag ? 26 : 16, zeile = y - y % SCHRITT;
    if (l.grau < 1000 && Math.abs(x - s.x) <= r && Math.abs(y - s.y) <= r) return true;
    if (teile(l.staerke * s.rand, 1000) === 0 || zeile < s.y - 4) return false;
    for (let k = 0; k < BAHNEN; k++) {
      const links = bahnX(s, k, zeile);
      if (x >= links && x < links + breiteVon(k)) return true;
    }
    return false;
  }

  /** Sterne funkeln: Jeder neunte ist gerade matt. */
  function sterne(l, s, takte) {
    if (l.sterne === 0) return;
    for (let i = 0; i < STERNE; i++) {
      const x = (i * 197 + 23) % 636, y = (i * 61 + 9) % 118, b = i % 5 ? 1 : 2;
      if (verdeckt(l, s, x, y)) continue;
      const matt = (teile(takte, 25) + i * 7) % 9 === 0;
      rechteck(x, y, b, b, mische(himmel(l, streifen(y)), '#dfe8ff', teile(l.sterne * (matt ? 35 : 75), 100)));
    }
  }

  function zeichne(l, takte) {
    const s = L.gestirn(l.minute);
    for (let y = 0; y < G.BODEN_Y; y += L.BAND) rechteck(0, y, G.BREITE, Math.min(L.BAND, G.BODEN_Y - y), himmel(l, y));
    bahnen(l, s);
    gestirn(l, s);
    boden(l, s);
    sterne(l, s, takte);
  }

  /** Färbt die Figuren im Licht; durch die Klone scheint der Himmel. */
  function belichte(l) {
    const grund = L.grund(l);
    for (const { PALETTEN, FAERBUNG } of [F, FB]) FAERBUNG.forEach(({ farben, himmel: anteil }, i) => {
      for (const zeichen of Object.keys(farben)) PALETTEN[i][zeichen] = mische(mische(farben[zeichen], l.ton, l.kraft), grund, anteil);
    });
  }

  root.SegmentUhr.himmel = { zeichne, belichte };
})(window);
