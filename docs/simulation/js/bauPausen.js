/* Gesten der Pausen auf der Baustelle: was Polier Byte in der Hand hat, während er wartet. Die Hände führt haltung.js. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, figurBau: FB, pinsel: P, gesten: Gesten, baustelle: BS } = root.SegmentUhr;
  const { rechteck, sprite } = P, { teile, welle } = B, { GELB, STAHL, DUNKEL } = BS, C = FB.PALETTEN[0];
  const GERADE = [0, 0, 0, 0], KONFETTI = [GELB, '#ef5b45', '#5fd06a', '#6fb0ff'];
  const kreis = (zeit, periode, r) => [teile(welle(zeit + teile(periode, 4), periode) * r, 256), teile(welle(zeit, periode) * r, 256)];

  /** Sechskantmutter mit Loch */
  function mutter(x, y, farbe) {
    rechteck(x - 2, y - 4, 4, 8, farbe);
    rechteck(x - 4, y - 2, 8, 4, farbe);
    rechteck(x - 1, y - 1, 2, 2, DUNKEL);
  }

  const MALEN = {
    winken: Gesten.MALEN.winken,
    schlafen: Gesten.MALEN.schlafen,
    jubel(x, oben, s, t) { // Konfetti
      for (let i = 0; i < 10; i++) {
        const p = (t + i * 170) % 900, k = kreis(i * 300, 1600, 16);
        rechteck(x + teile(k[0] * p, 450), oben + 4 - teile(p, 40) + teile(k[1] * p, 900), 2, i % 2 ? 2 : 3, KONFETTI[i % 4]);
      }
    },
    kaffee(x, oben, s, t) { // Becher in der Hand, geht zum Mund und zurück
      const p = t % 1600, weg = 256 - (p < 1000 ? B.weich(p - 700, 300) : 256 - B.weich(p - 1300, 300));
      const tx = x + s * (8 + teile(5 * weg, 256)) - 5, ty = oben + 20 + teile(4 * weg, 256);
      sprite(FB.TEILE.tasse, tx, ty, s < 0, C, GERADE);
      if (weg > 128) for (let i = 0; i < 3; i++) rechteck(tx + 1 + i * 3, ty - 5 - (teile(t, 100) + i * 3) % 7, 2, 3, STAHL);
    },
    uhr(x, oben, s, t) { // Taschenuhr an der Kette
      const ux = x + s * 13 + teile(welle(t, 1600) * 3, 256), uy = oben + 44, z = kreis(t, 1600, 4);
      rechteck(x + s * 13, oben + 32, 1, 6, STAHL);
      rechteck(ux - 4, uy - 6, 8, 12, GELB);
      rechteck(ux - 6, uy - 4, 12, 8, GELB);
      rechteck(ux - 4, uy - 4, 8, 8, C.W);
      for (let i = 0; i < 3; i++) rechteck(ux - 1 + teile(z[0] * i, 3), uy - 1 + teile(z[1] * i, 3), 2, 2, C.K);
    },
    putzen(x, oben, s, t) { // Sprühstrahl auf die Ziffer
      const hy = oben + 26 + teile(welle(t, 1280) * 26, 6656), lx = x + s * 12;
      rechteck(s > 0 ? lx : lx - 10, hy - 1, 10, 2, STAHL);
      rechteck(s > 0 ? lx - 3 : lx - 1, hy - 1, 4, 5, '#ef5b45');
      for (let i = 0; i < 6; i++) {
        const p = (teile(t, 14) + i * 4) % 24, auf = teile(p * (i - 2), 4) + teile(welle(t, 1280) * p, 512);
        rechteck(lx + s * (11 + p), hy - 1 + auf, 2, 2, i % 2 ? '#a8dcf8' : '#ffffff');
      }
    },
    jonglieren(x, oben, s, t) { // Muttern kreisen über dem Helm
      for (let i = 0; i < 4; i++) {
        const k = kreis(t + i * 280, 1120, 20);
        mutter(x + k[0], oben - 8 + teile(k[1] * 2, 5), i % 2 ? STAHL : GELB);
      }
    },
    bug(x, oben, s, t) { // Unter dem Helm krabbelt ein Käfer hervor und hüpft davon.
      const seit = Math.max(0, t - 1200), weg = Math.min(60, teile(seit, 40));
      const y = oben + 2 - Math.abs(teile(welle(seit, 1200) * 14, 256));
      if (weg < 60) sprite(FB.TEILE.kaefer, x - 7 + teile(welle(t, 400), 200) - s * weg, y, s < 0, C, GERADE);
    },
  };

  /** t = ms seit Beginn der Geste, richtung = Blickrichtung */
  function zeichne(name, x, y, richtung, t) { MALEN[name](x, y - G.FIGUR_H, richtung, t); }

  root.SegmentUhr.bauPausen = { zeichne };
})(window);
