/* Baubild: Solange der Pomodoro-Timer läuft, zeigt die Uhr eine Baustelle, die von links nach rechts wandert. Figuren, Fahrzeuge
   und Kopfleiste; das Bauwerk selbst steht in bauwerk.js. Nur gefüllte Rechtecke und ganze Zahlen. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: { teile, welle, weich, grenze }, pinsel: P, licht: L, himmel: Himmel, haltung: { FORM }, figurensatz: Satz, magier: M,
    wechsel: Wechsel, pomodoro: { PHASE, RUNDEN, BAU }, pomobild: { restzeit }, bauwerk: { X0, WEITE, FELD, BAUWERKE, baustelle, lagen, begrenze, liegt } } = root.SegmentUhr;
  const { text } = P, BODEN = G.BODEN_Y;

  // --- Figuren ---
  const RUHIG = [{ x: -12, y: 42 }, { x: 12, y: 42 }], FAEUSTE = [FORM.FAUST, FORM.FAUST];
  /** nr = Figur im Satz, 0 ist das Original */
  function figur(satz, nr, x, y, richtung, schwebe, t, { haende = RUHIG, formen = FAEUSTE, zu = false } = {}) {
    const s = Satz.SAETZE[satz];
    if (schwebe > 0) s.schein(x, y, schwebe, t);
    s.koerper(x, y, { richtung, haende, formen, schwebe, neigung: 0, fahrt: 0, zeit: t, zu: zu || t % 4100 < 140, blass: s.palette[nr], sicht: G.FIGUR_H });
  }

  /** Das nächste Teil hängt über der Baustelle und sinkt mit dem Feld, bis es sitzt. */
  function teilAmHaken(satz, x, anteil, ziel, farbe, t, lang) {
    const herein = weich(Math.min(anteil, 80) * 4, 320), y = teile((ziel - 58) * Math.max(0, anteil - 80), 920) + 58 - teile((256 - herein) * 80, 256) + teile(welle(t, 5200), 200);
    if (satz === 1) {
      for (const s of [-1, 1]) P.rechteck(x + s * 8, 0, 1, Math.max(0, y - 8), '#aab6c8');
      P.rechteck(x - 11, y - 10, 22, 4, '#ef5b45');
    }
    liegt(x - teile(lang, 2), y, lang, farbe);
    if (satz === 0) for (let i = 0; i < 4; i++) M.funke(x - 24 + i * 16, y + 11 + teile(welle(t + i * 700, 2600), 100), i);
  }

  /** Baustelle bei x: Figur rechts davor, beim Bauarbeiter dazu zwei Kollegen, die mitrollen */
  function trupp(satz, e, nr, x, t, haelt) {
    const y = e.hoehe[nr], fx = Math.min(x + 52, 620);
    if (satz === 1) {
      figur(1, 2, x - 132, BODEN, 1, 0, t + 900);
      figur(1, 1, x - 66, BODEN, 1, 0, t + 2100, { haende: [{ x: -11, y: 42 }, { x: 13, y: 28 + teile(welle(t, 2400) * 4, 256) }] });
    }
    const steigt = satz === 0 ? 6 + teile(welle(t, 3000) * 2, 256) : 0, schwebe = y === BODEN && satz === 1 ? 0 : 256;
    if (haelt) return figur(satz, 0, fx, y - steigt, -1, schwebe, t, { zu: true });
    figur(satz, 0, fx, y - steigt, -1, schwebe, t, { haende: [{ x: -13, y: 26 + teile(welle(t, 3600) * 3, 256) }, { x: 11, y: 40 }], formen: [FORM.OFFEN, FORM.FAUST] });
    if (satz === 0) for (let i = 0; i < 5; i++) { // Zauber zwischen Hand und Baustelle
      const p = (teile(t, 12) + i * 51) % 256;
      M.funke(fx - 14 - teile((fx - 14 - x) * p, 256), y - 36 + teile((e.ziel[nr] - y + 36) * p, 256), i);
    }
    return undefined;
  }

  // --- Fahrzeuge der Pausen; x = Mitte oder Spitze, y = Fahrbahn ---
  const rad = (x, y, d, f) => { P.rechteck(x - d, y - 2 * d + 1, 2 * d, 2 * d - 2, f); P.rechteck(x - d + 1, y - 2 * d, 2 * d - 2, 2 * d, f); P.rechteck(x - 1, y - d - 1, 2, 2, '#aab6c8'); };
  /** Die Figur sitzt in einem Fahrzeug, dessen Oberkante bei y liegt: Was darunter wäre, fällt weg. */
  function faehrtMit(lagen, y, male) {
    P.kappe(y);
    for (const { satz, dx } of lagen) {
      P.verschiebe(dx);
      male(satz);
    }
    P.verschiebe(0);
    P.kappe();
  }

  /** Kleiner Wagen oder Draisine, darin die Figur mit Tee */
  function wagen(lagen, x, y, t, faehrt, draisine) {
    const oben = y - 10, fy = oben + 14, pumpt = teile(welle(t, 1800) * 4, 256);
    faehrtMit(lagen, oben, (satz) => {
      figur(satz, 0, x - 6, fy, 1, 0, t, { haende: [{ x: -11, y: 38 }, { x: 13, y: 30 }] });
      Satz.SAETZE[satz].geste('kaffee', x - 6, fy, 1, teile(t, 2));
    });
    if (draisine) { // Hebel, der sich von selbst bewegt
      P.rechteck(x + 21, oben - 14, 2, 14, '#aab6c8');
      P.rechteck(x + 13, oben - 15 + (faehrt ? pumpt : 0), 18, 2, '#ffb020');
    }
    P.rechteck(x - 26, oben, 54, 5, draisine ? '#ef5b45' : '#a271ff');
    P.rechteck(x - 26, oben, 54, 1, '#ffffff');
    rad(x - 17, y, 4, '#262c3a');
    rad(x + 19, y, 4, '#262c3a');
  }

  /** Zug, dessen Spitze bei x steht: Lok und drei Wagen, im ersten feiert die Figur */
  function zug(lagen, x, y, li, t) {
    const wagenAb = (i) => x - 58 - (i + 1) * 50;
    for (let i = 0; i < 3; i++) {
      const a = wagenAb(i), oben = y - 14, f = ['#a271ff', '#3df2a0', '#ffb020'][i];
      if (i === 0) {
        const w = teile(welle(t, 1500) * 5, 256);
        faehrtMit(lagen, oben, (satz) => figur(satz, 0, a + 23, oben + 14, 1, 0, t, { haende: [{ x: -13, y: 18 + w }, { x: 13, y: 18 - w }], formen: [FORM.OFFEN, FORM.OFFEN] }));
      } else for (let k = 0; k < 3; k++) liegt(a + 4 + k * 4, oben - 3 - k * 6, 38 - k * 8, ['#4fe6ff', '#ffe27a', '#ff8a4a'][k], true);
      P.rechteck(a, oben, 46, 9, f);
      P.rechteck(a, oben, 46, 1, '#ffffff');
      P.rechteck(a + 46, y - 7, 4, 2, '#262c3a');
      rad(a + 9, y, 4, '#262c3a');
      rad(a + 37, y, 4, '#262c3a');
    }
    P.rechteck(x - 56, y - 34, 22, 28, '#ef5b45');  // Führerstand
    P.rechteck(x - 59, y - 37, 28, 4, '#262c3a');
    P.rechteck(x - 51, y - 29, 12, 10, li.sterne > 300 ? '#fff3b0' : '#bfe6ff');
    P.rechteck(x - 34, y - 22, 30, 16, '#d64a38');  // Kessel
    P.rechteck(x - 34, y - 18, 30, 2, '#ffd75e');
    P.rechteck(x - 14, y - 33, 6, 11, '#262c3a');   // Schornstein
    P.rechteck(x - 16, y - 34, 10, 3, '#262c3a');
    P.rechteck(x - 4, y - 18, 3, 6, '#fff3b0');
    P.rechteck(x - 4, y - 7, 5, 4, '#262c3a');
    for (const s of [-48, -30, -14]) rad(x + s, y, 5, '#262c3a');
    for (let i = 0; i < 4; i++) { // Dampf
      const p = (teile(t, 30) + i * 24) % 96, d = 3 + teile(p, 24);
      P.rechteck(x - 11 - teile(p, 3) - teile(d, 2), y - 38 - teile(p, 6), d, d, L.mische('#dfe7f5', L.himmel(li, 60), p * 10));
    }
  }

  /** Ruhiges Feuerwerk: alle drei Sekunden eines, das aufgeht und verblasst, ohne Blitz */
  function feuerwerk(li, t) {
    for (let n = 0; n < 2; n++) {
      const seit = t + n * 1500, nr = teile(seit, 3000), p = seit % 3000, x = 40 + (nr * 233 + n * 317) % 560, y = 58 + (nr * 37) % 22;
      if (x > 170 && x < 470) continue;
      const farbe = L.mische(['#ffd75e', '#ff6b8a', '#4fe6ff', '#5fd06a'][(nr + n) % 4], L.himmel(li, y), Math.min(1000, teile(p, 3)));
      for (let i = 0; i < 12; i++) {
        const weit = teile(weich(p, 1800) * (i % 2 ? 22 : 13), 256);
        P.rechteck(x + teile(welle(i * 100 + 300, 1200) * weit, 256), y + teile(welle(i * 100, 1200) * weit, 256) + teile(p, 300), 2, 2, farbe);
      }
    }
  }

  // --- Ferne Hügel, damit das Bauwerk irgendwo steht ---
  function huegel(li) { // beginnt unter den Sternen: Die Firmware malt ihn gleich mit dem Himmel
    const farbe = (y, anteil) => L.mische(L.himmel(li, L.streifen(y)), li.boden, anteil);
    for (let x = 0; x < G.BREITE; x += 8) { // vom hinteren Hügel nur, was über den vorderen ragt
      const fern = 132 - teile(welle(x * 4, 2100) * 12, 256), nah = 146 - teile(welle(x * 4 + 500, 1500) * 9, 256);
      if (fern < nah) P.rechteck(x, fern, 8, nah - fern, farbe(fern, 300));
      P.rechteck(x, nah, 8, BODEN - nah, farbe(nah, 620));
    }
  }

  // --- Kopfleiste: Restzeit groß, Phase und Runde daneben, Uhrzeit und Akku klein ---
  const TAFEL = { x: 196, b: 248, h: 44 };
  function gross(str, x, y, g, farbe) {
    for (const z of str) {
      if (z === ':') { P.rechteck(x, y + g, g, g, farbe); P.rechteck(x, y + 3 * g, g, g, farbe); x += 2 * g; } else { text(z, x, y, g, farbe); x += 4 * g; }
    }
  }
  function tasse(x, y, voll) { // leert sich mit der Pause; voll in Promille
    P.rechteck(x, y, 20, 14, '#dfe7f5'); P.rechteck(x + 2, y, 16, 12, '#1a2130'); P.rechteck(x + 20, y + 3, 5, 2, '#dfe7f5'); P.rechteck(x + 23, y + 3, 2, 7, '#dfe7f5'); P.rechteck(x + 20, y + 8, 5, 2, '#dfe7f5');
    const h = teile(voll * 11 + 999, 1000);
    P.rechteck(x + 2, y + 12 - h, 16, h, '#c98f5a');
  }
  function kopf(s, e, bx, t) {
    const { x, b, h } = TAFEL, arbeit = s.phase === PHASE.ARBEIT, bereit = s.phase === PHASE.BEREIT, blinkt = s.zeichen && teile(t, 500) % 2 === 0;
    const akzent = s.haelt ? '#ffd75e' : arbeit || bereit ? '#ff6b4a' : '#6fc8ff';
    if (blinkt) {
      P.rechteck(0, 0, 3, G.HOEHE, akzent);
      P.rechteck(G.BREITE - 3, 0, 3, G.HOEHE, akzent);
      P.rechteck(0, G.HOEHE - 3, G.BREITE, 3, akzent);
    }
    P.rechteck(x, 1, b, h, blinkt ? akzent : '#4a566c');
    P.rechteck(x + 2, 3, b - 4, h - 4, '#1a2130');
    text(s.haelt ? 'ANGEHALTEN' : arbeit ? 'ARBEIT' : bereit ? 'BEREIT?' : s.phase === PHASE.LANG ? 'FEIERABEND' : 'PAUSE', x + 10, 8, 2, akzent);
    text(bereit ? 'TIPPEN' : `RUNDE ${s.runde}/${RUNDEN}`, x + 10, 21, 2, '#dfe7f5');
    const { fertig, waechst } = lagen(s);
    for (let i = 0; i < RUNDEN; i++) {
      P.rechteck(x + 10 + i * 19, 35, 16, 4, i < fertig ? e.farben[i] : '#3a4458');
      if (waechst && i === fertig) P.rechteck(x + 10 + i * 19, 35, teile((bx - X0) * 16, WEITE), 4, e.farben[i]);
    }
    if (bereit) gross(`${s.runde}/${RUNDEN}`, x + 146, 7, 6, '#dfe7f5');
    else gross(restzeit(s.rest), x + 130, 8, 6, s.haelt ? '#7c8798' : '#dfe7f5');
    if (s.haelt) for (const i of [0, 9]) P.rechteck(x + 102 + i, 13, 6, 20, akzent);
    else if (!arbeit && !bereit) tasse(x + 98, 14, 1000 - teile((bx - X0) * 1000, WEITE));
  }

  /** Absperrung an der Baustelle, solange der Timer steht */
  function schranke(x) {
    const a = Math.min(Math.max(x - 24, 4), G.BREITE - 52);
    for (const s of [4, 40]) P.rechteck(a + s, BODEN - 26, 4, 26, '#aab6c8');
    for (const y of [BODEN - 24, BODEN - 12]) for (let i = 0; i < 6; i++) P.rechteck(a + i * 8, y, 8, 7, i % 2 ? '#ffffff' : '#ef5b45');
  }

  /**
   * s = Pomodoro.stand(), Phase nicht AUS; li = Licht, angehalten das neutrale; w = Wechsel der Figuren; minute = Uhrzeit oder -1,
   * wenn die Uhr nicht gestellt ist; t = laufende Zeit in ms. Akku, Glocke und Meldungen malt der Aufrufer darüber.
   */
  function zeichne(kontext, s, li, w, minute, t) {
    const e = BAUWERKE[s.bauwerk], { fertig, waechst } = lagen(s), x = baustelle(s), zeit = s.haelt ? 0 : t, figuren = Wechsel.lagen(w);
    const voll = (i) => L.ziffer(li, e.farben[i]), bunt = (i) => L.mische(li.leer, voll(i), waechst ? 780 : 1000);
    const neben = (i) => (i === 3 && e.neben ? e.neben.map((f) => L.ziffer(li, f)) : []), grund = L.himmel(li, 100);
    P.nimm(kontext);
    Himmel.belichte(li);
    Himmel.zeichne(li, teile(zeit, 20));
    huegel(li);
    if (s.phase === PHASE.LANG) feuerwerk(li, zeit);
    for (const i of e.tiefe) {
      if (i < fertig) e.male[i](bunt(i), ...neben(i));
      if (!waechst || i !== fertig) continue;
      begrenze(x);
      e.male[i](L.mische(grund, voll(i), 260)); // Umriss dessen, was noch fehlt
      begrenze(0, x);
      e.male[i](voll(i), ...neben(i));
      begrenze();
    }
    const jeLage = (male) => {
      for (const { satz, dx } of figuren) {
        P.verschiebe(dx);
        male(satz);
      }
      P.verschiebe(0);
    };
    if (waechst) {
      if (!s.haelt && x < X0 + WEITE) jeLage((satz) => teilAmHaken(satz, x, teile(((x - X0) % FELD) * 1000, FELD), e.ziel[fertig], voll(fertig), zeit, fertig < 2 ? 60 : 30));
      P.rechteck(x - 1, 48, 2, BODEN - 48, L.mische(grund, '#ffffff', 420)); // Lot: genau hier steht die Phase
      P.rechteck(x - 3, 47, 6, 3, '#ffffff');
      jeLage((satz) => trupp(satz, e, fertig, x, zeit, s.haelt));
      if (s.haelt) schranke(x);
    } else if (s.phase === PHASE.BEREIT) {
      jeLage((satz) => figur(satz, 0, 600, BODEN, -1, 0, zeit, { haende: [{ x: -13, y: 18 + teile(welle(zeit, 1800) * 3, 256) }, { x: 12, y: 42 }], formen: [FORM.OFFEN, FORM.FAUST] }));
    } else {
      const y = e.weg[fertig - 1];
      P.rechteck(X0, y - 1, x - X0, 3, '#6fc8ff'); // zurückgelegter Weg
      if (s.phase === PHASE.LANG) zug(figuren, x, y - 1, li, zeit);
      else wagen(figuren, x, y - 1, zeit, !s.haelt, s.bauwerk === BAU.BAHN && fertig > 1);
      if (s.haelt) schranke(x + 40);
    }
    P.rechteck(80, 1, 50, 16, '#4a566c');
    P.rechteck(81, 2, 48, 14, '#1a2130');
    gross(minute < 0 ? '--:--' : G.zeitText(minute), 87, 4, 2, '#aab6c8');
    kopf(s, e, x, t);
  }

  root.SegmentUhr.baubild = { TAFEL, zeichne };
})(window);
