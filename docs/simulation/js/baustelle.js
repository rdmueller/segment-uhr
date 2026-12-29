/* Baustelle: Werkzeug und Effekte des Bauarbeiters. Magnetkran, Fernbedienung, Funk, Prüflampe, Hochdruckreiniger. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, automat: A, haltung: H, pinsel: P, licht: L, schwaeche: R, pflege: Pflege } = root.SegmentUhr;
  const { rechteck } = P, { teile, welle } = B, Z = H.ZEICHEN, PH = A.PHASE;
  const GELB = '#ffd75e', RAND = '#d9701c', KERN = '#ffe88a', GLUT = '#fff3cf', STAHL = '#aab6c8', DUNKEL = '#262c3a', ROT = '#ef5b45';

  // --- Magnetkran ---

  /** Wo der Magnet greift: waagrechte Segmente in der Mitte, senkrechte am oberen Ende, dazwischen gleitend. */
  function haken(ort) {
    const a = B.achse(ort.winkel, (G.SEG_LAENGE - G.SEG_DICKE) / 2);
    return { x: ort.x - teile(a.x * ort.winkel, 16), y: ort.y - teile(a.y * ort.winkel, 16) - G.SEG_DICKE / 2 };
  }

  /** Dünne Seile vom oberen Bildrand zu den schwebenden Segmenten, hinter den Ziffern und so blass wie der Energiestrom. */
  function seile(u, rest, li) {
    for (const job of A.schwebende(u)) {
      const h = haken(A.ortVon(u, job, rest));
      for (let y = 0; y < h.y; y += 24) rechteck(h.x, y, 1, Math.min(24, h.y - y), L.strom(li, y, '#ffffff', false));
    }
  }

  /** Segment am Magneten. Der Magnet bleibt im Umriss des Segments, damit er nirgends anstößt. */
  function teil(ort, glueht, helle) {
    const h = haken(ort);
    Pflege.segment(ort.x, ort.y, ort.winkel, RAND, glueht ? GLUT : KERN, helle);
    rechteck(h.x - 6, h.y, 12, 3, ROT);
    rechteck(h.x - 6, h.y + 3, 3, 3, STAHL);
    rechteck(h.x + 3, h.y + 3, 3, 3, STAHL);
    rechteck(h.x - 1, h.y - 2, 3, 2, STAHL);
  }

  /** Beim Einrasten springen an den Ecken kurze Funken weg. */
  function eingesetzt(ort, seit) {
    const r = B.umriss(ort), w = Math.min(6, teile(seit - 140, 30));
    for (const [x, y] of [[r.x - w, r.y - w], [r.x + r.b + w - 2, r.y - w], [r.x - w, r.y + r.h + w - 2], [r.x + r.b + w - 2, r.y + r.h + w - 2]]) {
      rechteck(x, y, 2, 2, teile(seit, 50) % 2 ? GELB : GLUT);
    }
  }

  // --- Funk ---

  /** Funkwellen vom Original zu einem Kollegen: kleine Bögen, die stetig hinüberwandern. */
  function funkwellen(x0, y0, x1, y1, zeit, li) {
    const ABSTAND = 26, weite = Math.abs(x1 - x0), s = x1 > x0 ? 1 : -1;
    for (let d = 20 + teile(zeit, 24) % ABSTAND; d < weite - 18; d += ABSTAND) {
      const x = x0 + s * d, y = y0 + teile((y1 - y0) * d, weite), farbe = L.strom(li, y, GELB, true);
      rechteck(x, y - 3, 1, 7, farbe);
      rechteck(x - s, y - 5, 1, 2, farbe);
      rechteck(x - s, y + 4, 1, 2, farbe);
    }
  }

  /** Fernbedienung mit Antenne; beim Lenken blinkt sie. */
  function fernbedienung(x, y, zeit, sendet) {
    rechteck(x - 4, y - 4, 8, 7, DUNKEL);
    rechteck(x - 3, y - 3, 6, 5, GELB);
    rechteck(x - 2, y - 1, 2, 2, ROT);
    rechteck(x + 1, y - 1, 1, 2, DUNKEL);
    rechteck(x + 2, y - 7, 1, 3, STAHL);
    if (sendet && teile(zeit, 220) % 2) rechteck(x + 1, y - 9, 3, 3, ROT);
  }

  function funkgeraet(x, y, zeit) {
    rechteck(x - 2, y - 5, 5, 9, DUNKEL);
    rechteck(x - 1, y - 3, 3, 2, STAHL);
    rechteck(x + 2, y - 11, 1, 6, DUNKEL);
    for (let i = 0; i <= teile(zeit, 160) % 3; i++) rechteck(x + 5 + 3 * i, y - 9 - i, 1, 4 + 2 * i, GELB); // er spricht
  }

  // --- Wartung ---

  /** Prüflampe in der Hand mit kurzem Lichtkegel in Blickrichtung. */
  function prueflampe(x, y, s, zeit) {
    const an = teile(zeit, 180) % 2 === 0;
    rechteck(x - 2, y - 2, 4, 6, DUNKEL);
    rechteck(s > 0 ? x + 1 : x - 5, y - 5, 4, 7, STAHL);
    rechteck(s > 0 ? x + 5 : x - 7, y - 5, 2, 7, an ? GLUT : GELB);
    if (an) for (let i = 0; i < 3; i++) rechteck(s > 0 ? x + 9 + 5 * i : x - 12 - 5 * i, y - 3 - 2 * i, 3, 3 + 4 * i, GELB);
  }

  /** Warndreieck über dem Helm, fällt kurz von oben herein; (x, oben) = Helmspitze */
  function warnschild(x, oben, t) {
    const y = oben - 19 - (t < 200 ? teile(200 - t, 25) : 0);
    for (let i = 0; i < 8; i++) rechteck(x - 2 - i, y + 2 * i, 4 + 2 * i, 2, DUNKEL);
    for (let i = 1; i < 7; i++) rechteck(x - i, y + 2 * i, 2 * i, 2, GELB);
    rechteck(x - 1, y + 5, 2, 5, DUNKEL);
    rechteck(x - 1, y + 11, 2, 2, DUNKEL);
  }

  /** Lanze in der Hand; Strahl und Wasser malt hochdruck am Segment. */
  function lanze(x, y) {
    rechteck(x - 5, y - 1, 5, 6, ROT);
    rechteck(x, y - 1, 12, 2, STAHL);
    rechteck(x + 11, y - 2, 3, 4, DUNKEL);
  }

  /** Hochdruckreiniger über dem Segment, das gerade geputzt wird: Düse am Kran, Strahl, Spritzer, Dampf. */
  function hochdruck(u, rest) {
    if (u.putzPlatz < 0 || u.putzPlatz >= u.stapel) return;
    const t = u.putzMs + rest, { x, y } = G.lage(G.stapelplatz(u.putzPlatz));
    const dx = x + teile(welle(t, 1000) * 18, 256), oben = y - 30;
    rechteck(dx - 1, 44, 1, Math.max(1, oben - 44), STAHL);
    rechteck(dx - 5, oben, 10, 7, ROT);
    rechteck(dx - 5, oben + 5, 10, 2, DUNKEL);
    rechteck(dx - 2, oben + 7, 4, 4, STAHL);
    for (let i = 0; i < 4; i++) { // Der Strahl fächert auf, seine Tropfen laufen nach unten.
      const p = 11 + i * 3;
      rechteck(dx - 1 - i, oben + p, 2 + 2 * i, 3, (teile(t, 40) + 3 - i) % 3 ? '#cfeefc' : '#7cc4f0');
    }
    for (let i = 0; i < 8; i++) { // Spritzer springen zu beiden Seiten weg
      const p = (teile(t, 12) + i * 7) % 28, s = i % 2 ? 1 : -1;
      rechteck(dx + s * (4 + p) - 1, y - 7 - teile(p * (28 - p), 18) + i % 3, 2, 2, i % 3 ? '#a8dcf8' : '#ffffff');
    }
    if (t % R.PUTZ_MS > R.PUTZ_MS - 160) { // eine Stufe geschafft: kurzes Blinken
      for (const [sx, sy] of [[-26, -8], [24, -10]]) {
        rechteck(x + sx - 3, y + sy, 7, 1, '#ffffff');
        rechteck(x + sx, y + sy - 3, 1, 7, '#ffffff');
      }
    }
  }

  /** Was er in der Hand hat; (x, y) = führende, (x2, y2) = andere Hand. */
  function handzeichen({ zeichen, x, y, x2, y2, richtung, zeit, phase }) {
    if (zeichen === Z.FUNKEN) funkgeraet(x > x2 ? x : x2, x > x2 ? y : y2, zeit);
    else if (zeichen === Z.MERKEN) prueflampe(x, y, richtung, zeit);
    else if (zeichen === Z.SPRITZEN) lanze(x, y);
    else if (zeichen === Z.EINWEISEN) return; // winkt mit leeren Händen
    else if (phase === PH.UMBAU || phase === PH.TAUSCH) fernbedienung(x2, y2, zeit, zeichen !== Z.RUHE);
  }

  root.SegmentUhr.baustelle = { GELB, STAHL, DUNKEL, ROT, seile, teil, eingesetzt, funkwellen, warnschild, hochdruck, handzeichen };
})(window);
