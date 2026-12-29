/* Verdrahtung: Zeitquelle, Bedienelemente, Bildschleife. */
(function () {
  'use strict';
  const { automat: A, uhrwerk: U, zeichner: Z, licht: L, lichtlauf: Lauf, schwaeche: Schwaeche,
    wischen: Wischen, wechsel: Wechsel, figurensatz: Satz, stellen: Stellen, wecker: Wecker, weckerapp: Weckerapp,
    kalender: K, orte: Orte, sonne: Sonne, mond: Mond } = window.SegmentUhr;
  const display = document.getElementById('display'), kontext = display.getContext('2d');
  const figurKnopf = document.getElementById('figur'), parameter = new URLSearchParams(location.search);
  const quellen = document.querySelectorAll('[data-quelle]');
  const tempi = document.querySelectorAll('[data-tempo]');
  const MINUTE_MS = 60000, TAG_MS = 1440 * MINUTE_MS;
  /** Szenarien starten so früh vor dem Umbau, dass die ganze Anfahrt des Transporters zu sehen ist. */
  const VORLAUF_MS = 3000;

  const feld = document.getElementById('zielzeit'), regler = document.getElementById('regler');
  const stufe = document.getElementById('stufe'), raffer = document.getElementById('raffer');

  /** false zeigt die Vorführung, die am Gerät läuft, bis die Uhr gestellt ist (?ungestellt) */
  let gestellt = !parameter.has('ungestellt');
  let tempo = 1, szenario = null, uhr, werk, letztesBild = 0, jetzt = 0;
  const lauf = Lauf.erzeuge();
  const schwachAn = document.getElementById('schwach-an'), schwachRegler = document.getElementById('schwach-chance');
  const schwachWert = document.getElementById('schwach-wert'), schwachStand = document.getElementById('schwach-stand');

  // --- Figur wählen ---
  const MERKER = 'segment-uhr-figur', ORT_MERKER = 'segment-uhr-ort';
  function gemerkt(merker) { try { return localStorage.getItem(merker); } catch { return null; } } // file:// oder gesperrt
  function merke(merker, name) { try { localStorage.setItem(merker, name); } catch { /* dann eben nicht */ } }

  const wechsel = Wechsel.erzeuge(Satz.nummer(parameter.get('figur') || gemerkt(MERKER)));

  // --- Datum und Ort ---
  const datumsfeld = document.getElementById('datum'), ortswahl = document.getElementById('ort'), himmelsstand = document.getElementById('himmelsstand');
  Orte.ORTE.forEach((o) => ortswahl.add(new Option(o.name)));
  let ort = [parameter.get('ort'), gemerkt(ORT_MERKER)].map(Orte.finde).find((n) => n >= 0);
  if (ort === undefined) ort = Orte.VORGABE;
  /** Tage zwischen dem Datum des Rechners und dem der Uhr in Echtzeit; null = Datum unbekannt */
  let versatz = gestellt ? 0 : null;
  const systemtage = () => { const d = new Date(); return K.tageVon({ jahr: d.getFullYear(), monat: d.getMonth() + 1, tag: d.getDate() }); };
  /** Datum der Uhr als Tage seit dem 1.1.2000 oder null. Ein Szenario zählt ab seinem eigenen Tag, die Echtzeit bleibt davon unberührt. */
  const heute = () => (versatz === null ? null : szenario ? szenario.tag + Math.floor(szenario.ms / TAG_MS) : versatz + systemtage());
  function setzeTage(tage) {
    versatz = tage === null ? null : tage - systemtage();
    if (szenario && tage !== null) szenario.tag = tage - Math.floor(szenario.ms / TAG_MS);
  }
  /** Die Uhr läuft ab ms (Zeit seit Mitternacht) am selben Datum weiter; tageswechsel = -1 oder 1 beim Stellen über Mitternacht */
  function beginneSzenario(ms, tageswechsel = 0) { szenario = { ms, tag: heute() + tageswechsel }; }
  function setzeOrt(nummer) {
    ort = nummer;
    ortswahl.selectedIndex = ort;
    merke(ORT_MERKER, Orte.ORTE[ort].name);
  }
  let himmelstag = L.FEST, himmelstagZu = '';
  /** Sonne und Mond rechnet die Uhr nur neu, wenn Datum oder Ort wechseln. */
  function pflegeHimmelstag() {
    const tage = heute(), zu = `${tage}/${ort}`;
    if (zu === himmelstagZu) return;
    himmelstagZu = zu;
    if (document.activeElement !== datumsfeld) datumsfeld.value = tage === null ? '' : K.alsText(tage);
    if (tage === null) {
      himmelstag = L.FEST;
      himmelsstand.textContent = 'Datum unbekannt: Das Licht folgt festen Zeiten, Sonne von 6:45 bis 19:45 Uhr.';
      return;
    }
    const z = Sonne.zeiten(tage, Orte.ORTE[ort]);
    himmelstag = L.himmelstag(z.auf, z.unter, Mond.winkel(tage));
    himmelsstand.textContent = `${Orte.ORTE[ort].name}: Sonne von ${alsText(z.auf)} bis ${alsText(z.unter)} Uhr. Mond: ${Mond.NAMEN[Mond.phase(tage)]}, ${Math.round(L.mondschein(himmelstag.mond) / 10)} % beleuchtet.`;
  }
  ortswahl.addEventListener('change', () => setzeOrt(ortswahl.selectedIndex));
  datumsfeld.addEventListener('change', () => {
    const d = K.lies(datumsfeld.value);
    if (d || !datumsfeld.value) setzeTage(d && K.tageVon(d));
  });
  document.querySelectorAll('[data-datum]').forEach((k) => k.addEventListener('click', () => {
    setzeTage(k.dataset.datum === 'heute' ? systemtage() : k.dataset.datum ? K.tageVon(K.lies(k.dataset.datum)) : null);
  }));

  /** richtung = 1 nach rechts, -1 nach links */
  function wische(richtung) {
    Wechsel.wische(wechsel, richtung);
    merke(MERKER, Satz.SAETZE[Wechsel.endlich(wechsel)].name);
  }

  let strich = null;
  /** Ort des Zeigers in Bildpunkten der Uhr */
  const punkt = (e) => {
    const r = display.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * display.width / r.width), Math.round((e.clientY - r.top) * display.height / r.height), Math.round(e.timeStamp)];
  };
  display.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    display.setPointerCapture(e.pointerId); // Der Strich darf neben dem Bild enden.
    if (geraet.belegt()) return geraet.zeiger(Stellen.TIPP.DRUCK, ...punkt(e));
    strich = Wischen.beginne(...punkt(e));
  });
  display.addEventListener('pointermove', (e) => {
    if (!e.isPrimary || !display.hasPointerCapture(e.pointerId)) return;
    if (strich) Wischen.bewege(strich, ...punkt(e));
    else geraet.zeiger(Stellen.TIPP.ZIEHT, ...punkt(e));
  });
  display.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    if (!strich) return geraet.zeiger(Stellen.TIPP.LOS, ...punkt(e));
    Wischen.bewege(strich, ...punkt(e));
    const richtung = Wischen.erkenne(strich, false);
    strich = null;
    if (richtung) wische(richtung);
  });
  display.addEventListener('pointercancel', () => { strich = null; Stellen.stoere(geraet.menue); });
  figurKnopf.addEventListener('click', () => wische(1));

  /** Überträgt Schalter und Regler auf die laufende Uhr und nennt den Stand. */
  function stelleSchwaeche() {
    A.schalteSchwaeche(uhr, schwachAn.checked);
    uhr.schwachChance = Number(schwachRegler.value);
    schwachWert.textContent = `${uhr.schwachChance} %`;
    for (const stufe of [1, 2]) {
      uhr.merkChance[stufe] = Number(document.getElementById(`merk-${stufe}`).value);
      document.getElementById(`merk-wert-${stufe}`).textContent = `${uhr.merkChance[stufe]} %`;
    }
    const n = [0, 0, 0, 0];
    uhr.schwach.flat().forEach((r) => n[Schwaeche.stufe(r)]++);
    const text = `Dunkler: Stufe 1: ${n[1]}, Stufe 2: ${n[2]}, Stufe 3: ${n[3]}; davon bemerkt: ${Schwaeche.zaehleBemerkte(uhr)}`;
    if (schwachStand.textContent !== text) schwachStand.textContent = text;
  }

  const minuteLokal = (ms) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
  const minuteVirtuell = (ms) => Math.floor(ms / MINUTE_MS) % 1440;

  /** Zeitzonen verschieben nur Minuten, die Sekunde ist überall gleich. */
  const sekundeVon = (ms) => Math.floor(ms / 1000) % 60;
  const minuteJetzt = () => (szenario ? minuteVirtuell : minuteLokal)(jetzt);
  const alsText = (minute) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

  function stelleLicht(vergangenMs) {
    pflegeHimmelstag();
    Lauf.stelle(lauf, gestellt ? minuteJetzt() * MINUTE_MS + Math.floor(jetzt) % MINUTE_MS : -1, Math.max(0, Math.round(vergangenMs)));
    const minute = Lauf.minute(lauf), text = `Licht: ${L.fuer(minute, 0, himmelstag).name}, ${alsText(minute)} Uhr`;
    regler.value = lauf.probe === Lauf.PROBE.FEST ? Math.floor(lauf.probeMs / MINUTE_MS) : minute;
    if (stufe.textContent !== text) stufe.textContent = text;
  }
  function stelleProbe(probe, tagMs) {
    Lauf.stelleProbe(lauf, probe, tagMs);
    raffer.setAttribute('aria-pressed', String(probe === Lauf.PROBE.RAFFER));
  }

  /** Baut von der gezeigten Zeit auf die gewünschte um, das Licht wandert mit. */
  function wechsleZu(text) {
    if (!/^\d\d:\d\d/.test(text)) return;
    const [h, m] = text.split(':').map(Number);
    stelleProbe(Lauf.PROBE.AUS);
    feld.value = text;
    beginneSzenario((h * 60 + m) * MINUTE_MS);
    werk = U.erzeuge(szenario.ms);
    markiere(quellen, null);
    springe();
  }

  // --- Uhr stellen und Wecker ---
  const geraet = Weckerapp.verdrahte({
    minute: minuteJetzt,
    gestellt: () => gestellt,
    datum: () => (versatz === null ? null : K.datumVon(heute())),
    ort: () => ort,
    stelleDatum(datum) { setzeTage(K.tageVon(datum)); },
    stelleOrt: setzeOrt,
    standfeld: document.getElementById('wecker-stand'),
    stelleUhr(minute) {
      const tageswechsel = gestellt ? K.tageswechsel(minuteJetzt() * MINUTE_MS, minute * MINUTE_MS) : 0;
      gestellt = true;
      stelleProbe(Lauf.PROBE.AUS);
      beginneSzenario(minute * MINUTE_MS, tageswechsel);
      jetzt = szenario.ms;
      werk = U.erzeuge(szenario.ms);
      markiere(quellen, null);
    },
  });
  /** Die Zeitquelle springt: Dabei klingelt nichts. */
  function springe() { stelle(0); geraet.gestellt(minuteJetzt()); }
  document.querySelectorAll('[data-taste]').forEach((k) => k.addEventListener('click', () => geraet.taste(k.dataset.taste)));
  document.getElementById('menue').addEventListener('click', () => geraet.oeffne());
  document.getElementById('wecker-probe').addEventListener('click', () => geraet.probiere());

  /** Zwischen zwei Takten rechnet der Zeichner weiter, sonst ruckelt es, wenn Bild- und Taktrate nicht zusammenpassen. */
  function zeichne() {
    stelleSchwaeche();
    uhr.satz = wechsel.satz;
    const titel = `Figur: ${Satz.SAETZE[Wechsel.endlich(wechsel)].titel}`;
    if (figurKnopf.textContent !== titel) figurKnopf.textContent = titel;
    const li = L.fuer(Lauf.minute(lauf), lauf.grau, himmelstag);
    if (geraet.pflege(versatz === null ? -1 : K.wochentag(heute()))) return geraet.zeichne(kontext, { satz: Wechsel.endlich(wechsel), li, takte: uhr.takte });
    const rest = Math.floor((jetzt - werk.zuletzt) * (szenario ? 1 : tempo));
    Z.zeichne(kontext, uhr, minuteJetzt(), sekundeVon(jetzt), Math.max(0, Math.min(A.TAKT_MS - 1, rest)),
      li, wechsel, geraet.schild(), gestellt);
    return undefined;
  }

  function markiere(knoepfe, aktiv) {
    knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === aktiv)));
  }

  function starteSzenario(text) {
    const [h, m] = text.split(':').map(Number);
    const minute = h * 60 + m;
    uhr = A.erzeuge(minute);
    const dauer = A.umbauMs(uhr, (minute + 1) % 1440);
    beginneSzenario((minute + 1) * MINUTE_MS - dauer / 2 - VORLAUF_MS);
    werk = U.erzeuge(szenario.ms);
  }

  function starteEchtzeit() {
    // Magister Nibble baut von der Szenario-Anzeige auf die echte Zeit um.
    szenario = null;
    if (!uhr) uhr = A.erzeuge(minuteLokal(Date.now()));
    werk = U.erzeuge(Date.now());
  }

  /** Im Szenario läuft die ganze Uhr schneller, in Echtzeit nur die Figur. */
  function stelle(vergangenMs) {
    if (szenario) {
      szenario.ms += vergangenMs * tempo;
      jetzt = szenario.ms;
      U.stelle(werk, uhr, jetzt, 1, minuteVirtuell);
    } else {
      jetzt = Date.now();
      U.stelle(werk, uhr, jetzt, tempo, minuteLokal);
    }
  }

  function bild(zeitpunkt) {
    if (strich && Wischen.haelt(strich, Math.round(performance.now()))) {
      strich = null;
      geraet.oeffneMitFinger();
    }
    stelle(zeitpunkt - letztesBild);
    Wechsel.stelle(wechsel, Math.max(0, Math.round(zeitpunkt - letztesBild)));
    stelleLicht(zeitpunkt - letztesBild);
    letztesBild = zeitpunkt;
    zeichne();
    requestAnimationFrame(bild);
  }

  quellen.forEach((k) => k.addEventListener('click', () => {
    markiere(quellen, k);
    stelleProbe(Lauf.PROBE.AUS);
    if (k.dataset.quelle === 'echt') starteEchtzeit();
    else starteSzenario(k.dataset.quelle);
    springe();
  }));
  document.getElementById('schwach-jetzt').addEventListener('click', () => A.dunkleJetzt(uhr, 50));
  document.getElementById('schwach-raffer').addEventListener('click', () => {
    beginneSzenario(minuteJetzt() * MINUTE_MS + Math.floor(jetzt) % MINUTE_MS);
    werk = U.erzeuge(szenario.ms);
    markiere(quellen, null);
    tempo = 8;
    markiere(tempi, [...tempi].find((k) => k.dataset.tempo === '8'));
  });
  tempi.forEach((k) => k.addEventListener('click', () => {
    markiere(tempi, k);
    tempo = Number(k.dataset.tempo);
  }));

  document.getElementById('wechsel').addEventListener('submit', (e) => { e.preventDefault(); wechsleZu(feld.value); });
  document.querySelectorAll('[data-zu]').forEach((k) => k.addEventListener('click', () => wechsleZu(k.dataset.zu)));
  regler.addEventListener('input', () => stelleProbe(Lauf.PROBE.FEST, regler.value * MINUTE_MS));
  raffer.addEventListener('click', () => stelleProbe(lauf.probe === Lauf.PROBE.RAFFER ? Lauf.PROBE.AUS : Lauf.PROBE.RAFFER));

  // Standbild für Screenshots: ?szenario=09:59&nach=12000 (ms nach dem Start), optional &licht=17:30 und &schwach=50,50 (Chance je Minute Abdunkeln vorab)
  // &wecker=07:30 stellt den Wecker (nicht gespeichert), &menue=uhr, datum, wecker oder ort öffnet das Menü, &klingeln=2400 zeigt den Wecker 2400 ms nach dem ersten Ton
  // &datum=2027-06-21 und &ort=Hamburg stellen Sonne und Mond, auch ohne nach; &datum= lässt das Datum unbekannt
  // &figur=bau zeigt den Bauarbeiter, &wisch=250 friert den Wechsel nach 250 ms ein, &ungestellt zeigt die Uhr, bevor sie jemand stellt, &aus den Hinweis vor dem Ausschalten
  if (parameter.has('szenario')) {
    starteSzenario(parameter.get('szenario'));
    markiere(quellen, [...quellen].find((k) => k.dataset.quelle === parameter.get('szenario')));
  } else {
    starteEchtzeit();
  }
  if (parameter.has('datum')) setzeTage(K.lies(parameter.get('datum')) && K.tageVon(K.lies(parameter.get('datum'))));
  ortswahl.selectedIndex = ort;
  if (parameter.has('wecker')) {
    const [h, m] = parameter.get('wecker').split(':').map(Number);
    Wecker.setze(geraet.wecker, true, h * 60 + m, Wecker.ART.TAEGLICH);
  }
  if (parameter.has('nach')) {
    uhr.satz = wechsel.satz;
    if (parameter.has('geste')) {
      uhr.phase = A.PHASE.GESTE;
      uhr.geste = A.GESTEN.findIndex((g) => g.name === parameter.get('geste'));
      uhr.schwebeMs = A.GESTEN[uhr.geste].sitzt ? A.SCHWEBE_MS : 0;
    }
    stelleSchwaeche();
    (parameter.get('schwach') || '').split(',').filter(Boolean).forEach((chance) => A.dunkleJetzt(uhr, Number(chance)));
    for (let rest = Number(parameter.get('nach')); rest > 0; rest -= 1000) stelle(Math.min(rest, 1000));
    if (parameter.has('licht')) {
      const [h, m] = parameter.get('licht').split(':').map(Number);
      stelleProbe(Lauf.PROBE.FEST, (h * 60 + m) * MINUTE_MS);
    }
    stelleLicht(0);
    if (parameter.has('wisch')) {
      Wechsel.wische(wechsel, 1);
      Wechsel.stelle(wechsel, Number(parameter.get('wisch')));
    }
    if (parameter.has('menue')) {
      geraet.oeffne();
      const knopf = { uhr: Stellen.KNOPF.UHR, datum: Stellen.KNOPF.DATUM, wecker: Stellen.KNOPF.WECKER, ort: Stellen.KNOPF.ORT }[parameter.get('menue')];
      while (knopf && Stellen.knoepfe(geraet.menue)[geraet.menue.fokus].kennung !== knopf) Stellen.weiter(geraet.menue);
      if (knopf) Stellen.waehle(geraet.menue);
    }
    if (parameter.has('klingeln')) geraet.probiere(performance.now() - Number(parameter.get('klingeln')));
    if (parameter.has('aus')) geraet.taste('pwrlang');
    zeichne();
  } else {
    letztesBild = performance.now();
    requestAnimationFrame(bild);
  }
})();
