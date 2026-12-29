/* Zauber: Effekte von Magister Nibble. Klon-Zauber, Handzeichen und das Glühen schwebender Segmente. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, reihe: R, haltung: H, pinsel: P, magier: M, pflege: Pflege } = root.SegmentUhr;
  const Z = H.ZEICHEN, { teile, welle, weich } = B, { TUERKIS, VIOLETT, funke } = M, FIGUR_H = G.FIGUR_H;
  const GLUT = '#e6fbff';

  /** Schwebendes Segment; glueht = beim Abheben und Einsetzen */
  function teil(ort, glueht, helle) { Pflege.segment(ort.x, ort.y, ort.winkel, VIOLETT, glueht ? GLUT : TUERKIS, helle); }

  /** Mit dem Fingerschnipsen breitet sich ein Sechseck um das Segment aus. */
  function eingesetzt(ort, seit) {
    M.sechseck(ort.x, ort.y, 4 + 4 * Math.min(4, teile(seit - 140, 42)), teile(seit, 40) % 2 ? VIOLETT : TUERKIS);
  }

  // --- Klon-Zauber ---

  /** Das mit beiden Händen gezeichnete Sechseck, p = 0..96 je Hälfte. */
  function gezeichnetesSechseck(x, oben, p) {
    for (let q = 0; q <= p; q += 8) {
      const [a, b] = H.halbsechseck(q), dx = teile(a * 12, 128), y = oben + 35 + teile(b * 11, 128);
      P.rechteck(x - dx - 1, y - 1, 3, 3, TUERKIS);
      P.rechteck(x + dx - 1, y - 1, 3, 3, VIOLETT);
    }
  }

  /** Bitkette, Sechseck und Knall vor der Brust des Originals. */
  function klonzauber(x, oben, haende, zeichen, t) {
    if (zeichen === Z.KETTE) {
      const weite = haende[1].x - haende[0].x - 6, n = teile(weite, 5);
      for (let i = 0; i < n; i++) {
        const y = oben + 31 + teile(welle(t + i * 90, 500), 200);
        P.text((i + teile(t, 120)) % 2 ? '1' : '0', x - teile(n * 5, 2) + i * 5, y, 1, i % 2 ? VIOLETT : TUERKIS);
      }
    }
    if (t >= H.KETTE_MS && t < H.KNALL_MS) gezeichnetesSechseck(x, oben, t < H.SECHSECK_MS ? H.gezeichnet(t) : 96);
    const seit = t - H.KNALL_MS;
    if (seit < 0 || seit >= 480) return;
    const r = 10 + teile(26 * weich(seit, 700), 256); // Es zerspringt in Bits.
    for (let i = 0; i < 12; i++) {
      if (seit > 260 && i % 3 === teile(seit, 60) % 3) continue; // verglimmt flackernd
      funke(x + teile(welle(i * 100 + 300, 1200) * r, 256), oben + 34 + teile(welle(i * 100, 1200) * r, 256), i);
    }
  }

  // Ecken der Hülle eines Klons ab Mitte seines Rechtecks
  const HUELLE = [[0, -26], [13, -15], [13, 15], [0, 26], [-13, 15], [-13, -15]];

  /** Hülle aus Bits: Erst wächst sie aus der Hand des Originals, dann verbraucht die Füllung sie von unten nach oben. */
  function huelle(x, y, sicht, seit) {
    const gross = weich(seit, R.HUELLE_MS), my = y - FIGUR_H / 2;
    for (let k = 0; k < 18; k++) {
      const a = HUELLE[teile(k, 3)], b = HUELLE[(teile(k, 3) + 1) % 6], p = k % 3;
      const dy = teile(teile(a[1] * (3 - p) + b[1] * p, 3) * gross, 256);
      if (my + dy > y - sicht) continue;
      funke(x + teile(teile(a[0] * (3 - p) + b[0] * p, 3) * gross, 256), my + dy, k + teile(seit, 160));
    }
    if (sicht > 0 && sicht < FIGUR_H) P.rechteck(x - 12, y - sicht - 1, 24, 2, GLUT); // Füllstand
  }

  /** Die Bits eines vergehenden Klons strömen in die Hände des Originals. */
  function heimkehr(von, sicht, nach, seit) {
    for (let k = 0; k < 9; k++) {
      const p = seit - 200 - k * 75;
      if (p < 0 || p > 420) continue;
      const w = weich(p, 420), bogen = teile(w * (256 - w), 1400);
      const x0 = von.x - 10 + (k * 7) % 21, y0 = von.y - Math.min(sicht + 4, FIGUR_H - 4);
      funke(x0 + teile((nach.x - x0) * w, 256), y0 + teile((nach.y - y0) * w, 256) - bogen, k);
    }
    if (sicht > 0 && sicht < FIGUR_H) for (let k = 0; k < 4; k++) funke(von.x - 11 + k * 7, von.y - sicht - 2 - (teile(seit, 40) + k) % 3, k);
  }

  // --- Handzeichen bei der Arbeit ---

  /** Fingerschnipsen: kurze Strahlen um die Hand. */
  function schnippe(x, y, richtung) {
    for (const [dx, dy, b, h] of [[-1, -10, 2, 5], [-1, 6, 2, 5], [5, -1, 5, 2], [4, -7, 3, 3], [4, 5, 3, 3]]) {
      P.rechteck(richtung > 0 ? x + dx : x - dx - b, y + dy, b, h, dx === 4 ? VIOLETT : TUERKIS);
    }
  }

  /** Was die Hand bei ihrem Zeichen bewirkt; (x, y) = führende Hand. */
  function handzeichen({ zeichen, form, x, y, richtung, zeit }) {
    const farbe = teile(zeit, 300) % 2 ? VIOLETT : TUERKIS;
    if (zeichen === Z.LENKEN || zeichen === Z.HEBEN) {
      M.sechseck(x, y, 8, farbe);
      if (zeichen === Z.HEBEN) for (let i = 0; i < 2; i++) P.rechteck(x - 4 + i * 6, y - 5 - (teile(zeit, 45) + i * 5) % 9, 2, 3, GLUT); // Auftrieb
    } else if (zeichen === Z.RUFEN) {
      for (let i = 0; i < 2; i++) funke(x + 16 - (teile(zeit, 40) + i * 7) % 14, y + 2 - i * 5, i + 1); // kommt herangeflogen
    } else if (zeichen === Z.WISCHEN) {
      for (let i = 0; i < 3; i++) P.rechteck(x - 8 - i * 4, y - 3 + i * 3, 5, 1, i % 2 ? VIOLETT : TUERKIS); // Wischspur
    } else if (zeichen === Z.SETZEN && form === H.FORM.FINGER) {
      schnippe(x, y, richtung);
    }
  }

  root.SegmentUhr.zauber = { teil, eingesetzt, klonzauber, huelle, heimkehr, handzeichen };
})(window);
