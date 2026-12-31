/* Bauwerk: was in den Pomodoro-Runden entsteht, Hängebrücke oder Bahnstrecke. Je Runde eine Lage über die ganze Bildbreite, die
   von links nach rechts wächst. Hier steht nur das Gebaute, Figuren und Fahrzeuge malt baubild.js. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: { teile, grenze }, pinsel: P, pomodoro: { PHASE, RUNDEN } } = root.SegmentUhr, BODEN = G.BODEN_Y;
  /** Das Bauwerk reicht von X0 bis X0 + WEITE und besteht aus zehn Feldern. */
  const X0 = 10, WEITE = 620, FELD = 62;

  /** Wo die Baustelle steht: genau beim Anteil der Phase; vergangen und dauer in ms */
  const baustelle = ({ vergangen, dauer }) => (dauer > 0 ? X0 + teile(WEITE * grenze(vergangen, 0, dauer), dauer) : X0 + WEITE);

  /** Wie viele Lagen fertig sind und ob gerade eine wächst; nach der langen Pause steht noch das ganze Bauwerk. */
  function lagen({ phase, runde }) {
    if (phase === PHASE.ARBEIT) return { fertig: runde - 1, waechst: true };
    if (phase === PHASE.BEREIT) return { fertig: runde === 1 ? RUNDEN : runde - 1, waechst: false };
    return { fertig: runde, waechst: false };
  }

  // --- Pinsel mit Begrenzung nach links und rechts: Damit wächst jede Lage punktgenau ---
  let links = 0, rechts = G.BREITE;
  /** Bis zum nächsten Aufruf malt das Bauwerk nur von Spalte von bis vor Spalte bis; ohne Angabe überall. */
  function begrenze(von = 0, bis = G.BREITE) { links = von; rechts = bis; }
  function r(x, y, b, h, farbe) {
    const a = Math.max(x, links), e = Math.min(x + b, rechts);
    if (e > a) P.rechteck(a, y, e - a, h, farbe);
  }
  const STREIFEN = [[0, 2, 5], [2, 2, 3], [4, 4, 1], [8, 2, 3], [10, 2, 5]], SCHMAL = [[0, 1, 2], [1, 4, 0], [5, 1, 2]];
  /** Liegendes Segment ab x, Mitte y; stehendes mit Mitte x ab y. schmal = halb so dick */
  function liegt(x, y, l, farbe, schmal) {
    const d = schmal ? 3 : 6;
    for (const [ab, dick, kurz] of schmal ? SCHMAL : STREIFEN) r(x + kurz, y - d + ab, l - 2 * kurz, dick, farbe);
  }
  function steht(x, y, l, farbe, schmal) {
    const d = schmal ? 3 : 6;
    for (const [ab, dick, kurz] of schmal ? SCHMAL : STREIFEN) r(x - d + ab, y + kurz, dick, l - 2 * kurz, farbe);
  }
  const felder = (tu) => { for (let k = 0; k < 10; k++) tu(X0 + k * FELD, k); };

  // --- Hängebrücke; je Lage eine Funktion, c = Farbe des Gebauten oder des Umrisses ---
  const DECK = 98, TUERME = [X0 + 2 * FELD + 31, X0 + 7 * FELD + 31], SPITZE = 50;
  /** Höhe des Tragseils an der Stelle x */
  function seil(x) {
    const [a, b] = TUERME, mitte = teile(a + b, 2), halb = teile(b - a, 2);
    if (x < a) return SPITZE + teile((DECK - 4 - SPITZE) * (a - x), a - X0);
    if (x > b) return SPITZE + teile((DECK - 4 - SPITZE) * (x - b), X0 + WEITE - b);
    return 88 - teile((88 - SPITZE) * (x - mitte) * (x - mitte), halb * halb);
  }
  const BRUECKE = {
    farben: ['#8fb4d8', '#ffb020', '#4fe6ff', '#ffe27a'],
    hoehe: [162, 146, 116, 116], ziel: [155, 104, 84, 92], weg: [BODEN, DECK, DECK, DECK], tiefe: [0, 1, 2, 3],
    male: [
      (c) => felder((x) => { liegt(x + 1, 155, 60, c); steht(x + 31, 110, 40, c); liegt(x + 16, 113, 30, c, true); }),
      (c) => felder((x) => liegt(x + 1, 104, 60, c)),
      (c) => {
        for (const x of TUERME) { steht(x - 8, SPITZE - 2, 50, c, true); steht(x + 8, SPITZE - 2, 50, c, true); liegt(x - 9, 66, 18, c, true); }
        for (let x = X0; x < X0 + WEITE; x += 2) r(x, seil(x), 2, 3, c);
        for (let x = X0 + 15; x < X0 + WEITE; x += 14) r(x, seil(x) + 3, 1, Math.max(0, DECK - seil(x) - 3), c);
      },
      (c) => {
        r(X0, DECK - 8, WEITE, 2, c);
        for (let x = X0 + 3; x < X0 + WEITE; x += 8) r(x, DECK - 6, 1, 6, c);
        for (let x = X0 + 8; x < X0 + WEITE; x += 14) r(x - 1, seil(x) - 3, 4, 4, c);
        for (const x of TUERME) r(x - 2, SPITZE - 6, 4, 4, c);
      },
    ],
  };

  // --- Bahnstrecke durch die Landschaft ---
  const DAMM = 137, SCHIENE = 131;
  function baum(x, unten, gross, c) {
    r(x - 2, unten - 12, 4, 12, c);
    for (let i = 0; i < 3; i++) liegt(x - 8 - i * gross, unten - 14 - (2 - i) * 9, 16 + 2 * i * gross, c, true), liegt(x - 6 - i * gross, unten - 18 - (2 - i) * 9, 12 + 2 * i * gross, c, true);
  }
  function haus(x, unten, c, dach) {
    for (let i = 0; i < 4; i++) liegt(x + 4, unten - 3 - i * 6, 34, c, true);
    for (let i = 0; i < 4; i++) liegt(x + 1 + i * 4, unten - 26 - i * 4, 40 - i * 8, dach, true);
  }
  function bahnhof(x, unten, c, dach) {
    for (const s of [6, 60, 114]) steht(x + s, unten - 40, 40, c, true);
    liegt(x - 4, unten - 43, 128, dach);
    liegt(x + 26, unten - 53, 68, dach, true);
    for (const s of [16, 70]) for (let i = 0; i < 4; i++) liegt(x + s, unten - 4 - i * 7, 34, c, true);
    liegt(x - 4, unten - 1, 128, c, true);
  }
  const DURCHHANG = [0, 4, 6, 7, 8, 8, 7, 6, 4, 0];
  const STRECKE = {
    farben: ['#c98f5a', '#cfd9e8', '#4fe6ff', '#5fd06a'], neben: ['#e8d3a8', '#e0604a'],
    hoehe: [162, 154, 124, 162], ziel: [149, 131, 84, 116], weg: [DAMM, SCHIENE, SCHIENE, SCHIENE], tiefe: [3, 0, 1, 2], // Landschaft zuhinterst
    male: [
      (c) => felder((x, k) => { liegt(x + 1, 156, 60, c); if (k < 9) liegt(x + 32, 143, 60, c); else liegt(x + 32, 143, 29, c); if (k === 0) liegt(x + 1, 143, 29, c); }),
      (c) => { for (let x = X0 + 2; x < X0 + WEITE; x += 10) r(x, DAMM - 4, 6, 5, c); r(X0, SCHIENE - 1, WEITE, 3, c); },
      (c) => {
        felder((x) => { steht(x + 31, 68, 68, c, true); liegt(x + 31, 73, 16, c, true); });
        r(X0, 86, WEITE, 1, c);
        for (let x = X0; x < X0 + WEITE; x += 2) { const i = teile(((x - X0 + 31) % FELD) * 9, FELD - 1); r(x, 74 + DURCHHANG[i], 2, 1, c); }
        for (let x = X0 + 5; x < X0 + WEITE; x += 13) r(x, 80, 1, 6, c);
      },
      (c, wand = c, dach = c) => {
        for (const [x, g] of [[24, 4], [62, 5], [146, 5], [184, 4], [292, 4], [330, 5], [368, 4], [464, 4]]) baum(x, DAMM - 1, g, c);
        for (const x of [80, 214, 392]) haus(X0 + x, DAMM - 1, wand, dach);
        bahnhof(X0 + 492, DAMM - 1, wand, dach);
      },
    ],
  };
  const BAUWERKE = [BRUECKE, STRECKE]; // Nummern wie pomodoro.BAU

  root.SegmentUhr.bauwerk = { X0, WEITE, FELD, BAUWERKE, baustelle, lagen, begrenze, liegt };
})(window);
