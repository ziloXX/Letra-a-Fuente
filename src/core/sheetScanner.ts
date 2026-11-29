/**
 * Escáner de fotos de la plantilla A4 en TypeScript puro.
 * Detecta marcadores de esquina, corrige perspectiva, identifica hoja y extrae tinta por celda.
 */

import {
  connectedComponents,
  convexHullArea,
  gaussianBlurFloat,
  gaussianBlurGray,
  morphCloseFast,
  otsuThreshold,
  polygonArea,
  warpPerspectiveGray,
  warpPerspectiveRgba,
  type Point,
} from './imageOps';
import {
  MARK_C,
  PAGE_H,
  PAGE_W,
  SCALE_PX_PER_MM,
  cellCropBoxPx,
  getTemplateLayout,
  type TemplateLocale,
} from './layout';

export interface GlyphBitmap {
  width: number;
  height: number;
  data: Uint8Array; // 0/1
  basePx: number;
  source: 'photo' | 'drawn';
}

export interface ScanResult {
  corners: [Point, Point, Point, Point];
  rotationIndex: number;
  pageId: 0 | 1;
  warpedGray: Uint8Array;
  warpedW: number;
  warpedH: number;
  previewRgba: Uint8ClampedArray;
  previewW: number;
  previewH: number;
  cells: Record<string, GlyphBitmap>;
  emptyCellIds: string[];
}

/**
 * Encuentra los 4 cuadrados negros de las esquinas de la plantilla.
 * Devuelve null si no se detectan con confianza para permitir ajuste manual.
 */
export function findMarkers(gray: Uint8Array, w: number, h: number): [Point, Point, Point, Point] | null {
  const blurred = gaussianBlurGray(gray, w, h, 1.15);
  const thr = otsuThreshold(blurred);
  const inv = new Uint8Array(blurred.length);
  for (let i = 0; i < blurred.length; i++) {
    inv[i] = blurred[i] <= thr ? 1 : 0;
  }

  const { count, labels, stats } = connectedComponents(inv, w, h);
  const imgArea = w * h;
  const minArea = imgArea * 0.0002;
  const maxArea = imgArea * 0.02;

  const rawCandidates: Array<{ area: number; cx: number; cy: number }> = [];

  for (let k = 1; k <= count; k++) {
    const st = stats[k];
    if (st.area < minArea || st.area > maxArea) continue;
    const ratio = st.width / Math.max(1, st.height);
    if (ratio <= 0.6 || ratio >= 1.6) continue;
    const extent = st.area / (st.width * st.height);
    if (extent < 0.72) continue;

    // Puntos extremos por fila para calcular el área de la envolvente convexa
    const hullPts: Point[] = [];
    for (let y = st.y; y < st.y + st.height; y++) {
      let minX = -1;
      let maxX = -1;
      const row = y * w;
      for (let x = st.x; x < st.x + st.width; x++) {
        if (labels[row + x] === k) {
          if (minX === -1) minX = x;
          maxX = x;
        }
      }
      if (minX !== -1) {
        hullPts.push([minX, y], [maxX + 1, y], [minX, y + 1], [maxX + 1, y + 1]);
      }
    }
    const hullA = convexHullArea(hullPts);
    if (hullA <= 0 || st.area / hullA < 0.88) continue;

    rawCandidates.push({
      area: st.area,
      cx: st.sumX / st.area,
      cy: st.sumY / st.area,
    });
  }

  if (rawCandidates.length < 4) return null;

  rawCandidates.sort((a, b) => b.area - a.area);
  const big = rawCandidates[0].area;
  const filtered = rawCandidates.filter((c) => c.area > big * 0.4);

  const uniq: Point[] = [];
  for (const c of filtered) {
    if (uniq.every((q) => Math.hypot(c.cx - q[0], c.cy - q[1]) > 10)) {
      uniq.push([c.cx, c.cy]);
    }
  }
  if (uniq.length < 4) return null;

  const topN = Math.min(uniq.length, 8);
  let bestQuad: Point[] | null = null;
  let bestArea = 0;

  for (let i = 0; i < topN; i++) {
    for (let j = i + 1; j < topN; j++) {
      for (let k = j + 1; k < topN; k++) {
        for (let m = k + 1; m < topN; m++) {
          const q = [uniq[i], uniq[j], uniq[k], uniq[m]];
          const a = convexHullArea(q);
          if (a > bestArea) {
            bestArea = a;
            bestQuad = q;
          }
        }
      }
    }
  }

  if (!bestQuad || bestArea <= 0) return null;

  // Orden horario respecto al centroide
  const cx = bestQuad.reduce((s, p) => s + p[0], 0) / 4;
  const cy = bestQuad.reduce((s, p) => s + p[1], 0) / 4;
  bestQuad.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));

  // Verificar que los 4 formen un cuadrilátero convexo real
  if (polygonArea(bestQuad) < bestArea * 0.95) return null;

  return bestQuad as [Point, Point, Point, Point];
}

