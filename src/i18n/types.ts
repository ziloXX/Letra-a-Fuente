import type { AppErrorCode } from '../core/errors';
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

export interface WebKitReadmeParams {
  name: string;
  fontFile: string;
  fontA: string;
  fontB: string;
  example: string;
  script: string;
}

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
  app: {
    loading: string;
  };
  header: {
    subtitle: string;
    homeAria: string;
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
  confirm: {
    cancel: string;
    demoTitle: string;
    demoBody: (count: number) => string;
    demoConfirm: string;
    resetTitle: string;
    resetBody: (count: number) => string;
    resetConfirm: string;
    deleteOtherTitle: string;
    deleteOtherBody: (count: number) => string;
    deleteOtherConfirm: string;
  };
  undo: {
    action: string;
    dismiss: string;
    demoLoaded: string;
    projectReset: string;
    letterDeleted: (label: string) => string;
    otherDeleted: (count: number) => string;
    photoRemoved: (photoNumber: number) => string;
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
    }
  >;
  draw: {
    modalTitle: (label: string) => string;
    modalSubtitle: string;
    close: string;
    blocksAria: string;
    blockReady: (done: number, total: number) => string;
    charsAria: string;
    padAria: (label: string) => string;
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
    restoreOriginal: string;
    photoLayerHint: string;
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
    languageReminder: (language: string) => string;
    downloadTemplate: string;
    duplicateTitle: (sheetNum: number) => string;
    duplicateBody: string;
    otherLanguageTitle: (language: string) => string;
    otherLanguageBody: string;
    switchAppLanguage: (language: string) => string;
    sensitivity: string;
    strictHint: string;
    sensitiveHint: string;
    photoSlot: (n: number) => string;
    sheetBadge: (sheetNum: number, count: number) => string;
    processing: string;
    needsCorners: string;
    uncertainBadge: string;
    uncertainTitle: string;
    uncertainBody: string;
    uncertainLayoutBody: string;
    pickSheet: (sheetNum: number) => string;
    error: string;
    idleBody: string;
    emptyLetters: (count: number) => string;
    emptyLettersHint: string;
    choosePhoto: string;
    changePhoto: string;
    camera: string;
    /** Nombre para lectores de pantalla de un botón de una foto: «Elegir foto (Foto 1)». */
    slotAction: (action: string, slotName: string) => string;
    corners: string;
    rotate: string;
    rotateTitle: string;
    switchSheet: (nextSheet: number) => string;
    removePhotoTitle: string;
    cornerModal: {
      title: string;
      subtitle: string;
      keyboardHint: string;
      imgAlt: string;
      handleNames: [string, string, string, string];
      handleAria: (name: string) => string;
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
    editedBadge: string;
    editAria: (label: string) => string;
    deleteAria: (label: string) => string;
    otherTitle: string;
    otherBody: (count: number) => string;
    otherDeleteAll: string;
  };
  preview: {
    sampleText: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    errorPrefix: string;
    loading: string;
    previewFailed: string;
    textareaLabel: string;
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
    /** Nombre base del archivo de imagen (sin extensión). */
    imageFileName: string;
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
    wordLabel: string;
    wordBody: string;
    limitsTitle: string;
    canvaBody: string;
    onlineBody: string;
    mobileBody: string;
    webSummary: string;
    downloadZip: string;
    preparingZip: string;
    updating: string;
    versionA: string;
    versionB: string;
    cssLabel: string;
    /** Nombre de clase del código de ejemplo para la página web (letras, números y guiones). */
    cssClassName: string;
    copy: string;
    copied: string;
  };
  webKit: {
    /** Nombres base de archivo, sin extensión. */
    zipName: string;
    readmeName: string;
    exampleName: string;
    scriptName: string;
    pageTitle: (name: string) => string;
    sampleText: string;
    singleFileText: string;
    placeholder: string;
    readme: (p: WebKitReadmeParams) => string;
  };
  errors: Record<AppErrorCode, string>;
}
