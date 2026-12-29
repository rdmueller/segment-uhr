/* Bahn: Fahrten mit sanftem Anfang und Ende, Flugwege der Segmente. Rechnet nur mit ganzen Zahlen,
   damit Browser und ESP32 dieselben Punkte treffen und der ESP32 keine Gleitkommazahlen braucht. */
(function (root) {
  'use strict';
  const G = typeof module !== 'undefined' ? require('./geometrie.js') : root.SegmentUhr.geometrie;

  // --- Tempo: alle Stellschrauben an einer Stelle ---
  /** Fluggeschwindigkeit von Figuren und Segmenten in Punkten je Sekunde. */
  const FIGUR_PX_S = 160, SEGMENT_PX_S = 92;
  /** So viel Zeit kostet das Anheben: kurz aufglühen, dann ganz langsam hochschweben. Danach das Einsetzen. */
  const NIMM_MS = 650, SETZ_MS = 350;

  const GLUEH_MS = 200, RAMPE_MS = 450;
  /** Fahrweise: Tempo, Dauer von Anlauf und Bremsweg. Der lange Anlauf der Segmente gehört zum Anheben. */
  const FIGUR = { v: FIGUR_PX_S, anlauf: 700, brems: 700 };
  /** Langsamer Flug die Ziffernreihe entlang, während er klont oder die Klone einsammelt. */
  const REIHE = { v: 90, anlauf: 700, brems: 700 };
  const TEIL = { v: SEGMENT_PX_S, anlauf: 2 * (NIMM_MS - GLUEH_MS) + RAMPE_MS, brems: RAMPE_MS };
  /** Zweites Stück nach einem Zwischenhalt: Das Segment schwebt schon, es fährt schneller an. */
  const WEITER = { v: SEGMENT_PX_S, anlauf: 450, brems: 450 };
  /** Halbmesser der Bögen, mit denen Segmente um die Ecken fliegen. */
  const BOGEN = 10;
  /** Bahn über den Ziffern, frei von Ziffern und Figuren. */
  const GASSE_Y = 8;
  /** So weit links der Ziffernmitte wartet Ersatz in der Gasse, bis das alte Segment vorbei ist. */
  const WARTE_X = 64;
  /** Schacht zwischen letzter Ziffer und Lager. */
  const SCHACHT = { gasseX: 455, x: 463, oben: 36, lagerX: 478 };

  const teile = (a, b) => Math.trunc(a / b);
  const grenze = (wert, von, bis) => Math.max(von, Math.min(bis, wert));

  /** Weiche Kurve von 0 bis 256 über die Dauer T, Anfang und Ende mit Geschwindigkeit null. */
  function weich(t, T) {
    const s = grenze(teile(t * 1024, T), 0, 1024), q = teile(s * s, 1024);
    return teile(3 * q - teile(2 * q * s, 1024), 4);
  }

  // Sinus in 16 Schritten, 256 = 1
  const SINUS = [0, 98, 181, 237, 256, 237, 181, 98, 0, -98, -181, -237, -256, -237, -181, -98, 0];
  /** Schwingung von -256 bis 256 mit der Periode in ms; zeit darf nicht negativ sein. */
  function welle(zeit, periode) {
    const p = teile((zeit % periode) * 1024, periode), i = teile(p, 64);
    return SINUS[i] + teile((SINUS[i + 1] - SINUS[i]) * (p % 64), 64);
  }

  /** Anteil 0..1024 des halben Rampenwegs: Die Geschwindigkeit selbst folgt einer weichen Kurve. */
  function rampe(t, T) {
    const s = teile(t * 1024, T), q = teile(s * s, 1024);
    return 2 * teile(q * s, 1024) - teile(q * q, 1024);
  }

  /** Zu kurz, um das volle Tempo zu erreichen? */
  const kurz = (d, art) => d * 2000 < art.v * (art.anlauf + art.brems);

  /** Fahrzeit in ms für d Punkte; art = FIGUR, REIHE oder TEIL. */
  function dauer(d, art) {
    if (d <= 0) return 0;
    return kurz(d, art) ? art.anlauf + art.brems : teile(art.anlauf + art.brems, 2) + teile(d * 1000, art.v);
  }

  /** Zurückgelegte Punkte nach t ms: weich anfahren, gleiten, weich bremsen. */
  function strecke(t, d, art) {
    const T = dauer(d, art), rest = T - t, { v, anlauf, brems } = art;
    if (t <= 0) return 0;
    if (rest <= 0) return d;
    if (kurz(d, art)) {
      return t < anlauf ? teile(d * anlauf * rampe(t, anlauf), T * 1024) : d - teile(d * brems * rampe(rest, brems), T * 1024);
    }
    if (t < anlauf) return teile(v * anlauf * rampe(t, anlauf), 2048000);
    if (rest < brems) return d - teile(v * brems * rampe(rest, brems), 2048000);
    return Math.min(d, teile(v * (2 * t - anlauf), 2000));
  }

  const abstand = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const knoten = (x, y, winkel) => ({ x, y, winkel });

  /** Weg vom Ziffernplatz hinauf in die Gasse über den Ziffern. */
  function wegZurGasse(platz) {
    const a = G.lage(platz), mitte = G.ZIFFER_X[platz.ziffer] + 38, weg = [a];
    if (a.winkel) weg.push(knoten(mitte, a.y, 16), knoten(mitte, a.y - 30, 0)); // dreht sich im Steigen
    weg.push(knoten(mitte, GASSE_Y, 0));
    return weg;
  }

  /** Weg vom Ziffernplatz zum Lagerplatz: über die Gasse nach rechts, den Schacht hinunter, aufs Lager. */
  function wegZumLager(platz, lager) {
    const b = G.lage(lager), weg = wegZurGasse(platz);
    // Rechts liegt links schon ein Segment gleich hoch: eine Reihe darüber hineinschweben
    const y = lager.index % 2 ? b.y - G.STAPEL_RASTER : b.y;
    weg.push(knoten(SCHACHT.gasseX, GASSE_Y, 0), knoten(SCHACHT.x, SCHACHT.oben, 16),
      knoten(SCHACHT.x, Math.max(SCHACHT.oben, y - 28), 16), knoten(SCHACHT.lagerX, y, 0), knoten(b.x, y, 0), b);
    return weg;
  }

  /** Weg innerhalb einer Ziffer. Gedreht wird nur in ihrer Mitte, damit nichts seitlich herausragt. */
  function wegInZiffer(von, nach) {
    const a = G.lage(von), b = G.lage(nach), mitte = G.ZIFFER_X[von.ziffer] + 38;
    if (a.winkel === b.winkel) return [a, b];
    return [a, knoten(mitte, a.winkel ? a.y : b.y, 16), b];
  }

  function wegFuer(von, nach) {
    if (nach.stapel) return wegZumLager(von, nach);
    if (von.stapel) return wegZumLager(nach, von).reverse();
    if (von.ziffer !== nach.ziffer) return wegZurGasse(von).concat(wegZurGasse(nach).reverse());
    return wegInZiffer(von, nach);
  }

  function weglaenge(weg) {
    let summe = 0;
    for (let i = 1; i < weg.length; i++) summe += abstand(weg[i - 1], weg[i]);
    return summe;
  }

  /** Weg vom Lager zur Ziffer mit Zwischenhalt links neben ihrer Mitte: {weg, halt = Knoten des Halts} */
  function wegMitHalt(lager, platz) {
    const mitte = G.ZIFFER_X[platz.ziffer] + 38;
    const hin = wegZumLager(platz, lager).reverse(), ab = wegZurGasse(platz).reverse();
    const weg = hin.slice(0, hin.length - ab.length); // bis vor die Ziffer
    weg.push(knoten(mitte - WARTE_X, GASSE_Y, 0));
    return { weg: weg.concat(ab), halt: weg.length - 1 };
  }

  /** Halbmesser des Bogens am Knoten i; an den Enden und am Halt keiner. */
  function bogen(weg, i, halt) {
    if (i <= 0 || i >= weg.length - 1 || i === halt) return 0;
    return Math.min(BOGEN, teile(abstand(weg[i - 1], weg[i]), 2), teile(abstand(weg[i], weg[i + 1]), 2));
  }

  /** Punkt auf dem Bogen um Knoten i, k = 0 (Anfang) bis 2r (Ende). */
  function aufBogen(weg, i, r, k, winkel) {
    const n = weg[i], p = weg[i - 1], q = weg[i + 1];
    const vor = (2 * r - k) * (2 * r - k), nach = k * k, lp = 4 * r * abstand(p, n), lq = 4 * r * abstand(n, q);
    return knoten(n.x + teile((p.x - n.x) * vor, lp) + teile((q.x - n.x) * nach, lq),
      n.y + teile((p.y - n.y) * vor, lp) + teile((q.y - n.y) * nach, lq), winkel);
  }

  /** Mitte und Winkel eines schwebenden Segments t ms nach seinem Abheben. */
  function ortAuf(job, t) {
    const { weg, halt } = job;
    let s;
    if (!halt) {
      s = strecke(t - GLUEH_MS, job.laenge, TEIL);
    } else { // job.bis = Weglänge bis zum Halt, job.haltMs = Dauer des Halts
      const seit = t - GLUEH_MS - dauer(job.bis, TEIL) - job.haltMs;
      s = seit <= 0 ? strecke(t - GLUEH_MS, job.bis, TEIL) : job.bis + strecke(seit, job.laenge - job.bis, WEITER);
    }
    for (let i = 1; i < weg.length; i++) {
      const a = weg[i - 1], b = weg[i], l = abstand(a, b);
      if (s < l) {
        const winkel = a.winkel + teile((b.winkel - a.winkel) * s, l);
        const hin = bogen(weg, i, halt), her = bogen(weg, i - 1, halt);
        if (l - s < hin) return aufBogen(weg, i, hin, hin - (l - s), winkel);
        if (s < her) return aufBogen(weg, i - 1, her, her + s, winkel);
        return knoten(a.x + teile((b.x - a.x) * s, l), a.y + teile((b.y - a.y) * s, l), winkel);
      }
      s -= l;
    }
    return weg[weg.length - 1];
  }

  // Kosinus für 0 bis 90 Grad in 16 Schritten, 256 = 1
  const KOSINUS = [256, 255, 251, 245, 237, 226, 213, 198, 181, 162, 142, 121, 98, 74, 50, 25, 0];
  /** Halbe Länge der Achse eines Segments bis zum letzten Baustein, zerlegt in x und y. */
  const achse = (winkel, laenge) => ({ x: teile(laenge * KOSINUS[winkel], 256), y: teile(laenge * KOSINUS[16 - winkel], 256) });

  /** Umrissrechteck {x, y, b, h} eines Segments, auch schräg. */
  function umriss(ort) {
    const a = achse(ort.winkel, (G.SEG_LAENGE - G.SEG_DICKE) / 2), d = G.SEG_DICKE / 2;
    return { x: ort.x - a.x - d, y: ort.y - a.y - d, b: 2 * (a.x + d), h: 2 * (a.y + d) };
  }

  /** Abstand zweier Rechtecke, negativ bei Überschneidung. */
  const luftZwischen = (p, q) => Math.max(q.x - p.x - p.b, p.x - q.x - q.b, q.y - p.y - p.h, p.y - q.y - q.h);

  /** Schneiden sich zwei Rechtecke, wenn zwischen ihnen luft Punkte frei bleiben sollen? */
  const schneidet = (p, q, luft) => luftZwischen(p, q) < luft;

  const api = {
    FIGUR, REIHE, TEIL, WEITER, NIMM_MS, GLUEH_MS, SETZ_MS, GASSE_Y, teile, grenze, weich, welle, dauer, strecke, abstand, wegFuer, wegMitHalt,
    weglaenge, ortAuf, achse, umriss, luftZwischen, schneidet,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.bahn = api;
})(typeof window !== 'undefined' ? window : globalThis);
