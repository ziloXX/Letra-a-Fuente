/**
 * Glifos sintetizados a partir de los propios trazos del usuario (=, ^, <, >) y ♥ prolijo opcional.
 * Mantiene orientación CFF válida al espejar contornos.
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

function contoursBbox(contours: Contour[]): [number, number, number, number] {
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
}
