/**
 * Vectorizador en TypeScript (estilo Potrace) + igualado de altura (evenFit).
 * Convierte máscaras binarias de tinta en curvas Bézier cúbicas con el eje Y hacia arriba.
 */

import { connectedComponents, morphAdjustMask, type Point } from './imageOps';
import {
  SCALE_PX_PER_MM,
  UNITS_PER_MM,
  isAscenderChar,
  isDescenderChar,
  isLowercaseChar,
} from './layout';
import type { GlyphBitmap } from './sheetScanner';

export type BezierSegment =
  | { type: 'line'; to: Point }
  | { type: 'curve'; c1: Point; c2: Point; to: Point };

export interface Contour {
  start: Point;
  segments: BezierSegment[];
}

export interface TracedGlyph {
  contours: Contour[];
  advanceWidth: number;
}

const X_MM = 5.4;

export function contourSignedArea(contour: Contour): number {
  const pts: Point[] = [contour.start];
  for (const s of contour.segments) {
    if (s.type === 'line') {
      pts.push(s.to);
    } else {
      // Muestrear la curva cúbica con t=0.25, 0.5, 0.75, 1 para evaluar orientación real
      const prev = pts[pts.length - 1];
      for (const t of [0.25, 0.5, 0.75, 1]) {
        const u = 1 - t;
        pts.push([
          u * u * u * prev[0] + 3 * u * u * t * s.c1[0] + 3 * u * t * t * s.c2[0] + t * t * t * s.to[0],
          u * u * u * prev[1] + 3 * u * u * t * s.c1[1] + 3 * u * t * t * s.c2[1] + t * t * t * s.to[1],
        ]);
      }
    }
  }
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  return area * 0.5;
}

export function polygonSignedArea(pts: Point[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum * 0.5;
}

export function reverseContour(c: Contour): Contour {
  if (c.segments.length === 0) return c;
  const newSegments: BezierSegment[] = [];
  let prevPt = c.start;
  const starts: Point[] = [];
  for (const s of c.segments) {
    starts.push(prevPt);
    prevPt = s.to;
  }
  const newStart = prevPt;
  for (let i = c.segments.length - 1; i >= 0; i--) {
    const seg = c.segments[i];
    const origStart = starts[i];
    if (seg.type === 'line') {
      newSegments.push({ type: 'line', to: origStart });
    } else {
      newSegments.push({
        type: 'curve',
        c1: seg.c2,
        c2: seg.c1,
        to: origStart,
      });
    }
  }
  return { start: newStart, segments: newSegments };
}

interface DirectedEdge {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  dx: number;
  dy: number;
  used: boolean;
}

/**
 * Extrae ciclos de borde de píxeles sin autointersecciones (regla turn-right en vértices silla).
 */
export function extractPixelLoops(mask: Uint8Array, w: number, h: number, turdsize = 12): Point[][] {
  const edges: DirectedEdge[] = [];
  const stride = w + 1;
  const outByVertex = new Map<number, number[]>();

  const addEdge = (x0: number, y0: number, x1: number, y1: number) => {
    const idx = edges.length;
    edges.push({ x0, y0, x1, y1, dx: x1 - x0, dy: y1 - y0, used: false });
    const vk = y0 * stride + x0;
    let list = outByVertex.get(vk);
    if (!list) {
      list = [];
      outByVertex.set(vk, list);
    }
    list.push(idx);
  };

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (!mask[row + x]) continue;
      // Aristas orientadas con el primer plano a la derecha (horario en coordenadas y-abajo)
      if (y === 0 || !mask[(y - 1) * w + x]) addEdge(x, y, x + 1, y);
      if (x + 1 === w || !mask[row + x + 1]) addEdge(x + 1, y, x + 1, y + 1);
      if (y + 1 === h || !mask[(y + 1) * w + x]) addEdge(x + 1, y + 1, x, y + 1);
      if (x === 0 || !mask[row + x - 1]) addEdge(x, y + 1, x, y);
    }
  }

  const loops: Point[][] = [];

  for (let startIdx = 0; startIdx < edges.length; startIdx++) {
    if (edges[startIdx].used) continue;

    const rawPts: Point[] = [];
    let currIdx = startIdx;
    let prevDx = edges[startIdx].dx;
    let prevDy = edges[startIdx].dy;

    while (!edges[currIdx].used) {
      const e = edges[currIdx];
      e.used = true;
      rawPts.push([e.x0, e.y0]);
      prevDx = e.dx;
      prevDy = e.dy;

      const vk = e.y1 * stride + e.x1;
      const cands = outByVertex.get(vk);
      if (!cands || cands.length === 0) break;

      let chosen = -1;
      let bestPriority = 99;
      for (const cIdx of cands) {
        const ce = edges[cIdx];
        if (ce.used) continue;
        // Prioridad en coordenadas y-abajo con interior a la derecha:
        // Giro a la derecha (rodea primer plano): (-dy, dx) -> prioridad 0
        // Recto: (dx, dy) -> prioridad 1
        // Giro a la izquierda: (dy, -dx) -> prioridad 2
        let prio = 3;
        if (ce.dx === -prevDy && ce.dy === prevDx) prio = 0;
        else if (ce.dx === prevDx && ce.dy === prevDy) prio = 1;
        else if (ce.dx === prevDy && ce.dy === -prevDx) prio = 2;

        if (prio < bestPriority) {
          bestPriority = prio;
          chosen = cIdx;
        }
      }

      if (chosen === -1) break;
      currIdx = chosen;
    }

    if (rawPts.length < 4) continue;

    // Colapsar puntos colineales intermedios
    const corners: Point[] = [];
    const m = rawPts.length;
    for (let i = 0; i < m; i++) {
      const a = rawPts[(i - 1 + m) % m];
      const b = rawPts[i];
      const c = rawPts[(i + 1) % m];
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (cross !== 0) corners.push(b);
    }

    if (corners.length < 3) continue;
    const area = Math.abs(polygonSignedArea(corners));
    if (area < turdsize) continue;
    loops.push(corners);
  }

  return loops;
}

