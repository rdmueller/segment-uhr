/* Pflege: abgedunkelte Segmente, die Zauberbürste im Lager und das Bemerken. Nur Rechtecke. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, pinsel: P, licht: L, schwaeche: R, magier: M, automat: A } = root.SegmentUhr;
  const { teile, welle } = B, PH = A.PHASE;

  const gedimmt = (farbe, helle) => (helle === 1000 ? farbe : L.mische('#000000', farbe, helle));

  /** Segment in seiner eigenen Farbe, abgedunkelt auf helle Promille. */
  function segment(x, y, winkel, rand, kern, helle) {
    P.segment(x, y, winkel, gedimmt(rand, helle), gedimmt(kern, helle));
  }

  /** Bürste mit Schaum und Blasen über dem Segment, das gerade geputzt wird. */
  function buerste(u, rest) {
    if (u.putzPlatz < 0 || u.putzPlatz >= u.stapel) return;
    const t = u.putzMs + rest, { x, y } = G.lage(G.stapelplatz(u.putzPlatz));
    const bx = x + teile(welle(t, 500) * 20, 256);
    for (let i = 0; i < 6; i++) { // Schaum bleibt auf dem Segment liegen
      const p = (i * 11 + 3) % 52 - 24;
      if (t > 60 + i * 70) P.rechteck(x + p, y - 5 + (i * 5) % 6, 4, 3, i % 2 ? '#ffffff' : '#cfeefc');
    }
    for (let i = 0; i < 4; i++) { // Blasen steigen auf
      const p = teile(t, 30) + i * 9, hoch = p % 36, g = 2 + i % 3;
      P.rechteck(x - 22 + (i * 17 + teile(p, 36) * 7) % 46, y - 8 - hoch, g, g, i % 2 ? M.TUERKIS : '#e6fbff');
    }
    P.rechteck(bx - 7, y - 9, 14, 4, '#f4e3b0'); // Borsten
    P.rechteck(bx - 7, y - 6, 14, 1, '#cbb67c');
    P.rechteck(bx - 8, y - 13, 16, 4, '#8a5a34'); // Rücken
    P.rechteck(bx + 6, y - 18, 4, 6, '#a9713f'); // Griff
    if (t % R.PUTZ_MS > R.PUTZ_MS - 160) { // eine Stufe geschafft: kurzes Blinken
      for (const [dx, dy] of [[-26, -8], [24, -10], [0, -22]]) {
        P.rechteck(x + dx - 3, y + dy, 7, 1, '#ffffff');
        P.rechteck(x + dx, y + dy - 3, 1, 7, '#ffffff');
      }
    }
  }

  /** Beim Bemerken blinken Klammern um jedes gemeinte Segment. */
  function markiere(u, rest) {
    if (u.phase !== PH.MERKEN || teile(u.ms + rest, 180) % 2) return;
    for (const { ziffer, segment: s } of R.auswahl(u, 4)) {
      const r = B.umriss(G.lage(G.platz(ziffer, s))), x = r.x - 2, y = r.y - 2, b = r.b + 4, h = r.h + 4;
      for (const [ex, ey] of [[x, y], [x + b - 6, y], [x, y + h - 6], [x + b - 6, y + h - 6]]) {
        P.rechteck(ex, ey === y ? ey : ey + 4, 6, 2, '#ffffff');
        P.rechteck(ex === x ? ex : ex + 4, ey, 2, 6, '#ffffff');
      }
    }
  }

  /** Ausrufezeichen über dem Kopf, (x, oben) = Haarspitze */
  function ausruf(x, oben, t) {
    const y = oben - 17 - (t < 200 ? teile(200 - t, 25) : 0);
    P.rechteck(x - 4, y - 1, 8, 16, '#1b2030');
    P.rechteck(x - 2, y + 1, 4, 7, '#ffd75e');
    P.rechteck(x - 2, y + 10, 4, 3, '#ffd75e');
  }

  root.SegmentUhr.pflege = { segment, buerste, markiere, ausruf };
})(window);
