/* Startet die Simulation in der Landing-Page statt auf einer eigenen Seite. Ohne JavaScript bleibt es ein Link. */
(function () {
  'use strict';
  const platz = document.getElementById('uhr'), bild = document.getElementById('uhr-bild'), knopf = document.getElementById('uhr-start');
  let rahmen = null;

  function schalte(e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // in neuem Tab öffnen
    e.preventDefault();
    if (rahmen) {
      rahmen.remove();
      rahmen = null;
    } else {
      rahmen = document.createElement('iframe');
      rahmen.title = 'Simulation der Segment-Uhr';
      rahmen.src = knopf.getAttribute('href') + '&nur-uhr';
      platz.append(rahmen);
    }
    bild.hidden = !!rahmen;
    knopf.textContent = rahmen ? 'Simulation beenden' : 'Simulation starten';
  }
  knopf.setAttribute('role', 'button');
  knopf.addEventListener('keydown', (e) => { if (e.key === ' ') schalte(e); });
  knopf.addEventListener('click', schalte);
  bild.addEventListener('click', schalte);
})();
