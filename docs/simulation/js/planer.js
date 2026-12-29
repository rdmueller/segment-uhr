/* Planer: Ist-Zustand + Zielzeit -> Flugplan aller Segmente. Ohne Seiteneffekte.
   Was eine Ziffer zu viel hat, fliegt zuerst zu Ziffern, denen etwas fehlt; nur der Rest geht über das Lager.
   Alle geänderten Ziffern werden gleichzeitig umgebaut. Jeder Flug beginnt, sobald er unterwegs keinem
   anderen in die Quere kommt. Die Zeiten zählen in ms ab dem Abflug, bei nur einer Ziffer ab der Ankunft. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const R = knoten ? require('./reihe.js') : root.SegmentUhr.reihe;

  const TAKT_MS = 20;
  /** Raster der Startzeiten, Pause nach der Ankunft und Mindestabstand zweier Starts derselben Figur. */
  const RASTER_MS = 100, ANFANG_MS = 200, FOLGE_MS = 900;
  /** So viele Punkte bleiben zwischen zwei schwebenden Segmenten mindestens frei. */
  const LUFT = 2;

  function segmentListe(ziffer, maske) {
    const liste = [];
    for (let s = 0; s < 7; s++) if (maske & (1 << s)) liste.push(G.platz(ziffer, s));
    return liste;
  }

  /** Nimmt aus kandidaten den Platz, der ort am nächsten liegt. */
  function nimmNaechsten(kandidaten, ort) {
    const l = G.lage(ort);
    let best = 0;
    for (let i = 1; i < kandidaten.length; i++) {
      if (B.abstand(l, G.lage(kandidaten[i])) < B.abstand(l, G.lage(kandidaten[best]))) best = i;
    }
    return kandidaten.splice(best, 1)[0];
  }

  /**
   * Paart überzählige Plätze mit leeren Plätzen anderer Ziffern, sodass der Weg insgesamt kurz bleibt. Was übrig bleibt,
   * steht danach noch in holen und bringen und geht über das Lager.
   */
  function paare(bringen, holen, schwachVon) {
    const n = Math.max(bringen.length, holen.length), lager = G.stapelplatz(0), kosten = [], zu = [];
    const ab = bringen.slice(), an = holen.slice();
    if (ab.length === 0 || an.length === 0) return [];
    // Fehlt der Partner, zählt der Weg zum Lager. Schwache gehen möglichst dorthin, denn da werden sie geputzt.
    for (let i = 0; i < n; i++) {
      kosten.push([]);
      for (let k = 0; k < n; k++) {
        const direkt = i < ab.length && k < an.length;
        kosten[i].push(B.weglaenge(B.wegFuer(i < ab.length ? ab[i] : lager, k < an.length ? an[k] : lager)) + (direkt ? 100 * schwachVon(ab[i]) : 0));
      }
      zu.push(i);
    }
    // Tauschen, solange es den Weg verkürzt
    for (let besser = true; besser;) {
      besser = false;
      for (let i = 1; i < n; i++) {
        for (let k = 0; k < i; k++) {
          if (kosten[i][zu[k]] + kosten[k][zu[i]] >= kosten[i][zu[i]] + kosten[k][zu[k]]) continue;
          [zu[i], zu[k]] = [zu[k], zu[i]];
          besser = true;
        }
      }
    }
    bringen.length = holen.length = 0;
    const paar = [];
    for (let i = 0; i < n; i++) {
      if (i < ab.length && zu[i] < an.length) paar.push([ab[i], an[zu[i]]]);
      else if (i < ab.length) bringen.push(ab[i]);
    }
    for (let k = 0; k < an.length; k++) if (zu.indexOf(k) >= ab.length) holen.push(an[k]);
    return paar;
  }

  function erzeugeJob(von, nach) {
    const weg = B.wegFuer(von, nach), laenge = B.weglaenge(weg);
    // Auf ganze Takte gerundet, damit Plan und Automat dieselben Zeitpunkte meinen
    const dauer = Math.ceil((B.dauer(laenge, B.TEIL) + B.GLUEH_MS + B.SETZ_MS) / TAKT_MS) * TAKT_MS;
    return { von, nach, weg, laenge, dauer, start: 0, halt: 0, schwach: 0, helle: 1000 };
  }

  function kommtInDieQuere(a, b) {
    const ende = Math.min(a.start + a.dauer, b.start + b.dauer);
    for (let t = Math.max(a.start, b.start); t < ende;) {
      const luft = B.luftZwischen(B.umriss(B.ortAuf(a, t - a.start)), B.umriss(B.ortAuf(b, t - b.start)));
      if (luft < LUFT) return true;
      // Zwei Segmente nähern sich, auch beim Drehen, um höchstens 16 Punkte je Takt: So viele Takte sind sicher frei.
      t += TAKT_MS * (1 + B.teile(luft - LUFT, 16));
    }
    return false;
  }

  /** Fliegt das Original auf dem Weg zu seiner Ziffer noch durch die Bahn dieses Segments? */
  function streiftOriginal(job, ziffer, ankunft) {
    const ende = Math.min(ankunft + TAKT_MS, job.start + job.dauer);
    for (let t = job.start; t < ende; t += TAKT_MS) {
      if (B.schneidet(B.umriss(B.ortAuf(job, t - job.start)), R.flugUmriss(ziffer, t), LUFT)) return true;
    }
    return false;
  }

  /** Verteilt der Reihe nach die frühesten störungsfreien Startzeiten. */
  function verteile(jobs, da, original) {
    // Später als jetzt zu starten streift das Original nie: Es fliegt nur nach links davon.
    const frei = da.map((ms) => Math.ceil(ms / RASTER_MS) * RASTER_MS + ANFANG_MS); // je Figur, erst nach ihrer Ankunft
    let geholt = 0, gelegt = 0; // letztes Abheben vom Lager, letztes Ablegen darauf
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i], ziffer = job.von.stapel ? job.nach.ziffer : job.von.ziffer;
      job.start = frei[ziffer];
      if (job.von.stapel) job.start = Math.max(job.start, geholt, Math.ceil(gelegt / RASTER_MS) * RASTER_MS);
      if (job.nach.stapel) {
        job.start = Math.max(job.start, geholt);
        while (job.start + job.dauer < gelegt) job.start += RASTER_MS;
      }
      while (streiftOriginal(job, original, da[original])) job.start += RASTER_MS;
      for (let k = 0; k < i; k++) {
        if (!kommtInDieQuere(job, jobs[k])) continue;
        job.start += RASTER_MS;
        k = -1; // mit der neuen Startzeit wieder alle prüfen
      }
      frei[ziffer] = job.start + FOLGE_MS;
      if (job.von.stapel) geholt = job.start;
      if (job.nach.stapel) gelegt = job.start + job.dauer;
    }
  }

  /** schwach = Zustand je Ziffer und Segment aus schwaeche.js, ohne Angabe leuchtet alles hell */
  function plane(masken, stapel, zielMinute, schwach) {
    const schwachVon = (ort) => (schwach ? schwach[ort.ziffer][ort.segment] % 4 : 0);
    const soll = G.maskenFuer(zielMinute);
    const jobs = [], ziffern = [], holen = [], bringen = [];
    for (let z = 0; z < 4; z++) {
      if (masken[z] !== soll[z]) ziffern.push(z);
      // Helle zuerst: Sie bleiben in den Ziffern, schwache wandern eher ins Lager.
      const weg = segmentListe(z, masken[z] & ~soll[z]).sort((a, b) => schwachVon(a) - schwachVon(b));
      const hin = segmentListe(z, soll[z] & ~masken[z]);
      while (hin.length > weg.length) holen.push(hin.shift());
      while (hin.length > 0) {
        const von = weg.shift();
        jobs.push(erzeugeJob(von, nimmNaechsten(hin, von)));
      }
      // Rechte Ziffern liegen näher am Lager und kommen zuerst dran
      bringen.unshift(...weg);
    }
    for (const [von, nach] of paare(bringen, holen, schwachVon)) jobs.push(erzeugeJob(von, nach));
    // Erst holen, solange etwas da ist: So wird das Lager nie höher als nötig.
    while (holen.length > 0 || bringen.length > 0) {
      if (holen.length > 0 && stapel > 0) jobs.push(erzeugeJob(G.stapelplatz(--stapel), holen.shift()));
      else jobs.push(erzeugeJob(bringen.shift(), G.stapelplatz(stapel++)));
    }
    const reihe = R.plane(ziffern); // bei nur einer Ziffer ist die Ankunft 0
    verteile(jobs, reihe.da, ziffern[0]);
    let arbeitMs = 0;
    for (const job of jobs) arbeitMs = Math.max(arbeitMs, job.start + job.dauer);
    return { jobs, ziffern, reihe, arbeitMs };
  }

  const api = { TAKT_MS, RASTER_MS, ANFANG_MS, FOLGE_MS, erzeugeJob, kommtInDieQuere, plane };
  if (knoten) module.exports = api;
  else root.SegmentUhr.planer = api;
})(typeof window !== 'undefined' ? window : globalThis);
