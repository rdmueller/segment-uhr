/* Schwäche: Leuchtende Segmente werden mit der Zeit dunkler. Jedes trägt seinen Zustand mit sich, in der Ziffer, im Lager
   und im Flug, dazu die gezeigte Helligkeit, die ihm weich folgt. Zustand = Stufe 0 (hell) bis 3,
   dazu BEMERKT, sobald der Zauberer es gesehen hat. Hier stehen alle Regeln und Wahrscheinlichkeiten. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;

  // --- Stellschrauben (gleich lautend in schwaeche.h) ---
  /** Chance in Prozent, dass ein leuchtendes Segment in einer Minute eine Stufe dunkler wird; Vorgabe für u.schwachChance. */
  const SCHWACH_CHANCE = 10;
  /** Chance in Prozent je Minute, dass er ein Segment der Stufe 0, 1, 2, 3 bemerkt; Vorgabe für u.merkChance. */
  const MERK_CHANCE = [0, 75, 90, 100];
  const STUFEN = 3;
  /** Helligkeit in Promille der eigenen Farbe bei Stufe 0, 1, 2, 3. */
  const HELLE = [1000, 900, 780, 660];
  /** Orange (Ziffer im Umbau) wirkt abgedunkelt schnell braun: Es verliert nur diesen Anteil davon, in Promille. */
  const ORANGE_ANTEIL = 880;
  /** So weit ändert sich die gezeigte Helligkeit je Takt: eine Stufe dunkler in 1,2 s, eine Stufe heller in einem Putzgang. */
  const DUNKLER = 2, HELLER = 4;
  /** So lange putzt die Bürste im Lager an einer Stufe. */
  const PUTZ_MS = 600;

  const BEMERKT = 4;
  const stufe = (zustand) => zustand % BEMERKT;

  /** Eigener Zufall mit Startwert, damit die Gesten davon unberührt bleiben; xorshift32 wie auf dem ESP. */
  function wuerfle(u, n) {
    let z = u.schwachZufall | 0;
    z ^= z << 13; z ^= z >>> 17; z ^= z << 5;
    u.schwachZufall = z;
    return (z >>> 0) % n;
  }

  function jedesLeuchtende(u, tu) {
    for (let z = 0; z < 4; z++) for (let s = 0; s < 7; s++) if (u.masken[z] & (1 << s)) tu(z, s);
  }

  /** Eine Minute vergeht: Erst werden leuchtende Segmente dunkler, dann fällt ihm auf, was schwach ist. */
  function vergeheMinute(u, chance = u.schwachChance) {
    jedesLeuchtende(u, (z, s) => {
      if (wuerfle(u, 100) < chance && stufe(u.schwach[z][s]) < STUFEN) u.schwach[z][s]++;
    });
    jedesLeuchtende(u, (z, s) => {
      const r = u.schwach[z][s];
      if (r > 0 && r < BEMERKT && wuerfle(u, 100) < u.merkChance[r]) u.schwach[z][s] += BEMERKT;
    });
  }

  /** Bemerkte Segmente, höchstens eines je Ziffer: die dunkelsten zuerst, bei Gleichstand von links. */
  function auswahl(u, hoechstens) {
    const liste = [];
    for (let z = 0; z < 4; z++) {
      let best = -1;
      for (let s = 0; s < 7; s++) if (u.schwach[z][s] >= BEMERKT && (best < 0 || u.schwach[z][s] > u.schwach[z][best])) best = s;
      if (best >= 0) liste.push({ ziffer: z, segment: best, stufe: stufe(u.schwach[z][best]) });
    }
    return liste.sort((a, b) => b.stufe - a.stufe || a.ziffer - b.ziffer).slice(0, hoechstens);
  }

  function zaehleBemerkte(u) {
    let n = 0;
    jedesLeuchtende(u, (z, s) => { n += u.schwach[z][s] >= BEMERKT ? 1 : 0; });
    return n;
  }

  /** Unterstes schwaches Segment im Lager oder -1. */
  function schwacherPlatz(u) {
    for (let i = 0; i < u.stapel; i++) if (u.lagerSchwach[i] > 0) return i;
    return -1;
  }

  /** Ein Takt der Zauberbürste im Lager. Sie arbeitet von allein, sobald dort etwas Schwaches liegt. */
  function putze(u, taktMs) {
    if (u.putzPlatz >= u.stapel || (u.putzPlatz >= 0 && u.lagerSchwach[u.putzPlatz] === 0)) u.putzPlatz = -1; // weggenommen oder hell
    if (u.putzPlatz < 0) {
      u.putzPlatz = schwacherPlatz(u);
      u.putzMs = 0;
      return;
    }
    u.putzMs += taktMs;
    if (u.putzMs % PUTZ_MS === 0) u.lagerSchwach[u.putzPlatz]--;
  }

  /** Helligkeit für die Umbaufarbe */
  const helleOrange = (helle) => 1000 - B.teile((1000 - helle) * ORANGE_ANTEIL, 1000);

  function gleiteZu(helle, stufeZiel) {
    const ziel = HELLE[stufeZiel];
    return helle > ziel ? Math.max(ziel, helle - DUNKLER) : Math.min(ziel, helle + HELLER);
  }

  /** Ein Takt: Die gezeigte Helligkeit folgt dem Zustand. Unter der Bürste wird ein Segment schon während des Putzgangs heller. */
  function gleite(u, schwebende) {
    for (let z = 0; z < 4; z++) for (let s = 0; s < 7; s++) u.helle[z][s] = gleiteZu(u.helle[z][s], stufe(u.schwach[z][s]));
    for (let i = 0; i < u.stapel; i++) {
      const unterBuerste = i === u.putzPlatz && u.lagerSchwach[i] > 0 ? 1 : 0;
      u.lagerHelle[i] = gleiteZu(u.lagerHelle[i], u.lagerSchwach[i] - unterBuerste);
    }
    for (const job of schwebende) job.helle = gleiteZu(job.helle, stufe(job.schwach));
  }

  /** Vorbelegung im Zustand der Uhr. */
  const anfang = (minute) => ({
    schwachAn: false, schwachChance: SCHWACH_CHANCE, merkChance: MERK_CHANCE.slice(), schwachZufall: 0x5eed + minute,
    schwach: [0, 1, 2, 3].map(() => Array(7).fill(0)), lagerSchwach: Array(G.VORRAT).fill(0), putzPlatz: -1, putzMs: 0,
    helle: [0, 1, 2, 3].map(() => Array(7).fill(1000)), lagerHelle: Array(G.VORRAT).fill(1000),
  });

  const api = { SCHWACH_CHANCE, MERK_CHANCE, STUFEN, HELLE, PUTZ_MS, BEMERKT, stufe, vergeheMinute, auswahl, zaehleBemerkte, schwacherPlatz, putze, gleite, helleOrange, anfang };
  if (knoten) module.exports = api;
  else root.SegmentUhr.schwaeche = api;
})(typeof window !== 'undefined' ? window : globalThis);
