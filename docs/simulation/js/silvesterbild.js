/* Silvesterbild: Schild, Countdown und Feuerwerk. Eine reine Funktion der Zeit bis Mitternacht, nur gefüllte Rechtecke und ganze
   Zahlen. Nichts flackert: Raketen gehen einzeln auf, höchstens zwei je Sekunde, und verblassen. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: { teile, welle, weich }, haltung: { FORM }, licht: L, pinsel: P, himmel: Himmel, figurensatz: Satz, wechsel: Wechsel, silvester: S } = root.SegmentUhr;
  const { rechteck, text, segment } = P, BODEN = G.BODEN_Y, FELD = '#1a2130', RAND = '#4a566c', GOLD = '#ffd75e', WEISS = '#ffffff', SCHATTEN = '#0b1020', HELL = '#dfe7f5';
  const FARBEN = ['#ffd75e', '#ff6b8a', '#4fe6ff', '#5fd06a', '#a271ff'];

  const zwei = (n) => String(n).padStart(2, '0');
  /** Neben der gewöhnlichen Uhr: wie lange noch; neben = rechts neben der Kopfleiste der Baustelle */
  function schild(s, neben) {
    const x = neben ? 510 : 250;
    const r = S.restVon(s.ms);
    rechteck(x, 1, 104, 16, RAND);
    rechteck(x + 1, 2, 102, 14, FELD);
    text(`NOCH ${teile(r, 3600)}:${zwei(teile(r, 60) % 60)}:${zwei(r % 60)}`, x + 5, 4, 2, GOLD);
  }

  /** Text mit schmalem Doppelpunkt */
  function schmal(str, x, y, g, farbe) {
    for (const z of str) {
      if (z === ':') { rechteck(x, y + g, g, g, farbe); rechteck(x, y + 3 * g, g, g, farbe); x += 2 * g; } else { text(z, x, y, g, farbe); x += 4 * g; }
    }
  }
  function tafel(s) {
    const sek = teile(s.ms + 86400000, 1000) % 86400, zeile = s.probe ? 'NUR EINE PROBE' : s.phase === S.PHASE.FEUER ? 'PROSIT NEUJAHR' : `GLEICH IST ${s.jahr}`;
    rechteck(486, 1, 150, 43, RAND);
    rechteck(488, 3, 146, 39, FELD);
    schmal(`${zwei(teile(sek, 3600))}:${zwei(teile(sek, 60) % 60)}:${zwei(sek % 60)}`, 507, 7, 4, HELL);
    text(zeile, 486 + teile(152 - zeile.length * 8, 2), 32, 2, GOLD);
  }

  function ziffer(z, maske, farbe) {
    for (let i = 0; i < 7; i++) {
      const l = G.lage(G.platz(z, i));
      if (maske & (1 << i)) segment(l.x, l.y, l.winkel, farbe, farbe);
    }
  }
  /** Minuten und Sekunden stehen, wo sonst Stunden und Minuten stehen. */
  function gross(li, rest) {
    const farbe = L.ziffer(li, GOLD);
    G.maskenFuer(rest).forEach((maske, z) => ziffer(z, maske, farbe));
    rechteck(G.DOPPELPUNKT_X - 6, 62, 12, 12, farbe);
    rechteck(G.DOPPELPUNKT_X - 6, 102, 12, 12, farbe);
  }
  /** Eine Zahl in der Mitte; mit jeder Sekunde leuchtet sie weiß auf und wird golden. */
  function zahl(rest, seit) {
    const farbe = L.mische(WEISS, GOLD, Math.min(1000, teile(seit * 5, 4))), m = G.maskenFuer(rest), a = G.lage(G.platz(1, 0)).x, b = G.lage(G.platz(2, 0)).x;
    P.verschiebe(320 - (rest === 10 ? teile(a + b, 2) + 14 : rest === 1 ? G.lage(G.platz(1, 1)).x : a));
    if (rest === 10) { ziffer(1, G.ZIFFERN[1], farbe); ziffer(2, G.ZIFFERN[0], farbe); } else ziffer(1, m[3], farbe);
    P.verschiebe(0);
  }

  function figur(satz, x, y, richtung, t, h, w, form) {
    const s = Satz.SAETZE[satz];
    s.koerper(x, y, { richtung, haende: [{ x: -13, y: h + w }, { x: 13, y: h - w }], formen: [form, form], schwebe: 0, neigung: 0, fahrt: 0, zeit: t, zu: t % 4100 < 140, blass: s.palette[0], sicht: G.FIGUR_H });
  }

  /** Raketen über die ganze Breite: 700 ms Aufstieg, dann ein Stern, der verblasst und sinkt */
  function feuerwerk(li, ms) {
    for (let n = 0; n < 5; n++) {
      const seit = ms - n * 600;
      if (seit < 0) continue;
      const nr = teile(seit, 3000), p = seit % 3000, x = 36 + (nr * 233 + n * 131) % 568, y = 34 + (nr * 37 + n * 29) % 60, farbe = FARBEN[(nr + n) % 5];
      if (p < 700) {
        const hoehe = BODEN - 6 - teile((BODEN - 6 - y) * weich(p, 700), 256);
        rechteck(x - 1, hoehe, 3, 5, WEISS);
        rechteck(x - 1, hoehe + 5, 3, 9, farbe);
        continue;
      }
      const q = p - 700, k = 1500 - Math.min(q, 1500), auf = 1000 - teile(k * k, 2250), d = q < 1300 ? 4 : 3;
      const matt = L.mische(farbe, L.himmel(li, y), teile(Math.max(0, q - 700) * 1000, 1600));
      for (let i = 0; i < 24; i++) {
        const weit = teile((i < 16 ? 52 : 30) * auf, 1000), w = i * (i < 16 ? 100 : 200);
        rechteck(x + teile(welle(w + 400, 1600) * weit, 256), y + teile(welle(w, 1600) * weit, 256) + teile(q * q, 400000), d, d, matt);
      }
    }
  }

  function mitSchatten(str, x, y, g, farbe, tief) {
    text(str, x + tief, y + tief, g, SCHATTEN);
    text(str, x, y, g, farbe);
  }

  /** s = Silvester, Phase ab GROSS; li = Licht um Mitternacht; w = Wechsel der Figuren. Akku, Glocke und Meldungen malt der Aufrufer darüber. */
  function zeichne(kontext, s, li, w) {
    const t = s.ms - S.AB_GROSS, rest = S.restVon(s.ms);
    P.nimm(kontext);
    Himmel.belichte(li);
    Himmel.zeichne(li, teile(t, 20));
    if (s.phase === S.PHASE.FEUER) {
      feuerwerk(li, s.ms);
      for (const satz of [0, 1]) figur(satz, satz ? 566 : 70, BODEN - teile(Math.abs(welle(t + satz * 400, 1600)) * 9, 256), satz ? -1 : 1, t + satz * 900, 17, teile(welle(t, 1100) * 5, 256), FORM.OFFEN);
      mitSchatten(String(s.jahr), 207, 34, 15, L.mische(GOLD, WEISS, 300 + teile(welle(t, 3000) * 300, 256)), 3);
      mitSchatten('FROHES NEUES JAHR', 186, 122, 4, WEISS, 2);
    } else {
      const letzte = s.phase === S.PHASE.ZAHL, h = letzte ? 24 + 2 * rest : 40;
      if (letzte) zahl(rest, s.ms + rest * 1000);
      else gross(li, rest);
      for (const { satz, dx } of Wechsel.lagen(w)) {
        P.verschiebe(dx);
        figur(satz, 540, BODEN - Math.max(0, teile(welle(t, letzte ? 1000 : 2400) * 4, 256)), -1, t, h, teile(welle(t, 1700) * 2, 256), letzte ? FORM.OFFEN : FORM.FAUST);
      }
      P.verschiebe(0);
    }
    tafel(s);
  }

  root.SegmentUhr.silvesterbild = { schild, zeichne };
})(window);