export function sortCornersClockwise(pts: Point[]): [Point, Point, Point, Point] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const sorted = pts
    .slice(0, 4)
    .sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  return sorted as [Point, Point, Point, Point];
}

export function straightenFromCorners(
  gray: Uint8Array,
  rgba: Uint8ClampedArray | null,
  w: number,
  h: number,
  corners: [Point, Point, Point, Point],
  forcedRotation?: number,
): {
  warpedGray: Uint8Array;
  warpedW: number;
  warpedH: number;
  previewRgba: Uint8ClampedArray;
  previewW: number;
  previewH: number;
  rotationIndex: number;
} {
  const dstCw: Point[] = [MARK_C[0], MARK_C[1], MARK_C[3], MARK_C[2]]; // TL, TR, BR, BL
  const ring = sortCornersClockwise(corners);

  let bestK = forcedRotation !== undefined ? ((forcedRotation % 4) + 4) % 4 : 0;

  if (forcedRotation === undefined) {
    const s = 3.0;
    const sw = Math.trunc(PAGE_W * s);
    const sh = Math.trunc(PAGE_H * s);
    const dstSmall = dstCw.map(([x, y]): Point => [x * s, y * s]);
    let bestScore = -1e9;

    for (let k = 0; k < 4; k++) {
      const src = [0, 1, 2, 3].map((i) => ring[(i + k) % 4]);
      const small = warpPerspectiveGray(gray, w, h, src, dstSmall, sw, sh, 255);

      const topY0 = Math.trunc(11 * s);
      const topY1 = Math.trunc(19 * s);
      const botY0 = Math.trunc(278 * s);
      const botY1 = Math.trunc(286 * s);
      const rx0 = Math.trunc(95 * s);
      const rx1 = Math.trunc(115 * s);

      let topDark = 0;
      let topCnt = 0;
      for (let y = topY0; y < topY1; y++) {
        for (let x = rx0; x < rx1; x++) {
          if (small[y * sw + x] < 100) topDark++;
          topCnt++;
        }
      }

      let botDark = 0;
      let botCnt = 0;
      for (let y = botY0; y < botY1; y++) {
        for (let x = rx0; x < rx1; x++) {
          if (small[y * sw + x] < 100) botDark++;
          botCnt++;
        }
      }

      const score = topDark / Math.max(1, topCnt) - botDark / Math.max(1, botCnt);
      if (score > bestScore) {
        bestScore = score;
        bestK = k;
      }
    }
  }

  const bestSrc = [0, 1, 2, 3].map((i) => ring[(i + bestK) % 4]);
  const warpedW = Math.trunc(PAGE_W * SCALE_PX_PER_MM);
  const warpedH = Math.trunc(PAGE_H * SCALE_PX_PER_MM);
  const dstFull = dstCw.map(([x, y]): Point => [x * SCALE_PX_PER_MM, y * SCALE_PX_PER_MM]);
  const warpedGray = warpPerspectiveGray(gray, w, h, bestSrc, dstFull, warpedW, warpedH, 255);

  const previewScale = 2.0;
  const previewW = Math.trunc(PAGE_W * previewScale);
  const previewH = Math.trunc(PAGE_H * previewScale);
  const dstPrev = dstCw.map(([x, y]): Point => [x * previewScale, y * previewScale]);
  let previewRgba: Uint8ClampedArray;
  if (rgba) {
    previewRgba = warpPerspectiveRgba(rgba, w, h, bestSrc, dstPrev, previewW, previewH);
  } else {
    const prevGray = warpPerspectiveGray(gray, w, h, bestSrc, dstPrev, previewW, previewH, 255);
    previewRgba = new Uint8ClampedArray(previewW * previewH * 4);
    for (let i = 0, j = 0; i < prevGray.length; i++, j += 4) {
      const v = prevGray[i];
      previewRgba[j] = v;
      previewRgba[j + 1] = v;
      previewRgba[j + 2] = v;
      previewRgba[j + 3] = 255;
    }
  }

  return {
    warpedGray,
    warpedW,
    warpedH,
    previewRgba,
    previewW,
    previewH,
    rotationIndex: bestK,
  };
}

export function detectPageId(warpedGray: Uint8Array, warpedW: number, _warpedH: number): 0 | 1 {
  const S = SCALE_PX_PER_MM;
  const x0 = Math.trunc(92 * S);
  const x1 = Math.trunc(118 * S);
  const y0 = Math.trunc(10 * S);
  const y1 = Math.trunc(20 * S);
  const rw = x1 - x0;
  const rh = y1 - y0;
  const roi = new Uint8Array(rw * rh);

  for (let y = 0; y < rh; y++) {
    const srcRow = (y0 + y) * warpedW + x0;
    const dstRow = y * rw;
    for (let x = 0; x < rw; x++) {
      roi[dstRow + x] = warpedGray[srcRow + x] < 110 ? 1 : 0;
    }
  }

  const { count, stats } = connectedComponents(roi, rw, rh);
  const minBlob = (2.5 * S) ** 2;
  let blobs = 0;
  for (let k = 1; k <= count; k++) {
    if (stats[k].area > minBlob) blobs++;
  }
  return blobs <= 1 ? 0 : 1;
}

