/* Zustand der Uhr: Daten und Abfragen, noch ohne Ablauf. Orte lassen sich für rest ms nach dem letzten Takt
   vorausberechnen (0..19), damit die Bewegung auch zwischen zwei Takten weiterläuft. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const Schwaeche = knoten ? require('./schwaeche.js') : root.SegmentUhr.schwaeche;
  const teile = B.teile;
  const TAKT_MS = 20;

  // Umbau: ABHEBEN -> (RUECKRUF ->) UMBAU -> HEIMFLUG -> LANDEN -> GESTE (Jubel).
  // Pause: WARTEN -> (ABHEBEN -> ZUR_GESTE ->) GESTE -> HEIMFLUG -> LANDEN -> WARTEN.
  // Schwache Segmente: nach Umbau und Heimflug -> (SCHRUBBEN ->) MERKEN -> (ABHEBEN ->) TAUSCH -> HEIMFLUG -> ... -> LANDEN.
  const PHASE = { WARTEN: 0, ABHEBEN: 1, RUECKRUF: 2, UMBAU: 3, HEIMFLUG: 4, LANDEN: 5, ZUR_GESTE: 6, GESTE: 7, MERKEN: 8, TAUSCH: 9, SCHRUBBEN: 10 };
  // JUBEL (Index 0) kommt nur nach einem Umbau. sitzt = schwebt dabei im Schneidersitz
  const GESTEN = [
    { name: 'jubel', ms: 1800, sitzt: false },
    { name: 'kaffee', ms: 5000, sitzt: true },
    { name: 'uhr', ms: 3200, sitzt: false },
    { name: 'winken', ms: 2600, sitzt: false },
    { name: 'schlafen', ms: 7000, sitzt: true },
    { name: 'putzen', ms: 4200, sitzt: true },
    { name: 'jonglieren', ms: 4200, sitzt: true },
    { name: 'bug', ms: 4400, sitzt: false },
  ];
  /** Dauer von Abheben und Absetzen. */
  const SCHWEBE_MS = 600;
  /** Start eines Flugs, der nie beginnt: Der Klon wird nach einem Abbruch nicht mehr gebraucht. */
  const NIE = 1 << 28;
  /** Stand eines Auftrags. */
  const OFFEN = 0, SCHWEBT = 1, ERLEDIGT = 2;

  /** Gefederte Größe in 1/256: Ort p und Geschwindigkeit v je Takt. */
  const feder = (wert) => ({ p: wert * 256, v: 0 });
  const federwert = (f, rest) => teile(f.p + teile(f.v * rest, TAKT_MS), 256);

  function erzeugeFigur(x, y) {
    return {
      x, y, hoch: feder(y), richtung: -1, ziffer: -1, sicht: G.FIGUR_H,
      flug: { x0: x, y0: y, x1: x, y1: y, start: 0, dauer: 0, art: null },
      haende: [{ x: feder(-12), y: feder(42) }, { x: feder(12), y: feder(42) }], neigung: feder(0), fahrt: feder(0), xAlt: x,
    };
  }

  function erzeuge(minute) {
    const masken = G.maskenFuer(minute);
    return {
      masken, stapel: G.VORRAT - G.zaehleSegmente(masken), schwebend: 0,
      ziel: minute, geplant: minute, abbruch: false, umbau: false, versatz: 0,
      plan: { jobs: [], ziffern: [], reihe: { da: [0, 0, 0, 0], klone: [] }, arbeitMs: 0 }, planZiel: -1, planMasken: [0, 0, 0, 0],
      phase: PHASE.WARTEN, ms: 0, warteMs: 2000, geste: 1, naechste: -1, spruch: 0, schwebeMs: 0, ruhe: false,
      // Schwache Segmente: frist = ms bis zum nächsten Minutenwechsel, setzt das Uhrwerk
      ...Schwaeche.anfang(minute), tausch: { jobs: [], anzahl: 0, arbeitMs: 0 }, frist: 1 << 28, wartung: false, gemerkt: 0, schwachJetzt: false,
      figuren: [0, 1, 2, 3].map(() => erzeugeFigur(G.HEIM_X, G.HEIM_Y)), anzahl: 1,
      takte: 0, zufall: 0x2a + minute,
      // Fahrten des Bautrupps, siehe wagen.js; baldMs = ms bis zum nächsten Umbau, setzt das Uhrwerk kurz vorher
      wagen: [0, 1, 2, 3].map(() => ({ x0: 0, v0: 0, x1: 0, ms: 0, dauer: 0, geladen: true, hub: feder(G.HEIM_Y) })),
      transporter: { x0: G.TOR_X * 256, v0: 0, x1: G.TOR_X, ms: 0, dauer: 0, haltMs: 0 }, baldMs: 1 << 28,
      satz: 0, // Figurensatz: ändert nur, wie die Hände greifen, nie den Ablauf
    };
  }

  /** Laufende Zeit in ms für Schwingungen; beginnt alle zwei Stunden von vorn. */
  const zeit = (u, rest) => (u.takte % 360000) * TAKT_MS + rest;

  // --- Figuren ---

  /** Ort auf dem Flug zur Zeit ms: {x, y in 1/256, da}. art = Fahrweise oder null für eine weiche Kurve über dauer. */
  function flugOrt(flug, ms) {
    const dx = flug.x1 - flug.x0, dy = flug.y1 - flug.y0, d = Math.max(Math.abs(dx), Math.abs(dy)), t = ms - flug.start;
    if (d === 0 || t <= 0) return { x: flug.x0, y: flug.y0 * 256, da: d === 0 && t >= flug.dauer };
    const s = flug.art ? B.strecke(t, d, flug.art) : teile(d * B.weich(t, flug.dauer), 256);
    return { x: flug.x0 + teile(dx * s, d), y: flug.y0 * 256 + teile(dy * s * 256, d), da: t >= flug.dauer };
  }

  const fliegt = (u) => u.phase === PHASE.RUECKRUF || u.phase === PHASE.UMBAU || u.phase === PHASE.HEIMFLUG ||
    u.phase === PHASE.ZUR_GESTE || u.phase === PHASE.TAUSCH;

  /** Wie weit er schwebt: 0 = steht am Boden, 256 = Schneidersitz in der Luft. */
  function schwebe(u, rest) {
    const mehr = u.phase === PHASE.ABHEBEN ? rest : u.phase === PHASE.LANDEN ? -rest : 0;
    return B.weich(B.grenze(u.schwebeMs + mehr, 0, SCHWEBE_MS), SCHWEBE_MS);
  }

  /** Höhe über der Flugbahn in 1/256: Im Schweben geht es ruhig auf und ab, jede Figur etwas versetzt; beim Jubel hüpft er. */
  function hoehe(u, i, rest) {
    if (u.phase === PHASE.GESTE && u.geste === 0) return Math.abs(B.welle(u.ms + rest, 900)) * 6;
    return teile(schwebe(u, rest) * (1024 + 2 * B.welle(zeit(u, rest) + i * 700, 2600)), 256);
  }

  /** Mitte und Unterkante der Figur auf dem Bild. */
  function figurOrt(u, i, rest) {
    const f = u.figuren[i];
    let x = f.x, y = f.hoch.p + teile(f.hoch.v * rest, TAKT_MS);
    if (fliegt(u)) {
      const ort = flugOrt(f.flug, u.ms + rest);
      if (!ort.da) { x = ort.x; y = ort.y; }
    }
    return { x, y: teile(y - hoehe(u, i, rest) + 128, 256) }; // erst hier gerundet, sonst zittert er
  }

  /** Noch nicht entstandene und aufgelöste Klone sind nicht da. */
  function istDa(u, i) { return i < u.anzahl && u.figuren[i].sicht > 0; }

  /** Umrissrechteck einer Figur samt Haar und Händen; mit breite = LEUCHT_B samt Leuchten und Neigung. */
  function figurUmriss(u, i, breite) {
    const o = figurOrt(u, i, 0);
    return { x: o.x - breite / 2, y: o.y - G.FIGUR_H, b: breite, h: G.FIGUR_H };
  }

  /** Mitten der linken und rechten Hand ab Figurmitte und Haarspitze. */
  function haendeVon(u, i, rest) {
    return u.figuren[i].haende.map((h) => ({ x: federwert(h.x, rest), y: federwert(h.y, rest) }));
  }

  // --- Segmente ---

  const seitStart = (u, job) => u.ms - u.versatz - job.start;
  const ortVon = (u, job, rest) => B.ortAuf(job, seitStart(u, job) + rest);
  /** Die Aufträge, an denen gerade gearbeitet wird */
  const auftraege = (u) => (u.phase === PHASE.TAUSCH ? u.tausch.jobs : u.plan.jobs);
  const schwebende = (u) => (u.schwebend > 0 ? auftraege(u).filter((job) => job.stand === SCHWEBT) : []);
  /** Direkte Übergabe von einer Ziffer zu einer anderen */
  const istUebergabe = (job) => !job.von.stapel && !job.nach.stapel && job.von.ziffer !== job.nach.ziffer;
  /** Ziffer, deren Figur das Segment führt: Bei einer Übergabe führt es, wer es entnimmt. */
  const zifferVon = (job) => (job.von.stapel ? job.nach.ziffer : job.von.ziffer);

  /** Beim Tausch folgt er dem Segment, das zuletzt abgehoben hat und nicht gerade wartet. */
  function getauschtes(u) {
    let gefunden = null;
    for (const job of schwebende(u)) if (!gefunden || job.start > gefunden.start) gefunden = job;
    return gefunden;
  }

  /** Jüngstes schwebendes Segment dieser Ziffer oder null. */
  function segmentVon(u, ziffer) {
    let gefunden = null;
    if (u.schwebend === 0) return null;
    for (const job of u.plan.jobs) {
      if (job.stand === SCHWEBT && zifferVon(job) === ziffer && (!gefunden || job.start > gefunden.start)) gefunden = job;
    }
    return gefunden;
  }

  /** Kommt gerade ein Segment von einer anderen Ziffer hierher? */
  const bekommt = (u, ziffer) => schwebende(u).some((job) => istUebergabe(job) && job.nach.ziffer === ziffer);

  const api = {
    TAKT_MS, PHASE, GESTEN, SCHWEBE_MS, NIE, OFFEN, SCHWEBT, ERLEDIGT, erzeugeFigur, erzeuge, zeit, flugOrt, fliegt, schwebe,
    figurOrt, istDa, figurUmriss, federwert, haendeVon, ortVon, seitStart, schwebende, zifferVon, istUebergabe, segmentVon, bekommt, auftraege, getauschtes,
  };
  if (knoten) module.exports = api;
  else root.SegmentUhr.zustand = api;
})(typeof window !== 'undefined' ? window : globalThis);
