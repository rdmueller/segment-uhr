/* Weckerapp: verdrahtet Menü und Wecker mit Zeiger, Knöpfen und WebAudio. In der Firmware machen das wecker.cpp und stellen.cpp. */
(function (root) {
  'use strict';
  const { wecker: W, weckton: T, weckbild: Weckbild, stellen: M, stellbild: Stellbild } = root.SegmentUhr;
  const MERKER = 'segment-uhr-wecker', HALT_MS = 1000, HINWEIS_MS = 2500, ARTEN = ['einmal', 'täglich', 'Mo bis Fr'];

  /** Der Ton als Schleife; die Lautstärke folgt wecker.pegel. Browser geben Ton erst nach einem Klick frei. */
  function erzeugeTon() {
    let ctx = null, quelle = null, regler = null;
    const gibFrei = () => {
      const Kontext = root.AudioContext || root.webkitAudioContext;
      if (!ctx && Kontext) ctx = new Kontext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    };
    const spiele = () => {
      const n = T.RATE * T.LAENGE_MS / 1000, puffer = ctx.createBuffer(1, n, T.RATE), daten = puffer.getChannelData(0);
      for (let i = 0; i < n; i++) daten[i] = T.wert(i) / 32768;
      regler = ctx.createGain();
      quelle = ctx.createBufferSource();
      quelle.buffer = puffer;
      quelle.loop = true;
      quelle.connect(regler).connect(ctx.destination);
      quelle.start();
    };
    const stelle = (an, pegel) => {
      if (an && ctx && ctx.state === 'running') {
        if (!quelle) spiele();
        regler.gain.value = pegel / 1000;
      } else if (!an && quelle) {
        quelle.stop();
        quelle = null;
      }
    };
    return { gibFrei, stelle };
  }

  /** app: { minute(), gestellt(), datum(), ort(), stelleUhr(minute), stelleDatum(datum), stelleOrt(nummer), standfeld, pomodoro } */
  function verdrahte(app) {
    const wecker = W.erzeuge(), menue = M.erzeuge(), ton = erzeugeTon(), uhrzeit = () => Math.round(root.performance.now());
    let finger = null, gesperrt = false, aus = null; // aus: ausgeschaltet, { seit, hinweis, zeit }; gesperrt: Der Finger, der das Menü öffnete, muss erst loslassen

    try {
      const e = JSON.parse(localStorage.getItem(MERKER));
      if (e && Number.isInteger(e.minute) && e.minute >= 0 && e.minute < 1440 && ARTEN[e.art]) W.setze(wecker, Boolean(e.an), e.minute, e.art);
    } catch { /* file:// oder gesperrt */ }
    const merke = () => {
      try { localStorage.setItem(MERKER, JSON.stringify({ an: wecker.an, minute: wecker.minute, art: wecker.art })); } catch { /* dann eben nicht */ }
    };

    const klingelt = () => wecker.zustand === W.ZUSTAND.KLINGELT;
    const offen = () => menue.ansicht !== M.ANSICHT.AUS;
    function stelleAb() { W.stelleAb(wecker); merke(); }
    function oeffne() {
      if (aus) return;
      ton.gibFrei();
      M.oeffne(menue, uhrzeit(), app.minute(), wecker, app.datum(), app.gestellt(), app.ort());
    }

    /** PWR 2 s: Mit gestelltem Wecker steht kurz da, dass er so nicht klingelt. Aus ist das Gerät in jedem Fall. */
    function schalteAus() {
      if (aus) return;
      app.pomodoro.beende();
      const s = schild();
      aus = { seit: uhrzeit(), hinweis: s !== null, zeit: s && !s.wach ? s.text : null };
      wecker.zustand = W.ZUSTAND.RUHT;
      wecker.probe = false;
      menue.ansicht = M.ANSICHT.AUS;
    }
    /** Wie ein Neustart: In der Weckminute klingelt er noch. */
    function schalteEin() { aus = null; wecker.letzte = -1; }

    function uebernimm() {
      const e = M.nimmErgebnis(menue);
      if (!e) return;
      if (e.ansicht === M.ANSICHT.UHR) {
        app.stelleUhr(e.minute);
        W.gestellt(wecker, e.minute);
      } else if (e.ansicht === M.ANSICHT.DATUM) {
        app.stelleDatum(e.datum);
      } else if (e.ansicht === M.ANSICHT.POMODORO) {
        app.pomodoro.uebernimm(e);
      } else if (e.ansicht === M.ANSICHT.ORT) {
        app.stelleOrt(e.ort);
      } else {
        W.setze(wecker, e.an, e.minute, e.art);
        merke();
      }
    }

    function zeiger(art, x, y) {
      if (art === M.TIPP.DRUCK) { gesperrt = false; ton.gibFrei(); }
      if (gesperrt || aus) return;
      if (klingelt()) {
        if (art === M.TIPP.DRUCK) finger = uhrzeit();
        if (art === M.TIPP.LOS && finger !== null) { W.schlummere(wecker, uhrzeit()); finger = null; }
      } else if (offen()) {
        M.beruehre(menue, art, x, y);
        uebernimm();
      }
    }

    function taste(name) {
      if (aus) return name === 'pwr' && uhrzeit() - aus.seit >= HINWEIS_MS ? schalteEin() : undefined;
      if (name === 'pwrlang') return schalteAus();
      if (klingelt()) return name === 'pwr' ? stelleAb() : W.schlummere(wecker, uhrzeit());
      if (!offen()) return name === 'boot' ? app.pomodoro.bestaetige() : undefined;
      ({ boot: M.weiter, pwr: M.waehle, bootlang: M.brichAb })[name](menue);
      return uebernimm();
    }

    /** In jedem Bild: true, wenn statt der Uhr das Menü oder der Wecker zu malen ist */
    function pflege(tag) {
      const ms = uhrzeit(), vorher = klingelt(), warAn = wecker.an;
      if (aus) {
        ton.stelle(false, 0);
        app.standfeld.textContent = 'Das Gerät ist aus. PWR kurz schaltet es ein.';
        return true;
      }
      W.stelle(wecker, app.gestellt() ? app.minute() : -1, tag, ms);
      if (wecker.an !== warAn) merke(); // „einmal“ ist mit dem ersten Ton erledigt
      if (klingelt() && !vorher) { finger = null; gesperrt = true; M.stoere(menue); }
      if (klingelt() && finger !== null && ms - finger >= HALT_MS) { stelleAb(); finger = null; gesperrt = true; }
      if (vorher && !klingelt()) M.stoere(menue);
      if (klingelt()) menue.eingabeUm = ms; // das Menü wartet dahinter
      else M.zeit(menue, ms);
      ton.stelle(klingelt(), W.pegel(ms - wecker.seit));
      const art = ARTEN[wecker.art], zeit = M.zeittext(wecker.minute);
      const stand = klingelt() ? 'Der Wecker klingelt.' : wecker.zustand === W.ZUSTAND.SCHLUMMERT ? `Der Wecker schlummert noch ${W.schlummerrest(wecker, ms)} s.`
        : wecker.an ? `Wecker: ${zeit}, ${art}.` : 'Wecker: aus.';
      if (app.standfeld.textContent !== stand) app.standfeld.textContent = stand;
      return klingelt() || offen();
    }

    function zeichne(kontext, { satz, li, takte }) {
      if (aus && aus.hinweis && uhrzeit() - aus.seit < HINWEIS_MS) Stellbild.zeichneAus(kontext, aus.zeit);
      else if (aus) { kontext.fillStyle = '#000000'; kontext.fillRect(0, 0, 640, 172); } else if (klingelt()) Weckbild.zeichne(kontext, { t: uhrzeit() - wecker.seit, minute: app.minute(), satz, li, takte });
      else Stellbild.zeichne(kontext, menue);
    }

    /** Was neben der Tafel steht: Weckzeit oder Rest des Schlummerns; null = nichts */
    function schild() {
      if (wecker.zustand === W.ZUSTAND.SCHLUMMERT) {
        const s = W.schlummerrest(wecker, uhrzeit());
        return { text: `${M.zweistellig(Math.floor(s / 60))}:${M.zweistellig(s % 60)}`, wach: true };
      }
      return wecker.an ? { text: M.zeittext(wecker.minute), wach: false } : null;
    }

    return {
      klingelt,
      belegt: () => aus !== null || klingelt() || offen(),
      oeffneMitFinger() { oeffne(); gesperrt = true; },
      oeffne,
      probiere(seit = uhrzeit()) { if (aus) return; ton.gibFrei(); W.probiere(wecker, Math.round(seit)); },
      gestellt: (minute) => W.gestellt(wecker, minute),
      zeiger, taste, pflege, zeichne, schild, wecker, menue,
    };
  }

  root.SegmentUhr.weckerapp = { verdrahte };
})(window);
