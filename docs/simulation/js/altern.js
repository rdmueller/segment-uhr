/* Altern: Ab und zu wird ein leuchtendes Segment alt und flackert wie eine alte Leuchtröhre. Es ist immer höchstens eines. Getauscht
   wird es erst, wenn man annehmen darf, dass jemand das Flackern gesehen hat. Hier stehen alle Regeln und Zahlen. */
(function (root) {
  'use strict';
  const knoten = typeof module !== 'undefined';
  const G = knoten ? require('./geometrie.js') : root.SegmentUhr.geometrie;

  // --- Stellschrauben (gleich lautend in altern.h) ---
  /** Nach einem Tausch vergehen so viele Minuten, bis das nächste Segment alt wird: mindestens, dazu gewürfelt bis zu. */
  const NEU_MIN = 45, NEU_STREUT = 61;
  /** Alt wird nur, was noch so viele Minuten in seiner Ziffer leuchtet. Sonst wäre es weg, ehe es jemand sieht. */
  const BLEIBT_MIN = 30;
  /** So lange bleibt ein ungesehenes im Lager alt, danach darf ein anderes altern. */
  const LAGER_MIN = 60;
  /** Am Tag schaut jemand hin (Minute des Tages, von einschließlich, bis ausschließlich). Nachts altert und zählt nichts. */
  const TAG_VON = 7 * 60, TAG_BIS = 22 * 60;
  /** So viel bleibt während eines Aussetzers von der Farbe, in Promille; der Rest ist die eines ausgeschalteten. Nachts gedämpft. */
  const AUS_TAG = 300, AUS_NACHT = 750;
  /** Ruhe zwischen zwei Anfällen, dazu gewürfelt bis zu; ebenso beim Vorführen */
  const PAUSE_MS = 20000, PAUSE_STREUT = 40000, SCHAU_MS = 2000, SCHAU_STREUT = 1000;
  /** Von Beginn zu Beginn zweier Aussetzer mindestens so lange: nie mehr als drei in einer Sekunde. */
  const FOLGE_MS = 340, FOLGE_STREUT = 100, AUS_MS = 40, AUS_STREUT = 80;
  /** Gesehen: so viele Anfälle über so lange sichtbare Zeit, oder so viele, während jemand da war, oder so viele beim Vorführen */
  const GENUG = 10, SICHT_MS = 600000, GENUG_DA = 3, GENUG_SCHAU = 3;
  /** So lange nach einer Berührung oder Bewegung gilt jemand als da. */
  const DA_MS = 60000;

  const TAKT_MS = 20;
  const WO = { KEINS: 0, ZIFFER: 1, FLUG: 2, LAGER: 3 };

  /** Eigener Zufall mit Startwert, damit die Gesten davon unberührt bleiben; xorshift32 wie auf dem ESP. */
  function wuerfle(u, n) {
    let z = u.alterZufall | 0;
    z ^= z << 13; z ^= z >>> 17; z ^= z << 5;
    u.alterZufall = z;
    return (z >>> 0) % n;
  }
  /** ab ms, dazu gewürfelt bis streut, in ganzen Takten */
  const dauer = (u, ab, streut) => ab + TAKT_MS * wuerfle(u, streut / TAKT_MS + 1);

  const istTag = (minute) => minute >= TAG_VON && minute < TAG_BIS;
  /** Genug gesehen, um es zu tauschen? */
  const istReif = (u) => (u.schau ? u.gezeigt >= GENUG_SCHAU : (u.gesehen >= GENUG && u.sichtMs >= SICHT_MS) || u.gesehenDa >= GENUG_DA);

  /** Vergisst das alte Segment; ab jetzt ist wieder jedes neu. */
  function heile(u) {
    u.alt = { wo: WO.KEINS, ziffer: 0, segment: 0, platz: 0 };
    u.altInMin = NEU_MIN + wuerfle(u, NEU_STREUT);
    u.helle = 1000;
    u.anfall = [];
    u.anfallMs = u.pauseMs = u.lagerMin = 0;
    u.gesehen = u.gesehenDa = u.sichtMs = u.gezeigt = 0;
    u.schau = u.gemerkt = u.gleich = false;
  }

  /** Macht eines der Segmente alt, die noch lange genug leuchten. false = es gibt keines */
  function waehle(u) {
    const bleibt = u.masken.slice();
    for (let m = 0; m <= BLEIBT_MIN; m++) G.maskenFuer((u.ziel + m) % 1440).forEach((maske, z) => { bleibt[z] &= maske; });
    const n = G.zaehleSegmente(bleibt);
    if (n === 0) return false;
    let k = wuerfle(u, n);
    for (let z = 0; z < 4; z++) for (let s = 0; s < 7; s++) {
      if (bleibt[z] & (1 << s) && k-- === 0) Object.assign(u.alt, { wo: WO.ZIFFER, ziffer: z, segment: s });
    }
    u.pauseMs = dauer(u, PAUSE_MS, PAUSE_STREUT);
    return true;
  }

  /** Eine Minute vergeht, nach jedem Umbau. */
  function vergeheMinute(u) {
    if (!u.flackernAn || u.ruht) return;
    if (u.alt.wo === WO.LAGER && ++u.lagerMin >= LAGER_MIN) return heile(u);
    if (u.alt.wo !== WO.KEINS || !istTag(u.ziel)) return;
    if (u.altInMin > 0) u.altInMin--;
    if (u.altInMin === 0) waehle(u);
  }

  /** Jemand berührt oder bewegt das Gerät: Was jetzt flackert, wird eher gesehen. */
  function bemerkeNutzer(u) { u.daMs = DA_MS; }

  function beginneAnfall(u) {
    const n = 2 + wuerfle(u, 2);
    u.anfall = [];
    for (let i = 0, ab = 0; i < n; i++, ab += dauer(u, FOLGE_MS, FOLGE_STREUT)) u.anfall.push({ ab, bis: ab + dauer(u, AUS_MS, AUS_STREUT) });
    u.anfallMs = 0;
    u.anfallSichtbar = true;
  }

  function beendeAnfall(u) {
    u.anfall = [];
    u.helle = 1000;
    u.pauseMs = u.schau ? dauer(u, SCHAU_MS, SCHAU_STREUT) : dauer(u, PAUSE_MS, PAUSE_STREUT);
  }

  /** Ein Takt. ruhig = kein Umbau und kein Tausch, nur dann flackert es. */
  function flackere(u, ruhig) {
    u.daMs = Math.max(0, u.daMs - TAKT_MS);
    if (u.alt.wo !== WO.ZIFFER) return;
    if (u.ruht) { // Statt der Uhr ist die Baustelle im Bild: Alles bleibt, wie es war.
      if (u.anfall.length > 0) beendeAnfall(u);
      return;
    }
    const zaehlt = u.sichtbar && !u.nachgeholt && istTag(u.ziel);
    if (zaehlt && u.gesehen > 0) u.sichtMs = Math.min(SICHT_MS, u.sichtMs + TAKT_MS);
    if (u.anfall.length === 0) {
      u.pauseMs = Math.max(0, u.pauseMs - TAKT_MS);
      if (u.pauseMs > 0 || !ruhig) return;
      beginneAnfall(u);
    } else {
      u.anfallMs += TAKT_MS;
    }
    if (!ruhig) return beendeAnfall(u); // zählt nicht
    u.anfallSichtbar = u.anfallSichtbar && zaehlt;
    const aus = u.anfall.some((a) => u.anfallMs >= a.ab && u.anfallMs < a.bis);
    u.helle = !aus ? 1000 : istTag(u.ziel) ? AUS_TAG : AUS_NACHT;
    if (u.anfallMs < u.anfall[u.anfall.length - 1].bis) return;
    if (u.schau) u.gezeigt++;
    if (u.anfallSichtbar) {
      u.gesehen++;
      if (u.daMs > 0) u.gesehenDa++;
    }
    beendeAnfall(u);
    if (u.schau && istReif(u)) u.gleich = true;
  }

  /** Während die Figur hinschaut, flackert es noch einmal; eine Sekunde Abstand zum Anfall davor. */
  function zeigeNochmal(u) {
    if (u.anfall.length === 0) u.pauseMs = 1000;
  }

  /** Vorbelegung im Zustand der Uhr */
  function anfang(minute) {
    const u = { flackernAn: false, alterZufall: 0x5eed + minute, sichtbar: true, ruht: false, nachgeholt: false, daMs: 0, anfallSichtbar: false };
    heile(u);
    return u;
  }

  const api = {
    WO, NEU_MIN, BLEIBT_MIN, LAGER_MIN, TAG_VON, TAG_BIS, AUS_TAG, AUS_NACHT, PAUSE_MS, GENUG, SICHT_MS, GENUG_DA, GENUG_SCHAU, DA_MS,
    istTag, istReif, heile, waehle, vergeheMinute, bemerkeNutzer, flackere, zeigeNochmal, anfang,
  };
  if (knoten) module.exports = api;
  else root.SegmentUhr.altern = api;
})(typeof window !== 'undefined' ? window : globalThis);
