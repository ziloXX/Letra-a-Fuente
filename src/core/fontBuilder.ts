/**
 * Arma las fuentes (.otf) usando opentype.js y una tabla de alternancia contextual propia.
 * Genera:
 *   1. Una fuente única (<nombre>.otf) que alterna sola las letras repetidas
 *   2. Dos fuentes clásicas (<nombre>-a.otf y <nombre>-b.otf) para el kit web
 *
 * `createFontCompiler` guarda en memoria los trazados ya vectorizados (por huella del dibujo
 * y ajustes de trazo) para que renombrar la fuente o cambiar el espacio no vuelva a vectorizar todo.
 */

import * as opentype from 'opentype.js';
import { fontNameParts } from './fontNames';
import { buildCaltGsubTable, injectSfntTable } from './gsubCalt';
import { UPM, migrateLegacyCellKey, parseGlyphKey } from './layout';
import type { GlyphBitmap } from './sheetScanner';
import { applySynthGlyphs } from './synthGlyphs';
import { traceGlyph, type TraceOptions, type TracedGlyph } from './vectorizer';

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

const FALLBACK_FAMILY = 'Handwriting';
const NOTDEF_WIDTH = 500;

function glyphNameForChar(ch: string): string {
  if (ch === ' ') return 'space';
  const cp = ch.codePointAt(0)!;
  const hex = cp.toString(16).toUpperCase();
  return cp > 0xffff ? `u${hex}` : `uni${hex.padStart(4, '0')}`;
}

function tracedToOpentypePath(traced: TracedGlyph): opentype.Path {
  const path = new opentype.Path();
  for (const contour of traced.contours) {
    path.moveTo(contour.start[0], contour.start[1]);
    for (const seg of contour.segments) {
      if (seg.type === 'line') {
        path.lineTo(seg.to[0], seg.to[1]);
      } else {
        path.curveTo(seg.c1[0], seg.c1[1], seg.c2[0], seg.c2[1], seg.to[0], seg.to[1]);
      }
    }
    path.closePath();
  }
  return path;
}

/** Caja hueca estándar para caracteres que la fuente no tiene. */
function notdefPath(): opentype.Path {
  const p = new opentype.Path();
  // Exterior antihorario
  p.moveTo(60, 0);
  p.lineTo(440, 0);
  p.lineTo(440, 700);
  p.lineTo(60, 700);
  p.closePath();
  // Hueco horario
  p.moveTo(110, 50);
  p.lineTo(110, 650);
  p.lineTo(390, 650);
  p.lineTo(390, 50);
  p.closePath();
  return p;
}

function byCodePoint(a: string, b: string): number {
  return (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0);
}

