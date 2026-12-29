/* Magister Nibble, der Bauzauberer: Körper, Arme, Leuchten und die kleinen Formen seiner Zauber. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, haltung: H, figur: F, pinsel: P } = root.SegmentUhr;
  const T = F.TEILE, { rechteck, text, sprite } = P, { teile, grenze, welle } = B, FORM = H.FORM;
  const { FIGUR_B, FIGUR_H } = G;
  const TUERKIS = '#4fe6ff', VIOLETT = '#a271ff';

  /** Bit aus Energie: Null, Eins oder Quadrat, abwechselnd türkis und violett. */
  function funke(x, y, nr) {
    const farbe = nr % 2 ? VIOLETT : TUERKIS;
    if (nr % 3 === 0) rechteck(x - 1, y - 1, 3, 3, farbe);
    else text(nr % 3 === 1 ? '1' : '0', x - 1, y - 2, 1, farbe);
  }

  /** Umriss eines Sechsecks mit Halbmesser r (durch 4 teilbar). */
  function sechseck(x, y, r, farbe) {
    const h = r / 2;
    rechteck(x - h, y - r + 1, r, 2, farbe);
    rechteck(x - h, y + r - 3, r, 2, farbe);
    for (const s of [-1, 1]) {
      rechteck(x + s * (h + h / 2) - 1, y - r + 1 + h / 2, 2, h, farbe);
      rechteck(x + s * r - 1, y - h + 1, 2, r - 2, farbe);
      rechteck(x + s * (h + h / 2) - 1, y + h / 2 - 1, 2, h, farbe);
    }
  }

  // Halbe Breite, Abstand von oben und Höhe der Stufen, von außen nach innen
  const LEUCHTEN = [[20, 37, 16, 0], [16, 31, 25, 0], [17, 41, 12, 1], [13, 36, 19, 1], [14, 45, 9, 2], [10, 42, 13, 2]];
  const LEUCHTFARBEN = ['#2c1b5e', '#4d2ea0', '#7647dc'];

  /** Sanftes lila Leuchten um den Schneidersitz, im Rechteck LEUCHT_B x FIGUR_H; wächst mit schwebe (0..256). */
  function leuchten(x, y, schwebe, zeit) {
    const eng = 1 - teile(welle(zeit, 1800) * 3, 512);
    for (const [breite, ab, hoch, stufe] of LEUCHTEN) {
      const b = teile((breite - grenze(eng, 0, 2)) * schwebe, 256), h = teile((hoch - grenze(eng, 0, 2)) * schwebe, 256);
      rechteck(x - b, y - FIGUR_H + ab + hoch - h, 2 * b, h, LEUCHTFARBEN[stufe]);
    }
  }

  /** Hand mit Mitte (x, y); seite = +1 rechts, -1 links. */
  function hand(x, y, seite, form, farbe) {
    if (form === FORM.FLACH) { // Handfläche nach oben, Daumen innen
      rechteck(x - 3, y, 6, 3, farbe);
      rechteck(x - seite * 2 - 1, y - 2, 2, 2, farbe);
    } else if (form === FORM.OFFEN) { // gespreizte Finger
      rechteck(x - 2, y - 1, 5, 4, farbe);
      for (let i = 0; i < 3; i++) rechteck(x - 2 + 2 * i, y - 4 + (i === 1 ? 0 : 1), 1, 3, farbe);
    } else {
      rechteck(x - 2, y - 1, 4, 4, farbe);
      if (form === FORM.FINGER) rechteck(x + (seite > 0 ? 0 : -1), y - 5, 1, 4, farbe);
    }
  }

  /** Ärmel in weichem Bogen von der Schulter zur Hand (hx, hy); schulter und ellbogen wandern mit der Neigung. */
  function arm(x, sy, seite, hx, hy, form, farben) {
    const sx = x + seite * 11, ex = teile(sx + hx, 2) + seite * 3, ey = Math.max(sy, hy) + 3;
    for (let i = 0; i < 6; i++) {
      const r = 6 - i, bx = teile(r * r * sx + 2 * r * i * ex + i * i * hx, 36), by = teile(r * r * sy + 2 * r * i * ey + i * i * hy, 36);
      rechteck(bx - 2, by - 2, 4, 5, i === 5 ? farben.C : farben.g);
    }
    hand(hx, hy, seite, form, farben.S);
  }

  /** Zauberkette: große Perlen im Bogen um den Bart, unten hängt die Sechskantmutter der Robe. */
  function kette(x, oben, farben) {
    for (let i = 0; i < 3; i++) {
      const y = oben + 31 + i * 4, dx = 9 - i;
      rechteck(x - dx - 2, y, 4, 3, farben[i % 2 ? 2 : 1]);
      rechteck(x + dx - 2, y, 4, 3, farben[i % 2 ? 4 : 3]);
    }
  }

  /** Wehender Saum hinter dem Rücken aus fünf Streifen mit hellem Rand; zug = so weit streckt ihn der Fahrtwind. */
  function saum(x, oben, richtung, zug, zeit, farben) {
    for (let i = 0; i < 5; i++) {
      const l = grenze(9 + i + teile(welle(zeit + 2000 - i * 170, 1300) * 2, 256) + teile(zug * (i + 1), 1280), 8, 18);
      const y = oben + 35 + i * 2;
      rechteck(richtung > 0 ? x - l : x, y, l, 2, farben.G);
      rechteck(richtung > 0 ? x - l : x + l - 2, y, 2, 2, farben.C);
    }
  }

  /**
   * Zeichnet die Figur in das Rechteck FIGUR_B x FIGUR_H, im Flug bis LEUCHT_B breit; x = Mitte, y = Unterkante.
   * k: { richtung, haende, formen, schwebe (0..256), neigung, fahrt (1/256 Punkt), zeit, zu, blass, sicht }
   */
  function zeichneKoerper(x, y, k) {
    const farben = F.PALETTEN[k.blass], links = k.richtung < 0, lx = x - FIGUR_B / 2;
    // In die Knie: Beim Abheben und Absetzen sackt der Körper kurz ein.
    const knie = k.schwebe > 0 && k.schwebe < 96 ? 4 - teile(Math.abs(k.schwebe - 48), 12) : 0, oben = y - FIGUR_H + knie;
    const schief = (ab) => teile(k.neigung * (FIGUR_H - ab), FIGUR_H * 256); // so weit kippt er ab Punkte unter der Spitze
    const rumpf = k.schwebe < 80 ? T.robe : k.schwebe < 150 ? T.haengt : k.schwebe < 215 ? T.hockt : T.sitz;
    const zeilen = (teil, ab) => teil.map((_, r) => schief(ab + 2 * r));

    P.begrenze(y - k.sicht, y);
    if (k.schwebe >= 80) saum(x + schief(38), oben, k.richtung, -k.fahrt * k.richtung, k.zeit, farben);
    sprite(rumpf, lx, oben + 32, links, farben, zeilen(rumpf, 32));
    sprite(k.zu ? T.kopfZu : T.kopf, lx, oben + 18, links, farben, zeilen(T.kopf, 18));
    const wehen = T.haar.map((_, r) => {
      const wind = teile(teile(welle(k.zeit + 2000 - r * 110, 1500) * k.schwebe, 256) * 3, 2) + k.fahrt; // im Stehen ruhig
      return schief(2 * r) + grenze(teile(wind * (8 - r), 2048), -5, 5);
    });
    sprite(T.haar, lx, oben, links, farben, wehen);
    kette(x + schief(35), oben, farben);
    for (const i of links ? [1, 0] : [0, 1]) { // die vordere Hand zuletzt
      const ab = grenze(k.haende[i].y, 10, 46), hx = x + grenze(k.haende[i].x, -13, 13) + schief(ab);
      arm(x + schief(35), oben + 35, i ? 1 : -1, hx, oben + ab, k.formen[i], farben);
    }
    P.begrenze();
  }

  root.SegmentUhr.magier = { TUERKIS, VIOLETT, funke, sechseck, leuchten, arm, zeichneKoerper };
})(window);
