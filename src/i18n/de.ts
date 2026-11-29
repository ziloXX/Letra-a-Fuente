import type { Translations } from './types';

export const de: Translations = {
  meta: {
    title: 'Letra a Fuente · Deine Handschrift als Schriftart',
    description:
      'Verwandle deine eigene Handschrift in eine installierbare Schriftart – mit Fotos vom Papier oder direkt auf dem Bildschirm gezeichnet.',
  },
  defaults: {
    fontName: 'MeineSchrift',
    demoFontName: 'MusterSchrift',
    templateFileName: 'vorlage-de.pdf',
  },
  app: {
    loading: 'Dein gespeicherter Stand wird geladen…',
  },
  header: {
    subtitle: 'Deine Handschrift, sofort einsatzbereit',
    homeAria: 'Letra a Fuente, zur Startseite',
    fontLabel: 'Schrift',
    fontTitle: 'Name deiner Schriftart',
    fontAria: 'Schriftname',
    lettersCount: (done, total) => `${done} / ${total} Zeichen`,
    progressTitle: 'Fertige Zeichen',
    clear: 'Zurücksetzen',
    clearTitle: 'Neu beginnen',
    languageAria: 'Sprache',
    navAria: 'Hauptschritte',
    tabs: {
      home: 'Start',
      capture: 'Zeichnen oder Fotos',
      grid: (count) => `Übersicht (${count})`,
      studio: 'Testen & Laden',
    },
  },
  confirm: {
    cancel: 'Abbrechen',
    demoTitle: 'Deine Zeichen durch die Beispielschrift ersetzen?',
    demoBody: (count) =>
      `Du hast schon ${count} Zeichen. Die Beispielschrift tritt an ${count === 1 ? 'seine' : 'ihre'} Stelle. Du kannst es direkt danach rückgängig machen.`,
    demoConfirm: 'Beispiel verwenden',
    resetTitle: 'Ganz von vorne beginnen?',
    resetBody: (count) =>
      `${count === 1 ? 'Dein Zeichen' : `Deine ${count} Zeichen`}, der Schriftname und deine Einstellungen werden gelöscht. Du kannst es direkt danach rückgängig machen.`,
    resetConfirm: 'Alles löschen',
    deleteOtherTitle: 'Zeichen aus einer anderen Sprache löschen?',
    deleteOtherBody: (count) =>
      `${count} Zeichen aus einer Vorlage in einer anderen Sprache ${count === 1 ? 'wird' : 'werden'} gelöscht. Du kannst es direkt danach rückgängig machen.`,
    deleteOtherConfirm: 'Löschen',
  },
  undo: {
    action: 'Rückgängig',
    dismiss: 'Hinweis schließen',
    demoLoaded: 'Beispielschrift geladen.',
    projectReset: 'Alles wurde gelöscht.',
    letterDeleted: (label) => `Zeichen ${label} gelöscht.`,
    otherDeleted: (count) => `${count} Zeichen gelöscht.`,
    photoRemoved: (photoNumber) => `Foto ${photoNumber} entfernt.`,
  },
  home: {
    eyebrow: 'Echte Handschrift – lebendig und nie eintönig',
    title: 'Mach aus deiner Handschrift eine Schriftart für überall.',
    lead: 'Drucke die Vorlage aus und fotografiere sie mit dem Handy, oder zeichne jeden Buchstaben direkt mit Finger, Stift oder Maus auf dem Bildschirm. Kostenlos und ohne Konto.',
    openStudio: (count) => `Schrift testen (${count} Zeichen)`,
    drawNoPrinter: 'Ohne Drucker zeichnen',
    trySample: 'Mit Beispielschrift testen',
    printerCard: {
      title: 'Ich habe einen Drucker (2 Fotos)',
      body: 'Lade den Bogen zum Ausdrucken herunter, fülle ihn mit einem dunklen Stift oder Filzstift aus und fotografiere beide Seiten gerade von oben. Wir richten das Bild aus und schneiden jeden Buchstaben zu.',
      uploadBtn: 'Fotos hochladen oder aufnehmen',
      downloadBtn: 'Vorlage herunterladen',
    },
    drawCard: {
      title: 'Ohne Drucker (Finger oder Stift)',
      body: 'Zeichne Zeichen für Zeichen direkt auf dem Bildschirm mit Hilfslinien und weichem Tintenstrich. Sobald die Kleinbuchstaben fertig sind, kannst du ganze Sätze testen.',
      startBtn: 'Jetzt zeichnen',
    },
    features: {
      noRepeatTitle: 'Sieht nie kopiert aus',
      noRepeatBefore: 'Für jeden Kleinbuchstaben gibt es zwei Varianten – so wirken Wörter wie ',
      noRepeatWords: ['Wasser', 'Kaffee', 'Sommer'],
      noRepeatMiddle1: ', ',
      noRepeatMiddle2: ' oder ',
      noRepeatAfter: ' wirklich wie von Hand geschrieben.',
      fixAnyTitle: 'Jedes Zeichen einzeln verbessern',
      fixAnyBefore: 'Ist ein ',
      fixAnyChars: ['g', 'ß'],
      fixAnyMiddle: ' oder ',
      fixAnyAfter: ' auf dem Foto unscharf? Tippe in der Übersicht darauf und zeichne es in Sekunden neu.',
      privateTitle: 'Privat & automatisch gespeichert',
      privateBody:
        'Deine Fotos und deine Handschrift bleiben auf deinem Gerät, und dein Fortschritt wird automatisch gesichert.',
    },
  },
  capture: {
    modeAria: 'Eingabeart',
    drawTab: 'Auf dem Bildschirm zeichnen',
    photoTab: 'Vorlagenfotos hochladen',
    goStudio: (count) => `Testen & laden (${count})`,
  },
  blocks: {
    'lower-a': {
      title: '1. Kleinbuchstaben',
    },
    'lower-b': {
      title: '2. Zweite Variante',
    },
    upper: {
      title: '3. Großbuchstaben',
    },
    symbols: {
      title: '4. Zahlen & Zeichen',
    },
  },
  draw: {
    modalTitle: (label) => `Zeichen bearbeiten: ${label}`,
    modalSubtitle: 'Mit Finger, Stift oder Maus auf den Linien zeichnen. Wird automatisch gespeichert.',
    close: 'Schließen',
    blocksAria: 'Zeichengruppen',
    blockReady: (done, total) => `${done} / ${total} fertig`,
    charsAria: 'Zeichen in dieser Gruppe',
    padAria: (label) => `Zeichenfläche für ${label}`,
    toolSection: 'WERKZEUG & STRICH',
    pen: 'Stift',
    eraser: 'Radierer',
    hideGuide: 'Vorlage ausblenden',
    showGuide: 'Vorlage zeigen',
    sizeSection: 'SPITZENSTÄRKE',
    sizes: {
      thin: 'Fein',
      medium: 'Mittel',
      bold: 'Kräftig',
    },
    undo: 'Rückgängig',
    clearLetter: 'Feld leeren',
    restoreOriginal: 'Zeichen vom Foto wiederherstellen',
    photoLayerHint:
      'Du zeichnest auf dem Zeichen aus deinem Foto. Neue Striche kommen dazu, und der Radierer kann auch Teile vom Foto entfernen.',
    tipLabel: 'Tipp:',
    tipBody:
      'Setze jeden Buchstaben auf die blaue Grundlinie. Kleinbuchstaben reichen bis zur gestrichelten Linie, Großbuchstaben bis zur oberen Linie. Mit Eingabestift steuert der Druck die Strichstärke.',
    prev: 'Zurück',
    next: 'Weiter',
    modalAria: 'Zeichenfeld',
  },
  photo: {
    howToTitle: 'So fotografierst du richtig:',
    howToBefore:
      'Drucke die Vorlage in Originalgröße (100 %) aus, schreibe mit dunklem Stift oder Fineliner und mache bei gutem Licht je ein Foto pro Seite, auf dem ',
    howToStrong: 'alle 4 schwarzen Eckquadrate gut sichtbar sind',
    howToAfter: '.',
    languageReminder: (language) =>
      `Nutze die Vorlage auf ${language}, damit du alle nötigen Buchstaben hast. Hast du aus Versehen eine andere Sprache gedruckt, ist das kein Problem: Blätter mit Sprachmarke werden automatisch in ihrer eigenen Reihenfolge gelesen.`,
    downloadTemplate: 'Vorlage herunterladen',
    duplicateTitle: (sheetNum) => `Beide Fotos wurden als Blatt ${sheetNum} erkannt.`,
    duplicateBody:
      'Falls du zwei verschiedene Bögen hochgeladen hast und die Markierung oben schwer lesbar war, wechsle ein Foto manuell mit „Zu Blatt wechseln“.',
    otherLanguageTitle: (language) => `Dieses Blatt stammt aus der Vorlage auf ${language}.`,
    otherLanguageBody:
      'Wir haben es in seiner eigenen Buchstabenreihenfolge gelesen, damit nichts vertauscht wird. Du kannst so weitermachen oder die App auf diese Sprache umstellen.',
    switchAppLanguage: (language) => `App auf ${language} umstellen`,
    sensitivity: 'Tinten-Empfindlichkeit',
    strictHint: 'Strenger (blendet Schatten & Flecken aus)',
    sensitiveHint: 'Empfindlicher (erfasst auch hellere Tinte)',
    photoSlot: (n) => `Foto ${n}`,
    sheetBadge: (sheetNum, count) => `Blatt ${sheetNum} von 2 · ${count} Zeichen`,
    processing: 'Wird verarbeitet…',
    needsCorners: 'Ecken markieren nötig',
    uncertainBadge: 'Blatt 1 oder 2?',
    uncertainTitle: 'Wir konnten nicht erkennen, welches Blatt das ist.',
    uncertainBody: 'Wähle es unten aus, damit die richtigen Zeichen ausgeschnitten werden.',
    uncertainLayoutBody:
      'Das Foto sieht nicht ganz wie die Vorlage aus. Prüfe, ob die 4 Eckpunkte auf den schwarzen Quadraten liegen, oder wähle das Blatt unten aus.',
    pickSheet: (sheetNum) => `Das ist Blatt ${sheetNum}`,
    error: 'Fehler',
    idleBody:
      'Die Reihenfolge ist egal: Wir erkennen Blatt 1 (Kleinbuchstaben) und Blatt 2 (Großbuchstaben, Zahlen & Zeichen) automatisch. Jedes Handyfoto klappt.',
    emptyLetters: (count) => `Leere Felder (${count}):`,
    emptyLettersHint: ' — du kannst sie in der Übersicht ergänzen oder die Empfindlichkeit erhöhen.',
    choosePhoto: 'Foto wählen',
    changePhoto: 'Anderes Foto',
    camera: 'Kamera',
    slotAction: (action, slotName) => `${action} (${slotName})`,
    corners: 'Ecken',
    rotate: 'Drehen',
    rotateTitle: 'Um 90 Grad drehen, falls quer oder auf dem Kopf',
    switchSheet: (nextSheet) => `Zu Blatt ${nextSheet} wechseln`,
    removePhotoTitle: 'Foto entfernen',
    cornerModal: {
      title: 'Auf die 4 schwarzen Eckquadrate setzen',
      subtitle: 'Ziehe jeden Punkt genau in die Mitte der 4 quadratischen Markierungen.',
      keyboardHint:
        'Du kannst auch einen Punkt auswählen und ihn mit den Pfeiltasten verschieben (mit Umschalt in größeren Schritten).',
      imgAlt: 'Foto zum Ausrichten der Ecken',
      handleNames: ['oben links', 'oben rechts', 'unten rechts', 'unten links'],
      handleAria: (name) => `Eckpunkt ${name}`,
      cancel: 'Abbrechen',
      confirm: 'Begradigen & ausschneiden',
    },
  },
  grid: {
    title: 'Zeichen-Übersicht',
    subtitle: 'Tippe auf ein beliebiges Zeichen, um es neu zu zeichnen oder auszubessern.',
    filterAria: 'Zeichen filtern',
    all: (n) => `Alle (${n})`,
    missing: (n) => `Fehlende (${n})`,
    twoVersions: 'Zwei Varianten',
    blockDone: (done, total) => `${done} / ${total} fertig`,
    photoBadge: 'Foto',
    drawnBadge: 'Gezeichnet',
    editedBadge: 'Überarbeitet',
    editAria: (label) => `${label} bearbeiten`,
    deleteAria: (label) => `${label} löschen`,
    otherTitle: 'Zeichen aus einer anderen Sprache',
    otherBody: (count) =>
      `Du hast ${count} Zeichen aus einer Vorlage in einer anderen Sprache gespeichert. ${count === 1 ? 'Es gehört' : 'Sie gehören'} weiterhin zu deiner Schrift.`,
    otherDeleteAll: 'Alle löschen',
  },
  preview: {
    sampleText:
      'Hallo! Das ist mit meiner eigenen Handschrift geschrieben.\nGrüße, Spaß und schöne Wörter sehen immer natürlich aus. ♥',
    emptyTitle: 'Noch keine Buchstaben vorhanden',
    emptyBody:
      'Lade deine Vorlagenfotos hoch oder zeichne ein paar Kleinbuchstaben, um deine Schrift hier lebendig werden zu sehen.',
    emptyCta: 'Zu Zeichnen oder Fotos',
    errorPrefix: 'Schrift konnte nicht erstellt werden:',
    loading: 'Schrift wird vorbereitet…',
    previewFailed:
      'Dieser Browser konnte die Vorschau deiner Schrift nicht anzeigen. Du kannst sie trotzdem herunterladen und auf deinem Computer ausprobieren.',
    textareaLabel: 'Testtext',
    textareaPlaceholder: 'Schreibe einen Text zum Testen...',
    paperAria: 'Papierstil',
    papers: {
      ruled: 'Liniert',
      grid: 'Kariert',
      cream: 'Glatt',
      postit: 'Notizzettel',
    },
    inkAria: 'Tintenfarbe',
    inks: {
      blue: 'Blauer Kuli',
      black: 'Schwarze Tinte',
      pencil: 'Bleistift',
      burgundy: 'Bordeaux',
    },
    saveImage: 'Als Bild speichern',
    imageFileName: 'notiz',
    settingsTitle: 'Handschrift feinabstimmen',
    equalizeTitle: 'Höhe der Kleinbuchstaben angleichen',
    equalizeDesc:
      'Gleicht die Kleinbuchstaben an, hält hohe Buchstaben (b, d, l, ß) oben und lässt g, j, p, q, y unter die Linie reichen',
    tiltTitle: 'Leichte Neigung in der Vorschau',
    tiltDesc:
      'Neigt jeden Buchstaben hier und im Web-Paket ganz leicht. In der heruntergeladenen Schrift bleiben die Buchstaben gerade.',
    heartTitle: 'Sauberes Herz automatisch nutzen (♥)',
    heartDesc: 'Ausschalten, um dein selbst gezeichnetes Herz zu verwenden',
    letterSpacing: 'Zeichenabstand',
    spaceWidth: 'Wortabstand',
    smoothing: 'Strichglättung',
    thickness: 'Strichstärke',
    thicknessOptions: {
      thin: 'Feiner',
      original: 'Original',
      thick: 'Kräftiger',
    },
  },
  exportPanel: {
    badge: 'Einsatzbereit',
    title: (name) => `${name} herunterladen`,
    summaryReady: (count) =>
      `${count} Zeichen bereit zum Installieren auf dem Computer oder für deine Designs.`,
    summaryEmpty: 'Füge mindestens ein Zeichen hinzu, um den Download freizuschalten.',
    downloadMain: 'Meine Schriftart herunterladen',
    howToTitle: 'So verwendest du sie am Computer:',
    windowsLabel: 'Windows:',
    windowsBody: 'Doppelklick auf die heruntergeladene Datei und „Installieren“ wählen.',
    macLabel: 'Mac:',
    macBody: 'Doppelklick auf die heruntergeladene Datei und „Schrift installieren“ klicken.',
    appsLabel: 'Photoshop, Pages, Illustrator & mehr:',
    appsBodyBefore: 'Nach der Installation einfach ',
    appsBodyAfter:
      ' im Schriftmenü wählen. In den meisten Gestaltungsprogrammen wechseln doppelte Buchstaben von selbst zwischen deinen zwei Varianten.',
    wordLabel: 'Word:',
    wordBody:
      'Damit doppelte Buchstaben variieren: Text markieren, das Schriftfenster öffnen (Strg+D, am Mac Format > Schriftart), Register „Erweitert“ wählen und „Kontextbezogene Alternativen verwenden“ ankreuzen.',
    limitsTitle: 'Gut zu wissen',
    canvaBody:
      'Bei Canva kannst du eigene Schriften nur in den Bezahlversionen hochladen, und doppelte Buchstaben können dort gleich aussehen.',
    onlineBody:
      'Online-Dokumente wie Google Docs können keine Schriften nutzen, die auf deinem Computer installiert sind.',
    mobileBody:
      'Auf Handy und Tablet braucht das Installieren einer Schrift eine zusätzliche App, und viele Apps zeigen nur die erste Variante jedes Buchstabens.',
    webSummary: 'Möchtest du die Schrift auf einer Website nutzen?',
    downloadZip: 'Komplettes Web-Paket (.zip)',
    preparingZip: 'Paket wird vorbereitet…',
    updating: 'Deine Schrift wird aktualisiert… Der Download ist gleich bereit.',
    versionA: 'Variante A',
    versionB: 'Variante B',
    cssLabel: 'Beispielcode für deine Website',
    cssClassName: 'mein-text',
    copy: 'Kopieren',
    copied: 'Kopiert',
  },
  webKit: {
    zipName: 'web-paket',
    readmeName: 'LIESMICH',
    exampleName: 'beispiel',
    scriptName: 'abwechseln',
    pageTitle: (name) => `${name} · Probe deiner Handschrift`,
    sampleText:
      'Hallo! Das ist mit meiner eigenen Handschrift geschrieben.\nIn Wasser, Kaffee oder Sommer wechseln sich beide Varianten von selbst ab. ♥',
    singleFileText: 'Diese Zeile nutzt nur die einzelne Schriftdatei.',
    placeholder: 'Schreib etwas zum Ausprobieren...',
    readme: ({ name, fontFile, fontA, fontB, example, script }) => `LETRA A FUENTE - DEIN SCHRIFT-PAKET (${name})
==========================================

Was drin ist:

1. ${fontFile}
   Deine Schrift in einer einzigen Datei. Installiere sie auf deinem Computer,
   um sie in Word, Pages, Photoshop und anderen Programmen zu nutzen. Wo das
   Programm es erlaubt, wechseln doppelte Buchstaben von selbst zwischen
   deinen zwei Varianten.

2. ${fontA} und ${fontB}
   Die zwei Varianten deiner Handschrift einzeln. ${example} und ${script}
   nutzen sie, um Buchstaben abzuwechseln und leicht zu neigen.

3. ${example}
   Mit Doppelklick im Browser öffnen und deine Handschrift ansehen.
   Funktioniert direkt aus diesem Ordner.

4. ${script}
   Das kleine Programm, das die Buchstaben abwechselt, falls du es auf
   deiner eigenen Website nutzen möchtest.

Installieren unter Windows:
  Doppelklick auf ${fontFile} und „Installieren“ wählen.

Installieren am Mac:
  Doppelklick auf ${fontFile} und „Schrift installieren“ klicken.

In Word, damit doppelte Buchstaben variieren: Text markieren, Schriftfenster
öffnen (Strg+D), Register „Erweitert“, „Kontextbezogene Alternativen verwenden“ ankreuzen.
`,
  },
  errors: {
    photo_open: 'Dieses Foto konnte nicht geöffnet werden. Bitte wähle ein anderes Bild.',
    photo_iphone:
      'Dieses iPhone-Foto konnte nicht geöffnet werden. Nimm es neu auf oder stelle die Kamera auf „Maximale Kompatibilität“.',
    scan_failed: 'Das Foto konnte nicht verarbeitet werden. Versuche eines, auf dem alle 4 Eckquadrate zu sehen sind.',
    cache_miss: 'Dieses Foto ist nicht mehr im Speicher. Bitte wähle es erneut aus.',
    worker_crashed: 'Die Fotoverarbeitung wurde unterbrochen. Bitte wähle das Foto erneut aus.',
    font_build:
      'Die Schriftart konnte nicht erstellt werden. Zeichne das zuletzt geänderte Zeichen neu.',
    zip_build: 'Das Web-Paket konnte nicht vorbereitet werden. Bitte versuche es erneut.',
    storage_quota:
      'Auf diesem Gerät ist kein Platz mehr, um deinen Stand zu speichern. Lade deine Schrift herunter, damit nichts verloren geht.',
    storage_unavailable:
      'Dieser Browser erlaubt kein Speichern (zum Beispiel im privaten Modus). Lade deine Schrift vor dem Schließen herunter.',
    storage_failed:
      'Deine letzten Änderungen konnten nicht gespeichert werden. Beim nächsten Schritt versuchen wir es erneut.',
  },
};