export function computeInkMask(warpedGray: Uint8Array, w: number, h: number, threshold = 0.58): Uint8Array {
  const bg = morphCloseFast(warpedGray, w, h, 4, 5);
  const norm = new Float32Array(warpedGray.length);
  for (let i = 0; i < warpedGray.length; i++) {
    const ratio = warpedGray[i] / Math.max(bg[i], 1);
    norm[i] = ratio < 0 ? 0 : ratio > 1.2 ? 1.2 : ratio;
  }
  const blurred = gaussianBlurFloat(norm, w, h, 0.8);
  const mask = new Uint8Array(blurred.length);
  for (let i = 0; i < blurred.length; i++) {
    mask[i] = blurred[i] < threshold ? 1 : 0;
  }
  return mask;
}

export function extractCells(
  mask: Uint8Array,
  pageW: number,
  _pageH: number,
  pageId: 0 | 1,
  locale: TemplateLocale = 'es',
): { cells: Record<string, GlyphBitmap>; emptyCellIds: string[] } {
  const pageCells = getTemplateLayout(locale).allCells.filter((c) => c.page === pageId);
  const cells: Record<string, GlyphBitmap> = {};
  const emptyCellIds: string[] = [];

  for (let i = 0; i < pageCells.length; i++) {
    const spec = pageCells[i];
    const { x0, y0, x1, y1, basePx } = cellCropBoxPx(spec.index, SCALE_PX_PER_MM);
    const cw = x1 - x0;
    const ch = y1 - y0;
    const sub = new Uint8Array(cw * ch);

    for (let y = 0; y < ch; y++) {
      const srcRow = (y0 + y) * pageW + x0;
      const dstRow = y * cw;
      for (let x = 0; x < cw; x++) {
        sub[dstRow + x] = mask[srcRow + x];
      }
    }

    const { count, labels, stats } = connectedComponents(sub, cw, ch);
    const big: number[] = [];
    for (let k = 1; k <= count; k++) {
      if (stats[k].area >= 70) big.push(k);
    }

    let bx0 = cw;
    let bx1 = 0;
    if (big.length > 0) {
      for (const k of big) {
        if (stats[k].x < bx0) bx0 = stats[k].x;
        if (stats[k].x + stats[k].width > bx1) bx1 = stats[k].x + stats[k].width;
      }
    }

    const keepFlags = new Uint8Array(count + 1);
    for (let k = 1; k <= count; k++) {
      const st = stats[k];
      if (st.area < 30) continue;
      if (big.length > 0 && st.area < 70) {
        const cx = st.x + st.width * 0.5;
        const dx = Math.max(bx0 - cx, cx - bx1, 0);
        if (dx > 25) continue;
      }
      keepFlags[k] = 1;
    }

    const keep = new Uint8Array(cw * ch);
    let inkSum = 0;
    for (let p = 0; p < labels.length; p++) {
      const lbl = labels[p];
      if (lbl && keepFlags[lbl]) {
        keep[p] = 1;
        inkSum++;
      }
    }

    const id = spec.id;
    if (inkSum < 60) {
      emptyCellIds.push(id);
    } else {
      cells[id] = {
        width: cw,
        height: ch,
        data: keep,
        basePx,
        source: 'photo',
      };
    }
  }

  return { cells, emptyCellIds };
}

export function scanPhoto(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  grayInput?: Uint8Array,
  opts: {
    threshold?: number;
    manualCorners?: [Point, Point, Point, Point];
    forcedRotation?: number;
    locale?: TemplateLocale;
  } = {},
): ScanResult | { status: 'needs_corners'; width: number; height: number } {
  const gray =
    grayInput ??
    (() => {
      const out = new Uint8Array(w * h);
      for (let i = 0, j = 0; i < out.length; i++, j += 4) {
        out[i] = Math.round(0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]);
      }
      return out;
    })();

  const corners = opts.manualCorners ?? findMarkers(gray, w, h);
  if (!corners) {
    return { status: 'needs_corners', width: w, height: h };
  }

  const { warpedGray, warpedW, warpedH, previewRgba, previewW, previewH, rotationIndex } =
    straightenFromCorners(gray, rgba, w, h, corners, opts.forcedRotation);
  const pageId = detectPageId(warpedGray, warpedW, warpedH);
  const mask = computeInkMask(warpedGray, warpedW, warpedH, opts.threshold ?? 0.58);
  const { cells, emptyCellIds } = extractCells(
    mask,
    warpedW,
    warpedH,
    pageId,
    opts.locale ?? 'es',
  );

  return {
    corners,
    rotationIndex,
    pageId,
    warpedGray,
    warpedW,
    warpedH,
    previewRgba,
    previewW,
    previewH,
    cells,
    emptyCellIds,
  };
}