function pointLineDist(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  return Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / Math.sqrt(lenSq);
}

function rdpOpen(pts: Point[], eps: number): Point[] {
  if (pts.length <= 2) return pts.slice();
  const a = pts[0];
  const b = pts[pts.length - 1];
  let maxD = -1;
  let splitIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointLineDist(pts[i], a, b);
    if (d > maxD) {
      maxD = d;
      splitIdx = i;
    }
  }
  if (maxD > eps) {
    const left = rdpOpen(pts.slice(0, splitIdx + 1), eps);
    const right = rdpOpen(pts.slice(splitIdx), eps);
    return left.slice(0, -1).concat(right);
  }
  return [a, b];
}

export function simplifyClosedPolygon(pts: Point[], epsilon = 0.85): Point[] {
  if (pts.length <= 4) return pts.slice();
  // Dividir en el vértice más lejano a pts[0] para evitar artefactos de cierre
  let farIdx = 0;
  let farDist = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > farDist) {
      farDist = d;
      farIdx = i;
    }
  }
  if (farIdx === 0 || farIdx === pts.length - 1) farIdx = Math.floor(pts.length / 2);

  const arc1 = rdpOpen(pts.slice(0, farIdx + 1), epsilon);
  const arc2 = rdpOpen(pts.slice(farIdx).concat([pts[0]]), epsilon);
  const merged = arc1.slice(0, -1).concat(arc2.slice(0, -1));
  return merged.length >= 3 ? merged : pts.slice(0, 3);
}

/**
 * Ajusta contornos con curvas Bézier cúbicas suaves en vértices no angulosos.
 */
