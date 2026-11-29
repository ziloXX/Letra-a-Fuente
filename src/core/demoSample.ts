/**
 * Generador instantáneo de una letra de muestra manuscrita completa (A + variante B)
 * usando trazos vectoriales rasterizados con perfect-freehand y alineados a las guías.
 */

import { getTemplateLayout, GUIDES_RATIO, type TemplateLocale } from './layout';
import type { GlyphBitmap } from './sheetScanner';
import { rasterizeStrokesToBitmap, type DrawnStroke, type StrokePoint } from './strokeRaster';

type Poly = Array<[number, number]>; // coordenadas normalizadas dentro de celda ~0..1

const BASE_Y = GUIDES_RATIO.base;
const MID_Y = GUIDES_RATIO.mid;
const CAP_Y = GUIDES_RATIO.cap;
const DESC_Y = Math.min(0.93, BASE_Y + 0.17);

const X_H = BASE_Y - MID_Y;
const MID_CY = (MID_Y + BASE_Y) / 2;
const HALF_X = X_H / 2;

const CAP_H = BASE_Y - CAP_Y;
const CAP_CY = (CAP_Y + BASE_Y) / 2;
const HALF_CAP = CAP_H / 2;

function jitterPts(poly: Poly, seed: number, amt: number): StrokePoint[] {
  return poly.map(([x, y], idx) => {
    const s = Math.sin((seed + 1) * 19.3 + idx * 7.1);
    const c = Math.cos((seed + 1) * 13.7 + idx * 5.3);
    const pressure = 0.45 + 0.25 * Math.sin(idx * 1.1 + seed);
    return [
      Math.max(0.08, Math.min(0.92, x + s * amt)),
      Math.max(0.06, Math.min(0.94, y + c * amt)),
      Math.max(0.25, Math.min(0.95, pressure)),
    ];
  });
}

