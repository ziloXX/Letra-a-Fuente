/**
 * Caracteres sintetizados a partir de los propios trazos del usuario:
 * =, ^, <, >, comillas y apóstrofos tipográficos, rayas, puntos suspensivos,
 * mayúsculas acentuadas que no están en la plantilla (Î, Ï, Û, Ù, Ë, Ÿ, Ü) y ♥ prolijo opcional.
 * Mantiene la orientación de contornos válida al espejar o rotar.
 */

import type { Point } from './imageOps';
import { UNITS_PER_MM } from './layout';
import {
  contourSignedArea,
  reverseContour,
  type Contour,
  type TracedGlyph,
} from './vectorizer';

const X_MM = 5.4;
const X_HEIGHT_UNITS = X_MM * UNITS_PER_MM;

type Bbox = [number, number, number, number];

function mapContours(contours: Contour[], fn: (x: number, y: number) => Point): Contour[] {
  return contours.map((c) => ({
    start: fn(c.start[0], c.start[1]).map((v) => Math.round(v)) as Point,
    segments: c.segments.map((s) =>
      s.type === 'line'
        ? { type: 'line', to: fn(s.to[0], s.to[1]).map((v) => Math.round(v)) as Point }
        : {
            type: 'curve',
            c1: fn(s.c1[0], s.c1[1]).map((v) => Math.round(v)) as Point,
            c2: fn(s.c2[0], s.c2[1]).map((v) => Math.round(v)) as Point,
            to: fn(s.to[0], s.to[1]).map((v) => Math.round(v)) as Point,
          },
    ),
  }));
}

function contoursBbox(contours: Contour[]): Bbox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const visit = (p: Point) => {
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
  };
  for (const c of contours) {
    visit(c.start);
    for (const s of c.segments) {
      if (s.type === 'curve') {
        visit(s.c1);
        visit(s.c2);
      }
      visit(s.to);
    }
  }
  return [minX, minY, maxX, maxY];
}

