/* Gesten der Pausen: was Magister Nibble schweben lässt, während er wartet. Die Hände führt haltung.js. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, figur: F, pinsel: P, magier: M } = root.SegmentUhr;
  const { rechteck, text, sprite } = P, { teile, welle } = B, { funke, TUERKIS, VIOLETT } = M, C = F.PALETTEN[0];
  const GERADE = [0, 0, 0, 0];

  /** Punkt auf einem Kreis mit Halbmesser r; einmal herum in periode ms. */
  const kreis = (zeit, periode, r) => [teile(welle(zeit + teile(periode, 4), periode) * r, 256), teile(welle(zeit, periode) * r, 256)];

  const MALEN = {
    jubel(x, oben, s, t) { // Funkenregen
      for (let i = 0; i < 10; i++) {
        const p = (t + i * 170) % 900, k = kreis(i * 300, 1600, 16);
        funke(x + teile(k[0] * p, 450), oben + 4 - teile(p, 40) + teile(k[1] * p, 900), i);
      }
    },
    kaffee(x, oben, s, t) {
      const p = t % 1600, weg = 256 - (p < 1000 ? B.weich(p - 700, 300) : 256 - B.weich(p - 1300, 300)); // 256 = weg vom Mund
      const tx = x + s * (8 + teile(12 * weg, 256)) - 5, ty = oben + 24 - teile(7 * weg, 256) + teile(welle(t, 1300), 200);
      sprite(F.TEILE.tasse, tx, ty, s < 0, C, GERADE);
      for (let i = 0; i < 3; i++) funke(tx + 1 + i * 4, ty + 13 + teile(welle(t + i * 300, 900), 128), i);
      if (weg > 128) for (let i = 0; i < 3; i++) rechteck(tx + 1 + i * 3, ty - 5 - (teile(t, 100) + i * 3) % 7, 2, 3, C.E);
    },
    uhr(x, oben, s, t) { // schwebende Taschenuhr
      const ux = x + s * 24, uy = oben + 18 + teile(welle(t, 1600), 128), z = kreis(t, 1600, 6);
      rechteck(ux - 6, uy - 8, 12, 16, C.V);
      rechteck(ux - 8, uy - 6, 16, 12, C.V);
      rechteck(ux - 5, uy - 5, 10, 10, C.W);
      rechteck(ux - 2, uy - 11, 4, 3, C.N);
      for (let i = 0; i < 3; i++) rechteck(ux - 1 + teile(z[0] * i, 3), uy - 1 + teile(z[1] * i, 3), 2, 2, C.K);
    },
    winken() {},
    schlafen(x, oben, s, t) {
      for (let i = 0; i < 3; i++) {
        const p = (teile(t, 25) + i * 24) % 72;
        text('Z', x + 10 + teile(p, 6), oben - teile(p, 2) + 6, i === 1 ? 2 : 1, C.H);
      }
    },
    putzen(x, oben, s, t) { // Der Lappen wischt von allein.
      const k = kreis(t, 1280, 16), lx = x + s * 40 - 6 + teile(k[0], 8), ly = oben + 6 + k[1];
      rechteck(lx, ly, 12, 8, C.H);
      rechteck(lx + 2, ly + 8, 10, 2, C.E);
      for (let i = 0; i < 3; i++) funke(x + s * (20 + i * 5), ly + 4 + teile(welle(t + i * 250, 800), 128), i);
    },
    jonglieren(x, oben, s, t) { // Bits kreisen über dem Kopf
      for (let i = 0; i < 4; i++) {
        const k = kreis(t + i * 280, 1120, 20);
        text(i % 2 ? '1' : '0', x + k[0] - 3, oben - 8 + teile(k[1] * 2, 5), 2, [TUERKIS, VIOLETT, C.L, C[1]][i]);
      }
    },
    bug(x, oben, s, t) { // Ein Bug krabbelt aus dem Haar und wird weggeschwebt
      const hoch = t < 900 ? 0 : Math.min(26, teile(t - 900, 60));
      sprite(F.TEILE.kaefer, x - 7 + teile(welle(t, 400), 200), oben + 4 - hoch, s < 0, C, GERADE);
      if (hoch > 0) for (let i = 0; i < 4; i++) funke(x - 9 + i * 6, oben + 15 - hoch + teile(welle(t + i * 200, 700), 128), i);
    },
  };

  /** t = ms seit Beginn der Geste, richtung = Blickrichtung */
  function zeichne(name, x, y, richtung, t) { MALEN[name](x, y - G.FIGUR_H, richtung, t); }

  root.SegmentUhr.gesten = { MALEN, zeichne };
})(window);
