/* Wagen: fahrbare Hebebühnen des Bautrupps und der Transporter, der die Kollegen bringt. Alles rollt am Boden, gehoben wird
   erst am Platz. Der Zeitplan bleibt der des Automaten: Der erste Wagen steht immer dort, wo der Automat seine Figur sieht,
   die Kollegen sind da, sobald ihre Arbeit beginnt. Beim Zauberer läuft das unsichtbar mit, damit ein Wechsel stets stimmt. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;
  const B = knoten ? require('./bahn.js') : root.SegmentUhr.bahn;
  const Z = knoten ? require('./zustand.js') : root.SegmentUhr.zustand;
  const H = knoten ? require('./haltung.js') : root.SegmentUhr.haltung;
  const { teile, grenze } = B, { TAKT_MS } = Z, PH = Z.PHASE;

  /** Mitte einer Bühne im Laderaum, ab Heck. */
  const INNEN = 20;
  /** Anfahrt des Transporters: in Ruhe vor dem Umbau, beim Abheben und wenn der Umbau schon läuft; dann die Abfahrt. */
  const VORLAUF_MS = 2600, RUHIG_MS = 2200, ZUEGIG_MS = 1500, EILIG_MS = 1200, ABFAHRT_MS = 2200;
  /** Die Kollegen rollen nacheinander heraus; mittleres Höchsttempo und Tempo beim Heimfahren in Punkten je Sekunde. */
  const ABSTAND_MS = 250, HIN_PX_S = 220, WEG_PX_S = 150;
  /** Beim Wegfahren: erst senken, dann los. */
  const SENK_MS = 200;
  /** So kurz vor der Ankunft beginnt der erste Wagen zu heben, so nah am Platz die Kollegen. */
  const HEBE_MS = 450, NAH_PX = 8;
  /** Hubwerk: Härte und Reibung in 1/256, federt ein wenig nach; so weit eilt das Ziel höchstens voraus, das begrenzt das Tempo. */
  const HUB_HAERTE = 10, HUB_REIBUNG = 80, HUB_VORAUS = 32;

  /** Ort in 1/256 auf der weichen Fahrt von x0 (mit Anfangstempo v0 je Takt) nach x1. */
  function auf(w, ms) {
    if (ms >= w.dauer) return w.x1 * 256;
    const s = teile(ms * 1024, w.dauer), q = teile(s * s, 1024), c = teile(q * s, 1024);
    return w.x0 + teile((w.x1 * 256 - w.x0) * (3 * q - 2 * c), 1024) + teile(teile(w.v0 * w.dauer, TAKT_MS) * (c - 2 * q + s), 1024);
  }

  /** Neues Ziel mitten in der Fahrt: Ort und Tempo gehen ohne Ruck weiter. */
  function schicke(w, x1, dauer) {
    const x = auf(w, w.ms);
    w.v0 = w.ms >= TAKT_MS && w.ms < w.dauer ? x - auf(w, w.ms - TAKT_MS) : 0;
    w.x0 = x;
    w.x1 = x1;
    w.ms = 0;
    w.dauer = dauer;
  }

  const rolle = (w) => { w.ms = Math.min(w.dauer, w.ms + TAKT_MS); };
  const steht = (w) => w.ms >= w.dauer;
  const gebraucht = (u, i) => u.phase === PH.UMBAU && i < u.anzahl && u.figuren[i].flug.start !== Z.NIE;

  /** Wann muss er kommen? Dauer der Anfahrt oder 0. Allein braucht der Bauarbeiter keinen Transporter. */
  function anfahrt(u) {
    if (u.wagen.some((w, i) => i > 0 && gebraucht(u, i))) return EILIG_MS;
    if (u.plan.ziffern.length < 2) return 0;
    if (u.umbau && (u.phase === PH.ABHEBEN || u.phase === PH.RUECKRUF)) return ZUEGIG_MS;
    return !u.umbau && u.baldMs <= VORLAUF_MS ? RUHIG_MS : 0;
  }

  function lenkeTransporter(u) {
    const t = u.transporter, dauer = anfahrt(u), draussen = u.wagen.some((w, i) => i > 0 && !w.geladen);
    rolle(t);
    t.haltMs = steht(t) && t.x1 === G.PARK_X ? t.haltMs + TAKT_MS : 0;
    if (dauer && t.x1 !== G.PARK_X) schicke(t, G.PARK_X, dauer);
    else if (!dauer && !draussen && t.x1 !== G.TOR_X) schicke(t, G.TOR_X, ABFAHRT_MS); // alle an Bord
  }

  function lenkeKollegen(u, i) {
    const w = u.wagen[i], f = u.figuren[i], innen = G.PARK_X + INNEN;
    rolle(w);
    if (gebraucht(u, i)) {
      const x = G.PLATZ_X[f.ziffer];
      if (w.geladen) {
        if (u.transporter.haltMs <= (i - 1) * ABSTAND_MS) return; // er steht noch nicht, oder ein anderer ist dran
        w.geladen = false;
        w.x1 = innen;
        w.ms = w.dauer = 0;
      }
      const weg = Math.abs(x * 256 - auf(w, w.ms));
      if (w.x1 !== x) schicke(w, x, Math.max(teile(weg * 1000, 256 * HIN_PX_S), f.flug.start + f.flug.dauer - u.ms, TAKT_MS));
    } else if (!w.geladen) {
      if (w.x1 === innen) w.geladen = steht(w);
      else if (u.phase !== PH.HEIMFLUG || u.ms >= SENK_MS) schicke(w, innen, Math.max(700, teile((innen * 256 - auf(w, w.ms)) * 1000, 256 * WEG_PX_S)));
    }
  }

  /** Wohin will die Plattform? Unterwegs ganz nach unten, am Platz auf die Höhe des Automaten. */
  function hoehe(u, i) {
    const f = u.figuren[i], w = u.wagen[i], oben = f.hoch.p - 4 * Z.schwebe(u, 0), unten = G.HEIM_Y * 256;
    if (i > 0) {
      if (w.geladen || !gebraucht(u, i) || Math.abs(auf(w, w.ms) - G.PLATZ_X[f.ziffer] * 256) >= NAH_PX * 256) return unten;
      return Z.flugOrt(f.flug, u.ms).da ? oben : G.PLATZ_Y * 256;
    }
    if (!Z.fliegt(u) || Z.flugOrt(f.flug, u.ms).da) return oben;
    return f.flug.start + f.flug.dauer - u.ms < HEBE_MS ? f.flug.y1 * 256 : unten;
  }

  /** Bewegt alle Wagen einen Takt weiter. */
  function bewege(u) {
    lenkeTransporter(u);
    for (let i = 0; i < u.wagen.length; i++) {
      const { hub } = u.wagen[i];
      if (i > 0) lenkeKollegen(u, i);
      H.federe(hub, grenze(hoehe(u, i), hub.p - HUB_VORAUS * 256, hub.p + HUB_VORAUS * 256), HUB_HAERTE, HUB_REIBUNG);
      if (hub.p > G.HEIM_Y * 256) { hub.p = G.HEIM_Y * 256; hub.v = 0; } // steht auf
    }
  }

  const punkt = (p) => teile(p + 128, 256);

  /** Mitte und Unterkante der Bühne i, dazu rollt = -1, 0, 1; null = im Laderaum */
  function lage(u, i, rest) {
    const w = u.wagen[i], y = Math.min(G.HEIM_Y, punkt(w.hub.p + teile(w.hub.v * rest, TAKT_MS)));
    if (i === 0) return { x: Z.figurOrt(u, 0, rest).x, y, rollt: 0 };
    if (w.geladen) return null;
    return { x: punkt(auf(w, w.ms + rest)), y, rollt: steht(w) ? 0 : Math.sign(w.x1 * 256 - w.x0) };
  }

  /** Heck des Transporters (er steht mit der Nase nach rechts) oder null, wenn er weg ist; faehrt = -1 rückwärts herein, 1 hinaus */
  function transporter(u, rest) {
    const t = u.transporter;
    if (steht(t) && t.x1 === G.TOR_X) return null;
    return { x: punkt(auf(t, t.ms + rest)), faehrt: steht(t) ? 0 : t.x1 === G.PARK_X ? -1 : 1 };
  }

  const api = { INNEN, bewege, lage, transporter };
  if (knoten) module.exports = api;
  else root.SegmentUhr.wagen = api;
})(typeof window !== 'undefined' ? window : globalThis);