export function buildHeartGlyph(side: number): TracedGlyph {
  const startPt: Point = [280, -10];
  const cubics: Array<[Point, Point, Point]> = [
    [[200, 70], [40, 170], [40, 330]],
    [[40, 450], [120, 525], [200, 525]],
    [[245, 525], [270, 498], [280, 462]],
    [[290, 498], [315, 525], [360, 525]],
    [[440, 525], [520, 450], [520, 330]],
    [[520, 170], [360, 70], [280, -10]],
  ];

  const a = (-5 * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const T = (pt: Point): Point => {
    const x = pt[0] - 280;
    const y = pt[1] - 260;
    return [
      Math.round(x * cos - y * sin + 280 - 40 + side + 10),
      Math.round(x * sin + y * cos + 260),
    ];
  };

  let contour: Contour = {
    start: T(startPt),
    segments: cubics.map(([c1, c2, to]) => ({
      type: 'curve',
      c1: T(c1),
      c2: T(c2),
      to: T(to),
    })),
  };

  // Asegurar orientación CCW positiva para contorno exterior CFF
  if (contourSignedArea(contour) < 0) {
    contour = reverseContour(contour);
  }

  return {
    contours: [contour],
    advanceWidth: Math.round(480 + 2 * side + 20),
  };
}

function translate(contours: Contour[], dx: number, dy: number): Contour[] {
  return mapContours(contours, (x, y) => [x + dx, y + dy]);
}

/** Rotación de 180° alrededor del centro de la caja (determinante +1: conserva orientación). */
function rotate180(contours: Contour[]): Contour[] {
  const [x0, y0, x1, y1] = contoursBbox(contours);
  return mapContours(contours, (x, y) => [x0 + x1 - x, y0 + y1 - y]);
}

/** Copia la forma ajustando el margen izquierdo a `side` y el ancho a la tinta. */
function placed(contours: Contour[], side: number): TracedGlyph {
  const [x0, , x1] = contoursBbox(contours);
  return {
    contours: translate(contours, side - x0, 0),
    advanceWidth: Math.round(x1 - x0 + 2 * side),
  };
}

/** Repite la forma `count` veces una al lado de la otra. */
function repeated(contours: Contour[], count: number, gap: number, side: number): TracedGlyph {
  const [x0, , x1] = contoursBbox(contours);
  const w = x1 - x0;
  const all: Contour[] = [];
  for (let i = 0; i < count; i++) {
    all.push(...translate(contours, side - x0 + i * (w + gap), 0));
  }
  return { contours: all, advanceWidth: Math.round(count * w + (count - 1) * gap + 2 * side) };
}

/** Estira la forma en horizontal hasta `inkWidth` unidades (escala positiva: conserva orientación). */
function stretched(contours: Contour[], inkWidth: number, side: number): TracedGlyph {
  const [x0, , x1] = contoursBbox(contours);
  const k = inkWidth / Math.max(1, x1 - x0);
  return {
    contours: mapContours(contours, (x, y) => [(x - x0) * k + side, y]),
    advanceWidth: Math.round(inkWidth + 2 * side),
  };
}

/**
 * Separa el acento (o los puntos) de una minúscula dibujada:
 * contornos que quedan enteros por encima del cuerpo de la letra.
 * Devuelve null si el acento está pegado al cuerpo.
 */
export function extractMark(glyph: TracedGlyph): { mark: Contour[]; gap: number } | null {
  const boxes = glyph.contours.map((c) => ({ c, box: contoursBbox([c]) }));
  const body = boxes.filter((b) => b.box[1] < X_HEIGHT_UNITS * 0.5);
  if (body.length === 0) return null;
  const bodyTop = Math.max(...body.map((b) => b.box[3]));
  const mark = boxes.filter((b) => b.box[1] > bodyTop - 4).map((b) => b.c);
  if (mark.length === 0) return null;
  const markBottom = contoursBbox(mark)[1];
  return { mark, gap: Math.max(40, markBottom - bodyTop) };
}

/** Coloca el acento de una minúscula sobre la mayúscula base, centrado. */
export function composeWithMark(base: TracedGlyph, markSource: TracedGlyph): TracedGlyph | null {
  const extracted = extractMark(markSource);
  if (!extracted || base.contours.length === 0) return null;
  const [bx0, , bx1, by1] = contoursBbox(base.contours);
  const [mx0, my0, mx1] = contoursBbox(extracted.mark);
  const dx = (bx0 + bx1) / 2 - (mx0 + mx1) / 2;
  const dy = by1 + extracted.gap - my0;
  return {
    contours: [...base.contours, ...translate(extracted.mark, dx, dy)],
    advanceWidth: base.advanceWidth,
  };
}

/** Mayúsculas que faltan en las plantillas: letra base + minúsculas que llevan el mismo acento. */
const UPPER_COMPOSITES: ReadonlyArray<[target: string, base: string, markSources: string]> = [
  ['Î', 'I', 'îâêôû'],
  ['Ï', 'I', 'ïëüäöÿ'],
  ['Û', 'U', 'ûâêîô'],
  ['Ù', 'U', 'ùàè'],
  ['Ë', 'E', 'ëïüäöÿ'],
  ['Ÿ', 'Y', 'ÿëïüäö'],
  ['Ü', 'U', 'üëïäöÿ'],
];

function synthTypography(glyphs: Record<string, TracedGlyph>, side: number): void {
  const apostrophe = glyphs["'"];
  if (apostrophe) {
    glyphs['’'] ??= placed(apostrophe.contours, side);
    glyphs['‘'] ??= placed(rotate180(apostrophe.contours), side);
  }

  const quote = glyphs['"'];
  if (quote) {
    glyphs['”'] ??= placed(quote.contours, side);
    glyphs['“'] ??= placed(rotate180(quote.contours), side);
  }

  if (!glyphs['„']) {
    const comma = glyphs[','];
    if (comma) {
      glyphs['„'] = repeated(comma.contours, 2, 50, side);
    } else if (quote) {
      const [, , , y1] = contoursBbox(quote.contours);
      glyphs['„'] = placed(translate(quote.contours, 0, 120 - y1), side);
    }
  }

  const hyphen = glyphs['-'];
  if (hyphen) {
    glyphs['–'] ??= stretched(hyphen.contours, 500, side);
    glyphs['—'] ??= stretched(hyphen.contours, 900, side);
  }

  const dot = glyphs['.'];
  if (dot && !glyphs['…']) {
    glyphs['…'] = repeated(dot.contours, 3, 70, side);
  }
}

function synthAccentedCapitals(glyphs: Record<string, TracedGlyph>): void {
  for (const [target, base, sources] of UPPER_COMPOSITES) {
    if (glyphs[target] || !glyphs[base]) continue;
    for (const src of Array.from(sources)) {
      const source = glyphs[src];
      if (!source) continue;
      const composed = composeWithMark(glyphs[base], source);
      if (composed) {
        glyphs[target] = composed;
        break;
      }
    }
  }
}

export function applySynthGlyphs(
  glyphs: Record<string, TracedGlyph>,
  side: number,
  replaceHeart = true,
): void {
  if (replaceHeart || !glyphs['♥']) {
    glyphs['♥'] = buildHeartGlyph(side);
  }

  if (!glyphs['='] && glyphs['-']) {
    const { contours } = glyphs['-'];
    const [x0, y0, x1, y1] = contoursBbox(contours);
    const k = 280 / Math.max(1, x1 - x0);
    const ym = (y0 + y1) / 2;
    const mid = X_MM * UNITS_PER_MM * 0.42;
    const gap = 130;
    const sx = (x: number) => (x - x0) * k + side;
    const topBar = mapContours(contours, (x, y) => [sx(x), y - ym + mid + gap / 2]);
    const botBar = mapContours(contours, (x, y) => [sx(x), y - ym + mid - gap / 2]);
    glyphs['='] = {
      contours: [...topBar, ...botBar],
      advanceWidth: Math.round(280 + 2 * side),
    };
  }

  if (glyphs['v']) {
    const { contours } = glyphs['v'];
    const [x0, y0, x1, y1] = contoursBbox(contours);
    const h = Math.max(1, y1 - y0);

    if (!glyphs['^']) {
      const k = 0.7;
      // Voltear Y invierte la orientación -> revertir contornos
      const mapped = mapContours(contours, (x, y) => [
        (x - x0) * k + side,
        (y1 - y) * k + h * 0.9,
      ]).map(reverseContour);
      glyphs['^'] = {
        contours: mapped,
        advanceWidth: Math.round((x1 - x0) * k + 2 * side),
      };
    }

    if (!glyphs['<']) {
      const k = 0.85;
      const cx = (x0 + x1) / 2;
      // Rotación +90° (determinante +1): (x, y) -> (y, -x) preserva orientación
      const lt = mapContours(contours, (x, y) => [
        (y - y0) * k + side,
        (cx - x) * k + h * 0.45,
      ]);
      const adv = Math.round(h * k + 2 * side);
      glyphs['<'] = { contours: lt, advanceWidth: adv };

      // Espejar X invierte orientación -> revertir contornos
      const gt = mapContours(lt, (x, y) => [adv - x, y]).map(reverseContour);
      glyphs['>'] = { contours: gt, advanceWidth: adv };
    }
  }

  synthTypography(glyphs, side);
  synthAccentedCapitals(glyphs);
}
