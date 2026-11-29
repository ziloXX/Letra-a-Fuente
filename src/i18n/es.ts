import type { Translations } from './types';

const letras = (count: number) => (count === 1 ? '1 letra' : `${count} letras`);

export const es: Translations = {
  meta: {
    title: 'Letra a Fuente · Tu letra a mano como fuente',
    description:
      'Convertí tu letra manuscrita en una fuente lista para usar, con fotos de papel o dibujando directo en pantalla.',
  },
  defaults: {
    fontName: 'MiLetra',
    demoFontName: 'LetraMuestra',
    templateFileName: 'plantilla-es.pdf',
  },
  app: {
    loading: 'Cargando tu avance…',
  },
  header: {
    subtitle: 'Tu letra a mano, lista para usar',
    homeAria: 'Letra a Fuente, ir al inicio',
    fontLabel: 'Fuente',
    fontTitle: 'Nombre de tu fuente',
    fontAria: 'Nombre de la fuente',
    lettersCount: (done, total) => `${done} / ${total} letras`,
    progressTitle: 'Letras completadas',
    clear: 'Limpiar',
    clearTitle: 'Empezar de cero',
    languageAria: 'Idioma',
    navAria: 'Pasos principales',
    tabs: {
      home: 'Inicio',
      capture: 'Capturar o Dibujar',
      grid: (count) => `Grilla (${count})`,
      studio: 'Probar y Descargar',
    },
  },
  confirm: {
    cancel: 'Cancelar',
    demoTitle: '¿Reemplazar tus letras por la letra de muestra?',
    demoBody: (count) =>
      `Ya tenés ${letras(count)}. La letra de muestra va a ocupar su lugar. Podés deshacerlo enseguida.`,
    demoConfirm: 'Usar la muestra',
    resetTitle: '¿Empezar de cero?',
    resetBody: (count) =>
      `Se borran ${count === 1 ? 'tu única letra' : `tus ${count} letras`}, el nombre de la fuente y tus ajustes. Podés deshacerlo enseguida.`,
    resetConfirm: 'Borrar todo',
    deleteOtherTitle: '¿Borrar las letras de otro idioma?',
    deleteOtherBody: (count) =>
      `${count === 1 ? 'Se borra' : 'Se borran'} ${letras(count)} de una plantilla en otro idioma. Podés deshacerlo enseguida.`,
    deleteOtherConfirm: 'Borrarlas',
  },
  undo: {
    action: 'Deshacer',
    dismiss: 'Cerrar aviso',
    demoLoaded: 'Se cargó la letra de muestra.',
    projectReset: 'Se borró todo.',
    letterDeleted: (label) => `Se borró la letra ${label}.`,
    otherDeleted: (count) => `${count === 1 ? 'Se borró' : 'Se borraron'} ${letras(count)}.`,
    photoRemoved: (photoNumber) => `Se quitó la foto ${photoNumber}.`,
  },
  home: {
    eyebrow: 'Tu letra real, natural y sin repeticiones',
    title: 'Convertí tu letra a mano en una fuente para usar donde quieras.',
    lead: 'Imprimí la plantilla y sacale dos fotos con el celular, o dibujá cada letra directo con el dedo, lápiz táctil o mouse. Gratis, rápido y sin crear cuenta.',
    openStudio: (count) => `Ir a probar tu fuente (${letras(count)})`,
    drawNoPrinter: 'Dibujar sin impresora',
    trySample: 'Probar con letra de muestra',
    printerCard: {
      title: 'Tengo impresora (2 fotos)',
      body: 'Descargá la hoja para imprimir, completala con birome o fibra oscura y sacale una foto de frente a cada página. Nosotros enderezamos la foto y recortamos cada letra.',
      uploadBtn: 'Subir o sacar fotos',
      downloadBtn: 'Bajar plantilla',
    },
    drawCard: {
      title: 'Sin impresora (dedo o lápiz)',
      body: 'Dibujá letra por letra directo en pantalla, con guías de renglón y trazo suave. Apenas terminás las minúsculas ya podés probar frases completas.',
      startBtn: 'Empezar a dibujar',
    },
    features: {
      noRepeatTitle: 'No se ve repetida',
      noRepeatBefore: 'Cada minúscula tiene dos versiones distintas, así en palabras como ',
      noRepeatWords: ['lluvia', 'perro', 'acceso'],
      noRepeatMiddle1: ', ',
      noRepeatMiddle2: ' o ',
      noRepeatAfter: ' tu letra se ve natural de verdad.',
      fixAnyTitle: 'Corregí cualquier letra',
      fixAnyBefore: '¿Una ',
      fixAnyChars: ['g', 'ñ'],
      fixAnyMiddle: ' o una ',
      fixAnyAfter: ' salió rara en la foto? Tocala en la grilla y volvé a dibujarla en segundos.',
      privateTitle: 'Privado y se guarda solo',
      privateBody:
        'Tus fotos y tu letra quedan solo en tu dispositivo, y tu avance se guarda automáticamente para seguir después.',
    },
  },
  capture: {
    modeAria: 'Modo de entrada',
    drawTab: 'Dibujar en pantalla',
    photoTab: 'Subir fotos de plantilla',
    goStudio: (count) => `Probar y descargar (${count})`,
  },
  blocks: {
    'lower-a': {
      title: '1. Minúsculas',
    },
    'lower-b': {
      title: '2. Segunda versión',
    },
    upper: {
      title: '3. Mayúsculas',
    },
    symbols: {
      title: '4. Números y signos',
    },
  },
  draw: {
    modalTitle: (label) => `Editar letra: ${label}`,
    modalSubtitle: 'Dibujá encima con dedo, lápiz o mouse. Se guarda automáticamente.',
    close: 'Cerrar',
    blocksAria: 'Bloques de letras',
    blockReady: (done, total) => `${done} / ${total} listas`,
    charsAria: 'Letras del bloque',
    padAria: (label) => `Zona de dibujo de la letra ${label}`,
    toolSection: 'HERRAMIENTA Y TRAZO',
    pen: 'Birome',
    eraser: 'Goma',
    hideGuide: 'Ocultar guía',
    showGuide: 'Ver guía',
    sizeSection: 'GROSOR DE PUNTA',
    sizes: {
      thin: 'Fino',
      medium: 'Medio',
      bold: 'Grueso',
    },
    undo: 'Deshacer',
    clearLetter: 'Borrar letra',
    restoreOriginal: 'Restaurar letra de la foto',
    photoLayerHint:
      'Estás dibujando sobre la letra de tu foto. Los trazos nuevos se suman y la goma también puede borrar partes de la foto.',
    tipLabel: 'Tip:',
    tipBody:
      'apoyá la base de cada letra en la línea azul. Minúsculas hasta la línea punteada; mayúsculas hasta la línea superior. Si dibujás con lápiz táctil, la presión cambia el grosor del trazo.',
    prev: 'Anterior',
    next: 'Siguiente',
    modalAria: 'Editor de letra',
  },
  photo: {
    howToTitle: '¿Cómo sacar las fotos?',
    howToBefore:
      'Imprimí la plantilla en tamaño real (100 %), escribí con birome o fibra oscura y sacá una foto por hoja con luz pareja y los ',
    howToStrong: '4 cuadrados negros a la vista',
    howToAfter: '.',
    languageReminder: (language) =>
      `Usá la plantilla en ${language} para tener todas las letras que necesitás. Si imprimiste otro idioma por error, no pasa nada: las hojas con marca de idioma se leen solas en su propio orden.`,
    downloadTemplate: 'Descargar plantilla',
    duplicateTitle: (sheetNum) => `Ambas fotos se detectaron como Hoja ${sheetNum}.`,
    duplicateBody:
      'Si subiste las dos hojas distintas y la marquita superior no se leyó bien, podés cambiar manualmente cuál es cuál con el botón Cambiar a Hoja en una de las tarjetas.',
    otherLanguageTitle: (language) => `Esta hoja es de la plantilla en ${language}.`,
    otherLanguageBody:
      'La leímos con su propio orden de letras para que ninguna se mezcle. Podés seguir así o cambiar la app a ese idioma.',
    switchAppLanguage: (language) => `Cambiar la app a ${language}`,
    sensitivity: 'Sensibilidad de tinta',
    strictHint: 'Más estricto (evita manchas/sombras)',
    sensitiveHint: 'Más sensible (rescata birome clarita)',
    photoSlot: (n) => `Foto ${n}`,
    sheetBadge: (sheetNum, count) => `Hoja ${sheetNum} de 2 · ${letras(count)}`,
    processing: 'Procesando…',
    needsCorners: 'Requiere marcar esquinas',
    uncertainBadge: '¿Hoja 1 o 2?',
    uncertainTitle: 'No pudimos saber qué hoja es.',
    uncertainBody: 'Elegila acá abajo para recortar las letras correctas.',
    uncertainLayoutBody:
      'La foto no se parece del todo a la plantilla. Revisá que los 4 puntos de las esquinas estén sobre los cuadrados negros, o elegí la hoja acá abajo.',
    pickSheet: (sheetNum) => `Es la Hoja ${sheetNum}`,
    error: 'Error',
    idleBody:
      'El orden no importa: reconocemos automáticamente si es la Hoja 1 (minúsculas) o la Hoja 2 (mayúsculas, números y signos). Podés usar cualquier foto de tu celular.',
    emptyLetters: (count) => `Letras vacías (${count}):`,
    emptyLettersHint: ' — podés dibujarlas en la Grilla o subir la sensibilidad de tinta.',
    choosePhoto: 'Elegir foto',
    changePhoto: 'Cambiar foto',
    camera: 'Cámara',
    slotAction: (action, slotName) => `${action} (${slotName})`,
    corners: 'Esquinas',
    rotate: 'Rotar',
    rotateTitle: 'Rotar 90 grados si quedó de lado o al revés',
    switchSheet: (nextSheet) => `Cambiar a Hoja ${nextSheet}`,
    removePhotoTitle: 'Quitar foto',
    cornerModal: {
      title: 'Ubicá los 4 cuadrados negros de las esquinas',
      subtitle: 'Arrastrá cada punto al centro de los 4 marcadores cuadrados de la hoja.',
      keyboardHint:
        'También podés elegir un punto y moverlo con las flechas del teclado (con Mayús avanza más rápido).',
      imgAlt: 'Foto para ajustar esquinas',
      handleNames: ['superior izquierda', 'superior derecha', 'inferior derecha', 'inferior izquierda'],
      handleAria: (name) => `Punto de la esquina ${name}`,
      cancel: 'Cancelar',
      confirm: 'Enderezar y recortar letras',
    },
  },
  grid: {
    title: 'Grilla de letras',
    subtitle: 'Tocá cualquier letra para dibujarla o corregirla sin volver a imprimir la hoja.',
    filterAria: 'Filtrar letras',
    all: (n) => `Todas (${n})`,
    missing: (n) => `Faltantes (${n})`,
    twoVersions: 'Dos versiones',
    blockDone: (done, total) => `${done} / ${total} completas`,
    photoBadge: 'Foto',
    drawnBadge: 'Dibujo',
    editedBadge: 'Retocada',
    editAria: (label) => `Editar ${label}`,
    deleteAria: (label) => `Borrar ${label}`,
    otherTitle: 'Letras de otro idioma',
    otherBody: (count) =>
      count === 1
        ? 'Tenés 1 letra guardada de una plantilla en otro idioma. Sigue formando parte de tu fuente.'
        : `Tenés ${count} letras guardadas de una plantilla en otro idioma. Siguen formando parte de tu fuente.`,
    otherDeleteAll: 'Borrarlas todas',
  },
  preview: {
    sampleText:
      '¡Hola! Esto está escrito con mi propia letra.\nEn lluvia, perro o acceso las letras repetidas usan versiones distintas. ♥',
    emptyTitle: 'Todavía no hay letras cargadas',
    emptyBody:
      'Subí las fotos de tu plantilla o dibujá algunas minúsculas en pantalla para ver tu fuente cobrar vida acá.',
    emptyCta: 'Ir a Capturar o Dibujar',
    errorPrefix: 'No se pudo armar la fuente:',
    loading: 'Preparando tu fuente…',
    previewFailed:
      'Este navegador no pudo mostrar la vista previa de tu fuente. Igual podés descargarla y probarla en tu compu.',
    textareaLabel: 'Texto de prueba',
    textareaPlaceholder: 'Escribí cualquier frase para probar tu letra...',
    paperAria: 'Tipo de papel',
    papers: {
      ruled: 'Rayado',
      grid: 'Cuadriculado',
      cream: 'Liso',
      postit: 'Post-it',
    },
    inkAria: 'Color de tinta',
    inks: {
      blue: 'Birome azul',
      black: 'Tinta negra',
      pencil: 'Lápiz',
      burgundy: 'Bordó',
    },
    saveImage: 'Guardar como imagen',
    imageFileName: 'nota',
    settingsTitle: 'Ajustes de tu letra',
    equalizeTitle: 'Emparejar tamaño de minúsculas',
    equalizeDesc:
      'Hace que todas las minúsculas midan parecido, dejando más altas la b, d, l y por debajo del renglón la g, j, p, q, y',
    tiltTitle: 'Inclinación natural en la vista previa',
    tiltDesc:
      'Inclina apenas cada letra acá y en el paquete para tu web. En la fuente descargada las letras quedan derechas.',
    heartTitle: 'Usar corazón prolijo automático (♥)',
    heartDesc: 'Si lo desactivás, usa el corazón que dibujaste vos',
    letterSpacing: 'Espaciado entre letras',
    spaceWidth: 'Ancho del espacio',
    smoothing: 'Suavizado del trazo',
    thickness: 'Grosor de la letra',
    thicknessOptions: {
      thin: 'Más fino',
      original: 'Original',
      thick: 'Más grueso',
    },
  },
  exportPanel: {
    badge: 'Lista para usar',
    title: (name) => `Descargar ${name}`,
    summaryReady: (count) =>
      `${letras(count)} ${count === 1 ? 'lista' : 'listas'} para instalar en tu compu o usar en tus diseños.`,
    summaryEmpty: 'Cargá al menos una letra para habilitar la descarga.',
    downloadMain: 'Descargar mi fuente',
    howToTitle: 'Cómo usarla en tu compu:',
    windowsLabel: 'Windows:',
    windowsBody: 'doble clic en el archivo descargado y apretá Instalar.',
    macLabel: 'Mac:',
    macBody: 'doble clic en el archivo descargado y apretá Instalar tipo de letra.',
    appsLabel: 'Photoshop, Pages, Illustrator y más:',
    appsBodyBefore: 'una vez instalada, buscala como ',
    appsBodyAfter:
      '. En la mayoría de los programas de diseño las letras repetidas se alternan solas entre tus dos versiones.',
    wordLabel: 'Word:',
    wordBody:
      'para que las letras repetidas varíen, seleccioná el texto, abrí la ventana de fuente (Ctrl+D, o Formato > Fuente en Mac), entrá en la pestaña Avanzado y marcá “Usar alternativas contextuales”.',
    limitsTitle: 'Para tener en cuenta',
    canvaBody:
      'Canva solo deja subir fuentes propias en sus planes pagos, y ahí las letras repetidas pueden verse iguales.',
    onlineBody:
      'Los documentos en línea, como Google Docs, no pueden usar fuentes instaladas en tu compu.',
    mobileBody:
      'En celulares y tablets, instalar una fuente requiere una app extra, y muchas apps muestran solo la primera versión de cada letra.',
    webSummary: '¿La querés usar en una página web?',
    downloadZip: 'Descargar paquete completo (.zip)',
    preparingZip: 'Preparando el paquete…',
    updating: 'Actualizando tu fuente… En un momento vas a poder descargarla.',
    versionA: 'Versión A',
    versionB: 'Versión B',
    cssLabel: 'Código de ejemplo para tu web',
    cssClassName: 'mi-texto',
    copy: 'Copiar',
    copied: 'Copiado',
  },
  webKit: {
    zipName: 'kit-web',
    readmeName: 'LEEME',
    exampleName: 'ejemplo',
    scriptName: 'alternar',
    pageTitle: (name) => `${name} · Muestra de tu letra`,
    sampleText:
      '¡Hola! Esto está escrito con mi propia letra.\nEn lluvia, perro o acceso las dos versiones se turnan solas. ♥',
    singleFileText: 'Esta línea usa solamente el archivo único de la fuente.',
    placeholder: 'Escribí algo para probar...',
    readme: ({ name, fontFile, fontA, fontB, example, script }) => `LETRA A FUENTE - PAQUETE DE TU FUENTE (${name})
==========================================

Qué trae:

1. ${fontFile}
   Tu fuente en un solo archivo. Instalala en tu compu para usarla en
   Word, Pages, Photoshop y otros programas. En los programas que lo
   permiten, las letras repetidas se alternan solas entre tus dos versiones.

2. ${fontA} y ${fontB}
   Las dos versiones de tu letra por separado. Las usan ${example}
   y ${script} para alternar las letras y darles una inclinación suave.

3. ${example}
   Abrilo con doble clic para ver tu letra en el navegador.
   Funciona directo desde esta carpeta.

4. ${script}
   El programita que alterna las letras, por si lo querés usar en tu
   propia página web.

Cómo instalar en Windows:
  Doble clic en ${fontFile} y apretá "Instalar".

Cómo instalar en Mac:
  Doble clic en ${fontFile} y apretá "Instalar tipo de letra".

En Word, para que las letras repetidas varíen: seleccioná el texto, abrí la
ventana de fuente (Ctrl+D), entrá en Avanzado y marcá "Usar alternativas contextuales".
`,
  },
  errors: {
    photo_open: 'No se pudo abrir la foto. Probá con otra imagen.',
    photo_iphone:
      'No se pudo abrir esta foto del iPhone. Probá sacarla de nuevo o configurá la cámara en “Más compatible”.',
    scan_failed: 'No se pudo procesar la foto. Probá con otra donde se vean los 4 cuadrados negros.',
    cache_miss: 'Esta foto ya no está en memoria. Volvé a elegirla.',
    worker_crashed: 'El procesamiento de la foto se cortó. Volvé a elegir la foto.',
    font_build: 'No se pudo crear la fuente. Probá volver a dibujar la última letra que cambiaste.',
    zip_build: 'No se pudo preparar el paquete para tu web. Probá de nuevo.',
    storage_quota:
      'No queda espacio para guardar tu avance en este dispositivo. Descargá tu fuente para no perderla.',
    storage_unavailable:
      'Este navegador no permite guardar tu avance (por ejemplo, en modo privado). Descargá tu fuente antes de cerrar.',
    storage_failed: 'No se pudieron guardar tus últimos cambios. Lo volvemos a intentar con el próximo cambio.',
  },
};
