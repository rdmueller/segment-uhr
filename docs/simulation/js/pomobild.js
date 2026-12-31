/* Pomobild: Restzeit als Text. In der Uhr malt baubild.js, im Pointer zeigerbild.cpp. */
(function (root) {
  'use strict';
  const { teile } = root.SegmentUhr.bahn;
  const zweistellig = (n) => `${n < 10 ? '0' : ''}${n}`;
  /** s = Sekunden */
  const restzeit = (s) => `${zweistellig(teile(s, 60))}:${zweistellig(s % 60)}`;

  root.SegmentUhr.pomobild = { restzeit };
})(window);
