/* Ladung: erkennt am Verlauf der Akkuspannung, ob geladen wird. Die Platine meldet es nicht. Entladen lässt die Spannung nie
   dauerhaft steigen; im Zweifel gilt: Es lädt nicht. Rechnet nur mit ganzen Zahlen, eine Messung alle zwei Sekunden. */
(function (root) {
  'use strict';
  const { teile } = typeof module !== 'undefined' ? require('./bahn.js') : root.SegmentUhr.bahn;
  /** KABEL: Es lud, aber die Spannung steigt nicht mehr: fast voll oder voll */
  const ART = { AKKU: 0, LAEDT: 1, KABEL: 2 };
  /** Ein Sprung gilt erst, wenn so viele Messungen in Folge ihn zeigen (10 s). So lange wartet auch jede Messung, ehe sie zählt. */
  const BLEIBT = 5;
  /**
   * Angesteckt: So weit liegt die Spannung über dem höchsten Stand der letzten BLOECKE mal 10 s. Der Vergleich mit dem höchsten
   * Stand und nicht mit dem letzten lässt das Ende eines WLAN-Abrufs nicht als Sprung gelten.
   */
  const SPRUNG_MV = 70, BLOECKE = 18, MINDEST_BLOECKE = 3;
  /** Abgezogen: So weit liegt sie unter dem höchsten Stand seit dem Anstecken. */
  const ABFALL_MV = 40;
  /**
   * Langsamer Anstieg über MINUTEN, in jedem Viertel davon mindestens VIERTEL_MV: Sinkt nur die Last, steigt die Spannung in einem
   * Zug, und eine Zelle, die sich erholt, wird immer langsamer.
   */
  const MINUTEN = 12, JE_MINUTE = 30, ANSTIEG_MV = 25, VIERTEL = 3, VIERTEL_MV = 3;
  /** Steigt sie über MINUTEN weniger als das, lädt sie nicht mehr merklich; ab VOLL_AB_MV heißt das: am Kabel, darunter: Irrtum. */
  const FLACH_MV = 5, VOLL_AB_MV = 4100;
  /** Nahe der Ladeschlussspannung schwindet der Ladestrom und mit ihm der Aufschlag: 1 mV je SCHWUND Messungen */
  const SCHLUSS_AB_MV = 4150, SCHWUND = 15;

  const erzeuge = () => ({ art: ART.AKKU, aufschlag: 0, warten: [], bloecke: [], summe: 0, zahl: 0, minuten: [], minutensumme: 0, minutenzahl: 0, hoechst: 0, schwund: 0 });

  /** Anstieg in mV vom ältesten zum jüngsten Minutenmittel, höchstens über MINUTEN */
  const trend = (l) => (l.minuten.length ? l.minuten[l.minuten.length - 1] - l.minuten[0] : 0);

  function vergissTrend(l) { Object.assign(l, { minuten: [], minutensumme: 0, minutenzahl: 0 }); }
  function wechsle(l, art, aufschlag) {
    Object.assign(l, { art, aufschlag, bloecke: [], summe: 0, zahl: 0, hoechst: 0, schwund: 0 });
    vergissTrend(l);
  }

  function pruefeSprung(l) {
    const tiefste = Math.min(...l.warten), hoechste = Math.max(...l.warten);
    if (l.art !== ART.AKKU) {
      if (l.hoechst > 0 && hoechste <= l.hoechst - ABFALL_MV) wechsle(l, ART.AKKU, 0);
      return;
    }
    if (l.bloecke.length < MINDEST_BLOECKE) return;
    const bezug = Math.max(...l.bloecke);
    if (tiefste < bezug + SPRUNG_MV) return;
    wechsle(l, ART.LAEDT, teile(l.warten.reduce((s, v) => s + v, 0), BLEIBT) - bezug);
  }

  function steigtStetig(l) {
    if (trend(l) < ANSTIEG_MV) return false;
    for (let i = VIERTEL; i <= MINUTEN; i += VIERTEL) if (l.minuten[i] - l.minuten[i - VIERTEL] < VIERTEL_MV) return false;
    return true;
  }

  function pruefeTrend(l) {
    if (l.minuten.length <= MINUTEN) return;
    const jetzt = l.minuten[MINUTEN];
    if (l.art !== ART.LAEDT && steigtStetig(l)) {
      l.art = ART.LAEDT;
      l.hoechst = Math.max(l.hoechst, jetzt);
    } else if (l.art === ART.LAEDT && trend(l) < FLACH_MV) {
      if (jetzt >= VOLL_AB_MV) l.art = ART.KABEL;
      else wechsle(l, ART.AKKU, 0);
    }
  }

  function zaehle(l, mv) {
    l.summe += mv;
    if (++l.zahl === BLEIBT) {
      const mittel = teile(l.summe, BLEIBT);
      l.bloecke.push(mittel);
      if (l.bloecke.length > BLOECKE) l.bloecke.shift();
      if (l.art !== ART.AKKU) l.hoechst = Math.max(l.hoechst, mittel);
      l.summe = l.zahl = 0;
    }
    if (l.aufschlag > 0 && (l.art === ART.KABEL || mv >= SCHLUSS_AB_MV) && ++l.schwund >= SCHWUND) {
      l.schwund = 0;
      l.aufschlag--;
    }
    l.minutensumme += mv;
    if (++l.minutenzahl < JE_MINUTE) return;
    l.minuten.push(teile(l.minutensumme, JE_MINUTE));
    if (l.minuten.length > MINUTEN + 1) l.minuten.shift();
    l.minutensumme = l.minutenzahl = 0;
    pruefeTrend(l);
  }

  /** Neue Messung in mV. Liefert die Spannung von vor 10 s ohne den Aufschlag des Ladens, 0 = noch keine. */
  function miss(l, mv) {
    const alt = l.warten.length === BLEIBT ? l.warten.shift() : 0;
    l.warten.push(mv);
    if (alt) zaehle(l, alt);
    const ohne = alt - l.aufschlag; // alt lag noch vor einem Sprung, der sich erst jetzt zeigt
    if (l.warten.length === BLEIBT) pruefeSprung(l);
    return alt ? ohne : 0;
  }

  const api = { ART, BLEIBT, MINUTEN, JE_MINUTE, SPRUNG_MV, erzeuge, trend, miss };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.ladung = api;
})(typeof window !== 'undefined' ? window : globalThis);
