import type { Translations } from './types';

const letras = (count: number) => (count === 1 ? '1 letra' : `${count} letras`);

export const pt: Translations = {
  meta: {
    title: 'Letra a Fuente · Transforme sua letra em fonte',
    description:
      'Transforme sua escrita à mão em uma fonte pronta para instalar usando fotos do papel ou desenhando direto na tela.',
  },
  defaults: {
    fontName: 'MinhaLetra',
    demoFontName: 'ExemploLetra',
    templateFileName: 'modelo-pt.pdf',
  },
  app: {
    loading: 'Carregando seu progresso…',
  },
  header: {
    subtitle: 'Sua letra à mão, pronta para usar',
    homeAria: 'Letra a Fuente, ir para o início',
    fontLabel: 'Fonte',
    fontTitle: 'Nome da sua fonte',
    fontAria: 'Nome da fonte',
    lettersCount: (done, total) => `${done} / ${total} letras`,
    progressTitle: 'Letras concluídas',
    clear: 'Limpar',
    clearTitle: 'Começar do zero',
    languageAria: 'Idioma',
    navAria: 'Etapas principais',
    tabs: {
      home: 'Início',
      capture: 'Desenhar ou Enviar',
      grid: (count) => `Grade (${count})`,
      studio: 'Testar e Baixar',
    },
  },
  confirm: {
    cancel: 'Cancelar',
    demoTitle: 'Trocar suas letras pela letra de exemplo?',
    demoBody: (count) =>
      `Você já tem ${letras(count)}. A letra de exemplo vai ocupar o lugar ${count === 1 ? 'dela' : 'delas'}. Dá para desfazer logo em seguida.`,
    demoConfirm: 'Usar o exemplo',
    resetTitle: 'Começar do zero?',
    resetBody: (count) =>
      `Isso apaga ${count === 1 ? 'sua única letra' : `suas ${count} letras`}, o nome da fonte e seus ajustes. Dá para desfazer logo em seguida.`,
    resetConfirm: 'Apagar tudo',
    deleteOtherTitle: 'Apagar as letras de outro idioma?',
    deleteOtherBody: (count) =>
      `${count === 1 ? 'Será apagada' : 'Serão apagadas'} ${letras(count)} de um modelo em outro idioma. Dá para desfazer logo em seguida.`,
    deleteOtherConfirm: 'Apagar',
  },
  undo: {
    action: 'Desfazer',
    dismiss: 'Fechar aviso',
    demoLoaded: 'Letra de exemplo carregada.',
    projectReset: 'Tudo foi apagado.',
    letterDeleted: (label) => `Letra ${label} apagada.`,
    otherDeleted: (count) => `${letras(count)} ${count === 1 ? 'apagada' : 'apagadas'}.`,
    photoRemoved: (photoNumber) => `Foto ${photoNumber} removida.`,
  },
  home: {
    eyebrow: 'Sua letra real, natural e sem repetições',
    title: 'Transforme sua letra à mão em uma fonte para usar onde quiser.',
    lead: 'Imprima o modelo e tire duas fotos com o celular, ou desenhe cada letra direto na tela com o dedo, caneta tátil ou mouse. Grátis, rápido e sem criar conta.',
    openStudio: (count) => `Testar sua fonte (${letras(count)})`,
    drawNoPrinter: 'Desenhar sem impressora',
    trySample: 'Testar com letra de exemplo',
    printerCard: {
      title: 'Tenho impressora (2 fotos)',
      body: 'Baixe a folha para imprimir, preencha com caneta ou hidrocor escura e tire uma foto de frente de cada página. Nós endireitamos a foto e recortamos cada letra.',
      uploadBtn: 'Enviar ou tirar fotos',
      downloadBtn: 'Baixar modelo',
    },
    drawCard: {
      title: 'Sem impressora (dedo ou caneta)',
      body: 'Desenhe letra por letra direto na tela, com linhas guia e traço suave. Assim que terminar as minúsculas você já pode testar frases inteiras.',
      startBtn: 'Começar a desenhar',
    },
    features: {
      noRepeatTitle: 'Não fica repetida',
      noRepeatBefore: 'Cada minúscula tem duas versões diferentes, assim em palavras como ',
      noRepeatWords: ['carro', 'passo', 'acesso'],
      noRepeatMiddle1: ', ',
      noRepeatMiddle2: ' ou ',
      noRepeatAfter: ' sua escrita fica natural de verdade.',
      fixAnyTitle: 'Corrija qualquer letra',
      fixAnyBefore: 'Uma letra ',
      fixAnyChars: ['g', 'ç'],
      fixAnyMiddle: ' ou ',
      fixAnyAfter: ' saiu borrada na foto? Toque nela na grade e desenhe de novo em segundos.',
      privateTitle: 'Privado e salvo sozinho',
      privateBody:
        'Suas fotos e sua letra ficam apenas no seu dispositivo, e seu progresso é salvo automaticamente para continuar depois.',
    },
  },
  capture: {
    modeAria: 'Modo de entrada',
    drawTab: 'Desenhar na tela',
    photoTab: 'Enviar fotos do modelo',
    goStudio: (count) => `Testar e baixar (${count})`,
  },
  blocks: {
    'lower-a': {
      title: '1. Minúsculas',
    },
    'lower-b': {
      title: '2. Segunda versão',
    },
    upper: {
      title: '3. Maiúsculas',
    },
    symbols: {
      title: '4. Números e sinais',
    },
  },
  draw: {
    modalTitle: (label) => `Editar letra: ${label}`,
    modalSubtitle: 'Desenhe por cima com dedo, caneta ou mouse. Salva automaticamente.',
    close: 'Fechar',
    blocksAria: 'Grupos de letras',
    blockReady: (done, total) => `${done} / ${total} prontas`,
    charsAria: 'Letras do grupo',
    padAria: (label) => `Área de desenho da letra ${label}`,
    toolSection: 'FERRAMENTA E TRAÇO',
    pen: 'Caneta',
    eraser: 'Borracha',
    hideGuide: 'Ocultar guia',
    showGuide: 'Ver guia',
    sizeSection: 'ESPESSURA DA PONTA',
    sizes: {
      thin: 'Fina',
      medium: 'Média',
      bold: 'Grossa',
    },
    undo: 'Desfazer',
    clearLetter: 'Apagar letra',
    restoreOriginal: 'Restaurar letra da foto',
    photoLayerHint:
      'Você está desenhando sobre a letra da sua foto. Os traços novos se somam e a borracha também pode apagar partes da foto.',
    tipLabel: 'Dica:',
    tipBody:
      'apoie a base de cada letra na linha azul. Minúsculas até a linha pontilhada; maiúsculas até a linha superior. Com caneta sensível à pressão, apertar mais engrossa o traço.',
    prev: 'Anterior',
    next: 'Próxima',
    modalAria: 'Editor de letra',
  },
  photo: {
    howToTitle: 'Como tirar as fotos:',
    howToBefore:
      'Imprima o modelo em tamanho real (100%), escreva com caneta ou marcador escuro e tire uma foto por página com luz uniforme e os ',
    howToStrong: '4 quadrados pretos dos cantos visíveis',
    howToAfter: '.',
    languageReminder: (language) =>
      `Use o modelo em ${language} para ter todas as letras de que você precisa. Se imprimir outro idioma por engano, tudo bem: as folhas com marca de idioma são lidas sozinhas na ordem certa.`,
    downloadTemplate: 'Baixar modelo',
    duplicateTitle: (sheetNum) => `As duas fotos foram detectadas como Folha ${sheetNum}.`,
    duplicateBody:
      'Se você enviou as duas folhas diferentes e a marca superior não foi lida direito, troque manualmente usando o botão Mudar para Folha em um dos cartões.',
    otherLanguageTitle: (language) => `Esta folha é do modelo em ${language}.`,
    otherLanguageBody:
      'Lemos a folha com a ordem de letras dela, para nenhuma letra se misturar. Você pode continuar assim ou mudar o aplicativo para esse idioma.',
    switchAppLanguage: (language) => `Mudar o aplicativo para ${language}`,
    sensitivity: 'Sensibilidade da tinta',
    strictHint: 'Mais rigoroso (evita manchas e sombras)',
    sensitiveHint: 'Mais sensível (pega caneta mais clara)',
    photoSlot: (n) => `Foto ${n}`,
    sheetBadge: (sheetNum, count) => `Folha ${sheetNum} de 2 · ${letras(count)}`,
    processing: 'Processando…',
    needsCorners: 'Precisa marcar os cantos',
    uncertainBadge: 'Folha 1 ou 2?',
    uncertainTitle: 'Não conseguimos saber qual folha é esta.',
    uncertainBody: 'Escolha abaixo para recortarmos as letras certas.',
    uncertainLayoutBody:
      'A foto não parece bem o modelo. Confira se os 4 pontos dos cantos estão sobre os quadrados pretos, ou escolha a folha abaixo.',
    pickSheet: (sheetNum) => `É a Folha ${sheetNum}`,
    error: 'Erro',
    idleBody:
      'A ordem não importa: reconhecemos automaticamente se é a Folha 1 (minúsculas) ou a Folha 2 (maiúsculas, números e sinais). Aceita qualquer foto do celular.',
    emptyLetters: (count) => `Letras vazias (${count}):`,
    emptyLettersHint: ' — você pode desenhá-las na Grade ou aumentar a sensibilidade da tinta.',
    choosePhoto: 'Escolher foto',
    changePhoto: 'Trocar foto',
    camera: 'Câmera',
    slotAction: (action, slotName) => `${action} (${slotName})`,
    corners: 'Cantos',
    rotate: 'Girar',
    rotateTitle: 'Girar 90 graus se estiver de lado ou de ponta-cabeça',
    switchSheet: (nextSheet) => `Mudar para Folha ${nextSheet}`,
    removePhotoTitle: 'Remover foto',
    cornerModal: {
      title: 'Posicione nos 4 quadrados pretos dos cantos',
      subtitle: 'Arraste cada ponto até o centro dos 4 marcadores quadrados da folha.',
      keyboardHint:
        'Você também pode escolher um ponto e movê-lo com as setas do teclado (com Shift ele anda mais).',
      imgAlt: 'Foto para ajustar cantos',
      handleNames: ['superior esquerdo', 'superior direito', 'inferior direito', 'inferior esquerdo'],
      handleAria: (name) => `Ponto do canto ${name}`,
      cancel: 'Cancelar',
      confirm: 'Endireitar e recortar letras',
    },
  },
  grid: {
    title: 'Grade de letras',
    subtitle: 'Toque em qualquer letra para desenhar ou corrigir sem reimprimir a folha.',
    filterAria: 'Filtrar letras',
    all: (n) => `Todas (${n})`,
    missing: (n) => `Faltando (${n})`,
    twoVersions: 'Duas versões',
    blockDone: (done, total) => `${done} / ${total} completas`,
    photoBadge: 'Foto',
    drawnBadge: 'Desenho',
    editedBadge: 'Retocada',
    editAria: (label) => `Editar ${label}`,
    deleteAria: (label) => `Apagar ${label}`,
    otherTitle: 'Letras de outro idioma',
    otherBody: (count) =>
      count === 1
        ? 'Você tem 1 letra salva de um modelo em outro idioma. Ela continua fazendo parte da sua fonte.'
        : `Você tem ${count} letras salvas de um modelo em outro idioma. Elas continuam fazendo parte da sua fonte.`,
    otherDeleteAll: 'Apagar todas',
  },
  preview: {
    sampleText:
      'Olá! Isto está escrito com a minha própria letra.\nAção, acesso e passeio: as letras repetidas nunca ficam iguais. ♥',
    emptyTitle: 'Nenhuma letra adicionada ainda',
    emptyBody:
      'Envie as fotos do modelo ou desenhe algumas minúsculas na tela para ver sua fonte ganhar vida aqui.',
    emptyCta: 'Ir para Desenhar ou Enviar',
    errorPrefix: 'Não foi possível montar a fonte:',
    loading: 'Preparando sua fonte…',
    previewFailed:
      'Este navegador não conseguiu mostrar a prévia da sua fonte. Você ainda pode baixá-la e testar no computador.',
    textareaLabel: 'Texto de teste',
    textareaPlaceholder: 'Digite qualquer frase para testar sua letra...',
    paperAria: 'Tipo de papel',
    papers: {
      ruled: 'Pautado',
      grid: 'Quadriculado',
      cream: 'Liso',
      postit: 'Post-it',
    },
    inkAria: 'Cor da tinta',
    inks: {
      blue: 'Caneta azul',
      black: 'Tinta preta',
      pencil: 'Lápis',
      burgundy: 'Bordô',
    },
    saveImage: 'Salvar como imagem',
    imageFileName: 'bilhete',
    settingsTitle: 'Ajustes da sua letra',
    equalizeTitle: 'Padronizar tamanho das minúsculas',
    equalizeDesc:
      'Deixa as minúsculas com altura parecida, mantendo as altas (b, d, l) maiores e as com perna (g, j, p, q, y) abaixo da linha',
    tiltTitle: 'Inclinação natural na prévia',
    tiltDesc:
      'Inclina levemente cada letra aqui e no pacote para sites. Na fonte baixada as letras ficam retas.',
    heartTitle: 'Usar coração certinho automático (♥)',
    heartDesc: 'Se desativar, usa o coração que você desenhou',
    letterSpacing: 'Espaço entre letras',
    spaceWidth: 'Largura do espaço',
    smoothing: 'Suavização do traço',
    thickness: 'Espessura da letra',
    thicknessOptions: {
      thin: 'Mais fina',
      original: 'Original',
      thick: 'Mais grossa',
    },
  },
  exportPanel: {
    badge: 'Pronta para usar',
    title: (name) => `Baixar ${name}`,
    summaryReady: (count) =>
      `${letras(count)} ${count === 1 ? 'pronta' : 'prontas'} para instalar no computador ou usar nos seus projetos.`,
    summaryEmpty: 'Adicione pelo menos uma letra para liberar o download.',
    downloadMain: 'Baixar minha fonte',
    howToTitle: 'Como usar no computador:',
    windowsLabel: 'Windows:',
    windowsBody: 'dê um duplo clique no arquivo baixado e clique em Instalar.',
    macLabel: 'Mac:',
    macBody: 'dê um duplo clique no arquivo baixado e clique em Instalar Fonte.',
    appsLabel: 'Photoshop, Pages, Illustrator e outros:',
    appsBodyBefore: 'depois de instalar, escolha ',
    appsBodyAfter:
      ' na lista de fontes. Na maioria dos programas de design as letras repetidas alternam sozinhas entre suas duas versões.',
    wordLabel: 'Word:',
    wordBody:
      'para as letras repetidas variarem, selecione o texto, abra a janela de fonte (Ctrl+D, ou Formatar > Fonte no Mac), vá até a guia Avançado e marque “Usar Alternativas Contextuais”.',
    limitsTitle: 'Bom saber',
    canvaBody:
      'O Canva só permite enviar fontes próprias nos planos pagos, e lá as letras repetidas podem ficar iguais.',
    onlineBody:
      'Documentos on-line, como o Google Docs, não conseguem usar fontes instaladas no seu computador.',
    mobileBody:
      'Em celulares e tablets, instalar uma fonte exige um aplicativo extra, e muitos aplicativos mostram só a primeira versão de cada letra.',
    webSummary: 'Quer usar em um site?',
    downloadZip: 'Baixar pacote completo (.zip)',
    preparingZip: 'Preparando o pacote…',
    updating: 'Atualizando sua fonte… O download fica pronto em um instante.',
    versionA: 'Versão A',
    versionB: 'Versão B',
    cssLabel: 'Código de exemplo para seu site',
    cssClassName: 'minha-nota',
    copy: 'Copiar',
    copied: 'Copiado',
  },
  webKit: {
    zipName: 'pacote-web',
    readmeName: 'LEIAME',
    exampleName: 'exemplo',
    scriptName: 'alternar',
    pageTitle: (name) => `${name} · Amostra da sua letra`,
    sampleText:
      'Olá! Isto está escrito com a minha própria letra.\nEm carro, passo ou acesso as duas versões se revezam sozinhas. ♥',
    singleFileText: 'Esta linha usa apenas o arquivo único da fonte.',
    placeholder: 'Escreva algo para testar...',
    readme: ({ name, fontFile, fontA, fontB, example, script }) => `LETRA A FUENTE - PACOTE DA SUA FONTE (${name})
==========================================

O que vem dentro:

1. ${fontFile}
   Sua fonte em um único arquivo. Instale no computador para usar no
   Word, Pages, Photoshop e outros programas. Nos programas que permitem,
   as letras repetidas alternam sozinhas entre suas duas versões.

2. ${fontA} e ${fontB}
   As duas versões da sua letra separadas. São usadas por ${example}
   e ${script} para alternar as letras e dar uma leve inclinação.

3. ${example}
   Dê um duplo clique para abrir no navegador e ver sua letra.
   Funciona direto desta pasta.

4. ${script}
   O pequeno programa que alterna as letras, caso queira usá-lo no
   seu próprio site.

Como instalar no Windows:
  Duplo clique em ${fontFile} e clique em "Instalar".

Como instalar no Mac:
  Duplo clique em ${fontFile} e clique em "Instalar Fonte".

No Word, para as letras repetidas variarem: selecione o texto, abra a janela
de fonte (Ctrl+D), vá até Avançado e marque "Usar Alternativas Contextuais".
`,
  },
  errors: {
    photo_open: 'Não foi possível abrir esta foto. Tente outra imagem.',
    photo_iphone:
      'Não foi possível abrir esta foto do iPhone. Tente tirar de novo ou ajuste a câmera para “Mais Compatível”.',
    scan_failed: 'Não foi possível processar a foto. Tente outra com os 4 quadrados pretos visíveis.',
    cache_miss: 'Esta foto não está mais na memória. Escolha a foto de novo.',
    worker_crashed: 'O processamento da foto parou. Escolha a foto de novo.',
    font_build: 'Não foi possível criar a fonte. Tente desenhar de novo a última letra que você mudou.',
    zip_build: 'Não foi possível preparar o pacote para sites. Tente de novo.',
    storage_quota:
      'Não há mais espaço para salvar seu progresso neste dispositivo. Baixe sua fonte para não perdê-la.',
    storage_unavailable:
      'Este navegador não permite salvar seu progresso (por exemplo, em modo anônimo). Baixe sua fonte antes de fechar.',
    storage_failed: 'Não foi possível salvar as últimas mudanças. Vamos tentar de novo na próxima mudança.',
  },
};
