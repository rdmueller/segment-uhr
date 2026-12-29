/* Der Transporter des Bautrupps: fährt rückwärts herein, das Heck zeigt zu den Ziffern. Er bleibt rechts der letzten Ziffer. */
(function (root) {
  'use strict';
  const { geometrie: G, bahn: B, automat: A, wagen: W, licht: L, figurBau: FB, pinsel: P } = root.SegmentUhr;
  const { rechteck, text } = P, { teile } = B, FARBEN = FB.PALETTEN[0];
  /** Länge von Laderaum und ganzem Wagen, Oberkante; im Laderaum ist Platz für eine eingefahrene Bühne samt Mann. */
  const LADERAUM = 58, LAENGE = 86, OBEN = G.BODEN_Y - 64, UNTEN = G.BODEN_Y - 6;

  function rad(x, f) {
    rechteck(x - 4, G.BODEN_Y - 12, 8, 12, f.K);
    rechteck(x - 6, G.BODEN_Y - 10, 12, 8, f.K);
    rechteck(x - 3, G.BODEN_Y - 9, 6, 6, f.p);
    const nr = teile(x, 3) % 4; // dreht sich mit dem Weg
    if (nr % 2) rechteck(x - 3 + (nr === 1 ? 4 : 0), G.BODEN_Y - 7, 2, 2, f.P);
    else rechteck(x - 1, G.BODEN_Y - 9 + (nr === 2 ? 4 : 0), 2, 2, f.P);
  }

  /** Lichtkegel nach vorn, nur im Dunkeln und so blass wie der Himmel es zulässt. */
  function scheinwerfer(x, li) {
    if (li.sterne < 300) return;
    for (let i = 0; i < 5; i++) rechteck(x + i * 9, 142 - i * 2, 9, 7 + i * 3, L.strom(li, 146, '#fff3b0', i < 2));
  }

  /** Malt ihn, falls er unterwegs ist oder steht; li = Licht */
  function zeichne(u, rest, li) {
    const ort = W.transporter(u, rest);
    if (!ort) return;
    const { x, faehrt } = ort, f = FARBEN, zeit = A.zeit(u, rest), vorn = x + LADERAUM;
    scheinwerfer(x + LAENGE, li);
    rechteck(x + 2, UNTEN, LAENGE - 6, G.BODEN_Y - UNTEN, f.K); // Schatten unter dem Wagen: Was im Laderaum steht, schaut unten nicht heraus.
    // Laderaum
    rechteck(x + 1, OBEN, LADERAUM - 1, 2, f.P);
    rechteck(x, OBEN + 2, LADERAUM, UNTEN - OBEN - 2, f.V);
    rechteck(x, OBEN + 34, LADERAUM, 5, f.O);
    for (let i = 3; i + 5 < LADERAUM; i += 10) rechteck(x + i, OBEN + 34, 5, 5, f.D);
    rechteck(x, UNTEN - 5, LAENGE, 5, f.p);
    text('BITBAU', x + 7, OBEN + 14, 2, f.B);
    // Fahrerhaus mit schräger Scheibe
    rechteck(vorn, OBEN + 16, 14, 8, f.V);
    rechteck(vorn, OBEN + 24, 20, 8, f.V);
    rechteck(vorn, OBEN + 32, LAENGE - LADERAUM, UNTEN - OBEN - 37, f.V);
    rechteck(vorn + 4, OBEN + 19, 9, 13, f.F);
    rechteck(vorn + 13, OBEN + 24, 5, 8, f.F);
    rechteck(vorn, OBEN + 18, 1, 34, f.P);
    rechteck(vorn + 4, OBEN + 37, 5, 1, f.p); // Türgriff
    // Lampen: vorn, Rücklicht, beim Zurücksetzen weiß
    rechteck(x + LAENGE - 3, OBEN + 44, 3, 6, li.sterne < 300 ? f.N : '#fff3b0');
    rechteck(x, UNTEN - 12, 3, 6, faehrt < 0 ? '#ffffff' : '#ef5b45');
    // Rundumleuchte
    const an = teile(zeit, 240) % 2 === 0;
    rechteck(vorn - 10, OBEN - 4, 6, 4, an ? '#ffb347' : f.o);
    if (an) rechteck(vorn - 8, OBEN - 4, 2, 2, '#fff3cf');
    if (faehrt === 0) { // Heckklappe liegt als Rampe am Boden
      rechteck(x - 6, UNTEN, 6, 2, f.p);
      rechteck(x - 12, UNTEN + 2, 8, 2, f.p);
    }
    rad(x + 15, f);
    rad(x + 71, f);
  }

  root.SegmentUhr.transporter = { LADERAUM, LAENGE, OBEN, zeichne };
})(window);
