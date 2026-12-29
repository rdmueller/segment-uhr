/* Lichtlauf: Welche Minute zeigt das Licht? Es folgt der Uhrzeit und gleitet nach Zeitsprüngen hinterher. Zum Ansehen
   lässt es sich auf eine Zeit stellen oder im Zeitraffer durch den Tag schicken, ohne die Uhr zu verstellen. */
(function (root) {
  'use strict';
  const TAG_MS = 86400000, GLEIT_MS = 1300, NAH_MS = 30000, BLENDE_MS = 2000, RAFFER_TAG_MS = 40000;
  const PROBE = { AUS: 0, FEST: 1, RAFFER: 2 };

  /** ms = gezeigte Tageszeit des Lichts, grau = Anteil der neutralen Stufe in Promille */
  const erzeuge = () => ({ ms: 0, grau: 1000, frisch: true, probe: PROBE.AUS, probeMs: 0 });

  function stelleProbe(l, probe, tagMs = l.ms) {
    l.probe = probe;
    l.probeMs = tagMs;
  }

  /** tagMs = Tageszeit in ms oder -1, solange die Uhr nicht gestellt ist; vergangen = ms seit dem letzten Aufruf */
  function stelle(l, tagMs, vergangen) {
    if (l.probe === PROBE.RAFFER) l.probeMs = (l.probeMs + vergangen * (TAG_MS / RAFFER_TAG_MS)) % TAG_MS;
    const ziel = l.probe === PROBE.AUS ? tagMs : l.probeMs, schritt = Math.trunc(vergangen * 1000 / BLENDE_MS);
    if (ziel >= 0) {
      const rest = (ziel - l.ms + TAG_MS + TAG_MS / 2) % TAG_MS - TAG_MS / 2; // auf dem kürzeren Weg
      const sofort = l.grau === 1000 || l.probe === PROBE.RAFFER || Math.abs(rest) < NAH_MS;
      l.ms = sofort ? ziel : (l.ms + Math.trunc(rest * Math.min(vergangen, GLEIT_MS) / GLEIT_MS) + TAG_MS) % TAG_MS;
    }
    if (l.frisch) l.grau = ziel >= 0 ? 0 : 1000; // beim Start ohne Blende
    else l.grau = ziel >= 0 ? Math.max(0, l.grau - schritt) : Math.min(1000, l.grau + schritt);
    l.frisch = false;
  }

  /** Nächstgelegene Minute des Tages. */
  const minute = (l) => Math.floor((l.ms + 30000) / 60000) % 1440;

  const api = { PROBE, erzeuge, stelleProbe, stelle, minute };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SegmentUhr.lichtlauf = api;
})(typeof window !== 'undefined' ? window : globalThis);
