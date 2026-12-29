/* Polier Byte, der Bauarbeiter, auf seiner fahrbaren Hebebühne. Oben gleicher Umriss wie Magister Nibble. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, figurBau: FB, pinsel: P, magier: M, wagen: W } = root.SegmentUhr;
  const T = FB.TEILE, { rechteck, sprite } = P, { teile, grenze } = B, { FIGUR_B, FIGUR_H } = G;
  /** Höhe der eingefahrenen Bühne samt Rädern; darüber steht die Figur, 46 Punkte hoch. */
  const BUEHNE_H = 10;
  const GELAENDER_H = 15;

  /** Oberkante des Fahrgestells; bis hierher senkt sich die Plattform. */
  const GESTELL_Y = G.BODEN_Y - 5;
  const SPEICHE = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  /** Fahrgestell mit rollenden Rädern am Boden, x = Mitte */
  function fahrgestell(x, f) {
    rechteck(x - 14, GESTELL_Y, 28, 2, f.o);
    rechteck(x - 14, GESTELL_Y + 2, 28, 1, f.D);
    for (const s of [-10, 10]) {
      rechteck(x + s - 3, GESTELL_Y + 1, 6, 3, f.D);
      rechteck(x + s - 2, GESTELL_Y, 4, 5, f.D);
      const [dx, dy] = SPEICHE[teile(x, 2) % 4]; // dreht sich mit dem Weg
      rechteck(x + s + dx - 1, GESTELL_Y + 2 + dy, 2, 1, f.P);
    }
  }

  /** Teleskopmast vom Fahrgestell zur Plattform: drei Rohre, nach oben schmaler, alle fahren gleich weit aus. */
  function mast(x, oben, f) {
    const h = GESTELL_Y - oben;
    for (let i = 0; i < 3; i++) {
      const von = oben + teile(h * i, 3), bis = oben + teile(h * (i + 1), 3), b = 2 + i;
      if (bis <= von) continue;
      rechteck(x - b, von, 2 * b, bis - von, f.p);
      rechteck(x - b + 1, von, 1, bis - von, f.P);
      if (i > 0) rechteck(x - b - 1, von, 2 * b + 2, 1, f.P); // Manschette
    }
  }

  /** Plattform mit Warnstreifen */
  function plattform(x, y, f) {
    const oben = y - BUEHNE_H;
    rechteck(x - 16, oben, 32, 2, f.P);
    rechteck(x - 16, oben + 2, 32, 3, f.D);
    for (let i = -14; i <= 10; i += 8) { // schräge Streifen
      rechteck(x + i + 1, oben + 2, 4, 1, f.O);
      rechteck(x + i, oben + 3, 4, 2, f.O);
    }
  }

  /** Geländer hinter ihm; klappt vor der Fahrt hoch. */
  function gelaender(x, y, schwebe, f) {
    const h = teile(GELAENDER_H * schwebe, 256), oben = y - BUEHNE_H - h;
    if (h < 2) return;
    rechteck(x - 16, oben, 32, 2, f.o);
    if (h > 9) rechteck(x - 16, oben + 7, 32, 1, f.p);
    for (const px of [-16, 14]) rechteck(x + px, oben, 2, h, f.O);
  }

  /** Wo Bühne i steht, siehe wagen.js */
  function lage(u, i, rest) {
    const ort = W.lage(u, i, rest);
    return ort && { ...ort, sicht: FIGUR_H };
  }

  /** Wie magier.zeichneKoerper, dazu Mast und Fahrgestell bis zum Boden. */
  function zeichneKoerper(x, y, k) {
    const farben = FB.PALETTEN[k.blass], links = k.richtung < 0, lx = x - FIGUR_B / 2, oben = y - FIGUR_H;
    const schief = (ab) => teile(k.neigung * (FIGUR_H - ab), FIGUR_H * 512); // er steht fest, nur ein Hauch Trägheit
    const zeilen = (teil, ab) => teil.map((_, r) => schief(ab + 2 * r));

    mast(x, y - 5, farben);
    fahrgestell(x, farben);
    gelaender(x, y, k.schwebe, farben);
    sprite(T.koerper, lx, oben + 26, links, farben, zeilen(T.koerper, 26));
    const gesicht = k.zu ? T.gesichtZu : T.gesicht;
    sprite(gesicht, lx, oben + 14, links, farben, zeilen(gesicht, 14));
    sprite(T.helm, lx, oben, links, farben, zeilen(T.helm, 0));
    for (const i of links ? [1, 0] : [0, 1]) { // die vordere Hand zuletzt
      const ab = grenze(k.haende[i].y, 10, 42), hx = x + grenze(k.haende[i].x, -13, 13) + schief(ab);
      M.arm(x + schief(31), oben + 31, i ? 1 : -1, hx, oben + ab, k.formen[i], farben);
    }
    plattform(x, y, farben);
  }

  root.SegmentUhr.bauarbeiter = { GESTELL_Y, lage, zeichneKoerper };
})(window);
