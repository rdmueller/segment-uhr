/* Strom: dezente, stetige Energie, die vom Original zu jedem Klon fließt. */
(function (root) {
  'use strict';
  const { bahn: B, pinsel: P, licht: L, magier: M } = root.SegmentUhr;
  const { teile, welle } = B;

  /** Punkte je Teilstück, höchste Wölbung, jedes wievielte Teilstück einen Lichtpunkt trägt. */
  const STUECK = 12, BAUCH = 30, ABSTAND = 4;
  const HOECHSTENS = 32;

  /**
   * Leicht geschwungene, ununterbrochene Linie aus höchstens HOECHSTENS Teilstücken. Farbwechsel und Lichtpunkte wandern
   * vom Anfang zum Ende. zeit in ms, nicht negativ; die Enden müssen im Bild liegen.
   * Bewusst zurückhaltend: eine blasse Linie von einem Punkt, darauf kleine gedämpfte Lichtpunkte; li = Licht
   */
  function zeichne(x0, y0, x1, y1, zeit, li) {
    const dx = x1 - x0, dy = y1 - y0, weite = Math.max(Math.abs(dx), Math.abs(dy));
    const n = Math.max(3, Math.min(HOECHSTENS, teile(weite, STUECK)));
    const bauch = Math.min(BAUCH, teile(weite, 5)), wander = teile(zeit, 10) % 7, lauf = teile(zeit, 70) + 3 * HOECHSTENS;
    let x = x0, y = y0;
    for (let i = 1; i <= n; i++) {
      const p = teile(i * 256, n), huegel = teile(p * (256 - p), 64); // 0 am Rand, 256 in der Mitte
      const nx = x0 + teile(dx * p, 256);
      const ny = Math.max(3, y0 + teile(dy * p, 256) - teile(bauch * huegel, 256) +
        teile(3 * huegel * welle(zeit + 6000 - i * 130, 1500), 65536));
      const nr = lauf - i, farbe = L.strom(li, ny, teile(nr, 4) % 2 ? M.VIOLETT : M.TUERKIS, false), b = Math.abs(nx - x), h = Math.abs(ny - y);
      // Ein Stück entlang der längeren Seite, bei Bedarf ein kurzes, das den Absatz schließt
      if (b < h) {
        P.rechteck(nx, Math.min(y, ny), 1, h + 1, farbe);
        if (b > 1) P.rechteck(Math.min(x, nx), y, b + 1, 1, farbe);
      } else {
        P.rechteck(Math.min(x, nx), ny, b + 1, 1, farbe);
        if (h > 1) P.rechteck(x, Math.min(y, ny), 1, h + 1, farbe);
      }
      // Der Lichtpunkt gleitet innerhalb seines Teilstücks weiter, damit er nicht springt.
      if (nr % ABSTAND === 0) {
        const licht = L.strom(li, ny, teile(nr, ABSTAND) % 2 ? M.VIOLETT : M.TUERKIS, true);
        P.rechteck(x + teile((nx - x) * wander, 7), y + teile((ny - y) * wander, 7) - 1, 2, 2, licht);
      }
      x = nx;
      y = ny;
    }
  }

  root.SegmentUhr.strom = { zeichne };
})(window);
