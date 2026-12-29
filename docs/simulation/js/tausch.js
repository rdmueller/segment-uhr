/* Tausch: Flugplan für den Wechsel schwacher Segmente gegen helle aus dem Lager. Der Ersatz fliegt zuerst los und wartet
   über der Ziffer; dann schwebt das alte Segment hinaus, und der Ersatz rückt nach. So bleibt die Lücke kurz. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const P = knoten ? require('./planer.js') : root.SegmentUhr.planer;
  const R = knoten ? require('./schwaeche.js') : root.SegmentUhr.schwaeche;
  const { TAKT_MS, RASTER_MS, ANFANG_MS, FOLGE_MS } = P;

  /** Solange die Wartezeit nicht feststeht, gilt der Ersatz so lange als wartend; länger dauert kein Plan. */
  const OFFEN_MS = 60000;
  /** Das alte Segment darf schon abheben, während der Ersatz noch die letzten Punkte fliegt. */
  const VORGRIFF_MS = 1200;

  const aufRaster = (ms) => Math.ceil(ms / RASTER_MS) * RASTER_MS;

  function halte(job, ms) {
    job.haltMs = ms;
    job.dauer = Math.ceil((B.dauer(job.bis, B.TEIL) + ms + B.dauer(job.laenge - job.bis, B.WEITER) + B.GLUEH_MS + B.SETZ_MS) / TAKT_MS) * TAKT_MS;
  }

  function erzeugeErsatz(lager, platz) {
    const { weg, halt } = B.wegMitHalt(lager, platz);
    const job = { von: lager, nach: platz, weg, laenge: B.weglaenge(weg), dauer: 0, start: 0, halt, bis: B.weglaenge(weg.slice(0, halt + 1)), schwach: 0, helle: 1000 };
    halte(job, 2 * OFFEN_MS);
    job.dauer = OFFEN_MS; // ohne den Weg danach
    return job;
  }

  const stoert = (job, andere) => andere.some((a) => a !== job && P.kommtInDieQuere(job, a));

  /** liste aus schwaeche.js, höchstens so viele wie im Lager liegen; bei leerem Lager genau eines. */
  function plane(liste, stapel) {
    const orte = liste.slice().sort((a, b) => a.ziffer - b.ziffer), n = orte.length, jobs = [];
    const ende = () => ({ jobs, anzahl: n, arbeitMs: Math.max(0, ...jobs.map((j) => j.start + j.dauer)) });
    if (n === 0) return ende();
    if (stapel === 0) { // Kein Ersatz da: hinbringen, putzen, zurückholen
      const platz = G.platz(orte[0].ziffer, orte[0].segment);
      const hin = P.erzeugeJob(platz, G.stapelplatz(0)), her = P.erzeugeJob(G.stapelplatz(0), platz);
      hin.start = ANFANG_MS;
      her.start = aufRaster(hin.start + hin.dauer + R.PUTZ_MS * orte[0].stufe + 200);
      jobs.push(hin, her);
      return ende();
    }
    // Der Ersatz für die linke Ziffer fliegt voraus, sonst käme er an den wartenden nicht vorbei.
    orte.forEach((o, i) => {
      const job = erzeugeErsatz(G.stapelplatz(stapel - 1 - i), G.platz(o.ziffer, o.segment));
      job.start = i ? jobs[i - 1].start + FOLGE_MS : ANFANG_MS;
      while (stoert(job, jobs)) job.start += RASTER_MS;
      jobs.push(job);
    });
    const geholt = jobs[n - 1].start;
    let gelegt = 0;
    for (let i = n - 1; i >= 0; i--) { // von rechts: So ist die Gasse zum Lager frei.
      const neu = jobs[i], alt = P.erzeugeJob(neu.nach, G.stapelplatz(stapel - 1 - i));
      alt.start = Math.max(geholt, aufRaster(neu.start + B.GLUEH_MS + B.dauer(neu.bis, B.TEIL) - VORGRIFF_MS));
      while (alt.start + alt.dauer < gelegt || stoert(alt, jobs)) alt.start += RASTER_MS;
      gelegt = alt.start + alt.dauer;
      jobs.push(alt);
      halte(neu, 0);
      for (let ms = 0; neu.start + neu.dauer <= alt.start || stoert(neu, jobs);) halte(neu, ms += RASTER_MS);
    }
    return ende();
  }

  const api = { plane };
  if (knoten) module.exports = api;
  else root.SegmentUhr.tausch = api;
})(typeof window !== 'undefined' ? window : globalThis);
