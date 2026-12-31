/* Pixeldaten: Polier Byte (der Bauarbeiter), seine Kollegen und ihre Texte. Nur Daten. */
(function (root) {
  'use strict';

  const FARBEN = {
    H: '#eaeff5', h: '#71809a', L: '#ffffff',                 // Helm mit Schatten und Glanz
    S: '#c98a5e', M: '#3b2a24', W: '#ffffff', K: '#1b2030', R: '#8e4a3c', // Haut, Haar, Auge, Mund
    E: '#5fd06a', e: '#2f8a48',                               // Gehörschutz
    G: '#dfe5ea', g: '#b9c4d0', C: '#8f9dae',                 // Hemd, Ärmel, Bündchen
    B: '#2f6fe0', b: '#1c4aa6', N: '#ffd75e', T: '#7a4a2c',   // Latzhose, Tasche, Knopf, Stiefel
    P: '#c3ccda', p: '#6f7b90', D: '#262c3a', O: '#ffcc26', o: '#cf9412', // Bühne: Blech, Schatten, dunkle und gelbe Streifen, Gestell
    V: '#e4e9ef', F: '#6ea6cc',                               // Transporter: Lack, Scheiben
  };
  /** Kollegen: andere Helme, andere Haut und Haare; alles übrige wie beim Original. */
  const KOLLEGEN = [
    { H: '#2f62ee', h: '#16296f', L: '#b4caff', S: '#f0b890', M: '#b4602c', R: '#b8584a' },
    { H: '#48c26a', h: '#1d6633', L: '#c4f5cc', S: '#8a5a3c', M: '#1f1a1c', R: '#5e2f2a', E: '#ff9d3c', e: '#b8641c' },
    { H: '#ff8420', h: '#a04a10', L: '#ffd2a6', S: '#e6ab7c', M: '#8d8f98', R: '#a8574a' },
  ];
  const FAERBUNG = [{}, ...KOLLEGEN].map((anders) => ({ farben: { ...FARBEN, ...anders }, himmel: 0 }));
  /** Farben von Polier Byte und seinen drei Kollegen; himmel.js stellt sie auf das Licht ein. */
  const PALETTEN = FAERBUNG.map(() => ({}));

  // Alle Teile sind 16 breit, Blick nach rechts. Von oben nach unten: Helm (7 Zeilen), Gesicht (6), Körper (10).
  const TEILE = {
    helm: [
      '......HHHh......',
      '....HHLhHHHh....',
      '...HHLHhHHHHh...',
      '..HHLHHhHHHKKK..',
      '..HHHHHhHHHKWK..',
      '..HHHHHhHHHKKK..',
      '.hhhhhhhhhhhhhhh',
    ],
    gesicht: [
      '..MMSSSSSSSSSM..',
      '.EEMSWWSSWWSEE..',
      '.EeMSWKSSWKSeE..',
      '.EeMSWKSSWKSeE..',
      '..EMSSSSSSSSE...',
      '....SSSRRRS.....',
    ],
    gesichtZu: [
      '..MMSSSSSSSSSM..',
      '.EEMSSSSSSSSEE..',
      '.EeMSSSSSSSSeE..',
      '.EeMSKKSSKKSeE..',
      '..EMSSSSSSSSE...',
      '....SSSSRRS.....',
    ],
    koerper: [
      '...GGbSSSSbGG...',
      '..GGGbGGGGbGGG..',
      '..GGGNBBBBNGGG..',
      '...GGBBBBBBGG...',
      '...gBBbbbbBBg...',
      '...BBBbbbbBBB...',
      '...BBBBBBBBBB...',
      '...BBBBbbBBBB...',
      '...BBBB..BBBB...',
      '...TTTT..TTTTT..',
    ],
    tasse: ['WWWW.', 'WTTWW', 'WWWWW', 'WWWW.'],
    kaefer: ['K.RRR.K', '.RRKRRR', 'KRRKRRK', '.K.K.K.'],
  };

  // Höchstens 15 Zeichen je Text, sonst passt er nicht auf die Tafel.
  const TEXTE = {
    warten: ['KEIN TICKET', 'UPTIME: JA', 'BAUSTELLE OK', 'IDLE LOOP', 'HELMPFLICHT!'],
    jubel: ['DEPLOYED!', 'RICHTFEST!', 'TESTS GRUEN!', 'ABGENOMMEN!', 'HAELT. SITZT.'],
    kaffee: ['KAFFEE.EXE', 'HTTP 418', 'BROTZEIT', 'JAVA LAEDT...'],
    uhr: ['WIE SPAET?', 'NTP SAGT: JETZT', 'NOCH 1 SCHICHT'],
    winken: ['MOIN 40C3!', 'HELLO WORLD', 'PING?', 'SYN... ACK?'],
    schlafen: ['SLEEP(7000)', 'MITTAGSRUHE', 'ZZZ AUF CORE 1'],
    putzen: ['REFACTORING', 'RM -RF STAUB', 'CLEAN CODE'],
    jonglieren: ['LOAD BALANCING', 'MUTTERN-TEST', 'ROUND ROBIN'],
    bug: ['BUG IM HELM', 'BUG GEFUNDEN!', 'DEBUG-HELM'],
  };
  const BESONDERE = {
    '00:00': 'NEUER TAG = 0', '04:04': 'SCHLAF: 404', '13:37': 'L33T O CLOCK', '08:08': 'LAGER: 404',
    '20:48': '2 HOCH 11', '10:24': '1 KIBIMINUTE', '04:18': 'TEEKANNE', '12:34': 'PASSWORT?',
  };
  const MELDUNG = { klont: 'TRUPP X', sammelt: 'FEIERABEND X', flackert: 'WARTUNG!', tauscht: 'NEUE ROEHRE' };

  root.SegmentUhr.figurBau = { FARBEN, FAERBUNG, PALETTEN, TEILE, TEXTE, BESONDERE, MELDUNG };
})(window);