export function fitCubicContours(loops: Point[][], smoothing = 0.85): Contour[] {
  const contours: Contour[] = [];

  for (const loop of loops) {
    const poly = simplifyClosedPolygon(loop, Math.max(0.25, smoothing));
    const n = poly.length;
    if (n < 3) continue;

    const entryPts: Point[] = [];
    const exitPts: Point[] = [];
    const isSmooth: boolean[] = [];

    const maxCornerRadius = 6.0;

    for (let i = 0; i < n; i++) {
      const prev = poly[(i - 1 + n) % n];
      const curr = poly[i];
      const next = poly[(i + 1) % n];

      const v1x = curr[0] - prev[0];
      const v1y = curr[1] - prev[1];
      const v2x = next[0] - curr[0];
      const v2y = next[1] - curr[1];
      const len1 = Math.hypot(v1x, v1y);
      const len2 = Math.hypot(v2x, v2y);

      let cosTheta = -1;
      if (len1 > 1e-6 && len2 > 1e-6) {
        cosTheta = (v1x * v2x + v1y * v2y) / (len1 * len2);
      }

      if (cosTheta < 0.35 || len1 < 1.8 || len2 < 1.8) {
        isSmooth.push(false);
        entryPts.push(curr);
        exitPts.push(curr);
      } else {
        isSmooth.push(true);
        const r1 = Math.min(0.48, maxCornerRadius / len1);
        const r2 = Math.min(0.48, maxCornerRadius / len2);
        entryPts.push([curr[0] - v1x * r1, curr[1] - v1y * r1]);
        exitPts.push([curr[0] + v2x * r2, curr[1] + v2y * r2]);
      }
    }

    const start: Point = exitPts[n - 1];
    const segments: BezierSegment[] = [];
    let cursor = start;

    for (let i = 0; i < n; i++) {
      const a = entryPts[i];
      const b = exitPts[i];
      const p = poly[i];

      if (Math.hypot(a[0] - cursor[0], a[1] - cursor[1]) > 1e-3) {
        segments.push({ type: 'line', to: a });
      }
      if (isSmooth[i]) {
        const c1: Point = [a[0] + (2 / 3) * (p[0] - a[0]), a[1] + (2 / 3) * (p[1] - a[1])];
        const c2: Point = [b[0] + (2 / 3) * (p[0] - b[0]), b[1] + (2 / 3) * (p[1] - b[1])];
        segments.push({ type: 'curve', c1, c2, to: b });
      }
      cursor = b;
    }

    if (segments.length >= 2) {
      contours.push({ start, segments });
    }
  }

  return contours;
}

/** Letras con cedilla: la cola puede estar pegada al cuerpo y no debe contar en la altura. */
const CEDILLA_CHARS = 'çÇ';
const CEDILLA_CLIP_PX = 2;

export function bodyMetrics(
  bm: GlyphBitmap,
  marked = false,
  clipBelowBase = false,
): { heightMm: number; botMm: number } {
  const { count, stats } = connectedComponents(bm.data, bm.width, bm.height);
  if (count === 0) return { heightMm: X_MM, botMm: 0 };

  let bestK = 1;
  for (let k = 2; k <= count; k++) {
    if (stats[k].area > stats[bestK].area) bestK = k;
  }

  const maxArea = stats[bestK].area;
  const parts: number[] = [];
  if (marked) {
    parts.push(bestK);
  } else {
    for (let k = 1; k <= count; k++) {
      if (stats[k].area >= maxArea * 0.25) parts.push(k);
    }
  }

  let minY = bm.height;
  let maxY = 0;
  for (const k of parts) {
    if (stats[k].y < minY) minY = stats[k].y;
    if (stats[k].y + stats[k].height > maxY) maxY = stats[k].y + stats[k].height;
  }
  if (clipBelowBase) {
    maxY = Math.max(minY + 1, Math.min(maxY, Math.round(bm.basePx) + CEDILLA_CLIP_PX));
  }

  const top = (bm.basePx - minY) / SCALE_PX_PER_MM;
  const bot = (bm.basePx - maxY) / SCALE_PX_PER_MM;
  return { heightMm: top - bot, botMm: bot };
}

export function evenFit(
  ch: string,
  bm: GlyphBitmap,
): { scale: number; bot: number; dest: number } {
  if (!isLowercaseChar(ch)) {
    return { scale: 1.0, bot: 0.0, dest: 0.0 };
  }
  const marked = 'ijñáàâãäçéèêëíîïóòôõöúùûüÿ'.includes(ch);
  const { heightMm, botMm } = bodyMetrics(bm, marked, CEDILLA_CHARS.includes(ch));
  const mult = isAscenderChar(ch) ? 1.3 : isDescenderChar(ch) ? 1.45 : 1.0;
  const target = X_MM * mult;
  const k = Math.max(0.6, Math.min(1.8, target / Math.max(heightMm, 0.5)));

  if (isDescenderChar(ch)) {
    return {
      scale: k,
      bot: botMm * UNITS_PER_MM,
      dest: (X_MM - heightMm * k) * UNITS_PER_MM,
    };
  }
  return {
    scale: k,
    bot: botMm * UNITS_PER_MM,
    dest: botMm * UNITS_PER_MM * 0.4,
  };
}

