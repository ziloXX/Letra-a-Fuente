/**
 * Constructor de tipografías OpenType (.otf) en el navegador usando opentype.js + GSUB calt + fflate.
 * Genera:
 *   1. Una fuente inteligente única (<nombre>.otf) con feature OpenType `calt` automática
 *   2. Dos fuentes clásicas (<nombre>-a.otf y <nombre>-b.otf) para máxima compatibilidad
 *   3. Un Kit Web (.zip) listo para descargar con ejemplo HTML + alternar.js determinista
 */

import * as opentype from 'opentype.js';
import { strToU8, zipSync } from 'fflate';
import { buildCaltGsubTable, injectSfntTable } from './gsubCalt';
import { UPM, migrateLegacyCellKey, parseGlyphKey } from './layout';
import type { GlyphBitmap } from './sheetScanner';
import { applySynthGlyphs } from './synthGlyphs';
import { traceGlyph, type TracedGlyph } from './vectorizer';

export interface FontBuildOptions {
  familyName: string;
  equalize: boolean;
  side: number;
  spaceWidth: number;
  thickness: number;
  smoothing: number;
  replaceHeart: boolean;
}

export interface FontBuildResult {
  smartOtf: ArrayBuffer;
  otfA: ArrayBuffer;
  otfB: ArrayBuffer;
  glyphCount: number;
  altCount: number;
}

function glyphNameForChar(ch: string): string {
  if (ch === ' ') return 'space';
  return 'uni' + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
}

function tracedToOpentypePath(traced: TracedGlyph): opentype.Path {
  const path = new opentype.Path();
  for (const contour of traced.contours) {
    path.moveTo(contour.start[0], contour.start[1]);
    for (const seg of contour.segments) {
      if (seg.type === 'line') {
        path.lineTo(seg.to[0], seg.to[1]);
      } else {
        path.curveTo(
          seg.c1[0],
          seg.c1[1],
          seg.c2[0],
          seg.c2[1],
          seg.to[0],
          seg.to[1],
        );
      }
    }
    path.closePath();
  }
  return path;
}

function createSingleFontBuffer(
  glyphMap: Record<string, TracedGlyph>,
  familyName: string,
  spaceWidth: number,
  altMap?: Record<string, TracedGlyph>,
): { buffer: ArrayBuffer; altCount: number } {
  const notdef = new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: spaceWidth,
    path: new opentype.Path(),
  });

  const space = new opentype.Glyph({
    name: 'space',
    unicode: 32,
    advanceWidth: spaceWidth,
    path: new opentype.Path(),
  });

  const glyphs: opentype.Glyph[] = [notdef, space];
  const baseGidByChar = new Map<string, number>();

  const chars = Object.keys(glyphMap).sort(
    (a, b) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0),
  );

  for (const ch of chars) {
    const code = ch.codePointAt(0)!;
    if (code === 32) continue;
    const gid = glyphs.length;
    baseGidByChar.set(ch, gid);
    glyphs.push(
      new opentype.Glyph({
        name: glyphNameForChar(ch),
        unicode: code,
        advanceWidth: glyphMap[ch].advanceWidth,
        path: tracedToOpentypePath(glyphMap[ch]),
      }),
    );
  }

  const caltPairs: Array<[number, number]> = [];
  if (altMap) {
    const altChars = Object.keys(altMap).sort(
      (a, b) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0),
    );
    for (const ch of altChars) {
      const baseGid = baseGidByChar.get(ch);
      if (!baseGid) continue;
      const altGid = glyphs.length;
      // No asignar `unicode` a glifos .alt para que no colisionen en la tabla cmap
      glyphs.push(
        new opentype.Glyph({
          name: `${glyphNameForChar(ch)}.alt`,
          advanceWidth: altMap[ch].advanceWidth,
          path: tracedToOpentypePath(altMap[ch]),
        }),
      );
      caltPairs.push([baseGid, altGid]);
    }
  }

  const font = new opentype.Font({
    familyName,
    styleName: 'Regular',
    unitsPerEm: UPM,
    ascender: 1000,
    descender: -380,
    glyphs,
  });

  let buffer = font.toArrayBuffer();
  if (caltPairs.length > 0) {
    const gsub = buildCaltGsubTable(caltPairs);
    if (gsub) {
      buffer = injectSfntTable(buffer, 'GSUB', gsub);
    }
  }

  return { buffer, altCount: caltPairs.length };
}

