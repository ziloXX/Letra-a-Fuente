import type { Translations } from './types';

const letters = (count: number) => (count === 1 ? '1 letter' : `${count} letters`);

export const en: Translations = {
  meta: {
    title: 'Letra a Fuente · Turn your handwriting into a font',
    description:
      'Turn your handwriting into an installable font using paper photos or by drawing directly on screen.',
  },
  defaults: {
    fontName: 'MyFont',
    demoFontName: 'SampleHand',
    templateFileName: 'template-en.pdf',
  },
  app: {
    loading: 'Loading your saved work…',
  },
  header: {
    subtitle: 'Your own handwriting, ready to use',
    homeAria: 'Letra a Fuente, go to home',
    fontLabel: 'Font',
    fontTitle: 'Name of your font',
    fontAria: 'Font name',
    lettersCount: (done, total) => `${done} / ${total} letters`,
    progressTitle: 'Completed letters',
    clear: 'Reset',
    clearTitle: 'Start over',
    languageAria: 'Language',
    navAria: 'Main steps',
    tabs: {
      home: 'Home',
      capture: 'Draw or Upload',
      grid: (count) => `Grid (${count})`,
      studio: 'Test & Download',
    },
  },
  confirm: {
    cancel: 'Cancel',
    demoTitle: 'Replace your letters with the sample?',
    demoBody: (count) =>
      `You already have ${letters(count)}. The sample handwriting will take ${count === 1 ? 'its' : 'their'} place. You can undo it right after.`,
    demoConfirm: 'Use the sample',
    resetTitle: 'Start over from scratch?',
    resetBody: (count) =>
      `This clears your ${letters(count)}, the font name and your settings. You can undo it right after.`,
    resetConfirm: 'Clear everything',
    deleteOtherTitle: 'Delete letters from another language?',
    deleteOtherBody: (count) =>
      `${letters(count)} from a template in another language will be deleted. You can undo it right after.`,
    deleteOtherConfirm: 'Delete them',
  },
  undo: {
    action: 'Undo',
    dismiss: 'Close message',
    demoLoaded: 'Sample handwriting loaded.',
    projectReset: 'Everything was cleared.',
    letterDeleted: (label) => `Letter ${label} deleted.`,
    otherDeleted: (count) => `${letters(count)} deleted.`,
    photoRemoved: (photoNumber) => `Photo ${photoNumber} removed.`,
  },
  home: {
    eyebrow: 'Real handwriting, natural and never repetitive',
    title: 'Turn your handwriting into a font you can use anywhere.',
    lead: 'Print the template and take two phone photos, or draw each letter right on screen with your finger, stylus, or mouse. Free, fast, and no account needed.',
    openStudio: (count) => `Test your font (${letters(count)})`,
    drawNoPrinter: 'Draw without a printer',
    trySample: 'Try with a sample font',
    printerCard: {
      title: 'I have a printer (2 photos)',
      body: 'Download the printable sheet, fill it in with a dark pen or marker, and take a straight photo of each page. We straighten the photo and crop every letter for you.',
      uploadBtn: 'Upload or take photos',
      downloadBtn: 'Download template',
    },
    drawCard: {
      title: 'No printer (finger or pen)',
      body: 'Draw letter by letter directly on screen with helpful line guides and smooth ink strokes. As soon as you finish lowercase letters, you can test full sentences.',
      startBtn: 'Start drawing',
    },
    features: {
      noRepeatTitle: 'Never looks copy-pasted',
      noRepeatBefore: 'Every lowercase letter has two distinct versions, so words like ',
      noRepeatWords: ['balloon', 'coffee', 'letter'],
      noRepeatMiddle1: ', ',
      noRepeatMiddle2: ', or ',
      noRepeatAfter: ' look genuinely handwritten.',
      fixAnyTitle: 'Fix any single letter',
      fixAnyBefore: 'Did a ',
      fixAnyChars: ['g', 'y'],
      fixAnyMiddle: ' or ',
      fixAnyAfter: ' look blurry in your photo? Tap it in the grid and redraw it in seconds.',
      privateTitle: 'Private & saved automatically',
      privateBody:
        'Your photos and handwriting never leave your device, and your progress saves automatically so you can continue anytime.',
    },
  },
  capture: {
    modeAria: 'Input method',
    drawTab: 'Draw on screen',
    photoTab: 'Upload template photos',
    goStudio: (count) => `Test & download (${count})`,
  },
  blocks: {
    'lower-a': {
      title: '1. Lowercase',
    },
    'lower-b': {
      title: '2. Second version',
    },
    upper: {
      title: '3. Uppercase',
    },
    symbols: {
      title: '4. Numbers & signs',
    },
  },
  draw: {
    modalTitle: (label) => `Edit letter: ${label}`,
    modalSubtitle: 'Draw over the guides with your finger, pen, or mouse. Saves automatically.',
    close: 'Close',
    blocksAria: 'Letter groups',
    blockReady: (done, total) => `${done} / ${total} ready`,
    charsAria: 'Letters in this group',
    padAria: (label) => `Drawing area for the letter ${label}`,
    toolSection: 'TOOL & STROKE',
    pen: 'Pen',
    eraser: 'Eraser',
    hideGuide: 'Hide guide',
    showGuide: 'Show guide',
    sizeSection: 'TIP SIZE',
    sizes: {
      thin: 'Thin',
      medium: 'Medium',
      bold: 'Bold',
    },
    undo: 'Undo',
    clearLetter: 'Clear letter',
    restoreOriginal: 'Restore photo letter',
    photoLayerHint:
      'You are drawing over the letter from your photo. New strokes add to it and the eraser can also remove parts of the photo.',
    tipLabel: 'Tip:',
    tipBody:
      'rest the bottom of each letter on the blue line. Lowercase letters reach the dashed line; capitals reach the top line. With a pressure pen, pressing harder thickens the stroke.',
    prev: 'Previous',
    next: 'Next',
    modalAria: 'Letter editor',
  },
  photo: {
    howToTitle: 'How to take the photos:',
    howToBefore:
      'Print the template at actual size (100%), write with a dark pen or marker, and take one photo per page in even light with ',
    howToStrong: 'all 4 black corner squares clearly visible',
    howToAfter: '.',
    languageReminder: (language) =>
      `Use the ${language} template to have every letter you need. If you print another language by mistake, no problem: sheets with a language mark are read in their own order automatically.`,
    downloadTemplate: 'Download template',
    duplicateTitle: (sheetNum) => `Both photos were detected as Sheet ${sheetNum}.`,
    duplicateBody:
      'If you uploaded two different sheets and the top mark was hard to read, switch one card manually using the Switch to Sheet button.',
    otherLanguageTitle: (language) => `This sheet comes from the ${language} template.`,
    otherLanguageBody:
      'We read it in its own letter order, so no letter gets mixed up. You can keep going or switch the app to that language.',
    switchAppLanguage: (language) => `Switch the app to ${language}`,
    sensitivity: 'Ink sensitivity',
    strictHint: 'Stricter (avoids shadows & smudges)',
    sensitiveHint: 'More sensitive (picks up lighter ink)',
    photoSlot: (n) => `Photo ${n}`,
    sheetBadge: (sheetNum, count) => `Sheet ${sheetNum} of 2 · ${letters(count)}`,
    processing: 'Processing…',
    needsCorners: 'Mark corners needed',
    uncertainBadge: 'Sheet 1 or 2?',
    uncertainTitle: 'We could not tell which sheet this is.',
    uncertainBody: 'Choose it below so we can cut out the right letters.',
    uncertainLayoutBody:
      'The photo does not quite look like the template. Check that the 4 corner points sit on the black squares, or choose the sheet below.',
    pickSheet: (sheetNum) => `It is Sheet ${sheetNum}`,
    error: 'Error',
    idleBody:
      'Order does not matter: we automatically recognize Sheet 1 (lowercase) and Sheet 2 (uppercase, numbers, and signs). Any phone photo works.',
    emptyLetters: (count) => `Empty letters (${count}):`,
    emptyLettersHint: ' — you can draw them in the Grid or raise ink sensitivity.',
    choosePhoto: 'Choose photo',
    changePhoto: 'Change photo',
    camera: 'Camera',
    slotAction: (action, slotName) => `${action} (${slotName})`,
    corners: 'Corners',
    rotate: 'Rotate',
    rotateTitle: 'Rotate 90 degrees if sideways or upside down',
    switchSheet: (nextSheet) => `Switch to Sheet ${nextSheet}`,
    removePhotoTitle: 'Remove photo',
    cornerModal: {
      title: 'Place on the 4 black corner squares',
      subtitle: 'Drag each handle to the center of the 4 square markers on the page.',
      keyboardHint:
        'You can also select a point and move it with the arrow keys (hold Shift for bigger steps).',
      imgAlt: 'Photo for corner adjustment',
      handleNames: ['top left', 'top right', 'bottom right', 'bottom left'],
      handleAria: (name) => `Corner point ${name}`,
      cancel: 'Cancel',
      confirm: 'Straighten & crop letters',
    },
  },
  grid: {
    title: 'Letter grid',
    subtitle: 'Tap any letter to draw or fix it without reprinting the sheet.',
    filterAria: 'Filter letters',
    all: (n) => `All (${n})`,
    missing: (n) => `Missing (${n})`,
    twoVersions: 'Two versions',
    blockDone: (done, total) => `${done} / ${total} complete`,
    photoBadge: 'Photo',
    drawnBadge: 'Drawn',
    editedBadge: 'Retouched',
    editAria: (label) => `Edit ${label}`,
    deleteAria: (label) => `Delete ${label}`,
    otherTitle: 'Letters from another language',
    otherBody: (count) =>
      `You have ${letters(count)} saved from a template in another language. ${count === 1 ? 'It is' : 'They are'} still part of your font.`,
    otherDeleteAll: 'Delete them all',
  },
  preview: {
    sampleText:
      'Hello! This is written in my own handwriting.\nRepeated letters in balloon, coffee, or letter always look natural. ♥',
    emptyTitle: 'No letters added yet',
    emptyBody:
      'Upload your template photos or draw a few lowercase letters on screen to see your font come alive here.',
    emptyCta: 'Go to Draw or Upload',
    errorPrefix: 'Could not build the font:',
    loading: 'Preparing your font…',
    previewFailed:
      'This browser could not show the preview of your font. You can still download it and try it on your computer.',
    textareaLabel: 'Text to test',
    textareaPlaceholder: 'Type anything to test your handwriting...',
    paperAria: 'Paper style',
    papers: {
      ruled: 'Ruled',
      grid: 'Grid',
      cream: 'Plain',
      postit: 'Sticky note',
    },
    inkAria: 'Ink color',
    inks: {
      blue: 'Blue pen',
      black: 'Black ink',
      pencil: 'Pencil',
      burgundy: 'Burgundy',
    },
    saveImage: 'Save as image',
    imageFileName: 'note',
    settingsTitle: 'Tune your handwriting',
    equalizeTitle: 'Even out lowercase sizes',
    equalizeDesc:
      'Makes lowercase letters a balanced height while keeping tall letters (b, d, l) taller and letters with tails (g, j, p, q, y) dipping below the line',
    tiltTitle: 'Natural tilt in preview',
    tiltDesc:
      'Adds a gentle tilt to each letter here and in the web kit. In the downloaded font the letters stay upright.',
    heartTitle: 'Use neat heart automatically (♥)',
    heartDesc: 'Turn off to use the heart you drew yourself',
    letterSpacing: 'Letter spacing',
    spaceWidth: 'Word space width',
    smoothing: 'Stroke smoothing',
    thickness: 'Line thickness',
    thicknessOptions: {
      thin: 'Thinner',
      original: 'Original',
      thick: 'Bolder',
    },
  },
  exportPanel: {
    badge: 'Ready to use',
    title: (name) => `Download ${name}`,
    summaryReady: (count) => `${letters(count)} ready to install on your computer or use in your designs.`,
    summaryEmpty: 'Add at least one letter to enable download.',
    downloadMain: 'Download my font',
    howToTitle: 'How to use it on your computer:',
    windowsLabel: 'Windows:',
    windowsBody: 'double-click the downloaded file and click Install.',
    macLabel: 'Mac:',
    macBody: 'double-click the downloaded file and click Install Font.',
    appsLabel: 'Photoshop, Pages, Illustrator & more:',
    appsBodyBefore: 'once installed, pick ',
    appsBodyAfter:
      ' from the font menu. In most design apps repeated letters switch between your two versions by themselves.',
    wordLabel: 'Word:',
    wordBody:
      'to make repeated letters vary, select your text, open the font window (Ctrl+D, or Format > Font on Mac), go to the Advanced tab and tick “Use Contextual Alternates”.',
    limitsTitle: 'Good to know',
    canvaBody:
      'Canva lets you upload your own font only on paid plans, and there repeated letters may look the same.',
    onlineBody:
      'Online documents such as Google Docs cannot use fonts installed on your computer.',
    mobileBody:
      'On phones and tablets, installing a font needs an extra app, and many apps only show the first version of each letter.',
    webSummary: 'Want to use it on a website?',
    downloadZip: 'Download full web kit (.zip)',
    preparingZip: 'Preparing the kit…',
    updating: 'Updating your font… Downloads will be ready in a moment.',
    versionA: 'Version A',
    versionB: 'Version B',
    cssLabel: 'Sample code for your website',
    cssClassName: 'my-note',
    copy: 'Copy',
    copied: 'Copied',
  },
  webKit: {
    zipName: 'web-kit',
    readmeName: 'README',
    exampleName: 'example',
    scriptName: 'alternate',
    pageTitle: (name) => `${name} · Your handwriting sample`,
    sampleText:
      'Hello! This is written in my own handwriting.\nIn balloon, coffee or letter the two versions take turns by themselves. ♥',
    singleFileText: 'This line uses only the single font file.',
    placeholder: 'Type something to try it...',
    readme: ({ name, fontFile, fontA, fontB, example, script }) => `LETRA A FUENTE - YOUR FONT KIT (${name})
==========================================

What is inside:

1. ${fontFile}
   Your font in a single file. Install it on your computer to use it in
   Word, Pages, Photoshop and other apps. In apps that allow it, repeated
   letters switch between your two versions by themselves.

2. ${fontA} and ${fontB}
   The two versions of your handwriting, separately. They are used by
   ${example} and ${script} to alternate letters and add a gentle tilt.

3. ${example}
   Double-click it to open it in your browser and see your handwriting
   in action. It works straight from this folder.

4. ${script}
   The little program that alternates the letters, in case you want to
   use it on your own website.

How to install on Windows:
  Double-click ${fontFile} and click "Install".

How to install on Mac:
  Double-click ${fontFile} and click "Install Font".

In Word, to make repeated letters vary: select the text, open the font
window (Ctrl+D), go to the Advanced tab and tick "Use Contextual Alternates".
`,
  },
  errors: {
    photo_open: 'Could not open this photo. Please try another image.',
    photo_iphone:
      'Could not open this iPhone photo. Try taking it again, or set the camera to “Most Compatible”.',
    scan_failed: 'Could not process this photo. Try another one with all 4 corner squares visible.',
    cache_miss: 'This photo is no longer in memory. Please choose it again.',
    worker_crashed: 'Photo processing stopped unexpectedly. Please choose the photo again.',
    font_build: 'Could not create the font. Try redrawing the last letter you changed.',
    zip_build: 'Could not prepare the web kit. Please try again.',
    storage_quota:
      'There is no space left to save your progress on this device. Download your font so you do not lose it.',
    storage_unavailable:
      'This browser does not allow saving your progress (for example, in private mode). Download your font before closing.',
    storage_failed: 'Your latest changes could not be saved. We will try again with the next change.',
  },
};
