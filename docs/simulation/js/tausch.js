/* Tausch: Flugplan für den Wechsel eines alten Segments gegen ein neues aus dem Lager. Der Ersatz fliegt zuerst los und wartet über
   der Ziffer; dann schwebt das alte Segment hinaus, und der Ersatz rückt nach. So bleibt die Lücke kurz. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const P = knoten ? require('./planer.js') : root.SegmentUhr.planer;
  const { TAKT_MS, RASTER_MS, ANFANG_MS } = P;

  /** Das alte Segment darf schon abheben, während der Ersatz noch die letzten Punkte fliegt. */
  const VORGRIFF_MS = 1200;

  const aufRaster = (ms) => Math.ceil(ms / RASTER_MS) * RASTER_MS;

  function halte(job, ms) {
    job.haltMs = ms;
    job.dauer = Math.ceil((B.dauer(job.bis, B.TEIL) + ms + B.dauer(job.laenge - job.bis, B.WEITER) + B.GLUEH_MS + B.SETZ_MS) / TAKT_MS) * TAKT_MS;
  }

  function erzeugeErsatz(lager, platz) {
    const { weg, halt } = B.wegMitHalt(lager, platz);
    const job = { von: lager, nach: platz, weg, laenge: B.weglaenge(weg), dauer: 0, start: 0, halt, bis: B.weglaenge(weg.slice(0, halt + 1)), alt: false };
    halte(job, 0);
    return job;
  }

  /** Plan für das Segment dieser Ziffer; stapel = Zahl der Segmente im Lager, mindestens eines */
  function plane(ziffer, segment, stapel) {
    const lager = G.stapelplatz(stapel - 1), platz = G.platz(ziffer, segment);
    const neu = erzeugeErsatz(lager, platz), alt = P.erzeugeJob(platz, lager);
    neu.start = ANFANG_MS;
    // Das alte legt sich auf den Platz, den der Ersatz verlassen hat; die Wege kreuzen sich nur über der Ziffer.
    alt.start = aufRaster(neu.start + B.GLUEH_MS + B.dauer(neu.bis, B.TEIL) - VORGRIFF_MS);
    const wartend = (ms) => { halte(neu, ms); return neu; };
    while (P.kommtInDieQuere(alt, { ...wartend(60000), dauer: 60000 })) alt.start += RASTER_MS;
    for (let ms = 0; wartend(ms).start + neu.dauer <= alt.start || P.kommtInDieQuere(neu, alt);) ms += RASTER_MS;
    return { jobs: [neu, alt], arbeitMs: Math.max(neu.start + neu.dauer, alt.start + alt.dauer) };
  }

  const api = { plane };
  if (knoten) module.exports = api;
  else root.SegmentUhr.tausch = api;
})(typeof window !== 'undefined' ? window : globalThis);
