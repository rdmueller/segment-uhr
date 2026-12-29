/* Licht: Farben und Stand von Sonne und Mond je nach Uhrzeit. Nur Werte und nur ganze Zahlen, damit Browser und ESP32
   dieselben Farben treffen. Anteile stehen in Promille. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;

  /** ton = Farbe des Lichts, kraft = Tönung der Figuren, bahn und staerke = Lichtbahnen. */
  const NACHT = { name: 'Nacht', oben: '#04060f', unten: '#0b1228', boden: '#141a2b', kante: '#2b3654', leer: '#10172a', lager: '#4d5872', ton: '#20306a', kraft: 340, bahn: '#5a78c0', staerke: 90, sterne: 1000 };
  /** Stufen mit Beginn in Minuten. Dazwischen wird weich gemischt. */
  const STUFEN = [
    { ab: 0, ...NACHT },
    { ab: 300, ...NACHT },
    { ab: 375, name: 'Morgengrauen', oben: '#131a3c', unten: '#4a3560', boden: '#29263d', kante: '#5a4a70', leer: '#1f2140', lager: '#6b6a88', ton: '#4a3a80', kraft: 220, bahn: '#c07a90', staerke: 80, sterne: 350 },
    { ab: 435, name: 'Sonnenaufgang', oben: '#2a2f62', unten: '#b0583f', boden: '#4a332f', kante: '#a8684a', leer: '#33294c', lager: '#a08a88', ton: '#ff8a4a', kraft: 180, bahn: '#ffb060', staerke: 260, sterne: 0 },
    { ab: 540, name: 'Vormittag', oben: '#1d4a7c', unten: '#3f7da6', boden: '#35503f', kante: '#6f9a6a', leer: '#1d4668', lager: '#a3b2c2', ton: '#ffe0a0', kraft: 80, bahn: '#ffe9b0', staerke: 180, sterne: 0 },
    { ab: 720, name: 'Mittag', oben: '#1f5c96', unten: '#4a90ba', boden: '#3d6044', kante: '#84b478', leer: '#205680', lager: '#b4c2d0', ton: '#ffffff', kraft: 40, bahn: '#fff6d0', staerke: 220, sterne: 0 },
    { ab: 900, name: 'Nachmittag', oben: '#1f4f84', unten: '#5a86a0', boden: '#42563c', kante: '#8f9c62', leer: '#214a70', lager: '#b0b4b8', ton: '#ffd080', kraft: 100, bahn: '#ffdc90', staerke: 200, sterne: 0 },
    { ab: 1050, name: 'Goldene Stunde', oben: '#34416e', unten: '#b8733c', boden: '#56402c', kante: '#b88448', leer: '#3a3650', lager: '#b09a80', ton: '#ffa040', kraft: 220, bahn: '#ffc060', staerke: 340, sterne: 0 },
    { ab: 1140, name: 'Sonnenuntergang', oben: '#241f4e', unten: '#a03c44', boden: '#3c2533', kante: '#8c4a54', leer: '#2c2040', lager: '#8a7080', ton: '#e8504a', kraft: 220, bahn: '#ff7a50', staerke: 240, sterne: 100 },
    { ab: 1215, name: 'Blaue Stunde', oben: '#0c1536', unten: '#28407a', boden: '#1c2440', kante: '#40548a', leer: '#142048', lager: '#5e6c90', ton: '#3050b0', kraft: 260, bahn: '#6a8ad0', staerke: 80, sterne: 500 },
    { ab: 1320, ...NACHT },
  ];
  /** Solange die Uhr nicht gestellt ist: ruhiger dunkler Grund ohne Gestirne und ohne Tönung. */
  const NEUTRAL = { oben: '#0a0d14', unten: '#0a0d14', boden: '#2a3140', kante: '#4a566c', leer: '#171c27', lager: '#7c8798', ton: '#000000', kraft: 0, bahn: '#0a0d14', staerke: 0, sterne: 0 };

  const TAG = 1440, AUF = 405, UNTER = 1185, BAND = 8;
  /** In den ersten und letzten Minuten steht das Gestirn hinter dem Boden, damit Sonne und Mond nicht hereinspringen. */
  const SINK_MIN = 20, SINK_PX = 32;

  const teile = (a, b) => Math.trunc(a / b);
  /** Wert zwischen a und b beim Anteil p von n, gerundet. */
  const zwischen = (a, b, p, n) => teile(a * (n - p) + b * p + teile(n, 2), n);
  const speicher = new Map();
  /** Mischt zwei Farben; p von n Teilen kommen aus b. */
  function mische(a, b, p, n = 1000) {
    const schluessel = `${a}${b}${p}/${n}`;
    let farbe = speicher.get(schluessel);
    if (!farbe) {
      farbe = '#' + [1, 3, 5].map((i) => zwischen(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), p, n)
        .toString(16).padStart(2, '0')).join('');
      if (speicher.size > 20000) speicher.clear();
      speicher.set(schluessel, farbe);
    }
    return farbe;
  }
  const mischeWert = (a, b, p, n) => (typeof a === 'number' ? zwischen(a, b, p, n) : mische(a, b, p, n));

  /** Farben zu einer ganzen Minute des Tages. grau = Anteil der neutralen Stufe, 1000 = Uhr nicht gestellt. */
  function fuer(minute, grau = 0) {
    let i = STUFEN.length - 1;
    while (STUFEN[i].ab > minute) i--;
    const a = STUFEN[i], b = STUFEN[(i + 1) % STUFEN.length], n = (b.ab || TAG) - a.ab, p = minute - a.ab;
    const l = { minute, grau, name: grau >= 500 ? 'Neutral' : (p * 2 < n ? a : b).name };
    for (const k of Object.keys(NEUTRAL)) l[k] = mischeWert(mischeWert(a[k], b[k], p, n), NEUTRAL[k], grau, 1000);
    return l;
  }

  /**
   * Sonne zieht tagsüber, der Mond nachts in einem Bogen von links nach rechts. rand = 0 beim Auf- und Untergang, bald
   * danach 1000; (lauf, dauer) = zurückgelegter Teil des Bogens; hoehe = Sinus des Bogens in Promille
   */
  function gestirn(minute) {
    const tag = minute >= AUF && minute < UNTER, dauer = tag ? UNTER - AUF : TAG - UNTER + AUF;
    const lauf = tag ? minute - AUF : (minute - UNTER + TAG) % TAG, k = lauf * (dauer - lauf);
    const hoehe = teile(16000 * k, 5 * dauer * dauer - 4 * k); // Sinus nach Bhaskara, auf 0,2 % genau
    const vomRand = Math.min(lauf, dauer - lauf), sinkt = Math.max(0, SINK_MIN - vomRand);
    return {
      tag, lauf, dauer, hoehe,
      x: 45 + teile(lauf * 550 + teile(dauer, 2), dauer),
      y: 158 - teile((tag ? 128 : 122) * hoehe + 500, 1000) + teile(sinkt * SINK_PX, SINK_MIN),
      rand: Math.min(1000, teile(vomRand * 14000, dauer)),
    };
  }

  /** Himmelsfarbe in der Zeile y (0 bis zum Boden). */
  const himmel = (l, y) => mische(l.oben, l.unten, y, G.BODEN_Y);
  /** Der Himmel besteht aus Streifen von BAND Zeilen. */
  const streifen = (y) => y - y % BAND;

  /** Nachts etwas gedämpfte Ziffern, damit sie nicht blenden. */
  const ziffer = (l, farbe) => mische(farbe, '#04060f', teile(l.sterne * 22, 100));

  /** Hintergrund, mit dem sich die Klone mischen: der Himmel an ihrem Arbeitsplatz. */
  const grund = (l) => himmel(l, 96);

  /** Helligkeit einer Farbe in Promille. */
  function helligkeit(farbe) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(farbe.slice(i, i + 2), 16));
    return teile(r * 299 + g * 587 + b * 114, 255);
  }

  /**
   * Der Energiestrom in der Zeile y: ein Hauch der Energiefarbe über dem Himmel, bei hellem Himmel etwas mehr, damit er
   * sichtbar bleibt. energie = Farbe, punkt = Lichtpunkt statt Linie
   */
  function strom(l, y, energie, punkt) {
    const h = himmel(l, streifen(Math.min(y, G.BODEN_Y - 1)));
    return mische(h, energie, (punkt ? 420 : 170) + teile(helligkeit(h) * (punkt ? 80 : 50), 100));
  }

  const api = { STUFEN, AUF, UNTER, BAND, mische, fuer, gestirn, himmel, streifen, ziffer, grund, strom, helligkeit };
  if (knoten) module.exports = api;
  else root.SegmentUhr.licht = api;
})(typeof window !== 'undefined' ? window : globalThis);
