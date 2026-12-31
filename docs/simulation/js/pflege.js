/* Pflege: das alte Segment und wie er es bemerkt. Nur Rechtecke. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, pinsel: P, automat: A } = root.SegmentUhr;
  const { teile } = B, PH = A.PHASE;

  /** Während er hinschaut, stehen Klammern um das alte Segment. */
  function markiere(u, rest) {
    if (u.phase !== PH.MERKEN || u.ms + rest < 300) return;
    const r = B.umriss(G.lage(G.platz(u.alt.ziffer, u.alt.segment))), x = r.x - 2, y = r.y - 2, b = r.b + 4, h = r.h + 4;
    for (const [ex, ey] of [[x, y], [x + b - 6, y], [x, y + h - 6], [x + b - 6, y + h - 6]]) {
      P.rechteck(ex, ey === y ? ey : ey + 4, 6, 2, '#ffffff');
      P.rechteck(ex === x ? ex : ex + 4, ey, 2, 6, '#ffffff');
    }
  }

  /** Ausrufezeichen über dem Kopf, (x, oben) = Haarspitze */
  function ausruf(x, oben, t) {
    const y = oben - 17 - (t < 200 ? teile(200 - t, 25) : 0);
    P.rechteck(x - 4, y - 1, 8, 16, '#1b2030');
    P.rechteck(x - 2, y + 1, 4, 7, '#ffd75e');
    P.rechteck(x - 2, y + 10, 4, 3, '#ffd75e');
  }

  root.SegmentUhr.pflege = { markiere, ausruf };
})(window);