export interface TraceOptions {
  equalize: boolean;
  side: number;
  thickness: number;
  smoothing: number;
}

/** Manchas de tinta hasta este tamaño (en píxeles) son puntos: los de i, j, !, ., : o la diéresis. */
const SMALL_DOT_MAX_AREA = 45;
/** Con «Más fino» se aceptan contornos más chicos: lo que sobrevive de un trazo adelgazado. */
const THIN_TURDSIZE = 4;
const DEFAULT_TURDSIZE = 12;

/**
 * Adelgaza o engrosa la tinta. Al adelgazar, los puntos chiquitos quedan como estaban:
 * erosionarlos los dejaría tan chicos que desaparecerían de la fuente.
 */
function adjustThickness(bm: GlyphBitmap, thickness: number): Uint8Array {
  if (thickness === 0) return bm.data;
  const adjusted = morphAdjustMask(bm.data, bm.width, bm.height, thickness);
  if (thickness > 0) return adjusted;
  const { count, labels, stats } = connectedComponents(bm.data, bm.width, bm.height);
  const keep = new Uint8Array(count + 1);
  let any = false;
  for (let k = 1; k <= count; k++) {
    if (stats[k].area <= SMALL_DOT_MAX_AREA) {
      keep[k] = 1;
      any = true;
    }
  }
  if (!any) return adjusted;
  for (let i = 0; i < labels.length; i++) {
    if (keep[labels[i]]) adjusted[i] = 1;
  }
  return adjusted;
}

export function traceGlyph(
  ch: string,
  bm: GlyphBitmap,
  opts: TraceOptions,
): TracedGlyph | null {
  const adjustedData = adjustThickness(bm, opts.thickness);

  const adjustedBm: GlyphBitmap = {
    ...bm,
    data: adjustedData,
  };

  let minX = adjustedBm.width;
  let maxX = -1;
  for (let y = 0; y < adjustedBm.height; y++) {
    const row = y * adjustedBm.width;
    for (let x = 0; x < adjustedBm.width; x++) {
      if (adjustedData[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  if (maxX < minX) return null;

  const { scale, bot, dest } = opts.equalize
    ? evenFit(ch, adjustedBm)
    : { scale: 1.0, bot: 0.0, dest: 0.0 };

  const inkW = ((maxX - minX + 1) / SCALE_PX_PER_MM) * UNITS_PER_MM * scale;

  const turdsize = opts.thickness < 0 ? THIN_TURDSIZE : DEFAULT_TURDSIZE;
  const loops = extractPixelLoops(adjustedData, adjustedBm.width, adjustedBm.height, turdsize);
  if (loops.length === 0) return null;

  const pxContours = fitCubicContours(loops, opts.smoothing);
  if (pxContours.length === 0) return null;

  const mapPt = (pt: Point): Point => {
    const yFont = ((adjustedBm.basePx - pt[1]) / SCALE_PX_PER_MM) * UNITS_PER_MM;
    return [
      Math.round(((pt[0] - minX) / SCALE_PX_PER_MM) * UNITS_PER_MM * scale + opts.side),
      Math.round((yFont - bot) * scale + dest),
    ];
  };

  // La inversión de eje Y (y-abajo -> y-arriba en CFF) invierte el sentido:
  // si los bucles exteriores eran horarios en y-abajo (área > 0 en coordenadas de pantalla),
  // en y-arriba quedan horarios (área < 0). Invertir cada contorno garantiza
  // exteriores antihorarios (área > 0) y huecos horarios (área < 0) según especificación CFF.
  const contours = pxContours.map((c) => {
    const mapped: Contour = {
      start: mapPt(c.start),
      segments: c.segments.map((s) =>
        s.type === 'line'
          ? { type: 'line', to: mapPt(s.to) }
          : { type: 'curve', c1: mapPt(s.c1), c2: mapPt(s.c2), to: mapPt(s.to) },
      ),
    };
    return reverseContour(mapped);
  });

  return {
    contours,
    advanceWidth: Math.max(120, Math.round(inkW + 2 * opts.side)),
  };
}