export function sanitizeFontName(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, '');
  return cleaned || 'MiLetra';
}

export function buildFonts(
  cells: Record<string, GlyphBitmap>,
  opts: FontBuildOptions,
): FontBuildResult {
  const primary: Record<string, TracedGlyph> = {};
  const altVariants: Record<string, TracedGlyph> = {};

  const traceOpts = {
    equalize: opts.equalize,
    side: opts.side,
    thickness: opts.thickness,
    smoothing: opts.smoothing,
  };

  for (const [rawId, bm] of Object.entries(cells)) {
    if (!bm) continue;
    const parsed = parseGlyphKey(migrateLegacyCellKey(rawId));
    if (!parsed) continue;
    const traced = traceGlyph(parsed.char, bm, traceOpts);
    if (!traced) continue;
    if (parsed.variant === 1) {
      altVariants[parsed.char] = traced;
    } else {
      primary[parsed.char] = traced;
    }
  }

  const glyphsA: Record<string, TracedGlyph> = { ...primary };
  const glyphsB: Record<string, TracedGlyph> = { ...primary, ...altVariants };

  applySynthGlyphs(glyphsA, opts.side, opts.replaceHeart);
  applySynthGlyphs(glyphsB, opts.side, opts.replaceHeart);

  const family = sanitizeFontName(opts.familyName);
  const smart = createSingleFontBuffer(glyphsA, family, opts.spaceWidth, altVariants);
  const onlyA = createSingleFontBuffer(glyphsA, `${family}A`, opts.spaceWidth);
  const onlyB = createSingleFontBuffer(glyphsB, `${family}B`, opts.spaceWidth);

  return {
    smartOtf: smart.buffer,
    otfA: onlyA.buffer,
    otfB: onlyB.buffer,
    glyphCount: Object.keys(glyphsA).length,
    altCount: smart.altCount,
  };
}

const DETERMINISTIC_ALTERNAR_JS = `/*
 * Alterna las dos versiones de tu letra (fuente A y B) dentro de un elemento,
 * usando un hash determinista por posición para evitar saltos al escribir.
 */
(function () {
  var MINUSCULA = /[a-zñáàâãäçéèêëíîïóòôõöúùûüœß]/;
  var cargadas = {};

  async function cargar(nombre, url) {
    if (!url || cargadas[nombre] === url) return;
    cargadas[nombre] = url;
    var ff = new FontFace(nombre, 'url("' + url + '")');
    await ff.load();
    document.fonts.add(ff);
  }

  function hashPos(idx, code) {
    var x = (idx + 1) * 2654435761 ^ code * 374761393;
    x = ((x >>> 16) ^ x) * 0x45d9f3b;
    x = ((x >>> 16) ^ x) >>> 0;
    return (x % 1000) / 1000;
  }

  function partir(el, variacion) {
    var ultima = '';
    var ultimaVersion = 0;
    var posGlobal = 0;

    function recorrer(nodo) {
      var hijos = Array.prototype.slice.call(nodo.childNodes);
      for (var i = 0; i < hijos.length; i++) {
        var hijo = hijos[i];
        if (hijo.nodeType === Node.ELEMENT_NODE) {
          recorrer(hijo);
          continue;
        }
        if (hijo.nodeType !== Node.TEXT_NODE) continue;
        var frag = document.createDocumentFragment();
        var texto = hijo.textContent || '';
        for (var j = 0; j < texto.length; j++) {
          var ch = texto[j];
          var pos = posGlobal++;
          if (ch === ' ' || ch === '\\n' || ch === '\\t') {
            frag.append(ch);
            ultima = '';
            continue;
          }
          var sp = document.createElement('span');
          var v = 0;
          if (MINUSCULA.test(ch)) {
            v = ch === ultima ? 1 - ultimaVersion : (hashPos(pos, ch.charCodeAt(0)) < 0.5 ? 0 : 1);
            ultima = ch;
            ultimaVersion = v;
          } else {
            ultima = '';
          }
          sp.className = 'lp lp-' + (v ? 'b' : 'a');
          if (variacion) {
            var r = (hashPos(pos * 3 + 7, ch.charCodeAt(0)) * 2 - 1) * 1.4;
            var y = (hashPos(pos * 5 + 13, ch.charCodeAt(0)) * 2 - 1) * 0.032;
            sp.style.setProperty('--lp-r', r.toFixed(3) + 'deg');
            sp.style.setProperty('--lp-y', y.toFixed(3) + 'em');
          }
          sp.textContent = ch;
          frag.append(sp);
        }
        hijo.replaceWith(frag);
      }
    }
    recorrer(el);
  }

  function estilos() {
    if (document.getElementById('lp-estilos')) return;
    var s = document.createElement('style');
    s.id = 'lp-estilos';
    s.textContent =
      '.lp { display: inline-block; white-space: pre; transform: translateY(var(--lp-y, 0)) rotate(var(--lp-r, 0)); }\\n' +
      '.lp-a { font-family: "LetraPropiaA", cursive; }\\n' +
      '.lp-b { font-family: "LetraPropiaB", "LetraPropiaA", cursive; }';
    document.head.append(s);
  }

  async function aplicar(el, opciones) {
    var o = Object.assign({ a: null, b: null, variacion: true }, opciones || {});
    estilos();
    await cargar('LetraPropiaA', o.a);
    if (o.b) await cargar('LetraPropiaB', o.b);
    partir(el, o.variacion);
  }

  window.LetraPropia = { aplicar: aplicar };
})();
`;

