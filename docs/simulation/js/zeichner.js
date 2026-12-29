/* Zeichner: Zustand -> Bild. Benutzt nur gefüllte Rechtecke, damit der ESP dasselbe kann. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, automat: A, figurensatz: Satz, wechsel: Wechsel, pinsel: P, szene: Szene, licht: L, himmel: Himmel, pflege: Pflege, schwaeche: Schwaeche,
    weckbild: Weckbild } = root.SegmentUhr;
  const { rechteck, text, segment } = P;
  const PH = A.PHASE;

  const FARBE = {
    fertig: '#3df2a0', baustelle: '#ffb020',
    ungestellt: '#7c8798', // grau statt grün: Diese Uhrzeit gilt nicht
    tafel: '#1a2130', tafelrand: '#4a566c', text: '#dfe7f5',
  };

  /** Was auf der Tafel steht, solange die Uhr nicht gestellt ist: oben groß, darunter im Wechsel */
  const UNGESTELLT = ['UHR STELLEN', 'FINGER 1 S HALTEN', 'NUR EINE DEMO'], WECHSEL_MS = 3000;

  function ziffern(u, li, gestellt) {
    const soll = G.maskenFuer(u.ziel), gut = gestellt ? FARBE.fertig : FARBE.ungestellt;
    for (let z = 0; z < 4; z++) {
      // Beim Tausch fehlt nur kurz ein Teil: Die Ziffer bleibt grün.
      const fertig = u.masken[z] === soll[z] || u.phase === PH.TAUSCH;
      const farbe = L.ziffer(li, fertig ? gut : FARBE.baustelle);
      for (let s = 0; s < 7; s++) {
        const l = G.lage(G.platz(z, s)), an = u.masken[z] & (1 << s);
        if (an) Pflege.segment(l.x, l.y, l.winkel, farbe, farbe, fertig ? u.helle[z][s] : Schwaeche.helleOrange(u.helle[z][s]));
        else segment(l.x, l.y, l.winkel, li.leer, li.leer);
      }
    }
    rechteck(G.DOPPELPUNKT_X - 6, 62, 12, 12, L.ziffer(li, gut));
    rechteck(G.DOPPELPUNKT_X - 6, 102, 12, 12, L.ziffer(li, gut));
  }

  function lager(u, li) {
    for (let i = 0; i < u.stapel; i++) {
      const l = G.lage(G.stapelplatz(i));
      Pflege.segment(l.x, l.y, 0, li.lager, li.lager, u.lagerHelle[i]);
    }
  }

  function tafeltext(u, minute, { TEXTE, BESONDERE, MELDUNG }) {
    const { jobs, ziffern } = u.plan;
    if (u.umbau) {
      if (u.abbruch) return 'NEUER BAUPLAN';
      const { klone } = u.plan.reihe, anfang = u.phase !== PH.UMBAU && u.phase !== PH.HEIMFLUG;
      const klont = klone.length > 0 && (anfang || (u.phase === PH.UMBAU && u.ms < klone[klone.length - 1].start));
      if (klont) return `${MELDUNG.klont}${ziffern.length}`;
      if (ziffern.length > 1 && u.phase === PH.HEIMFLUG) return `${MELDUNG.sammelt}${ziffern.length}`;
      let begonnen = 0;
      if (!anfang) for (const job of jobs) if (job.stand > 0) begonnen++;
      return `SEGMENT ${Math.max(1, begonnen)}/${jobs.length}`;
    }
    if (u.phase === PH.MERKEN) return MELDUNG.schwach;
    if (u.phase === PH.TAUSCH) {
      let begonnen = 0;
      for (const job of u.tausch.jobs) if (job.von.stapel && job.stand > 0) begonnen++;
      return `TAUSCH ${Math.max(1, begonnen)}/${u.tausch.anzahl}`;
    }
    if (u.phase === PH.SCHRUBBEN) return MELDUNG.putzt;
    if (u.phase === PH.GESTE || u.phase === PH.ZUR_GESTE) {
      const liste = TEXTE[A.GESTEN[u.geste].name];
      return liste[u.spruch % liste.length];
    }
    return BESONDERE[G.zeitText(minute)] || TEXTE.warten[minute % TEXTE.warten.length];
  }

  /** Uhrzeit mit schmalen Doppelpunkten, damit die Ziffern größer sein können. */
  function uhrzeit(str, x, y, groesse, farbe) {
    for (const zeichen of str) {
      if (zeichen === ':') {
        rechteck(x, y + groesse, groesse, groesse, farbe);
        rechteck(x, y + 3 * groesse, groesse, groesse, farbe);
        x += 2 * groesse;
      } else {
        text(zeichen, x, y, groesse, farbe);
        x += 4 * groesse;
      }
    }
  }

  // Unterkante über dem vollen Lager (11:11), linke Kante rechts der letzten Ziffer
  const TAFEL = { x: 486, y: 1, b: 150, h: 43 };

  /** Die Tafel zeigt immer die echte Zeit, auch mitten im Umbau, oder bittet darum, die Uhr zu stellen. */
  function tafel(u, minute, sekunde, texte, gestellt) {
    const { x, y, b, h } = TAFEL;
    rechteck(x, y, b, h, FARBE.tafelrand);
    rechteck(x + 2, y + 2, b - 4, h - 4, FARBE.tafel);
    if (!gestellt) {
      const t = UNGESTELLT[1 + B.teile(A.zeit(u, 0), WECHSEL_MS) % 2];
      text(UNGESTELLT[0], x + 9, y + 7, 3, FARBE.baustelle);
      text(t, x + ((b - t.length * 8 + 2) >> 1), y + 29, 2, FARBE.text);
      return;
    }
    const zeit = `${G.zeitText(minute)}:${sekunde < 10 ? '0' : ''}${sekunde}`;
    uhrzeit(zeit, x + 8, y + 4, 5, FARBE.fertig);
    const t = tafeltext(u, minute, texte);
    text(t, x + Math.round((b - t.length * 8 + 2) / 2), y + 31, 2, FARBE.text);
  }

  /**
   * minute (0..1439) und sekunde (0..59) der echten Uhrzeit, u.ziel kann ihr schon voraus sein; rest = ms seit dem Takt;
   * li = Licht; w = Wechsel der Figuren, ohne ihn steht der Figurensatz u.satz ruhig im Bild; wecker = { text, wach } oder null;
   * gestellt = false: Die Uhrzeit ist nur vorgeführt
   */
  function zeichne(kontext, u, minute, sekunde, rest, li, w = Wechsel.erzeuge(u.satz), wecker = null, gestellt = true) {
    const lagen = Wechsel.lagen(w), haupt = Satz.SAETZE[Wechsel.haupt(w)];
    const jeLage = (male) => {
      for (const { satz, dx } of lagen) {
        P.verschiebe(dx);
        male(u, rest, li, Satz.SAETZE[satz], satz);
      }
      P.verschiebe(0);
    };
    P.nimm(kontext);
    Himmel.belichte(li);
    Himmel.zeichne(li, u.takte);
    haupt.seile(u, rest, li);
    jeLage(Szene.hinten);
    ziffern(u, li, gestellt);
    lager(u, li);
    haupt.waschen(u, rest);
    Pflege.markiere(u, rest);
    Szene.mitte(u, rest, haupt); // vor der Tafel gemalt: Segmente schweben hinter ihr vorbei
    if (wecker) Weckbild.schild(wecker, A.zeit(u, rest));
    tafel(u, minute, sekunde, haupt.texte, gestellt);
    jeLage(Szene.vorn);
  }

  root.SegmentUhr.zeichner = { zeichne, TAFEL, UNGESTELLT };
})(window);