function oval(cx: number, cy: number, rx: number, ry: number, steps = 14): Poly {
  const pts: Poly = [];
  for (let i = 0; i <= steps; i++) {
    const t = -Math.PI * 0.4 + (i / steps) * Math.PI * 2.05;
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  return pts;
}

function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps = 12): Poly {
  const pts: Poly = [];
  for (let i = 0; i <= steps; i++) {
    const t = a0 + (i / steps) * (a1 - a0);
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  return pts;
}

const TILDE: Poly = [
  [0.41, MID_Y - 0.13],
  [0.47, MID_Y - 0.16],
  [0.53, MID_Y - 0.13],
  [0.59, MID_Y - 0.16],
];
const ACUTE: Poly = [
  [0.55, CAP_Y + 0.02],
  [0.46, MID_Y - 0.08],
];
const GRAVE: Poly = [
  [0.45, CAP_Y + 0.02],
  [0.54, MID_Y - 0.08],
];
const CIRC: Poly = [
  [0.41, MID_Y - 0.08],
  [0.50, MID_Y - 0.16],
  [0.59, MID_Y - 0.08],
];
const UMLAUT: Poly[] = [
  [
    [0.43, MID_Y - 0.12],
    [0.44, MID_Y - 0.11],
  ],
  [
    [0.56, MID_Y - 0.12],
    [0.57, MID_Y - 0.11],
  ],
];
const CAP_ACUTE: Poly = [
  [0.56, CAP_Y - 0.12],
  [0.47, CAP_Y - 0.04],
];
const CAP_GRAVE: Poly = [
  [0.44, CAP_Y - 0.12],
  [0.53, CAP_Y - 0.04],
];
const CAP_CIRC: Poly = [
  [0.41, CAP_Y - 0.04],
  [0.50, CAP_Y - 0.12],
  [0.59, CAP_Y - 0.04],
];
const CAP_TILDE: Poly = [
  [0.39, CAP_Y - 0.09],
  [0.47, CAP_Y - 0.12],
  [0.54, CAP_Y - 0.09],
  [0.61, CAP_Y - 0.12],
];
const CAP_UMLAUT: Poly[] = [
  [
    [0.42, CAP_Y - 0.10],
    [0.43, CAP_Y - 0.09],
  ],
  [
    [0.57, CAP_Y - 0.10],
    [0.58, CAP_Y - 0.09],
  ],
];
const CEDILLA: Poly = [
  [0.51, BASE_Y],
  [0.49, BASE_Y + 0.06],
  [0.55, BASE_Y + 0.10],
  [0.47, BASE_Y + 0.12],
];

const GLYPH_POLYS: Record<string, Poly[]> = {
  a: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]]],
  b: [[[0.36, CAP_Y], [0.36, BASE_Y]], oval(0.49, MID_CY, 0.13, HALF_X * 0.94)],
  c: [arc(0.51, MID_CY, 0.14, HALF_X * 0.96, -0.45, -Math.PI * 1.65)],
  d: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, CAP_Y], [0.59, BASE_Y], [0.64, BASE_Y - 0.01]]],
  e: [
    [[0.37, MID_CY], [0.61, MID_CY - 0.01]],
    arc(0.49, MID_CY, 0.13, HALF_X * 0.96, 0, -Math.PI * 1.72),
  ],
  f: [
    arc(0.54, CAP_Y + 0.06, 0.09, 0.06, -0.2, -Math.PI * 1.1),
    [[0.45, CAP_Y + 0.06], [0.45, BASE_Y]],
    [[0.35, MID_Y], [0.58, MID_Y - 0.01]],
  ],
  g: [
    oval(0.47, MID_CY - 0.01, 0.13, HALF_X * 0.9),
    [[0.60, MID_Y], [0.59, DESC_Y - 0.06], [0.51, DESC_Y], [0.39, DESC_Y - 0.04]],
  ],
  h: [
    [[0.36, CAP_Y], [0.36, BASE_Y]],
    arc(0.49, MID_Y + 0.08, 0.13, 0.08, -Math.PI, 0),
    [[0.62, MID_Y + 0.08], [0.63, BASE_Y]],
  ],
  i: [[[0.50, MID_Y], [0.50, BASE_Y]], [[0.49, MID_Y - 0.11], [0.51, MID_Y - 0.10]]],
  j: [
    [[0.53, MID_Y], [0.53, DESC_Y - 0.06], [0.46, DESC_Y], [0.38, DESC_Y - 0.04]],
    [[0.52, MID_Y - 0.11], [0.54, MID_Y - 0.10]],
  ],
  k: [[[0.38, CAP_Y], [0.38, BASE_Y]], [[0.59, MID_Y - 0.01], [0.39, MID_CY], [0.61, BASE_Y]]],
  l: [[[0.48, CAP_Y], [0.48, BASE_Y - 0.03], [0.54, BASE_Y]]],
  m: [
    [[0.26, MID_Y], [0.26, BASE_Y]],
    arc(0.37, MID_Y + 0.08, 0.11, 0.08, -Math.PI, 0),
    [[0.48, MID_Y + 0.08], [0.48, BASE_Y]],
    arc(0.59, MID_Y + 0.08, 0.11, 0.08, -Math.PI, 0),
    [[0.70, MID_Y + 0.08], [0.71, BASE_Y]],
  ],
  n: [
    [[0.37, MID_Y], [0.37, BASE_Y]],
    arc(0.49, MID_Y + 0.08, 0.12, 0.08, -Math.PI, 0),
    [[0.61, MID_Y + 0.08], [0.62, BASE_Y]],
  ],
  ñ: [
    [[0.37, MID_Y], [0.37, BASE_Y]],
    arc(0.49, MID_Y + 0.08, 0.12, 0.08, -Math.PI, 0),
    [[0.61, MID_Y + 0.08], [0.62, BASE_Y]],
    TILDE,
  ],
  o: [oval(0.50, MID_CY, 0.14, HALF_X * 0.96)],
  p: [[[0.37, MID_Y], [0.37, DESC_Y]], oval(0.49, MID_CY, 0.13, HALF_X * 0.9)],
  q: [oval(0.46, MID_CY, 0.13, HALF_X * 0.9), [[0.59, MID_Y], [0.59, DESC_Y], [0.66, DESC_Y - 0.08]]],
  r: [[[0.39, MID_Y], [0.39, BASE_Y]], arc(0.50, MID_Y + 0.08, 0.11, 0.08, -Math.PI, -0.35)],
  s: [
    arc(0.50, MID_Y + X_H * 0.27, 0.10, X_H * 0.26, -0.3, -Math.PI * 1.4),
    arc(0.50, MID_Y + X_H * 0.74, 0.10, X_H * 0.26, -Math.PI * 0.5, Math.PI * 0.85),
  ],
  t: [[[0.49, CAP_Y + 0.05], [0.49, BASE_Y - 0.03], [0.57, BASE_Y]], [[0.38, MID_Y], [0.60, MID_Y - 0.01]]],
  u: [
    [[0.37, MID_Y], [0.37, BASE_Y - 0.08]],
    arc(0.49, BASE_Y - 0.08, 0.12, 0.08, Math.PI, 0, 8),
    [[0.61, MID_Y], [0.62, BASE_Y]],
  ],
  v: [[[0.36, MID_Y], [0.50, BASE_Y], [0.64, MID_Y]]],
  w: [[[0.27, MID_Y], [0.37, BASE_Y], [0.49, MID_Y + 0.04], [0.60, BASE_Y], [0.71, MID_Y]]],
  x: [[[0.37, MID_Y], [0.62, BASE_Y]], [[0.62, MID_Y], [0.37, BASE_Y]]],
  y: [[[0.36, MID_Y], [0.49, BASE_Y - 0.01]], [[0.63, MID_Y], [0.42, DESC_Y]]],
  z: [[[0.36, MID_Y], [0.62, MID_Y], [0.36, BASE_Y], [0.63, BASE_Y]]],
  á: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]], ACUTE],
  à: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]], GRAVE],
  â: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]], CIRC],
  ã: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]], TILDE],
  ä: [oval(0.46, MID_CY, 0.13, HALF_X * 0.94), [[0.59, MID_Y], [0.59, BASE_Y - 0.04], [0.64, BASE_Y]], ...UMLAUT],
  ç: [arc(0.51, MID_CY, 0.14, HALF_X * 0.96, -0.45, -Math.PI * 1.65), CEDILLA],
  é: [
    [[0.37, MID_CY], [0.61, MID_CY - 0.01]],
    arc(0.49, MID_CY, 0.13, HALF_X * 0.96, 0, -Math.PI * 1.72),
    ACUTE,
  ],
  è: [
    [[0.37, MID_CY], [0.61, MID_CY - 0.01]],
    arc(0.49, MID_CY, 0.13, HALF_X * 0.96, 0, -Math.PI * 1.72),
    GRAVE,
  ],
  ê: [
    [[0.37, MID_CY], [0.61, MID_CY - 0.01]],
    arc(0.49, MID_CY, 0.13, HALF_X * 0.96, 0, -Math.PI * 1.72),
    CIRC,
  ],
  ë: [
    [[0.37, MID_CY], [0.61, MID_CY - 0.01]],
    arc(0.49, MID_CY, 0.13, HALF_X * 0.96, 0, -Math.PI * 1.72),
    ...UMLAUT,
  ],
  í: [[[0.50, MID_Y], [0.50, BASE_Y]], ACUTE],
  î: [[[0.50, MID_Y], [0.50, BASE_Y]], CIRC],
  ï: [[[0.50, MID_Y], [0.50, BASE_Y]], ...UMLAUT],
  ó: [oval(0.50, MID_CY, 0.14, HALF_X * 0.96), ACUTE],
  ô: [oval(0.50, MID_CY, 0.14, HALF_X * 0.96), CIRC],
  õ: [oval(0.50, MID_CY, 0.14, HALF_X * 0.96), TILDE],
  ö: [oval(0.50, MID_CY, 0.14, HALF_X * 0.96), ...UMLAUT],
  ú: [
    [[0.37, MID_Y], [0.37, BASE_Y - 0.08]],
    arc(0.49, BASE_Y - 0.08, 0.12, 0.08, Math.PI, 0, 8),
    [[0.61, MID_Y], [0.62, BASE_Y]],
    ACUTE,
  ],
  ù: [
    [[0.37, MID_Y], [0.37, BASE_Y - 0.08]],
    arc(0.49, BASE_Y - 0.08, 0.12, 0.08, Math.PI, 0, 8),
    [[0.61, MID_Y], [0.62, BASE_Y]],
    GRAVE,
  ],
  û: [
    [[0.37, MID_Y], [0.37, BASE_Y - 0.08]],
    arc(0.49, BASE_Y - 0.08, 0.12, 0.08, Math.PI, 0, 8),
    [[0.61, MID_Y], [0.62, BASE_Y]],
    CIRC,
  ],
  ü: [
    [[0.37, MID_Y], [0.37, BASE_Y - 0.08]],
    arc(0.49, BASE_Y - 0.08, 0.12, 0.08, Math.PI, 0, 8),
    [[0.61, MID_Y], [0.62, BASE_Y]],
    ...UMLAUT,
  ],
  œ: [
    oval(0.39, MID_CY, 0.11, HALF_X * 0.94),
    [[0.50, MID_CY], [0.71, MID_CY - 0.01]],
    arc(0.60, MID_CY, 0.12, HALF_X * 0.94, 0, -Math.PI * 1.7),
  ],
  ß: [
    [[0.37, BASE_Y], [0.37, CAP_Y + 0.08]],
    arc(0.47, CAP_Y + 0.08, 0.10, 0.08, -Math.PI, Math.PI * 0.42),
    arc(0.49, MID_CY, 0.13, HALF_X * 0.98, -Math.PI * 0.5, Math.PI * 0.82),
  ],

  A: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]]],
  B: [
    [[0.36, CAP_Y], [0.36, BASE_Y]],
    arc(0.47, CAP_Y + CAP_H * 0.25, 0.15, CAP_H * 0.25, -Math.PI * 0.5, Math.PI * 0.5),
    arc(0.47, CAP_Y + CAP_H * 0.75, 0.16, CAP_H * 0.25, -Math.PI * 0.5, Math.PI * 0.5),
  ],
  C: [arc(0.53, CAP_CY, 0.18, HALF_CAP, -0.45, -Math.PI * 1.6)],
  D: [[[0.36, CAP_Y], [0.36, BASE_Y]], arc(0.42, CAP_CY, 0.23, HALF_CAP, -Math.PI * 0.5, Math.PI * 0.5)],
  E: [[[0.63, CAP_Y], [0.37, CAP_Y], [0.37, BASE_Y], [0.64, BASE_Y]], [[0.37, CAP_CY], [0.58, CAP_CY]]],
  F: [[[0.63, CAP_Y], [0.37, CAP_Y], [0.37, BASE_Y]], [[0.37, CAP_CY], [0.58, CAP_CY]]],
  G: [arc(0.52, CAP_CY, 0.18, HALF_CAP, -0.4, -Math.PI * 1.85), [[0.68, CAP_CY + 0.02], [0.52, CAP_CY + 0.02]]],
  H: [[[0.35, CAP_Y], [0.35, BASE_Y]], [[0.65, CAP_Y], [0.65, BASE_Y]], [[0.35, CAP_CY], [0.65, CAP_CY]]],
  I: [[[0.50, CAP_Y], [0.50, BASE_Y]], [[0.40, CAP_Y], [0.60, CAP_Y]], [[0.40, BASE_Y], [0.60, BASE_Y]]],
  J: [[[0.58, CAP_Y], [0.58, BASE_Y - 0.08]], arc(0.46, BASE_Y - 0.08, 0.12, 0.08, 0, Math.PI * 0.95)],
  K: [[[0.37, CAP_Y], [0.37, BASE_Y]], [[0.64, CAP_Y], [0.38, CAP_CY], [0.65, BASE_Y]]],
  L: [[[0.37, CAP_Y], [0.37, BASE_Y], [0.64, BASE_Y]]],
  M: [[[0.29, BASE_Y], [0.31, CAP_Y], [0.50, CAP_CY + 0.04], [0.69, CAP_Y], [0.71, BASE_Y]]],
  N: [[[0.34, BASE_Y], [0.34, CAP_Y], [0.66, BASE_Y], [0.66, CAP_Y]]],
  Ñ: [
    [[0.34, BASE_Y], [0.34, CAP_Y], [0.66, BASE_Y], [0.66, CAP_Y]],
    [[0.39, CAP_Y - 0.09], [0.47, CAP_Y - 0.12], [0.54, CAP_Y - 0.09], [0.61, CAP_Y - 0.12]],
  ],
  O: [oval(0.50, CAP_CY, 0.18, HALF_CAP)],
  P: [[[0.36, CAP_Y], [0.36, BASE_Y]], arc(0.45, CAP_Y + CAP_H * 0.27, 0.18, CAP_H * 0.27, -Math.PI * 0.5, Math.PI * 0.5)],
  Q: [oval(0.50, CAP_CY, 0.18, HALF_CAP), [[0.52, BASE_Y - 0.10], [0.69, BASE_Y + 0.04]]],
  R: [
    [[0.36, CAP_Y], [0.36, BASE_Y]],
    arc(0.45, CAP_Y + CAP_H * 0.27, 0.18, CAP_H * 0.27, -Math.PI * 0.5, Math.PI * 0.5),
    [[0.46, CAP_CY + 0.02], [0.65, BASE_Y]],
  ],
  S: [
    arc(0.50, CAP_Y + CAP_H * 0.26, 0.14, CAP_H * 0.25, -0.35, -Math.PI * 1.45),
    arc(0.50, CAP_Y + CAP_H * 0.75, 0.14, CAP_H * 0.25, -Math.PI * 0.55, Math.PI * 0.85),
  ],
  T: [[[0.50, CAP_Y], [0.50, BASE_Y]], [[0.31, CAP_Y], [0.69, CAP_Y]]],
  U: [
    [[0.34, CAP_Y], [0.34, BASE_Y - 0.12]],
    arc(0.50, BASE_Y - 0.12, 0.16, 0.12, Math.PI, 0, 8),
    [[0.66, BASE_Y - 0.12], [0.66, CAP_Y]],
  ],
  V: [[[0.32, CAP_Y], [0.50, BASE_Y], [0.68, CAP_Y]]],
  W: [[[0.23, CAP_Y], [0.35, BASE_Y], [0.50, CAP_CY - 0.04], [0.64, BASE_Y], [0.76, CAP_Y]]],
  X: [[[0.33, CAP_Y], [0.67, BASE_Y]], [[0.67, CAP_Y], [0.33, BASE_Y]]],
  Y: [[[0.33, CAP_Y], [0.50, CAP_CY], [0.67, CAP_Y]], [[0.50, CAP_CY], [0.50, BASE_Y]]],
  Z: [[[0.34, CAP_Y], [0.66, CAP_Y], [0.34, BASE_Y], [0.67, BASE_Y]]],
  Á: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]], CAP_ACUTE],
  À: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]], CAP_GRAVE],
  Â: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]], CAP_CIRC],
  Ã: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]], CAP_TILDE],
  Ä: [[[0.32, BASE_Y], [0.50, CAP_Y], [0.68, BASE_Y]], [[0.38, MID_Y + 0.03], [0.62, MID_Y + 0.02]], ...CAP_UMLAUT],
  Ç: [arc(0.53, CAP_CY, 0.18, HALF_CAP, -0.45, -Math.PI * 1.6), CEDILLA],
  É: [[[0.63, CAP_Y], [0.37, CAP_Y], [0.37, BASE_Y], [0.64, BASE_Y]], [[0.37, CAP_CY], [0.58, CAP_CY]], CAP_ACUTE],
  È: [[[0.63, CAP_Y], [0.37, CAP_Y], [0.37, BASE_Y], [0.64, BASE_Y]], [[0.37, CAP_CY], [0.58, CAP_CY]], CAP_GRAVE],
  Ê: [[[0.63, CAP_Y], [0.37, CAP_Y], [0.37, BASE_Y], [0.64, BASE_Y]], [[0.37, CAP_CY], [0.58, CAP_CY]], CAP_CIRC],
  Í: [[[0.50, CAP_Y], [0.50, BASE_Y]], CAP_ACUTE],
  Ó: [oval(0.50, CAP_CY, 0.18, HALF_CAP), CAP_ACUTE],
  Ô: [oval(0.50, CAP_CY, 0.18, HALF_CAP), CAP_CIRC],
  Õ: [oval(0.50, CAP_CY, 0.18, HALF_CAP), CAP_TILDE],
  Ö: [oval(0.50, CAP_CY, 0.18, HALF_CAP), ...CAP_UMLAUT],
  Ú: [
    [[0.34, CAP_Y], [0.34, BASE_Y - 0.12]],
    arc(0.50, BASE_Y - 0.12, 0.16, 0.12, Math.PI, 0, 8),
    [[0.66, BASE_Y - 0.12], [0.66, CAP_Y]],
    CAP_ACUTE,
  ],
  Ü: [
    [[0.34, CAP_Y], [0.34, BASE_Y - 0.12]],
    arc(0.50, BASE_Y - 0.12, 0.16, 0.12, Math.PI, 0, 8),
    [[0.66, BASE_Y - 0.12], [0.66, CAP_Y]],
    ...CAP_UMLAUT,
  ],
  Œ: [
    oval(0.35, CAP_CY, 0.13, HALF_CAP),
    [[0.71, CAP_Y], [0.49, CAP_Y], [0.49, BASE_Y], [0.72, BASE_Y]],
    [[0.49, CAP_CY], [0.67, CAP_CY]],
  ],

  '0': [oval(0.50, CAP_CY, 0.15, HALF_CAP)],
  '1': [[[0.40, CAP_Y + 0.09], [0.51, CAP_Y], [0.51, BASE_Y]]],
  '2': [
    arc(0.49, CAP_Y + CAP_H * 0.25, 0.13, CAP_H * 0.24, -Math.PI * 0.9, Math.PI * 0.15),
    [[0.60, CAP_Y + CAP_H * 0.42], [0.36, BASE_Y], [0.65, BASE_Y]],
  ],
  '3': [
    arc(0.49, CAP_Y + CAP_H * 0.26, 0.13, CAP_H * 0.24, -Math.PI * 0.85, Math.PI * 0.5),
    arc(0.49, CAP_Y + CAP_H * 0.74, 0.14, CAP_H * 0.25, -Math.PI * 0.5, Math.PI * 0.85),
  ],
  '4': [[[0.56, BASE_Y], [0.56, CAP_Y], [0.34, MID_Y + 0.06], [0.65, MID_Y + 0.06]]],
  '5': [
    [[0.62, CAP_Y], [0.40, CAP_Y], [0.39, CAP_CY]],
    arc(0.50, CAP_Y + CAP_H * 0.74, 0.14, CAP_H * 0.25, -Math.PI * 0.7, Math.PI * 0.85),
  ],
  '6': [
    arc(0.51, CAP_CY, 0.14, HALF_CAP, -Math.PI * 0.35, -Math.PI * 1.15),
    oval(0.50, CAP_Y + CAP_H * 0.74, 0.13, CAP_H * 0.25),
  ],
  '7': [[[0.35, CAP_Y], [0.65, CAP_Y], [0.44, BASE_Y]]],
  '8': [oval(0.50, CAP_Y + CAP_H * 0.25, 0.12, CAP_H * 0.24), oval(0.50, CAP_Y + CAP_H * 0.75, 0.14, CAP_H * 0.25)],
  '9': [oval(0.49, CAP_Y + CAP_H * 0.26, 0.13, CAP_H * 0.25), [[0.62, CAP_Y + CAP_H * 0.26], [0.57, BASE_Y]]],

  '.': [[[0.49, BASE_Y - 0.03], [0.51, BASE_Y - 0.01]]],
  ',': [[[0.51, BASE_Y - 0.04], [0.46, BASE_Y + 0.06]]],
  ';': [[[0.50, MID_Y], [0.51, MID_Y + 0.02]], [[0.51, BASE_Y - 0.04], [0.46, BASE_Y + 0.06]]],
  ':': [[[0.50, MID_Y], [0.51, MID_Y + 0.02]], [[0.50, BASE_Y - 0.04], [0.51, BASE_Y - 0.02]]],
  '!': [[[0.50, CAP_Y], [0.50, BASE_Y - 0.11]], [[0.50, BASE_Y - 0.03], [0.51, BASE_Y - 0.01]]],
  '¡': [[[0.50, CAP_Y + 0.04], [0.51, CAP_Y + 0.06]], [[0.50, CAP_Y + 0.14], [0.50, BASE_Y + 0.04]]],
  '?': [
    arc(0.49, CAP_Y + 0.09, 0.12, 0.09, -Math.PI * 0.85, Math.PI * 0.4),
    [[0.50, CAP_Y + 0.19], [0.50, BASE_Y - 0.11]],
    [[0.50, BASE_Y - 0.03], [0.51, BASE_Y - 0.01]],
  ],
  '¿': [
    [[0.50, CAP_Y + 0.04], [0.51, CAP_Y + 0.06]],
    [[0.50, CAP_Y + 0.14], [0.50, MID_Y + 0.03]],
    arc(0.50, MID_Y + 0.13, 0.12, 0.09, 0.2, Math.PI * 1.1),
  ],
  '"': [[[0.43, CAP_Y], [0.42, CAP_Y + 0.11]], [[0.56, CAP_Y], [0.55, CAP_Y + 0.11]]],
  "'": [[[0.50, CAP_Y], [0.48, CAP_Y + 0.12]]],
  '(': [arc(0.58, CAP_CY, 0.14, HALF_CAP + 0.02, Math.PI * 0.7, Math.PI * 1.3)],
  ')': [arc(0.42, CAP_CY, 0.14, HALF_CAP + 0.02, -Math.PI * 0.3, Math.PI * 0.3)],
  '-': [[[0.38, MID_CY], [0.62, MID_CY]]],
  '…': [
    [[0.33, BASE_Y - 0.02], [0.35, BASE_Y - 0.01]],
    [[0.49, BASE_Y - 0.02], [0.51, BASE_Y - 0.01]],
    [[0.65, BASE_Y - 0.02], [0.67, BASE_Y - 0.01]],
  ],
  '*': [
    [[0.50, CAP_Y + 0.08], [0.50, CAP_CY + 0.04]],
    [[0.40, CAP_Y + 0.13], [0.60, CAP_CY - 0.01]],
    [[0.60, CAP_Y + 0.13], [0.40, CAP_CY - 0.01]],
  ],
  '/': [[[0.62, CAP_Y], [0.38, BASE_Y]]],
  '&': [
    arc(0.51, CAP_Y + 0.08, 0.09, 0.08, 0, Math.PI * 1.8),
    [[0.45, CAP_Y + 0.15], [0.66, BASE_Y]],
    arc(0.48, MID_CY, 0.13, 0.09, Math.PI * 0.5, Math.PI * 1.7),
  ],
  '@': [oval(0.50, MID_CY, 0.09, 0.08), arc(0.50, MID_CY, 0.19, 0.18, 0.3, -Math.PI * 1.7)],
  '+': [[[0.50, CAP_CY - 0.11], [0.50, CAP_CY + 0.11]], [[0.38, CAP_CY], [0.62, CAP_CY]]],
  $: [
    arc(0.50, CAP_Y + CAP_H * 0.26, 0.13, CAP_H * 0.24, -0.35, -Math.PI * 1.45),
    arc(0.50, CAP_Y + CAP_H * 0.74, 0.13, CAP_H * 0.24, -Math.PI * 0.55, Math.PI * 0.85),
    [[0.50, CAP_Y - 0.05], [0.50, BASE_Y + 0.04]],
  ],
  '%': [
    oval(0.37, CAP_Y + 0.08, 0.07, 0.07),
    [[0.64, CAP_Y], [0.36, BASE_Y]],
    oval(0.62, BASE_Y - 0.08, 0.07, 0.07),
  ],
  '#': [
    [[0.41, CAP_Y + 0.04], [0.36, BASE_Y - 0.02]],
    [[0.60, CAP_Y + 0.04], [0.55, BASE_Y - 0.02]],
    [[0.30, CAP_CY - 0.06], [0.68, CAP_CY - 0.06]],
    [[0.28, CAP_CY + 0.08], [0.66, CAP_CY + 0.08]],
  ],
  _: [[[0.30, BASE_Y + 0.03], [0.70, BASE_Y + 0.03]]],
  '«': [
    [[0.46, MID_Y + 0.03], [0.35, MID_CY], [0.46, BASE_Y - 0.03]],
    [[0.63, MID_Y + 0.03], [0.52, MID_CY], [0.63, BASE_Y - 0.03]],
  ],
  '»': [
    [[0.37, MID_Y + 0.03], [0.48, MID_CY], [0.37, BASE_Y - 0.03]],
    [[0.54, MID_Y + 0.03], [0.65, MID_CY], [0.54, BASE_Y - 0.03]],
  ],
  '€': [
    arc(0.55, CAP_CY, 0.18, HALF_CAP, -0.45, -Math.PI * 1.55),
    [[0.30, CAP_CY - 0.05], [0.59, CAP_CY - 0.05]],
    [[0.30, CAP_CY + 0.06], [0.56, CAP_CY + 0.06]],
  ],
  '♥': [[[0.50, BASE_Y - 0.02], [0.34, MID_CY - 0.08], [0.38, MID_Y - 0.08], [0.50, MID_Y], [0.62, MID_Y - 0.08], [0.66, MID_CY - 0.08], [0.50, BASE_Y - 0.02]]],
};

export function buildDemoSample(locale: TemplateLocale = 'es'): {
  cells: Record<string, GlyphBitmap>;
  strokes: Record<string, DrawnStroke[]>;
} {
  const layout = getTemplateLayout(locale);
  const cells: Record<string, GlyphBitmap> = {};
  const strokes: Record<string, DrawnStroke[]> = {};

  for (let i = 0; i < layout.allCells.length; i++) {
    const spec = layout.allCells[i];
    const polys = GLYPH_POLYS[spec.char];
    if (!polys) continue;
    const seed = i + (spec.variant === 1 ? 101 : 7);
    const amt = spec.variant === 1 ? 0.014 : 0.007;
    const cellStrokes: DrawnStroke[] = polys.map((poly, pIdx) => ({
      points: jitterPts(poly, seed + pIdx * 13, amt),
      size: spec.variant === 1 ? 13 : 14,
      simulatePressure: true,
    }));
    const bm = rasterizeStrokesToBitmap(cellStrokes);
    if (bm) {
      cells[spec.id] = bm;
      strokes[spec.id] = cellStrokes;
    }
  }

  return { cells, strokes };
}