export function buildWebKitZip(result: FontBuildResult, familyName: string): Uint8Array {
  const family = sanitizeFontName(familyName);
  const slug = family.toLowerCase();

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${family} · Muestra de tu letra</title>
  <style>
    @font-face {
      font-family: "${family}";
      src: url("./${slug}.otf") format("opentype");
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
    }
    .calt-directo {
      font-family: "${family}", cursive;
      font-feature-settings: "calt" 1;
      font-size: 26px;
      line-height: 44px;
      color: #2f3b66;
      margin: 0 0 20px;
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
    <p class="carta" id="carta">Hola! Esto está escrito con mi propia letra.
En lluvia, perro o acceso se alternan las dos variantes automáticamente. ♥</p>
    <p class="calt-directo" id="calt">Versión directa con un solo archivo .otf (OpenType calt).</p>
    <textarea id="texto" rows="3" placeholder="Escribí algo para probar..."></textarea>
  </main>
  <script src="./alternar.js"></script>
  <script>
    var carta = document.getElementById("carta");
    var calt = document.getElementById("calt");
    var fuentes = { a: "./${slug}-a.otf", b: "./${slug}-b.otf" };
    LetraPropia.aplicar(carta, fuentes);
    document.getElementById("texto").addEventListener("input", function (e) {
      var val = e.target.value || " ";
      carta.textContent = val;
      calt.textContent = val;
      LetraPropia.aplicar(carta, fuentes);
    });
  </script>
</body>
</html>
`;

  const readme = `LETRA A FUENTE - KIT DE DESCARGA (${family})
==========================================

Archivos incluidos:
1. ${slug}.otf
   Fuente OpenType única con tabla GSUB "calt" (Contextual Alternates).
   Al instalarla en Windows, macOS, Word, Figma, Photoshop o Canva, las letras
   repetidas alternan automáticamente entre tu versión A y B.

2. ${slug}-a.otf y ${slug}-b.otf
   Las dos fuentes separadas para usar en páginas web con alternar.js
   (además agrega inclinación orgánica por carácter).

3. ejemplo.html + alternar.js
   Abrilo con un servidor local (por ejemplo: npx serve .) para ver la demo.

Cómo instalar en Windows:
  Doble clic en ${slug}.otf -> botón "Instalar".

Cómo instalar en macOS:
  Doble clic en ${slug}.otf -> "Instalar tipo de letra" (Catálogo Tipográfico).
`;

  return zipSync({
    [`${slug}.otf`]: new Uint8Array(result.smartOtf),
    [`${slug}-a.otf`]: new Uint8Array(result.otfA),
    [`${slug}-b.otf`]: new Uint8Array(result.otfB),
    'alternar.js': strToU8(DETERMINISTIC_ALTERNAR_JS),
    'ejemplo.html': strToU8(html),
    'LEEME.txt': strToU8(readme),
  });
}
