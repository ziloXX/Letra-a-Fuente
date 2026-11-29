import type { GlyphBlockId } from '../core/layout';

export type Locale = 'en' | 'es' | 'pt' | 'fr' | 'de';

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_OPTIONS: ReadonlyArray<{ code: Locale; nativeName: string }> = [
  { code: 'en', nativeName: 'English' },
  { code: 'es', nativeName: 'Español' },
  { code: 'pt', nativeName: 'Português' },
  { code: 'fr', nativeName: 'Français' },
  { code: 'de', nativeName: 'Deutsch' },
];

export interface Translations {
  meta: {
    title: string;
    description: string;
  };
  defaults: {
    fontName: string;
    demoFontName: string;
    templateFileName: string;
  };
  header: {
    subtitle: string;
    fontLabel: string;
    fontTitle: string;
    fontAria: string;
    lettersCount: (done: number, total: number) => string;
    progressTitle: string;
    clear: string;
    clearTitle: string;
    languageAria: string;
    navAria: string;
    tabs: {
      home: string;
      capture: string;
      grid: (count: number) => string;
      studio: string;
    };
  };
  home: {
    eyebrow: string;
    title: string;
    lead: string;
    openStudio: (count: number) => string;
    drawNoPrinter: string;
    trySample: string;
    printerCard: {
      title: string;
      body: string;
      uploadBtn: string;
      downloadBtn: string;
    };
    drawCard: {
      title: string;
      body: string;
      startBtn: string;
    };
    features: {
      noRepeatTitle: string;
      noRepeatBefore: string;
      noRepeatWords: [string, string, string];
      noRepeatMiddle1: string;
      noRepeatMiddle2: string;
      noRepeatAfter: string;
      fixAnyTitle: string;
      fixAnyBefore: string;
      fixAnyChars: [string, string];
      fixAnyMiddle: string;
      fixAnyAfter: string;
      privateTitle: string;
      privateBody: string;
    };
  };
  capture: {
    modeAria: string;
    drawTab: string;
    photoTab: string;
    goStudio: (count: number) => string;
  };
  blocks: Record<
    GlyphBlockId,
    {
      title: string;
      shortTitle: string;
      description: string;
    }
  >;
  draw: {
    modalTitle: (label: string) => string;
    modalSubtitle: string;
    close: string;
    blocksAria: string;
    blockReady: (done: number, total: number) => string;
    charsAria: string;
    toolSection: string;
    pen: string;
    eraser: string;
    hideGuide: string;
    showGuide: string;
    sizeSection: string;
    sizes: {
      thin: string;
      medium: string;
      bold: string;
    };
    undo: string;
    clearLetter: string;
    tipLabel: string;
    tipBody: string;
    prev: string;
    next: string;
    modalAria: string;
  };
  photo: {
    howToTitle: string;
    howToBefore: string;
    howToStrong: string;
    howToAfter: string;
    downloadTemplate: string;
    duplicateTitle: (sheetNum: number) => string;
    duplicateBody: string;
    sensitivity: string;
    strictHint: string;
    sensitiveHint: string;
    photoSlot: (n: number) => string;
    sheetBadge: (sheetNum: number, count: number) => string;
    processing: string;
    needsCorners: string;
    error: string;
    idleBody: string;
    emptyLetters: (count: number) => string;
    emptyLettersHint: string;
    choosePhoto: string;
    changePhoto: string;
    camera: string;
    corners: string;
    rotate: string;
    rotateTitle: string;
    switchSheet: (nextSheet: number) => string;
    removePhotoTitle: string;
    openError: string;
    cornerModal: {
      aria: string;
      title: string;
      subtitle: string;
      imgAlt: string;
      cancel: string;
      confirm: string;
    };
  };
  grid: {
    title: string;
    subtitle: string;
    filterAria: string;
    all: (n: number) => string;
    missing: (n: number) => string;
    twoVersions: string;
    blockDone: (done: number, total: number) => string;
    photoBadge: string;
    drawnBadge: string;
    deleteAria: (label: string) => string;
  };
  preview: {
    sampleText: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    errorPrefix: string;
    loading: string;
    textareaPlaceholder: string;
    paperAria: string;
    papers: {
      ruled: string;
      grid: string;
      cream: string;
      postit: string;
    };
    inkAria: string;
    inks: {
      blue: string;
      black: string;
      pencil: string;
      burgundy: string;
    };
    saveImage: string;
    settingsTitle: string;
    equalizeTitle: string;
    equalizeDesc: string;
    tiltTitle: string;
    tiltDesc: string;
    heartTitle: string;
    heartDesc: string;
    letterSpacing: string;
    spaceWidth: string;
    smoothing: string;
    thickness: string;
    thicknessOptions: {
      thin: string;
      original: string;
      thick: string;
    };
  };
  exportPanel: {
    badge: string;
    title: (name: string) => string;
    summaryReady: (count: number) => string;
    summaryEmpty: string;
    downloadMain: string;
    howToTitle: string;
    windowsLabel: string;
    windowsBody: string;
    macLabel: string;
    macBody: string;
    appsLabel: string;
    appsBodyBefore: string;
    appsBodyAfter: string;
    webSummary: string;
    downloadZip: string;
    versionA: string;
    versionB: string;
    cssLabel: string;
    copy: string;
    copied: string;
  };
  errors: {
    buildFont: string;
  };
}
