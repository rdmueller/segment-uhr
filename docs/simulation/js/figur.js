/* Pixeldaten: Magister Nibble (die Figur), 3x5-Schrift und Texte der Tafel. Nur Daten. */
(function (root) {
  'use strict';

  const FARBEN = {
    G: '#159a92', g: '#0b6664', C: '#dff7ec', V: '#c3a6ff', v: '#8d6ad8', S: '#f2b48c', K: '#1b2030', W: '#ffffff', P: '#1b4bd8',
    M: '#eef1f8', m: '#b9c2d6', T: '#8a5a34', N: '#c3ccda', E: '#9aa3b2', R: '#e8503a',
    1: '#ff6f91', 2: '#ffd75e', 3: '#b7f05a', 4: '#8fb4ff',
    c: '#2fc9dc',
    H: '#dfe7f5', L: '#3df2a0', // heller Stoff und grünes Bit der Gesten
  };
  /** Leicht durchsichtig ohne Alpha: Beim Klon kommen 15 % der Farbe aus dem Himmel, in Promille. */
  const ANTEIL_KLON = 150;
  /** Farben des Originals und der Klone; himmel.js stellt sie auf das Licht ein. */
  const PALETTEN = [{}, {}];
  /** Woraus himmel.js die Paletten mischt: Grundfarben und Anteil des Himmels. */
  const FAERBUNG = [{ farben: FARBEN, himmel: 0 }, { farben: FARBEN, himmel: ANTEIL_KLON }];

  // Alle Teile sind 16 breit, Blick nach rechts. Von oben nach unten: Haar (9 Zeilen), Kopf (7), Robe (8 bis 12).
  // N ist die Sechskantmutter in der Mitte der Zauberkette; die Perlen (Farben 1 bis 4) malt magier.js darüber.
  const TEILE = {
    haar: [ // eine Spalte Rand je Seite: So kann jede Zeile für sich wehen.
      '......M...M.....',
      '..M..MM..MM..M..',
      '..MM.MMc.MM.MM..',
      '.M.MMMMcMMMMM.M.',
      '.MMMMMccMMMMMMM.',
      '..MMMMcMMMMMMM..',
      '..MMmMcMMMmMMM..',
      '..MMMSSSSSSMMM..',
      '..MSSSSSSSSSMM..',
    ],
    kopf: [
      '...MSKKKSKKKS...',
      '...MKWWWKWWWK...',
      '...MKWPWKWPWK...',
      '...MSKKKSKKKS...',
      '...MMMSSSSMMM...',
      '...mMMMMMMMMm...',
      '....MMMmmMMM....',
    ],
    kopfZu: [
      '...MSKKKSKKKS...',
      '...MKSSSKSSSK...',
      '...MKKKKKKKKK...',
      '...MSKKKSKKKS...',
      '...MMMSSSSMMM...',
      '...mMMMMMMMMm...',
      '....MMMmmMMM....',
    ],
    robe: [
      '...GGMMMMMMGG...',
      '..GGGMMMMMMGGG..',
      '..GGGgMMMMgGGG..',
      '...GGGMMMMGGG...',
      '...GGGNNNNGGG...',
      '...GGgNKKNgGG...',
      '...GGgNNNNgGG...',
      '..GGGgGGGGgGGG..',
      '..GGgGGGGGGgGG..',
      '..GGgGGGGGGgGG..',
      '.CCCCCCCCCCCCCC.',
      '...TTTT..TTTT...',
    ],
    // Beim Abheben zieht er die Beine an: erst hängen sie, dann gehen die Knie nach außen.
    haengt: [
      '...GGMMMMMMGG...',
      '..GGGMMMMMMGGG..',
      '..GGGgMMMMgGGG..',
      '...GGGMMMMGGG...',
      '...GGGNNNNGGG...',
      '...GGgNKKNgGG...',
      '...GGgNNNNgGG...',
      '..GGGgGGGGgGGG..',
      '..CCCCCCCCCCCC..',
      '....VV....VV....',
      '....TTT...TTT...',
    ],
    hockt: [
      '...GGMMMMMMGG...',
      '..GGGMMMMMMGGG..',
      '..GGGgMMMMgGG...',
      '...GGGMMMMGGG...',
      '...GGGNNNNGGG...',
      '..VVVVNKKNVVVV..',
      '..VVVvNNNNvVVV..',
      '...vVVv..vVVv...',
      '....TTT..TTT....',
    ],
    // Schneidersitz: Knie außen, Schuhe überkreuz; den wehenden Saum malt magier.js
    sitz: [
      '...GGMMMMMMGG...',
      '..GGGMMMMMMGGG..',
      '..GGGgMMMMgGG...',
      '...GGGMMMMGGG...',
      '...GGGNNNNGGG...',
      '..VVVVNKKNVVVV..',
      '.VVVVVNNNNVVVVV.',
      '.vvvTTTvvTTTvvv.',
    ],
    tasse: ['WWWW.', 'WTTWW', 'WWWWW', 'WWWW.'],
    kaefer: ['K.RRR.K', '.RRKRRR', 'KRRKRRK', '.K.K.K.'],
  };

  // 3x5-Schrift, je Zeile drei Bits (höchstes Bit links)
  const SCHRIFT = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755',
    I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644',
    Q: '25573', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255',
    Y: '55222', Z: '71247',
    0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122',
    8: '75757', 9: '75717',
    ':': '02020', '.': '00002', ',': '00024', '!': '22202', '?': '71202', '-': '00700', '+': '02720',
    '/': '11244', '%': '51245', '#': '57575', '=': '07070', '<': '12421', '>': '42124', '_': '00007',
    '(': '24442', ')': '21112', ' ': '00000',
  };

  // Höchstens 15 Zeichen je Text, sonst passt er nicht auf die Tafel.
  const TEXTE = {
    warten: ['SCHWEBT: JA', 'UPTIME: MAGISCH', 'KEIN TICKET', 'IDLE LOOP', '0 BUGS SICHTBAR'],
    jubel: ['HOKUS COMMIT!', 'TESTS GRUEN!', 'ES IST GEBAUT!', 'SIMSALA-BIT!', 'ZAUBER MERGED'],
    kaffee: ['TEE SCHWEBT', 'HTTP 418', 'TRANK.EXE', 'JAVA LAEDT...'],
    uhr: ['WIE SPAET?', 'NTP-ORAKEL', 'NOCH 1 SPRUCH'],
    winken: ['MOIN 40C3!', 'HELLO WORLD', 'PING?', 'SYN... ACK?'],
    schlafen: ['SLEEP(7000)', 'CLOUD-SCHLAF', 'TRAUM IN C++'],
    putzen: ['STAUB.BANNE()', 'REFACTORING', 'CLEAN CODE'],
    jonglieren: ['LOAD BALANCING', 'BIT-JONGLAGE', '3 THREADS'],
    bug: ['BUG IM HAAR', 'BUG GEFUNDEN!', 'DEBUG-FRISUR'],
  };
  const BESONDERE = {
    '00:00': 'NEUER TAG = 0', '04:04': 'SCHLAF: 404', '13:37': 'L33T O CLOCK', '08:08': 'LAGER: 404',
    '20:48': '2 HOCH 11', '10:24': '1 KIBIMINUTE', '04:18': 'TEEKANNE', '12:34': 'PASSWORT?',
  };

  /** Was die Tafel bei der Arbeit meldet; an klont und sammelt hängt die Zahl der Figuren. */
  const MELDUNG = { klont: 'FORK() X', sammelt: 'JOIN() X', schwach: 'LED SCHWACH!', putzt: 'DIM -> BRIGHT' };

  root.SegmentUhr.figur = { FARBEN, PALETTEN, FAERBUNG, ANTEIL_KLON, TEILE, SCHRIFT, TEXTE, BESONDERE, MELDUNG };
})(window);
