/**
 * Paquete .zip para usar la letra en una página web. La página de ejemplo lleva las fuentes
 * incrustadas, así que funciona abriéndola con doble clic desde la carpeta descargada.
 */

import { strToU8, zipSync } from 'fflate';
import { ALTERNATION_SCRIPT } from './alternation';
import { cssString, webKitFontFileNames } from './fontNames';

export interface WebKitContent {
  lang: string;
  displayName: string;
  /** Nombre de archivo en minúsculas, solo ASCII. */
  slug: string;
  files: {
    readme: string;
    example: string;
    script: string;
  };
  pageTitle: string;
  sampleText: string;
  singleFileText: string;
  placeholder: string;
  readme: string;
}

export interface WebKitFonts {
  smartOtf: ArrayBuffer;
  otfA: ArrayBuffer;
  otfB: ArrayBuffer;
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildExampleHtml(fonts: WebKitFonts, content: WebKitContent): string {
  const family = cssString(content.displayName);
  const dataUrl = (buf: ArrayBuffer) => `data:font/otf;base64,${toBase64(buf)}`;

  return `<!doctype html>
<html lang="${escapeHtml(content.lang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(content.pageTitle)}</title>
  <style>
    @font-face {
      font-family: ${family};
      src: url(${dataUrl(fonts.smartOtf)}) format("opentype");
      font-display: swap;
    }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f6f2e9;
      font-family: system-ui, sans-serif;
      color: #1f2430;
    }
    .hoja {
      width: min(680px, 100%);
      padding: 40px 36px;
      background: #fffdf8;
      border-radius: 8px;
      box-shadow: 0 12px 32px rgba(27, 42, 91, 0.12);
      background-image: repeating-linear-gradient(transparent 0 43px, #c9d7ef 43px 44px);
    }
    .carta {
      font-size: 30px;
      line-height: 44px;
      color: #1b2a5b;
      margin: 0 0 24px;
      white-space: pre-wrap;
    }
    .una-sola {
      font-family: ${family}, cursive;
      font-size: 26px;
      line-height: 44px;
      color: #2f3b66;
      margin: 0 0 20px;
      white-space: pre-wrap;
      overflow-wrap: break-word;
      overflow-wrap: anywhere;
    }
    textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      font: inherit;
      border-radius: 6px;
      border: 1px solid #d7cfc0;
    }
  </style>
</head>
<body>
  <main class="hoja">
    <p class="carta" id="carta">${escapeHtml(content.sampleText)}</p>
    <p class="una-sola" id="una-sola">${escapeHtml(content.singleFileText)}</p>
    <textarea id="texto" rows="3" placeholder="${escapeHtml(content.placeholder)}"></textarea>
  </main>
  <script>
${ALTERNATION_SCRIPT}
  </script>
  <script>
    var carta = document.getElementById("carta");
    var unaSola = document.getElementById("una-sola");
    var fuentes = {
      a: "${dataUrl(fonts.otfA)}",
      b: "${dataUrl(fonts.otfB)}"
    };
    LetraPropia.aplicar(carta, fuentes);
    document.getElementById("texto").addEventListener("input", function (e) {
      var val = e.target.value || " ";
      carta.textContent = val;
      unaSola.textContent = val;
      LetraPropia.aplicar(carta, fuentes);
    });
  </script>
</body>
</html>
`;
}

export function buildWebKitZip(fonts: WebKitFonts, content: WebKitContent): Uint8Array {
  const names = webKitFontFileNames(content.slug);
  return zipSync({
    [names.smart]: new Uint8Array(fonts.smartOtf),
    [names.a]: new Uint8Array(fonts.otfA),
    [names.b]: new Uint8Array(fonts.otfB),
    [content.files.script]: strToU8(ALTERNATION_SCRIPT),
    [content.files.example]: strToU8(buildExampleHtml(fonts, content)),
    [content.files.readme]: strToU8(content.readme),
  });
}
