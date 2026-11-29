import type { Translations } from './types';

const lettres = (count: number) => (count === 1 ? '1 lettre' : `${count} lettres`);

export const fr: Translations = {
  meta: {
    title: 'Letra a Fuente · Transformez votre écriture en police',
    description:
      'Transformez votre écriture manuscrite en une police prête à installer à partir de photos ou en dessinant à l’écran.',
  },
  defaults: {
    fontName: 'MaPolice',
    demoFontName: 'ExempleMain',
    templateFileName: 'modele-fr.pdf',
  },
  app: {
    loading: 'Chargement de votre travail…',
  },
  header: {
    subtitle: 'Votre écriture manuscrite, prête à utiliser',
    homeAria: 'Letra a Fuente, revenir à l’accueil',
    fontLabel: 'Police',
    fontTitle: 'Nom de votre police',
    fontAria: 'Nom de la police',
    lettersCount: (done, total) => `${done} / ${total} lettres`,
    progressTitle: 'Lettres complétées',
    clear: 'Effacer',
    clearTitle: 'Tout recommencer',
    languageAria: 'Langue',
    navAria: 'Étapes principales',
    tabs: {
      home: 'Accueil',
      capture: 'Dessiner ou Importer',
      grid: (count) => `Grille (${count})`,
      studio: 'Tester et Télécharger',
    },
  },
  confirm: {
    cancel: 'Annuler',
    demoTitle: 'Remplacer vos lettres par l’exemple ?',
    demoBody: (count) =>
      `Vous avez déjà ${lettres(count)}. L’écriture d’exemple va ${count === 1 ? 'la' : 'les'} remplacer. Vous pourrez annuler juste après.`,
    demoConfirm: 'Utiliser l’exemple',
    resetTitle: 'Tout recommencer ?',
    resetBody: (count) =>
      `${count === 1 ? 'Votre lettre' : `Vos ${count} lettres`}, le nom de la police et vos réglages seront effacés. Vous pourrez annuler juste après.`,
    resetConfirm: 'Tout effacer',
    deleteOtherTitle: 'Supprimer les lettres d’une autre langue ?',
    deleteOtherBody: (count) =>
      `${lettres(count)} d’un modèle dans une autre langue ${count === 1 ? 'sera supprimée' : 'seront supprimées'}. Vous pourrez annuler juste après.`,
    deleteOtherConfirm: 'Les supprimer',
  },
  undo: {
    action: 'Annuler',
    dismiss: 'Fermer le message',
    demoLoaded: 'Écriture d’exemple chargée.',
    projectReset: 'Tout a été effacé.',
    letterDeleted: (label) => `Lettre ${label} supprimée.`,
    otherDeleted: (count) => `${lettres(count)} ${count === 1 ? 'supprimée' : 'supprimées'}.`,
    photoRemoved: (photoNumber) => `Photo ${photoNumber} retirée.`,
  },
  home: {
    eyebrow: 'Une vraie écriture naturelle, jamais figée',
    title: 'Transformez votre écriture en une police utilisable partout.',
    lead: 'Imprimez le modèle et prenez deux photos avec votre téléphone, ou tracez chaque lettre directement à l’écran au doigt, au stylet ou à la souris. Gratuit et sans compte.',
    openStudio: (count) => `Tester votre police (${lettres(count)})`,
    drawNoPrinter: 'Dessiner sans imprimante',
    trySample: 'Essayer avec un exemple',
    printerCard: {
      title: 'J’ai une imprimante (2 photos)',
      body: 'Téléchargez la feuille, remplissez-la au stylo ou feutre foncé et prenez chaque page bien de face en photo. Nous redressons l’image et découpons chaque lettre.',
      uploadBtn: 'Importer ou photographier',
      downloadBtn: 'Télécharger le modèle',
    },
    drawCard: {
      title: 'Sans imprimante (doigt ou stylet)',
      body: 'Tracez lettre par lettre directement à l’écran avec des lignes repères et un trait lissé. Dès les minuscules terminées, testez des phrases entières.',
      startBtn: 'Commencer à dessiner',
    },
    features: {
      noRepeatTitle: 'Jamais identique deux fois',
      noRepeatBefore: 'Chaque minuscule possède deux variantes, pour que des mots comme ',
      noRepeatWords: ['balle', 'terre', 'tasse'],
      noRepeatMiddle1: ', ',
      noRepeatMiddle2: ' ou ',
      noRepeatAfter: ' paraissent vraiment écrits à la main.',
      fixAnyTitle: 'Corrigez n’importe quelle lettre',
      fixAnyBefore: 'Un ',
      fixAnyChars: ['g', 'é'],
      fixAnyMiddle: ' ou un ',
      fixAnyAfter: ' est flou sur la photo ? Touchez la case dans la grille pour le retracer en un instant.',
      privateTitle: 'Privé et sauvegardé',
      privateBody:
        'Vos photos et votre écriture restent uniquement sur votre appareil, et votre avancée est enregistrée automatiquement.',
    },
  },
  capture: {
    modeAria: 'Mode de saisie',
    drawTab: 'Dessiner à l’écran',
    photoTab: 'Importer les photos du modèle',
    goStudio: (count) => `Tester et télécharger (${count})`,
  },
  blocks: {
    'lower-a': {
      title: '1. Minuscules',
    },
    'lower-b': {
      title: '2. Deuxième version',
    },
    upper: {
      title: '3. Majuscules',
    },
    symbols: {
      title: '4. Chiffres et signes',
    },
  },
  draw: {
    modalTitle: (label) => `Modifier la lettre : ${label}`,
    modalSubtitle: 'Tracez par-dessus au doigt, au stylet ou à la souris. Sauvegarde automatique.',
    close: 'Fermer',
    blocksAria: 'Groupes de lettres',
    blockReady: (done, total) => `${done} / ${total} prêtes`,
    charsAria: 'Lettres du groupe',
    padAria: (label) => `Zone de dessin de la lettre ${label}`,
    toolSection: 'OUTIL ET TRACÉ',
    pen: 'Stylo',
    eraser: 'Gomme',
    hideGuide: 'Masquer le guide',
    showGuide: 'Afficher le guide',
    sizeSection: 'ÉPAISSEUR DE POINTE',
    sizes: {
      thin: 'Fin',
      medium: 'Moyen',
      bold: 'Épais',
    },
    undo: 'Annuler',
    clearLetter: 'Effacer la lettre',
    restoreOriginal: 'Retrouver la lettre de la photo',
    photoLayerHint:
      'Vous dessinez sur la lettre de votre photo. Les nouveaux traits s’ajoutent et la gomme peut aussi effacer des parties de la photo.',
    tipLabel: 'Astuce :',
    tipBody:
      'posez la base de chaque lettre sur la ligne bleue. Les minuscules montent jusqu’aux pointillés ; les majuscules jusqu’à la ligne du haut. Avec un stylet sensible, la pression module le trait.',
    prev: 'Précédente',
    next: 'Suivante',
    modalAria: 'Éditeur de lettre',
  },
  photo: {
    howToTitle: 'Comment prendre les photos ?',
    howToBefore:
      'Imprimez le modèle à taille réelle (100 %), écrivez avec un stylo ou feutre foncé et prenez une photo par page avec un éclairage uniforme et ',
    howToStrong: 'les 4 carrés noirs des coins bien visibles',
    howToAfter: '.',
    languageReminder: (language) =>
      `Utilisez le modèle en ${language} pour avoir toutes les lettres dont vous avez besoin. Si vous imprimez une autre langue par erreur, pas de souci : les feuilles avec une marque de langue sont lues automatiquement dans leur propre ordre.`,
    downloadTemplate: 'Télécharger le modèle',
    duplicateTitle: (sheetNum) => `Les deux photos ont été reconnues comme Feuille ${sheetNum}.`,
    duplicateBody:
      'Si vous avez importé les deux feuilles différentes et que le repère du haut n’a pas été lu correctement, changez l’une des cartes avec le bouton Passer à la Feuille.',
    otherLanguageTitle: (language) => `Cette feuille vient du modèle en ${language}.`,
    otherLanguageBody:
      'Nous l’avons lue dans son propre ordre de lettres pour qu’aucune lettre ne soit mélangée. Vous pouvez continuer ainsi ou passer l’application dans cette langue.',
    switchAppLanguage: (language) => `Passer l’application en ${language}`,
    sensitivity: 'Sensibilité de l’encre',
    strictHint: 'Plus strict (évite taches et ombres)',
    sensitiveHint: 'Plus sensible (capte l’encre claire)',
    photoSlot: (n) => `Photo ${n}`,
    sheetBadge: (sheetNum, count) => `Feuille ${sheetNum} sur 2 · ${lettres(count)}`,
    processing: 'Traitement…',
    needsCorners: 'Coins à placer',
    uncertainBadge: 'Feuille 1 ou 2 ?',
    uncertainTitle: 'Impossible de savoir de quelle feuille il s’agit.',
    uncertainBody: 'Choisissez-la ci-dessous pour découper les bonnes lettres.',
    uncertainLayoutBody:
      'La photo ne ressemble pas tout à fait au modèle. Vérifiez que les 4 points des coins sont sur les carrés noirs, ou choisissez la feuille ci-dessous.',
    pickSheet: (sheetNum) => `C’est la Feuille ${sheetNum}`,
    error: 'Erreur',
    idleBody:
      'L’ordre n’a pas d’importance : nous reconnaissons automatiquement la Feuille 1 (minuscules) et la Feuille 2 (majuscules, chiffres et signes). N’importe quelle photo de téléphone fonctionne.',
    emptyLetters: (count) => `Lettres vides (${count}) :`,
    emptyLettersHint: ' — vous pouvez les dessiner dans la Grille ou augmenter la sensibilité.',
    choosePhoto: 'Choisir une photo',
    changePhoto: 'Changer de photo',
    camera: 'Appareil photo',
    slotAction: (action, slotName) => `${action} (${slotName})`,
    corners: 'Coins',
    rotate: 'Pivoter',
    rotateTitle: 'Pivoter de 90 degrés si la page est de côté ou à l’envers',
    switchSheet: (nextSheet) => `Passer à la Feuille ${nextSheet}`,
    removePhotoTitle: 'Retirer la photo',
    cornerModal: {
      title: 'Placez sur les 4 carrés noirs des coins',
      subtitle: 'Glissez chaque point au centre des 4 repères carrés de la feuille.',
      keyboardHint:
        'Vous pouvez aussi choisir un point et le déplacer avec les flèches du clavier (Maj pour aller plus vite).',
      imgAlt: 'Photo pour ajuster les coins',
      handleNames: ['en haut à gauche', 'en haut à droite', 'en bas à droite', 'en bas à gauche'],
      handleAria: (name) => `Point du coin ${name}`,
      cancel: 'Annuler',
      confirm: 'Redresser et découper les lettres',
    },
  },
  grid: {
    title: 'Grille des lettres',
    subtitle: 'Touchez une lettre pour la dessiner ou la corriger sans réimprimer la feuille.',
    filterAria: 'Filtrer les lettres',
    all: (n) => `Toutes (${n})`,
    missing: (n) => `Manquantes (${n})`,
    twoVersions: 'Deux versions',
    blockDone: (done, total) => `${done} / ${total} complétées`,
    photoBadge: 'Photo',
    drawnBadge: 'Dessin',
    editedBadge: 'Retouchée',
    editAria: (label) => `Modifier ${label}`,
    deleteAria: (label) => `Supprimer ${label}`,
    otherTitle: 'Lettres d’une autre langue',
    otherBody: (count) =>
      count === 1
        ? 'Vous avez 1 lettre enregistrée depuis un modèle dans une autre langue. Elle fait toujours partie de votre police.'
        : `Vous avez ${count} lettres enregistrées depuis un modèle dans une autre langue. Elles font toujours partie de votre police.`,
    otherDeleteAll: 'Tout supprimer',
  },
  preview: {
    sampleText:
      'Salut ! Voici un texte écrit avec ma propre écriture.\nÀ bientôt, déjà Noël : cœur, balle et café restent naturels. ♥',
    emptyTitle: 'Aucune lettre ajoutée pour le moment',
    emptyBody:
      'Importez vos photos du modèle ou dessinez quelques minuscules à l’écran pour voir votre police prendre vie ici.',
    emptyCta: 'Aller à Dessiner ou Importer',
    errorPrefix: 'Impossible de créer la police :',
    loading: 'Préparation de votre police…',
    previewFailed:
      'Ce navigateur n’a pas pu afficher l’aperçu de votre police. Vous pouvez quand même la télécharger et l’essayer sur votre ordinateur.',
    textareaLabel: 'Texte à tester',
    textareaPlaceholder: 'Tapez une phrase pour tester votre écriture...',
    paperAria: 'Style de papier',
    papers: {
      ruled: 'Ligné',
      grid: 'Quadrillé',
      cream: 'Uni',
      postit: 'Post-it',
    },
    inkAria: 'Couleur d’encre',
    inks: {
      blue: 'Stylo bleu',
      black: 'Encre noire',
      pencil: 'Crayon',
      burgundy: 'Bordeaux',
    },
    saveImage: 'Enregistrer en image',
    imageFileName: 'note',
    settingsTitle: 'Réglages de votre écriture',
    equalizeTitle: 'Harmoniser la taille des minuscules',
    equalizeDesc:
      'Aligne la taille des minuscules tout en gardant les grandes lettres (b, d, l) plus hautes et celles à boucle (g, j, p, q, y) sous la ligne',
    tiltTitle: 'Inclinaison naturelle dans l’aperçu',
    tiltDesc:
      'Incline légèrement chaque lettre ici et dans le pack pour site web. Dans la police téléchargée, les lettres restent droites.',
    heartTitle: 'Utiliser un cœur net automatique (♥)',
    heartDesc: 'Désactivez pour utiliser le cœur que vous avez dessiné',
    letterSpacing: 'Espacement des lettres',
    spaceWidth: 'Largeur de l’espace',
    smoothing: 'Lissage du trait',
    thickness: 'Épaisseur du trait',
    thicknessOptions: {
      thin: 'Plus fin',
      original: 'Original',
      thick: 'Plus épais',
    },
  },
  exportPanel: {
    badge: 'Prête à installer',
    title: (name) => `Télécharger ${name}`,
    summaryReady: (count) =>
      `${lettres(count)} ${count === 1 ? 'prête' : 'prêtes'} à installer sur votre ordinateur ou dans vos créations.`,
    summaryEmpty: 'Ajoutez au moins une lettre pour activer le téléchargement.',
    downloadMain: 'Télécharger ma police',
    howToTitle: 'Comment l’utiliser sur votre ordinateur :',
    windowsLabel: 'Windows :',
    windowsBody: 'double-cliquez sur le fichier téléchargé puis cliquez sur Installer.',
    macLabel: 'Mac :',
    macBody: 'double-cliquez sur le fichier téléchargé puis cliquez sur Installer la police.',
    appsLabel: 'Photoshop, Pages, Illustrator et autres :',
    appsBodyBefore: 'une fois installée, choisissez ',
    appsBodyAfter:
      ' dans vos polices. Dans la plupart des logiciels de création, les lettres doublées alternent seules entre vos deux versions.',
    wordLabel: 'Word :',
    wordBody:
      'pour varier les lettres doublées, sélectionnez le texte, ouvrez la fenêtre Police (Ctrl+D, ou Format > Police sur Mac), allez dans l’onglet Paramètres avancés et cochez « Utiliser les variantes contextuelles ».',
    limitsTitle: 'Bon à savoir',
    canvaBody:
      'Canva ne permet d’importer vos propres polices qu’avec une offre payante, et les lettres doublées peuvent y rester identiques.',
    onlineBody:
      'Les documents en ligne, comme Google Docs, ne peuvent pas utiliser les polices installées sur votre ordinateur.',
    mobileBody:
      'Sur téléphone et tablette, installer une police demande une application en plus, et beaucoup d’applications n’affichent que la première version de chaque lettre.',
    webSummary: 'Vous voulez l’utiliser sur un site web ?',
    downloadZip: 'Télécharger le pack complet (.zip)',
    preparingZip: 'Préparation du pack…',
    updating: 'Mise à jour de votre police… Le téléchargement sera prêt dans un instant.',
    versionA: 'Version A',
    versionB: 'Version B',
    cssLabel: 'Exemple de code pour votre site',
    cssClassName: 'mon-texte',
    copy: 'Copier',
    copied: 'Copié',
  },
  webKit: {
    zipName: 'pack-web',
    readmeName: 'LISEZMOI',
    exampleName: 'exemple',
    scriptName: 'alterner',
    pageTitle: (name) => `${name} · Exemple de votre écriture`,
    sampleText:
      'Salut ! Voici un texte écrit avec ma propre écriture.\nDans balle, terre ou tasse, les deux versions se relaient toutes seules. ♥',
    singleFileText: 'Cette ligne utilise seulement le fichier unique de la police.',
    placeholder: 'Écrivez quelque chose pour essayer...',
    readme: ({ name, fontFile, fontA, fontB, example, script }) => `LETRA A FUENTE - PACK DE VOTRE POLICE (${name})
==========================================

Contenu :

1. ${fontFile}
   Votre police en un seul fichier. Installez-la sur votre ordinateur pour
   l'utiliser dans Word, Pages, Photoshop et d'autres logiciels. Quand le
   logiciel le permet, les lettres doublées alternent seules entre vos deux versions.

2. ${fontA} et ${fontB}
   Les deux versions de votre écriture, séparées. Elles servent à ${example}
   et ${script} pour alterner les lettres et ajouter une légère inclinaison.

3. ${example}
   Double-cliquez dessus pour l'ouvrir dans votre navigateur et voir votre
   écriture. Il fonctionne directement depuis ce dossier.

4. ${script}
   Le petit programme qui alterne les lettres, si vous voulez l'utiliser
   sur votre propre site.

Installer sur Windows :
  Double-cliquez sur ${fontFile} puis cliquez sur « Installer ».

Installer sur Mac :
  Double-cliquez sur ${fontFile} puis cliquez sur « Installer la police ».

Dans Word, pour varier les lettres doublées : sélectionnez le texte, ouvrez la
fenêtre Police (Ctrl+D), onglet Paramètres avancés, cochez « Utiliser les variantes contextuelles ».
`,
  },
  errors: {
    photo_open: 'Impossible d’ouvrir cette photo. Essayez une autre image.',
    photo_iphone:
      'Impossible d’ouvrir cette photo d’iPhone. Reprenez-la ou réglez l’appareil photo sur « Le plus compatible ».',
    scan_failed: 'Impossible de traiter cette photo. Essayez-en une autre où les 4 carrés noirs sont visibles.',
    cache_miss: 'Cette photo n’est plus en mémoire. Choisissez-la de nouveau.',
    worker_crashed: 'Le traitement de la photo s’est arrêté. Choisissez la photo de nouveau.',
    font_build: 'Impossible de créer la police. Essayez de redessiner la dernière lettre modifiée.',
    zip_build: 'Impossible de préparer le pack pour site web. Réessayez.',
    storage_quota:
      'Il n’y a plus de place pour enregistrer votre travail sur cet appareil. Téléchargez votre police pour ne pas la perdre.',
    storage_unavailable:
      'Ce navigateur ne permet pas d’enregistrer votre travail (par exemple en navigation privée). Téléchargez votre police avant de fermer.',
    storage_failed:
      'Vos dernières modifications n’ont pas pu être enregistrées. Nouvel essai à la prochaine modification.',
  },
};
