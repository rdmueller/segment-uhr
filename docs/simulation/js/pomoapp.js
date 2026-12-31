/* Pomoapp: verdrahtet den Pomodoro-Timer mit Menü, Tippen, BOOT, WebAudio und localStorage. In der Firmware macht das pomolauf.cpp. */
(function (root) {
  'use strict';
  const { pomodoro: P, baubild: Bild, pomoton: Ton, weckton: { RATE }, stellen: { KNOPF, ANSICHT, stellePomodoro } } = root.SegmentUhr;
  const MERKER = 'segment-uhr-pomodoro', PHASEN = ['aus', 'Arbeit', 'Pause', 'lange Pause', 'wartet auf Tippen oder BOOT'];

  /** app: { standfeld } */
  function verdrahte(app) {
    const timer = P.erzeuge(), raffer = P.erzeugeRaffer(), uhrzeit = () => Math.round(root.performance.now());
    let ctx = null;
    try {
      const e = JSON.parse(localStorage.getItem(MERKER));
      if (e) {
        P.stelleEin(timer, Number(e.arbeit), Number(e.pause));
        P.setzeBau(timer, Number(e.bauwerk));
      }
    } catch { /* file:// oder gesperrt */ }

    let gemerkt = timer.bauwerk;
    function merke() {
      gemerkt = timer.bauwerk;
      try { localStorage.setItem(MERKER, JSON.stringify({ arbeit: timer.arbeit, pause: timer.pause, bauwerk: gemerkt })); } catch { /* dann eben nicht */ }
    }
    /** Was im Bild ist: die Vorführung vor dem echten Timer */
    const gezeigt = () => P.stand(raffer.p.phase === P.PHASE.AUS ? timer : raffer.p);

    /** Browser geben Ton erst nach einem Klick frei. */
    function gibFrei() {
      const Kontext = root.AudioContext || root.webkitAudioContext;
      if (!ctx && Kontext) ctx = new Kontext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    }
    /** wertVon(n) = Abtastwert, ms = Länge */
    function spieleKurz(wertVon, ms) {
      if (!ctx || ctx.state !== 'running') return undefined;
      const n = RATE * ms / 1000, puffer = ctx.createBuffer(1, n, RATE), daten = puffer.getChannelData(0), quelle = ctx.createBufferSource();
      for (let i = 0; i < n; i++) daten[i] = wertVon(i) / 32768;
      quelle.buffer = puffer;
      quelle.connect(ctx.destination);
      quelle.start();
      return quelle;
    }
    const spiele = (ereignis) => spieleKurz((n) => Ton.wert(ereignis, n), Ton.LAENGE_MS);

    /** Was im Menü gewählt wurde */
    function uebernimm({ tat, arbeit, pause }) {
      gibFrei();
      if (tat === KNOPF.STARTEN) {
        P.stelleEin(timer, arbeit, pause);
        merke();
        P.starte(timer, uhrzeit());
      }
      if (tat === KNOPF.ANHALTEN) P.halteAn(timer);
      if (tat === KNOPF.WEITER) P.weiter(timer, uhrzeit());
      if (tat === KNOPF.BEENDEN) P.beende(timer);
    }

    /** In jedem Bild, auch hinter Menü und Wecker. vorspulen = so viele ms mehr sind vergangen */
    function pflege(menue, klingelt, vorspulen = 0) {
      if (vorspulen > 0) timer.um = (timer.um - vorspulen) >>> 0;
      P.stelle(timer, uhrzeit());
      const e = P.nimmEreignis(timer);
      P.stelleRaffer(raffer, uhrzeit());
      if (timer.bauwerk !== gemerkt) merke();
      if (e !== P.EREIGNIS.KEINS && !klingelt) spiele(e);
      stellePomodoro(menue, P.stand(timer), timer.arbeit, timer.pause);
      const s = P.stand(timer), text = `Pomodoro: ${PHASEN[s.phase]}${s.haelt ? ', angehalten' : ''}${s.phase === P.PHASE.AUS ? '' : `, Runde ${s.runde} von ${P.RUNDEN}`}.`;
      if (app.standfeld.textContent !== text) app.standfeld.textContent = text;
    }

    return {
      ANSICHT: ANSICHT.POMODORO, timer, uebernimm, pflege, gibFrei, spieleKurz, beende: () => P.beende(timer),
      bestaetige() { gibFrei(); return P.bestaetige(timer, uhrzeit()); },
      /** Ist statt der Uhr die Baustelle zu zeigen? */
      baut: () => gezeigt().phase !== P.PHASE.AUS,
      haelt: () => gezeigt().haelt,
      zeichne(kontext, li, wechsel, minute) { Bild.zeichne(kontext, gezeigt(), li, wechsel, minute, uhrzeit()); },
      raffe() { if (raffer.p.phase === P.PHASE.AUS) P.starteRaffer(raffer, uhrzeit(), timer.bauwerk); else P.beende(raffer.p); },
      waehleBau(bauwerk) { P.setzeBau(timer, bauwerk); P.setzeBau(raffer.p, bauwerk); merke(); },
    };
  }

  root.SegmentUhr.pomoapp = { verdrahte };
})(window);
