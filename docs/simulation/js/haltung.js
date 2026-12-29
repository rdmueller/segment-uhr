/* Haltung: Wohin wollen die Hände, wie neigt sich der Körper? Die Ziele wechseln, die Glieder federn weich dorthin. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const R = knoten ? require('./reihe.js') : root.SegmentUhr.reihe;
  const Z = knoten ? require('./zustand.js') : root.SegmentUhr.zustand;
  const { teile, grenze, weich, welle } = B, PH = Z.PHASE;

  /** Handformen: Faust, flache Handfläche, offene Finger, Zeigefinger. */
  const FORM = { FAUST: 0, FLACH: 1, OFFEN: 2, FINGER: 3 };
  /** Handzeichen; danach richten sich die Effekte. */
  const ZEICHEN = {
    RUHE: 0, FALTEN: 1, KETTE: 2, SECHSECK: 3, KLATSCHEN: 4, SCHIEBEN: 5, SAMMELN: 6,
    HEBEN: 7, LENKEN: 8, RUFEN: 9, WISCHEN: 10, SETZEN: 11, GESTE: 12,
    MERKEN: 13, BUERSTEN: 14, FUNKEN: 15, EINWEISEN: 16, SPRITZEN: 17,
  };
  /** Ende der Abschnitte des Klon-Zaubers: falten, Bitkette spannen, Sechseck zeichnen; dann klatscht er, und es knallt. */
  const FALTEN_MS = 300, KETTE_MS = 750, SECHSECK_MS = 1350, KNALL_MS = 1540;

  /** Haltung mit fester linker und rechter Hand. */
  const beide = (zeichen, links, rechts, formL, formR) => ({ zeichen, haende: [links, rechts], formen: [formL, formR] });

  /** Haltung aus führender Hand (vorn, in Blickrichtung) und der anderen; x zählt nach vorn. */
  function haltung(zeichen, richtung, vorn, hinten, formVorn, formHinten) {
    const v = [vorn[0] * richtung, vorn[1]], h = [hinten[0] * richtung, hinten[1]];
    return richtung < 0 ? beide(zeichen, v, h, formVorn, formHinten) : beide(zeichen, h, v, formHinten, formVorn);
  }

  // Rechte Hälfte eines Sechsecks von oben Mitte bis unten Mitte mit Halbmesser 8 und die Wegmarken ihrer Ecken
  const HALB = [[0, -7], [4, -7], [8, 0], [4, 7], [0, 7]], HALB_BIS = [0, 16, 48, 80, 96];
  /** Punkt auf dem halben Sechseck in 1/16, p = 0..96. */
  function halbsechseck(p) {
    let i = 0;
    while (i < 3 && p >= HALB_BIS[i + 1]) i++;
    const l = HALB_BIS[i + 1] - HALB_BIS[i], k = p - HALB_BIS[i], a = HALB[i], b = HALB[i + 1];
    return [a[0] * 16 + teile((b[0] - a[0]) * 16 * k, l), a[1] * 16 + teile((b[1] - a[1]) * 16 * k, l)];
  }
  /** Wie viel vom Sechseck schon gezeichnet ist, 0..96; t = ms seit dem Abflug. */
  const gezeichnet = (t) => teile(96 * weich(t - KETTE_MS, SECHSECK_MS - KETTE_MS), 256);

  /** Klon-Zauber im Flug, t = ms seit dem Abflug. */
  function klonzauber(u, t) {
    const F = FORM;
    if (t < FALTEN_MS) return beide(ZEICHEN.FALTEN, [-2, 34], [2, 34], F.FLACH, F.FLACH);
    if (t < KETTE_MS) {
      const weite = 2 + teile(11 * weich(t - FALTEN_MS, KETTE_MS - FALTEN_MS), 256);
      return beide(ZEICHEN.KETTE, [-weite, 32], [weite, 32], F.OFFEN, F.OFFEN);
    }
    if (t < SECHSECK_MS) {
      const [x, y] = halbsechseck(gezeichnet(t)), hx = teile(x * 12, 128), hy = 35 + teile(y * 11, 128);
      return beide(ZEICHEN.SECHSECK, [-hx, hy], [hx, hy], F.FINGER, F.FINGER);
    }
    if (t < R.ZAUBER_MS) {
      const weite = t < SECHSECK_MS + 90 ? 13 : 1;
      return beide(ZEICHEN.KLATSCHEN, [-weite, 31], [weite, 31], F.FLACH, F.FLACH);
    }
    for (const k of u.plan.reihe.klone) {
      const s = t - k.start;
      if (s < -120 || s > R.HUELLE_MS + R.FUELL_MS) continue;
      // Die rechte Hand schiebt die Hülle nach hinten und hebt sich dann mit der Füllung, die linke bleibt vor der Brust.
      const x = 2 + teile(11 * weich(s + 120, 300), 256), y = 40 - teile(20 * weich(s - R.HUELLE_MS, R.FUELL_MS), 256);
      return beide(ZEICHEN.SCHIEBEN, [-3, 35], [x, s < R.HUELLE_MS ? 34 : y], F.FLACH, F.OFFEN);
    }
    return haltung(ZEICHEN.RUHE, -1, [12, 34], [-11, 41], F.OFFEN, F.FAUST);
  }

  /** Beim Einsammeln strömen die Bits in beide Hände. */
  function einsammeln(u) {
    for (let i = 1; i < u.anzahl; i++) {
      const s = u.ms - u.figuren[i].flug.start;
      if (s >= -200 && s < R.SAMMEL_MS + 150) return beide(ZEICHEN.SAMMELN, [5, 37], [13, 27], FORM.OFFEN, FORM.OFFEN);
    }
    return beide(ZEICHEN.RUHE, [-4, 36], [4, 36], FORM.FAUST, FORM.FAUST);
  }

  /** Haltung bei der Arbeit an der eigenen Ziffer; oben = Haarspitze auf dem Bild. */
  function arbeit(u, f, oben) {
    const job = Z.segmentVon(u, f.ziffer), s = f.richtung, F = FORM, w = teile(welle(Z.zeit(u, 0), 1800), 128);
    const ruhe = haltung(ZEICHEN.RUHE, s, [9, 41 + w], [-9, 41 - w], F.FLACH, F.FLACH);
    const winkt = () => beide(ZEICHEN.RUFEN, [-5, 38], [12, 18 + teile(welle(Z.zeit(u, 0), 600), 64)], F.FAUST, F.OFFEN);
    if (!job) return Z.bekommt(u, f.ziffer) ? winkt() : ruhe;
    const t = Z.seitStart(u, job), ort = Z.ortVon(u, job, 0), hoch = grenze(ort.y - oben, 14, 42);
    if (t > job.dauer - B.SETZ_MS) { // Fingerschnipsen
      const tief = t > job.dauer - B.SETZ_MS + 140;
      return haltung(ZEICHEN.SETZEN, s, [12, tief ? 31 : 21], [-10, 41], tief ? F.FINGER : F.FAUST, F.FAUST);
    }
    const p = ort.x - G.ZIFFER_X[f.ziffer] - G.ZIFFER_BREITE; // so weit ist es rechts aus der Ziffer heraus
    if (p > 0 && !Z.istUebergabe(job)) {
      if (job.von.stapel) return winkt();
      if (p >= 64) return ruhe;
      return beide(ZEICHEN.WISCHEN, [-8, 40], [-6 + teile(19 * p, 64), 20 + teile(p, 5)], F.FAUST, F.FLACH); // zum Lager wegwischen
    }
    if (t < B.NIMM_MS + 250 && !job.von.stapel) { // Die Handfläche hebt sich mit dem Segment.
      const y = Math.min(44, hoch + 8 - teile(8 * weich(t, B.NIMM_MS + 250), 256));
      return haltung(ZEICHEN.HEBEN, s, [12, y], [-6, 39], F.FLACH, F.FAUST);
    }
    return haltung(ZEICHEN.LENKEN, s, [12, hoch], [-5, 37], F.FINGER, F.FAUST);
  }

  /** Er führt den Tausch: heranwinken, was kommt, hinauswischen, was geht, und das Einsetzen mit einem Schnipsen. */
  function tausch(u, f, oben) {
    const job = Z.getauschtes(u), s = f.richtung, F = FORM;
    if (!job) return haltung(ZEICHEN.RUHE, s, [9, 41], [-9, 41], F.FLACH, F.FLACH);
    const t = Z.seitStart(u, job), hoch = grenze(Z.ortVon(u, job, 0).y - oben, 14, 42);
    if (t > job.dauer - B.SETZ_MS) return haltung(ZEICHEN.SETZEN, s, [12, 31], [-10, 41], F.FINGER, F.FAUST);
    if (job.von.stapel && s > 0) return beide(ZEICHEN.RUFEN, [-5, 38], [12, 18 + teile(welle(Z.zeit(u, 0), 600), 64)], F.FAUST, F.OFFEN);
    if (t < B.NIMM_MS) return haltung(ZEICHEN.HEBEN, s, [12, Math.min(44, hoch + 8)], [-6, 39], F.FLACH, F.FAUST);
    return haltung(ZEICHEN.LENKEN, s, [12, hoch], [-5, 37], F.FINGER, F.FAUST);
  }

  /** Gesten der Pausen, t = ms seit Beginn. */
  function geste(u, s, t) {
    const F = FORM, W = (periode) => welle(t, periode), g = ZEICHEN.GESTE;
    switch (Z.GESTEN[u.geste].name) {
      case 'jubel': return beide(g, [-13, 19 + teile(W(900), 100)], [13, 19 - teile(W(900), 100)], F.OFFEN, F.OFFEN);
      case 'kaffee': return haltung(g, s, t % 1600 > 900 ? [7, 28] : [12, 28], [-10, 41], F.FLACH, F.FAUST);
      case 'uhr': return haltung(g, s, [12, 30 + teile(W(1600), 128)], [-11, 42], F.FLACH, F.FAUST);
      case 'winken': return haltung(g, s, [12, 42], [-11 - teile(W(650), 128), 20 + teile(W(1300), 128)], F.FAUST, F.OFFEN);
      case 'schlafen': return beide(g, [-3, 38], [3, 38], F.FAUST, F.FAUST);
      case 'putzen': return haltung(g, s, [12, 26 + teile(W(1280), 26)], [-6, 38], F.FLACH, F.FAUST);
      case 'jonglieren': return beide(g, [-12, 30 + teile(W(560), 50)], [12, 30 - teile(W(560), 50)], F.FLACH, F.FLACH);
      default: return haltung(g, s, t > 900 ? [12, 28] : [12, 41], t > 900 ? [-12, 19] : [-12, 41], F.FLACH, F.OFFEN);
    }
  }

  /**
   * Je Figurensatz: Welche Haltung sieht bei ihm anders aus? links, rechts = Hände, winkt = Ausschlag der rechten Hand.
   * Der Zauberer (0) nimmt alles, wie es kommt; der Bauarbeiter (1) funkt, weist ein und spritzt, statt zu zaubern.
   */
  const FUNKT = { zeichen: ZEICHEN.FUNKEN, links: [-10, 40], rechts: [9, 26], formen: [FORM.FAUST, FORM.FAUST], winkt: 0 };
  const WEIST_EIN = { zeichen: ZEICHEN.EINWEISEN, links: [-5, 37], rechts: [12, 22], formen: [FORM.FAUST, FORM.OFFEN], winkt: 6 };
  const UMDEUTUNG = [{}, {
    [ZEICHEN.FALTEN]: FUNKT, [ZEICHEN.KETTE]: FUNKT, [ZEICHEN.SECHSECK]: FUNKT, [ZEICHEN.KLATSCHEN]: FUNKT,
    [ZEICHEN.SCHIEBEN]: WEIST_EIN, [ZEICHEN.SAMMELN]: WEIST_EIN,
    [ZEICHEN.BUERSTEN]: { zeichen: ZEICHEN.SPRITZEN, links: [2, 38], rechts: [12, 32], formen: [FORM.FAUST, FORM.FAUST], winkt: 1 },
  }];

  /** Haltung der Figur i im laufenden Takt, wie sie der Figurensatz satz einnimmt. */
  function haltungVon(u, i, satz = u.satz) {
    const h = grundhaltung(u, i), d = UMDEUTUNG[satz][h.zeichen];
    if (!d) return h;
    const w = teile(welle(Z.zeit(u, 0), 600) * d.winkt, 256);
    return { zeichen: d.zeichen, haende: [d.links, [d.rechts[0], d.rechts[1] + w]], formen: d.formen };
  }

  /** Zeichen, Ziele und Formen der linken und rechten Hand, wie der Ablauf sie vorgibt. */
  function grundhaltung(u, i) {
    const f = u.figuren[i], F = FORM;
    if (u.phase === PH.GESTE) return geste(u, f.richtung, u.ms);
    if (u.phase === PH.UMBAU) {
      const da = Z.flugOrt(f.flug, u.ms).da;
      if (da) return arbeit(u, f, Z.figurOrt(u, i, 0).y - G.FIGUR_H);
      if (i === 0 && u.plan.reihe.klone.length > 0) return klonzauber(u, u.ms);
    }
    if (u.phase === PH.TAUSCH && Z.flugOrt(f.flug, u.ms).da) return tausch(u, f, Z.figurOrt(u, i, 0).y - G.FIGUR_H);
    if (u.phase === PH.MERKEN) return haltung(ZEICHEN.MERKEN, -1, [13, u.ms < 250 ? 34 : 22], [-7, 26], F.FINGER, F.OFFEN);
    if (u.phase === PH.SCHRUBBEN) { // beide Hände scheuern mit der Bürste
      const w = teile(welle(u.ms, 500), 64);
      return beide(ZEICHEN.BUERSTEN, [5 + w, 33], [11 + teile(w, 2), 29], F.FAUST, F.FLACH);
    }
    if (u.phase === PH.HEIMFLUG && i === 0 && u.anzahl > 1) return einsammeln(u);
    if (u.phase === PH.ABHEBEN) return beide(ZEICHEN.RUHE, [-11, 36], [11, 36], F.FLACH, F.FLACH);
    if (Z.fliegt(u)) return haltung(ZEICHEN.RUHE, f.richtung, [12, 35], [-11, 41], F.OFFEN, F.FAUST);
    return beide(ZEICHEN.RUHE, [-12, 42], [12, 42], F.FAUST, F.FAUST);
  }

  // --- Federn ---

  /** Ein Takt gefederte Bewegung; haerte und reibung in 1/256. */
  function federe(f, ziel, haerte, reibung) {
    f.v += teile((ziel - f.p) * haerte, 256) - teile(f.v * reibung, 256);
    f.p += f.v;
  }

  /** Bewegt Hände, Neigung und Gewand einen Takt weiter; Neigung und Gewand folgen der Geschwindigkeit. */
  function bewege(u) {
    for (let i = 0; i < u.anzahl; i++) {
      const f = u.figuren[i], x = Z.figurOrt(u, i, 0).x, tempo = x - f.xAlt;
      f.xAlt = x;
      if (!Z.istDa(u, i)) continue;
      const ziel = haltungVon(u, i);
      for (let k = 0; k < 2; k++) { // etwa 250 ms bis ans Ziel
        federe(f.haende[k].x, ziel.haende[k][0] * 256, 26, 163);
        federe(f.haende[k].y, ziel.haende[k][1] * 256, 26, 163);
      }
      federe(f.neigung, grenze(tempo * 340, -900, 900), 7, 82);
      federe(f.fahrt, grenze(-tempo * 512, -1280, 1280), 14, 60); // schwingt nach
    }
  }

  const api = { FORM, ZEICHEN, FALTEN_MS, KETTE_MS, SECHSECK_MS, KNALL_MS, beide, haltung, halbsechseck, gezeichnet, haltungVon, federe, bewege };
  if (knoten) module.exports = api;
  else root.SegmentUhr.haltung = api;
})(typeof window !== 'undefined' ? window : globalThis);
