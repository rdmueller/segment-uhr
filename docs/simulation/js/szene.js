/* Szene: stellt die Figuren samt Effekten dar, gleich für jeden Figurensatz. Was genau gemalt wird, liefert der Satz. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, automat: A, haltung: H } = root.SegmentUhr;
  const PH = A.PHASE, Z = H.ZEICHEN, { teile } = B, FIGUR_H = G.FIGUR_H;

  /** Der Klon löst sich gerade beim Rückflug auf, der Kollege geht. */
  const vergeht = (u, i) => u.phase === PH.HEIMFLUG && u.ms >= u.figuren[i].flug.start;

  /** Schein unter den Figuren und die Verbindung vom Original zu den anderen, noch hinter den Ziffern; li = Licht */
  function hinten(u, rest, li, satz, nr) {
    const zeit = A.zeit(u, rest), schwebe = A.schwebe(u, rest), o = satz.lage(u, 0, rest);
    for (let i = 0; i < u.anzahl; i++) {
      const ort = satz.lage(u, i, rest);
      if (!ort) continue;
      if (schwebe > 0) satz.schein(ort.x, ort.y, teile(schwebe * ort.sicht, FIGUR_H), zeit + i * 500);
      if (i === 0) continue;
      // Beim Einsammeln fließt es zurück.
      if (vergeht(u, i)) satz.verbinde(ort.x, ort.y - 22, o.x, o.y - 22, zeit + i * 400, li);
      else satz.verbinde(o.x, o.y - 22, ort.x, ort.y - 22, zeit + i * 400, li);
    }
    if (satz.dahinter) figuren(u, rest, li, satz, nr);
  }

  /** Schwebende Segmente, vor den Ziffern, aber hinter Tafel und Figuren. */
  function mitte(u, rest, satz) {
    for (const job of A.schwebende(u)) {
      const t = A.seitStart(u, job) + rest, ort = A.ortVon(u, job, rest), setzt = t - job.dauer + B.SETZ_MS;
      const glueht = (t < B.NIMM_MS || setzt > 0) && teile(t, 80) % 2 === 0; // beim Abheben und Einsetzen
      satz.teil(ort, glueht, job.helle);
      if (setzt > 140) satz.eingesetzt(ort, setzt);
    }
  }

  const FAEUSTE = [H.FORM.FAUST, H.FORM.FAUST];

  function figur(u, i, rest, satz, nr) {
    const ort = satz.lage(u, i, rest);
    if (!ort) return;
    const f = u.figuren[i], zeit = A.zeit(u, rest), haltung = H.haltungVon(u, i, nr), arbeitet = A.istDa(u, i);
    const haende = A.haendeVon(u, i, rest), oben = ort.y - FIGUR_H, t = u.ms + rest;
    let zu = (u.takte + i * 60) % 190 < 7;
    if (i === 0 && u.phase === PH.GESTE) zu = zu || A.GESTEN[u.geste].name === 'schlafen' || (A.GESTEN[u.geste].name === 'kaffee' && t % 1600 > 900);
    satz.koerper(ort.x, ort.y, {
      richtung: ort.rollt || f.richtung, haende, formen: arbeitet ? haltung.formen : FAEUSTE, schwebe: i > 0 && satz.dahinter ? 256 : A.schwebe(u, rest),
      neigung: f.neigung.p, fahrt: f.fahrt.p, zeit: zeit + i * 330, zu, blass: satz.palette[i], sicht: ort.sicht,
    });
    if (!arbeitet || f.sicht < FIGUR_H || u.phase === PH.GESTE) return; // Wer noch kommt oder schon geht, hat nichts in der Hand.
    if (i === 0 && u.phase === PH.UMBAU && u.plan.reihe.klone.length > 0) satz.ruft(ort.x, oben, haende, haltung.zeichen, t);
    const z = haltung.zeichen, k = z === Z.RUFEN || z === Z.WISCHEN || f.richtung > 0 ? 1 : 0; // führende Hand
    satz.handzeichen({
      zeichen: z, form: haltung.formen[k], richtung: f.richtung, zeit, phase: u.phase,
      x: ort.x + haende[k].x, y: oben + haende[k].y, x2: ort.x + haende[1 - k].x, y2: oben + haende[1 - k].y,
    });
  }

  /** Erst die anderen, dann der Transporter, aus dem sie kommen, zuletzt das Original */
  function figuren(u, rest, li, satz, nr) {
    for (let i = u.figuren.length - 1; i > 0; i--) figur(u, i, rest, satz, nr);
    satz.transporter(u, rest, li);
    figur(u, 0, rest, satz, nr);
  }

  /** nr = Nummer des Figurensatzes satz */
  function vorn(u, rest, li, satz, nr) {
    if (!satz.dahinter) figuren(u, rest, li, satz, nr);
    const o = satz.lage(u, 0, rest), hand = A.haendeVon(u, 0, rest)[1];
    if (u.phase === PH.GESTE) satz.geste(A.GESTEN[u.geste].name, o.x, o.y, u.figuren[0].richtung, u.ms + rest);
    if (u.phase === PH.MERKEN) satz.bemerkt(o.x, o.y - FIGUR_H, u.ms + rest);
    for (let i = 1; i < u.anzahl; i++) {
      const f = u.figuren[i], seit = u.ms + rest - f.flug.start, ort = A.figurOrt(u, i, rest);
      if (u.phase === PH.UMBAU && seit >= 0 && f.sicht < FIGUR_H) satz.kommt(ort.x, ort.y, f.sicht, seit);
      if (u.phase === PH.HEIMFLUG && seit >= 200 && seit < 1300) satz.geht(ort, f.sicht, { x: o.x + hand.x, y: o.y - FIGUR_H + hand.y }, seit);
    }
  }

  root.SegmentUhr.szene = { hinten, mitte, vorn };
})(window);
