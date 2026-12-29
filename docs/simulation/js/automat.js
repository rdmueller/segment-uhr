/* Zustandsautomat des Bauzauberers mit festem Zeitschritt. Kennt weder Canvas noch Systemuhr. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const R = knoten ? require('./reihe.js') : root.SegmentUhr.reihe;
  const P = knoten ? require('./planer.js') : root.SegmentUhr.planer;
  const Z = knoten ? require('./zustand.js') : root.SegmentUhr.zustand;
  const H = knoten ? require('./haltung.js') : root.SegmentUhr.haltung;
  const W = knoten ? require('./wagen.js') : root.SegmentUhr.wagen;
  const Schwaeche = knoten ? require('./schwaeche.js') : root.SegmentUhr.schwaeche;
  const T = knoten ? require('./tausch.js') : root.SegmentUhr.tausch;
  const { TAKT_MS, PHASE, GESTEN, SCHWEBE_MS, NIE, OFFEN, SCHWEBT, ERLEDIGT } = Z;
  const JUBEL = 0, PUTZEN = 5, JONGLIEREN = 6;

  function setzeZiel(u, minute) { u.ziel = minute; }

  /** Fertig heißt: Die Ziffern zeigen die Zielzeit und nichts schwebt mehr. */
  function istFertig(u) {
    if (u.schwebend > 0) return false;
    const soll = G.maskenFuer(u.ziel);
    for (let z = 0; z < 4; z++) if (soll[z] !== u.masken[z]) return false;
    return true;
  }

  function wuerfle(u, n) { // xorshift32: auf dem ESP identisch
    let z = u.zufall | 0;
    z ^= z << 13; z ^= z >>> 17; z ^= z << 5;
    u.zufall = z;
    return (z >>> 0) % n;
  }

  function wechsle(u, phase) { u.phase = phase; u.ms = 0; }

  // --- Flüge ---

  const weite = (x0, y0, x1, y1) => Math.max(Math.abs(x0 - x1), Math.abs(y0 - y1));

  /** Flug in einer Fahrweise oder, mit art = null, als weiche Kurve über dauer ms. */
  function schicke(f, x, y, start, art, dauer) {
    f.flug = { x0: f.x, y0: f.y, x1: x, y1: y, start, art, dauer: art ? B.dauer(weite(f.x, f.y, x, y), art) : dauer };
  }

  /** Bringt die Figur an ihren Ort zur Zeit u.ms. true = angekommen */
  function fliege(u, f) {
    const ort = Z.flugOrt(f.flug, u.ms);
    if (ort.x !== f.x) f.richtung = ort.x > f.x ? 1 : -1;
    f.x = ort.x;
    f.y = B.teile(ort.y, 256);
    f.hoch.p = ort.y;
    f.hoch.v = 0;
    return ort.da;
  }

  // --- Umbau ---

  /** Rechnet den Plan nur neu, wenn sich Ziel oder Ziffern geändert haben. */
  function bereitePlan(u, ziel) {
    let gleich = u.planZiel === ziel && u.planSchwach === u.schwach.join();
    for (let z = 0; z < 4; z++) gleich = gleich && u.planMasken[z] === u.masken[z];
    if (gleich) return;
    u.plan = P.plane(u.masken, u.stapel, ziel, u.schwach);
    u.planSchwach = u.schwach.join();
    u.planZiel = ziel;
    for (let z = 0; z < 4; z++) u.planMasken[z] = u.masken[z];
  }

  /** Zeit vom Beginn (Abheben) bis zum letzten Einsetzen. Nur ohne laufenden Umbau aufrufen. */
  function umbauMs(u, ziel) {
    bereitePlan(u, ziel);
    const { ziffern, arbeitMs } = u.plan, n = ziffern.length, f = u.figuren[0];
    if (n === 0) return 0;
    let { x, y } = f, ms = arbeitMs + SCHWEBE_MS - u.schwebeMs;
    if (Z.fliegt(u)) { // Einen laufenden Flug bringt er erst zu Ende.
      ms += Math.max(0, f.flug.start + f.flug.dauer - u.ms);
      x = f.flug.x1;
      y = f.flug.y1;
    }
    if (n === 1) return ms + B.dauer(weite(x, y, G.PLATZ_X[ziffern[0]], G.PLATZ_Y), B.FIGUR);
    return ms + B.dauer(weite(x, y, G.HEIM_X, G.HEIM_Y), B.FIGUR);
  }

  function brichAuf(u) {
    const { ziffern, reihe } = u.plan, original = u.figuren[0], allein = ziffern.length === 1;
    wechsle(u, PHASE.UMBAU);
    for (const job of u.plan.jobs) job.stand = OFFEN;
    original.ziffer = ziffern[0]; // Er fliegt am weitesten, die Klone bleiben unterwegs zurück.
    schicke(original, G.PLATZ_X[original.ziffer], G.PLATZ_Y, 0, allein ? B.FIGUR : B.REIHE, 0);
    u.versatz = allein ? original.flug.dauer : 0;
    u.anzahl = ziffern.length;
    reihe.klone.forEach((k, i) => {
      const klon = u.figuren[i + 1] = Z.erzeugeFigur(k.x, k.y);
      klon.ziffer = k.ziffer;
      klon.sicht = 0;
      schicke(klon, G.PLATZ_X[k.ziffer], G.PLATZ_Y, k.start, null, k.dauer);
    });
  }

  /** Beginnt mit dem fertigen Plan: erst abheben, dann nach Hause, falls er für den Klon-Zauber dorthin muss. */
  function beginne(u) {
    const f = u.figuren[0];
    if (u.schwebeMs < SCHWEBE_MS) {
      wechsle(u, PHASE.ABHEBEN);
    } else if (u.plan.ziffern.length === 1 || (f.x === G.HEIM_X && f.y === G.HEIM_Y)) {
      brichAuf(u);
    } else {
      wechsle(u, PHASE.RUECKRUF);
      schicke(f, G.HEIM_X, G.HEIM_Y, 0, B.FIGUR, 0);
    }
  }

  function planeNeu(u) {
    bereitePlan(u, u.ziel);
    u.geplant = u.ziel;
    u.abbruch = false;
    u.umbau = u.plan.ziffern.length > 0;
    if (u.umbau) beginne(u);
    else fliegeHeim(u);
  }

  /** Allein geht es direkt nach Hause, sonst die Reihe entlang: Die Klone lösen sich, wenn er vorbeikommt. */
  function fliegeHeim(u) {
    const f = u.figuren[0];
    wechsle(u, PHASE.HEIMFLUG);
    schicke(f, G.HEIM_X, G.HEIM_Y, 0, u.anzahl > 1 ? B.REIHE : B.FIGUR, 0);
    let rechts = null; // der nächste Klon rechts davon
    for (let i = 1; i < u.anzahl; i++) {
      const klon = u.figuren[i];
      if (klon.sicht === 0) continue;
      const x = klon.x + R.SAMMEL_WEG, start = R.sammelStart(klon.x, f.x);
      schicke(klon, x, klon.y, start, null, R.SAMMEL_MS);
      // Steht rechts einer zu dicht, gleiten beide zugleich los und behalten ihren Abstand.
      if (rechts && x > rechts.x - R.FREI) rechts.flug.start = start;
      rechts = klon;
    }
  }

  function nimm(u, job) {
    if (job.von.stapel) {
      job.schwach = u.lagerSchwach[--u.stapel];
      job.helle = u.lagerHelle[u.stapel];
    } else {
      const { ziffer, segment } = job.von;
      u.masken[ziffer] &= ~(1 << segment);
      job.schwach = u.schwach[ziffer][segment];
      job.helle = u.helle[ziffer][segment];
      u.schwach[ziffer][segment] = 0;
    }
    job.stand = SCHWEBT;
    u.schwebend++;
  }

  function setzeEin(u, job) {
    if (job.nach.stapel) {
      u.lagerHelle[u.stapel] = job.helle;
      u.lagerSchwach[u.stapel++] = Schwaeche.stufe(job.schwach);
    } else {
      u.masken[job.nach.ziffer] |= 1 << job.nach.segment;
      u.schwach[job.nach.ziffer][job.nach.segment] = job.schwach;
      u.helle[job.nach.ziffer][job.nach.segment] = job.helle;
    }
    job.stand = ERLEDIGT;
    u.schwebend--;
  }

  /** Neue Zeit mitten im Umbau: Was schwebt, wird noch eingesetzt, dazu alles, was im Lager vorher dran ist.
      Klone, die es noch nicht gibt und die niemand mehr braucht, entstehen gar nicht erst. */
  function brichAb(u) {
    u.abbruch = true;
    let noetig = false;
    const gebraucht = [false, false, false, false];
    for (let i = u.plan.jobs.length - 1; i >= 0; i--) {
      const job = u.plan.jobs[i], lager = job.von.stapel || job.nach.stapel;
      if (job.stand === SCHWEBT && lager) noetig = true;
      if (job.stand === OFFEN && !(lager && noetig)) job.stand = ERLEDIGT;
      if (job.stand !== ERLEDIGT) gebraucht[Z.zifferVon(job)] = true;
    }
    for (let i = 1; i < u.anzahl; i++) {
      const f = u.figuren[i];
      if (u.ms < f.flug.start && !gebraucht[f.ziffer]) f.flug.start = NIE;
    }
  }

  /** Setzt und hebt, was an der Reihe ist. true = nichts mehr zu tun */
  function arbeite(u) {
    let offen = false;
    const jobs = Z.auftraege(u);
    for (const job of jobs) if (job.stand === SCHWEBT && Z.seitStart(u, job) >= job.dauer) setzeEin(u, job);
    for (const job of jobs) {
      if (job.stand === OFFEN && Z.seitStart(u, job) >= 0) nimm(u, job);
      if (job.stand !== ERLEDIGT) offen = true;
    }
    return !offen;
  }

  /** Die Figur schwebt langsam auf die Höhe ihres jüngsten Segments. */
  function begleite(u, f) {
    const job = Z.segmentVon(u, f.ziffer);
    const y = job ? B.grenze(Z.ortVon(u, job, 0).y + 28, 84, 154) : G.PLATZ_Y;
    H.federe(f.hoch, y * 256, 2, 46);
    f.y = B.teile(f.hoch.p, 256);
    f.richtung = f.ziffer < 2 ? -1 : 1; // Blick zur eigenen Ziffer
    if (job && Z.istUebergabe(job)) f.richtung = Z.ortVon(u, job, 0).x < f.x ? -1 : 1; // Blick folgt dem Segment
  }

  function umbau(u) {
    const fertig = arbeite(u);
    let da = true;
    for (let i = 0; i < u.anzahl; i++) {
      const f = u.figuren[i], seit = u.ms - f.flug.start;
      if (f.flug.start === NIE) continue;
      if (i > 0) f.sicht = B.grenze(B.teile((seit - R.HUELLE_MS) * G.FIGUR_H, R.FUELL_MS), 0, G.FIGUR_H);
      if (seit < f.flug.dauer + TAKT_MS) { // samt dem Takt der Ankunft
        fliege(u, f);
        if (seit < f.flug.dauer) da = false;
      } else {
        begleite(u, f);
      }
    }
    if (!fertig || !da) return;
    if (u.abbruch && u.anzahl === 1) planeNeu(u);
    else fliegeHeim(u);
  }

  // --- Schwache Segmente: bemerken, tauschen, putzen ---

  /** Vor diesem Rest bis zum nächsten Umbau beginnt kein Tausch mehr; so viel Luft bleibt danach. */
  const MERK_MS = 1100, LUFT_MS = 2000;

  /** Plant so viele Tausche, wie vor dem nächsten Umbau sicher fertig werden. Der Rest bleibt bemerkt und wartet. */
  function planeTausch(u) {
    const budget = u.frist - B.teile(umbauMs(u, (u.ziel + 1) % 1440), 2) - LUFT_MS - MERK_MS - SCHWEBE_MS;
    const weg = B.dauer(weite(G.HEIM_X, G.HEIM_Y, G.PLATZ_X[3], G.PLATZ_Y), B.FIGUR);
    const liste = Schwaeche.auswahl(u, Math.max(1, Math.min(4, u.stapel)));
    while (liste.length > 0) {
      const tausch = T.plane(liste, u.stapel);
      if (tausch.arbeitMs + 2 * weg <= budget) return tausch;
      liste.pop();
    }
    return null;
  }

  /** Was steht nach der Heimkehr an? Erst alles im Lager putzen, dann tauschen, solange die Zeit reicht, sonst Pause. */
  function warte(u) {
    u.wartung = false;
    if (u.ziel === u.geplant && u.schwachAn) {
      if (Schwaeche.schwacherPlatz(u) >= 0) return wechsle(u, PHASE.SCHRUBBEN);
      const tausch = planeTausch(u);
      if (tausch) {
        u.tausch = tausch;
        const n = Schwaeche.zaehleBemerkte(u), neu = n > u.gemerkt;
        u.gemerkt = n;
        if (neu) return wechsle(u, PHASE.MERKEN);
        return beginneTausch(u);
      }
    }
    return wechsle(u, PHASE.LANDEN);
  }

  function beginneTausch(u) {
    const f = u.figuren[0];
    if (u.schwebeMs < SCHWEBE_MS) {
      u.wartung = true;
      return wechsle(u, PHASE.ABHEBEN);
    }
    wechsle(u, PHASE.TAUSCH);
    for (const job of u.tausch.jobs) job.stand = OFFEN;
    schicke(f, G.PLATZ_X[3], G.PLATZ_Y, 0, B.FIGUR, 0);
    u.versatz = f.flug.dauer;
    return undefined;
  }

  /** Er steht zwischen den Minutenziffern und führt alles von dort. */
  function tausche(u) {
    const f = u.figuren[0], { jobs } = u.tausch;
    // Neue Zeit: Begonnene Paare bringt er zu Ende, damit kein Teil liegen bleibt, die anderen lässt er.
    if (u.ziel !== u.geplant) {
      for (const job of jobs) {
        const partner = jobs.find((a) => a !== job && Z.zifferVon(a) === Z.zifferVon(job));
        if (job.stand === OFFEN && partner.stand === OFFEN) job.stand = partner.stand = ERLEDIGT;
      }
    }
    const fertig = arbeite(u);
    if (u.ms < f.flug.dauer + TAKT_MS) {
      fliege(u, f);
      if (u.ms < f.flug.dauer) return;
    } else {
      const job = Z.getauschtes(u), y = job ? B.grenze(Z.ortVon(u, job, 0).y + 28, 100, 140) : G.PLATZ_Y;
      H.federe(f.hoch, y * 256, 2, 46);
      f.y = B.teile(f.hoch.p, 256);
      if (job) f.richtung = Z.ortVon(u, job, 0).x < f.x ? -1 : 1;
    }
    if (!fertig) return;
    u.gemerkt = Schwaeche.zaehleBemerkte(u);
    fliegeHeim(u);
  }

  /** Dunkelt sofort um eine Minute weiter ab; steht er gerade untätig da, macht er sich gleich ans Werk. */
  function dunkleJetzt(u, chance) {
    if (!u.schwachAn) return;
    Schwaeche.vergeheMinute(u, chance);
    u.schwachJetzt = true;
  }

  /** Schaltet das Abdunkeln; aus heißt auch: alles wird wieder hell. */
  function schalteSchwaeche(u, an) {
    if (!an && u.schwachAn) {
      for (const ziffer of u.schwach) ziffer.fill(0);
      u.lagerSchwach.fill(0);
      for (const job of Z.auftraege(u)) job.schwach = 0;
      u.gemerkt = 0;
      u.schwachJetzt = false;
    }
    u.schwachAn = an;
  }

  // --- Heimflug und Pausen ---

  function heimflug(u) {
    let da = fliege(u, u.figuren[0]);
    for (let i = 1; i < u.anzahl; i++) {
      const f = u.figuren[i], seit = u.ms - f.flug.start;
      if (f.sicht === 0) continue;
      fliege(u, f);
      // Er löst sich von oben her auf und ist weg, bevor sein Gleitflug endet.
      f.sicht = Math.min(f.sicht, G.FIGUR_H - B.grenze(B.teile((seit - 200) * G.FIGUR_H, R.SAMMEL_MS - 300), 0, G.FIGUR_H));
      if (f.sicht > 0) da = false;
    }
    if (!da) return;
    u.anzahl = 1;
    if (u.umbau) {
      u.naechste = u.abbruch ? -1 : JUBEL;
      if (u.schwachAn && !u.abbruch) Schwaeche.vergeheMinute(u);
    }
    u.umbau = false;
    warte(u);
  }

  function beginneGeste(u, geste) {
    if (u.ruhe && geste === PUTZEN) geste = JONGLIEREN; // Kurz vor dem Umbau fliegt er nicht mehr weg.
    u.geste = geste;
    u.naechste = -1;
    u.spruch = wuerfle(u, 1000);
    u.figuren[0].ziffer = geste === PUTZEN ? wuerfle(u, 4) : -1;
    wechsle(u, GESTEN[geste].sitzt ? PHASE.ABHEBEN : PHASE.GESTE);
  }

  function hebeAb(u) {
    const f = u.figuren[0];
    u.schwebeMs = Math.min(SCHWEBE_MS, u.schwebeMs + TAKT_MS);
    if (u.schwebeMs < SCHWEBE_MS) return;
    if (u.umbau) return beginne(u);
    if (u.wartung) {
      u.wartung = false;
      return beginneTausch(u);
    }
    wechsle(u, PHASE.ZUR_GESTE);
    if (f.ziffer >= 0) schicke(f, G.PLATZ_X[f.ziffer], G.PLATZ_Y, 0, B.FIGUR, 0);
    else schicke(f, f.x, f.y, 0, B.FIGUR, 0);
  }

  function lande(u) {
    const f = u.figuren[0];
    if (u.schwebeMs === TAKT_MS) f.fahrt.v += 260; // Aufsetzen: Haare und Robe schwingen nach
    u.schwebeMs = Math.max(0, u.schwebeMs - TAKT_MS);
    if (u.schwebeMs > 0) return;
    f.richtung = -1;
    if (u.naechste >= 0) {
      beginneGeste(u, u.naechste);
    } else {
      u.warteMs = 1500 + wuerfle(u, 3500);
      wechsle(u, PHASE.WARTEN);
    }
  }

  function takt(u) {
    u.takte++;
    u.ms += TAKT_MS;
    // Neue Zielzeit: Einen laufenden Flug bringt er zu Ende, sonst plant er sofort um.
    if (u.ziel !== u.geplant || (u.abbruch && !Z.fliegt(u))) {
      if (u.phase === PHASE.UMBAU) {
        if (!u.abbruch) brichAb(u);
      } else if (!Z.fliegt(u)) {
        planeNeu(u);
      }
    }

    if (u.schwachJetzt && u.schwachAn && (u.phase === PHASE.WARTEN || u.phase === PHASE.GESTE)) {
      if (u.phase === PHASE.GESTE) fliegeHeim(u);
      else warte(u);
      u.schwachJetzt = false;
    }
    Schwaeche.putze(u, TAKT_MS);
    Schwaeche.gleite(u, Z.schwebende(u));

    const f = u.figuren[0];
    switch (u.phase) {
      case PHASE.MERKEN:
        f.richtung = -1;
        if (u.ms >= MERK_MS) beginneTausch(u);
        break;
      case PHASE.TAUSCH: tausche(u); break;
      case PHASE.SCHRUBBEN:
        f.richtung = 1;
        if (Schwaeche.schwacherPlatz(u) < 0) warte(u);
        break;
      case PHASE.ABHEBEN: hebeAb(u); break;
      case PHASE.RUECKRUF:
        if (fliege(u, f)) planeNeu(u);
        break;
      case PHASE.UMBAU: umbau(u); break;
      case PHASE.HEIMFLUG: heimflug(u); break;
      case PHASE.LANDEN: lande(u); break;
      case PHASE.WARTEN:
        if (u.ms >= u.warteMs) beginneGeste(u, 1 + wuerfle(u, GESTEN.length - 1));
        break;
      case PHASE.ZUR_GESTE:
        if (fliege(u, f)) {
          f.richtung = f.ziffer >= 2 ? 1 : -1;
          wechsle(u, PHASE.GESTE);
        }
        break;
      case PHASE.GESTE:
        if (u.ms >= GESTEN[u.geste].ms) fliegeHeim(u);
        break;
    }
    H.bewege(u);
    W.bewege(u);
  }

  const api = { ...Z, setzeZiel, istFertig, umbauMs, takt, dunkleJetzt, schalteSchwaeche };
  if (knoten) module.exports = api;
  else root.SegmentUhr.automat = api;
})(typeof window !== 'undefined' ? window : globalThis);