function createSingleFontBuffer(
  glyphMap: Record<string, TracedGlyph>,
  names: { family: string; postScript: string },
  spaceWidth: number,
  altMap?: Record<string, TracedGlyph>,
): { buffer: ArrayBuffer; altCount: number } {
  const glyphs: opentype.Glyph[] = [
    new opentype.Glyph({
      name: '.notdef',
      unicode: 0,
      advanceWidth: NOTDEF_WIDTH,
      path: notdefPath(),
    }),
    new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: spaceWidth, path: new opentype.Path() }),
    new opentype.Glyph({ name: 'uni00A0', unicode: 0xa0, advanceWidth: spaceWidth, path: new opentype.Path() }),
    new opentype.Glyph({
      name: 'uni202F',
      unicode: 0x202f,
      advanceWidth: Math.round(spaceWidth * 0.5),
      path: new opentype.Path(),
    }),
  ];
  const baseGidByChar = new Map<string, number>();

  for (const ch of Object.keys(glyphMap).sort(byCodePoint)) {
    const code = ch.codePointAt(0)!;
    if (code === 32 || code === 0xa0 || code === 0x202f) continue;
    baseGidByChar.set(ch, glyphs.length);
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
    for (const ch of Object.keys(altMap).sort(byCodePoint)) {
      const baseGid = baseGidByChar.get(ch);
      if (!baseGid) continue;
      const altGid = glyphs.length;
      // Las versiones B no llevan código propio para no chocar con la letra A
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

  // Los tipos publicados declaran `weightClass` como texto; opentype.js espera un número.
  const fontOptions = {
    familyName: names.family,
    styleName: 'Regular',
    postScriptName: names.postScript,
    unitsPerEm: UPM,
    ascender: 1000,
    descender: -380,
    weightClass: 400,
    version: 'Version 1.0',
    glyphs,
  };
  const font = new opentype.Font(fontOptions as unknown as opentype.FontConstructorOptions);

  let buffer = font.toArrayBuffer();
  if (caltPairs.length > 0) {
    const gsub = buildCaltGsubTable(caltPairs);
    if (gsub) {
      buffer = injectSfntTable(buffer, 'GSUB', gsub);
    }
  }

  return { buffer, altCount: caltPairs.length };
}

/** Huella rápida (FNV-1a) del dibujo para reconocer letras ya vectorizadas. */
export function bitmapFingerprint(bm: GlyphBitmap): string {
  let h = 0x811c9dc5;
  const mix = (v: number) => {
    h ^= v & 0xff;
    h = Math.imul(h, 0x01000193);
  };
  mix(bm.width);
  mix(bm.width >>> 8);
  mix(bm.height);
  mix(bm.height >>> 8);
  mix(Math.round(bm.basePx * 16));
  for (let i = 0; i < bm.data.length; i++) mix(bm.data[i]);
  return `${bm.width}x${bm.height}:${(h >>> 0).toString(36)}`;
}

function traceKey(opts: TraceOptions): string {
  return `${opts.equalize ? 1 : 0}|${opts.side}|${opts.thickness}|${opts.smoothing}`;
}

export interface FontCompiler {
  build(cells: Record<string, GlyphBitmap>, opts: FontBuildOptions): FontBuildResult;
  /** Cantidad de letras vectorizadas en la última compilación (las demás salieron de memoria). */
  readonly lastTraceCount: number;
}

export function createFontCompiler(): FontCompiler {
  let cache = new Map<string, TracedGlyph | null>();
  let lastTraceCount = 0;

  return {
    get lastTraceCount() {
      return lastTraceCount;
    },
    build(cells, opts) {
      const traceOpts: TraceOptions = {
        equalize: opts.equalize,
        side: opts.side,
        thickness: opts.thickness,
        smoothing: opts.smoothing,
      };
      const optsKey = traceKey(traceOpts);
      const nextCache = new Map<string, TracedGlyph | null>();
      const primary: Record<string, TracedGlyph> = {};
      const altVariants: Record<string, TracedGlyph> = {};
      lastTraceCount = 0;

      for (const [rawId, bm] of Object.entries(cells)) {
        if (!bm) continue;
        const parsed = parseGlyphKey(migrateLegacyCellKey(rawId));
        if (!parsed) continue;
        const key = `${parsed.char}|${optsKey}|${bitmapFingerprint(bm)}`;
        let traced = nextCache.get(key) ?? cache.get(key);
        if (traced === undefined) {
          traced = traceGlyph(parsed.char, bm, traceOpts);
          lastTraceCount++;
        }
        nextCache.set(key, traced);
        if (!traced) continue;
        if (parsed.variant === 1) altVariants[parsed.char] = traced;
        else primary[parsed.char] = traced;
      }
      cache = nextCache;

      // Una versión B sin su versión A (la A se borró o nunca se dibujó) pasa a ser la letra
      // principal, para que el carácter no falte en la fuente descargada
      for (const ch of Object.keys(altVariants)) {
        if (primary[ch]) continue;
        primary[ch] = altVariants[ch];
        delete altVariants[ch];
      }

      const glyphsA: Record<string, TracedGlyph> = { ...primary };
      const glyphsB: Record<string, TracedGlyph> = { ...primary, ...altVariants };
      applySynthGlyphs(glyphsA, opts.side, opts.replaceHeart);
      applySynthGlyphs(glyphsB, opts.side, opts.replaceHeart);

      const { display, slug } = fontNameParts(opts.familyName, FALLBACK_FAMILY);
      const variantPs = (suffix: string) => `${slug.slice(0, 62)}${suffix}`;
      const smart = createSingleFontBuffer(
        glyphsA,
        { family: display, postScript: slug },
        opts.spaceWidth,
        altVariants,
      );
      const onlyA = createSingleFontBuffer(
        glyphsA,
        { family: `${display} A`, postScript: variantPs('A') },
        opts.spaceWidth,
      );
      const onlyB = createSingleFontBuffer(
        glyphsB,
        { family: `${display} B`, postScript: variantPs('B') },
        opts.spaceWidth,
      );

      return {
        smartOtf: smart.buffer,
        otfA: onlyA.buffer,
        otfB: onlyB.buffer,
        glyphCount: Object.keys(glyphsA).length,
        altCount: smart.altCount,
      };
    },
  };
}

export function buildFonts(
  cells: Record<string, GlyphBitmap>,
  opts: FontBuildOptions,
): FontBuildResult {
  return createFontCompiler().build(cells, opts);
}
