/**
 * Escáner de fotos de la plantilla A4 en TypeScript puro.
 * Detecta marcadores de esquina, corrige perspectiva, valida la hoja enderezada,
 * identifica número de hoja e idioma de la plantilla y extrae la tinta de cada celda.
 */

import {
  connectedComponents,
  convexHullArea,
  gaussianBlurFloat,
  gaussianBlurGray,
  morphCloseFast,
  otsuThreshold,
  polygonArea,
  rgbaToGray,
  warpPerspectiveGray,
  warpPerspectiveRgba,
  type Point,
} from './imageOps';
import {
  CELL_H,
  CELL_INNER_PAD,
  GRID_X0,
  GRID_X1,
  GRID_Y0,
  GRID_Y1,
  LANG_MARK,
  MARK,
  MARK_C,
  PAGE_H,
  PAGE_W,
  ROWS,
  SCALE_PX_PER_MM,
  cellCropBoxPx,
  getTemplateLayout,
  localeFromLangBits,
  type TemplateLocale,
} from './layout';

export interface GlyphBitmap {
  width: number;
  height: number;
  data: Uint8Array; // 0/1
  basePx: number;
  source: 'photo' | 'drawn';
}

export type DetectedPage = 0 | 1 | 'unknown';

export interface PageInfo {
  /** Hoja detectada; 'unknown' si la marca superior no se lee o la hoja no parece la plantilla. */
  pageId: DetectedPage;
  /** Idioma impreso en la hoja, o null si no tiene marca (hojas viejas) o no se pudo leer. */
  locale: TemplateLocale | null;
  languageMark: 'ok' | 'none' | 'unreadable';
  /** Las esquinas y las líneas de la grilla aparecen donde deben tras enderezar. */
  layoutOk: boolean;
}

export interface ScanResult {
  corners: [Point, Point, Point, Point];
  rotationIndex: number;
  page: PageInfo;
  /** Idioma con el que se recortaron las celdas. */
  layoutLocale: TemplateLocale;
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
      // "Oscuro" depende de la luz de la foto: se compara contra el brillo del propio papel
      const darkThr = inkThresholdFromPaper(paperLevel(small, sw, s, 2));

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
          if (small[y * sw + x] < darkThr) topDark++;
          topCnt++;
        }
      }

      let botDark = 0;
      let botCnt = 0;
      for (let y = botY0; y < botY1; y++) {
        for (let x = rx0; x < rx1; x++) {
          if (small[y * sw + x] < darkThr) botDark++;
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

/** Por debajo de esto nada cuenta como papel, aunque la foto sea muy oscura. */
const MIN_DARK_THRESHOLD = 40;

/** Umbral de "oscuro" (tinta, marcas) relativo al brillo del papel de esa foto. */
export function inkThresholdFromPaper(paper: number): number {
  return Math.max(MIN_DARK_THRESHOLD, paper * 0.6);
}

/** Percentil 85 del brillo en la zona de la grilla, muestreada cada `step` píxeles. */
function paperLevel(img: Uint8Array, imgW: number, pxPerMm: number, step: number): number {
  const hist = new Uint32Array(256);
  let total = 0;
  const x0 = Math.trunc(GRID_X0 * pxPerMm);
  const x1 = Math.trunc(GRID_X1 * pxPerMm);
  const y0 = Math.trunc(GRID_Y0 * pxPerMm);
  const y1 = Math.trunc(GRID_Y1 * pxPerMm);
  for (let y = y0; y < y1; y += step) {
    const row = y * imgW;
    for (let x = x0; x < x1; x += step) {
      hist[img[row + x]]++;
      total++;
    }
  }
  const target = total * 0.85;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= target) return Math.max(v, 1);
  }
  return 255;
}

/** Brillo típico del papel (percentil 85 de la zona de la grilla, muestreada). */
export function estimatePaperLevel(warpedGray: Uint8Array, warpedW: number): number {
  return paperLevel(warpedGray, warpedW, SCALE_PX_PER_MM, 4);
}

function darkFraction(
  gray: Uint8Array,
  w: number,
  cxMm: number,
  cyMm: number,
  halfMm: number,
  thr: number,
): number {
  const S = SCALE_PX_PER_MM;
  const x0 = Math.round((cxMm - halfMm) * S);
  const x1 = Math.round((cxMm + halfMm) * S);
  const y0 = Math.round((cyMm - halfMm) * S);
  const y1 = Math.round((cyMm + halfMm) * S);
  let dark = 0;
  let cnt = 0;
  for (let y = y0; y < y1; y++) {
    const row = y * w;
    for (let x = x0; x < x1; x++) {
      if (gray[row + x] < thr) dark++;
      cnt++;
    }
  }
  return dark / Math.max(1, cnt);
}

function countPageIdBlobs(warpedGray: Uint8Array, warpedW: number, thr: number): number {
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
      roi[dstRow + x] = warpedGray[srcRow + x] < thr ? 1 : 0;
    }
  }

  const { count, stats } = connectedComponents(roi, rw, rh);
  const minBlob = (2.5 * S) ** 2;
  let blobs = 0;
  for (let k = 1; k <= count; k++) {
    if (stats[k].area > minBlob) blobs++;
  }
  return blobs;
}

/** Hoja según la marca superior: 1 cuadrado = Hoja 1, 2 = Hoja 2, ninguno o más = dudosa. */
export function detectPageId(warpedGray: Uint8Array, warpedW: number, _warpedH: number): DetectedPage {
  const paper = estimatePaperLevel(warpedGray, warpedW);
  const blobs = countPageIdBlobs(warpedGray, warpedW, inkThresholdFromPaper(paper));
  if (blobs === 1) return 0;
  if (blobs === 2) return 1;
  return 'unknown';
}

/** Lee los cuadraditos de idioma del margen inferior. */
export function detectTemplateLocale(
  warpedGray: Uint8Array,
  warpedW: number,
  paper = estimatePaperLevel(warpedGray, warpedW),
): { locale: TemplateLocale | null; languageMark: PageInfo['languageMark'] } {
  const thr = inkThresholdFromPaper(paper);
  const half = LANG_MARK.size * 0.3;
  const bits: number[] = [];
  for (const x of LANG_MARK.xs) {
    const f = darkFraction(warpedGray, warpedW, x, LANG_MARK.y, half, thr);
    if (f >= 0.6) bits.push(1);
    else if (f <= 0.15) bits.push(0);
    else return { locale: null, languageMark: 'unreadable' };
  }
  if (bits.every((b) => b === 0)) return { locale: null, languageMark: 'none' };
  const locale = localeFromLangBits(bits);
  return locale ? { locale, languageMark: 'ok' } : { locale: null, languageMark: 'unreadable' };
}

/** Cuenta las líneas horizontales de la grilla: cada una más oscura que el papel que la rodea. */
function gridLinesFound(warpedGray: Uint8Array, warpedW: number): number {
  const S = SCALE_PX_PER_MM;
  const x0 = Math.trunc((GRID_X0 + 2) * S);
  const x1 = Math.trunc((GRID_X1 - 2) * S);
  const rowMedian = (y: number): number => {
    const vals: number[] = [];
    const row = y * warpedW;
    for (let x = x0; x < x1; x += 3) vals.push(warpedGray[row + x]);
    vals.sort((a, b) => a - b);
    return vals[vals.length >> 1];
  };
  let found = 0;
  for (let r = 0; r <= ROWS; r++) {
    const yMm = GRID_Y0 + r * CELL_H;
    let darkest = 255;
    for (let y = Math.round((yMm - 1.2) * S); y <= Math.round((yMm + 1.2) * S); y++) {
      darkest = Math.min(darkest, rowMedian(y));
    }
    const above = rowMedian(Math.round((yMm - 2.4) * S));
    const below = rowMedian(Math.round((yMm + 2.4) * S));
    if (Math.max(above, below) - darkest >= 6) found++;
  }
  return found;
}

/**
 * Valida la hoja ya enderezada y detecta hoja e idioma.
 * Hoja en blanco, otra cuadrícula o esquinas mal marcadas => pageId 'unknown'.
 */
export function detectPageInfo(warpedGray: Uint8Array, warpedW: number, _warpedH: number): PageInfo {
  const paper = estimatePaperLevel(warpedGray, warpedW);
  const markThr = inkThresholdFromPaper(paper);
  const marksOk = MARK_C.filter(
    ([cx, cy]) => darkFraction(warpedGray, warpedW, cx, cy, MARK * 0.3, markThr) >= 0.7,
  ).length;
  const layoutOk =
    marksOk >= 3 && gridLinesFound(warpedGray, warpedW) >= Math.ceil((ROWS + 1) * 0.6);

  const blobs = countPageIdBlobs(warpedGray, warpedW, inkThresholdFromPaper(paper));
  const pageId: DetectedPage = !layoutOk ? 'unknown' : blobs === 1 ? 0 : blobs === 2 ? 1 : 'unknown';
  const { locale, languageMark } = detectTemplateLocale(warpedGray, warpedW, paper);
  return { pageId, locale, languageMark, layoutOk };
}

/** Mapa de tinta normalizado por la iluminación local y suavizado (todavía sin umbral). */
export function computeInkNorm(warpedGray: Uint8Array, w: number, h: number): Float32Array {
  const bg = morphCloseFast(warpedGray, w, h, 4, 5);
  const norm = new Float32Array(warpedGray.length);
  for (let i = 0; i < warpedGray.length; i++) {
    const ratio = warpedGray[i] / Math.max(bg[i], 1);
    norm[i] = ratio < 0 ? 0 : ratio > 1.2 ? 1.2 : ratio;
  }
  return gaussianBlurFloat(norm, w, h, 0.8);
}

export function thresholdInk(norm: Float32Array, threshold: number): Uint8Array {
  const mask = new Uint8Array(norm.length);
  for (let i = 0; i < norm.length; i++) {
    mask[i] = norm[i] < threshold ? 1 : 0;
  }
  return mask;
}

/** Valor máximo del mapa de tinta (papel bien iluminado). */
const INK_NORM_MAX = 1.2;

/**
 * Guarda el mapa de tinta en un byte por píxel (0..255 equivale a 0..1,2): ocupa la cuarta
 * parte y alcanza de sobra para mover la sensibilidad.
 */
export function quantizeInkNorm(norm: Float32Array): Uint8Array {
  const out = new Uint8Array(norm.length);
  const k = 255 / INK_NORM_MAX;
  for (let i = 0; i < norm.length; i++) {
    const v = Math.round(norm[i] * k);
    out[i] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  return out;
}

export function thresholdInkQuantized(norm: Uint8Array, threshold: number): Uint8Array {
  const limit = (threshold * 255) / INK_NORM_MAX;
  const mask = new Uint8Array(norm.length);
  for (let i = 0; i < norm.length; i++) {
    mask[i] = norm[i] < limit ? 1 : 0;
  }
  return mask;
}

export function computeInkMask(warpedGray: Uint8Array, w: number, h: number, threshold = 0.58): Uint8Array {
  return thresholdInk(computeInkNorm(warpedGray, w, h), threshold);
}

/** Área mínima (en píxeles) de un punto o una diéresis hechos con lapicera fina. */
const MIN_DOT_AREA = 14;
/** Tinta mínima para dar por escrita una celda. */
const MIN_INK = 60;
/** Para signos que son solo un punto o una rayita alcanza con mucha menos tinta. */
const MIN_INK_SMALL_MARK = 25;
const SMALL_MARK_CHARS: ReadonlySet<string> = new Set(Array.from('.,:;\'"¡!…'));

/**
 * Rincón de cada celda donde la plantilla imprime, en gris, qué letra va ahí (medido en mm
 * desde la esquina superior izquierda de la celda). Con la sensibilidad alta esa letra gris
 * puede pasar por tinta: lo que quede entero dentro de este rincón se descarta. Queda por
 * encima y a la izquierda de cualquier trazo real: los acentos de las mayúsculas empiezan
 * más abajo (desde unos 5 mm) y las comillas cerca de la línea superior (9 mm).
 */
export const CELL_LABEL_BOX_MM = { x1: 8.0, y1: 4.6 } as const;

export function extractCells(
  mask: Uint8Array,
  pageW: number,
  _pageH: number,
  pageId: 0 | 1,
  locale: TemplateLocale,
): { cells: Record<string, GlyphBitmap>; emptyCellIds: string[] } {
  const pageCells = getTemplateLayout(locale).allCells.filter((c) => c.page === pageId);
  const cells: Record<string, GlyphBitmap> = {};
  const emptyCellIds: string[] = [];
  // El recorte empieza dentro del margen de la celda: el rincón de la etiqueta se mide desde ahí
  const labelX1 = (CELL_LABEL_BOX_MM.x1 - CELL_INNER_PAD.left) * SCALE_PX_PER_MM;
  const labelY1 = (CELL_LABEL_BOX_MM.y1 - CELL_INNER_PAD.top) * SCALE_PX_PER_MM;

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
    // Signos hechos de puntos o trazos cortos: con lapicera fina pueden ser muy chiquitos
    const smallMarks = SMALL_MARK_CHARS.has(spec.char);
    const printedLabel = new Uint8Array(count + 1);
    for (let k = 1; k <= count; k++) {
      const st = stats[k];
      if (st.x + st.width <= labelX1 && st.y + st.height <= labelY1) printedLabel[k] = 1;
    }
    const big: number[] = [];
    for (let k = 1; k <= count; k++) {
      if (stats[k].area >= 70 && !printedLabel[k]) big.push(k);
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
      if (st.area < MIN_DOT_AREA || printedLabel[k]) continue;
      if (big.length > 0 && st.area < 70) {
        // Puntos, tildes y diéresis: valen si están junto a la letra
        const cx = st.x + st.width * 0.5;
        const dx = Math.max(bx0 - cx, cx - bx1, 0);
        if (dx > 25) continue;
      } else if (big.length === 0 && st.area < 30 && !smallMarks) {
        // Sin una letra al lado, una manchita suelta es casi siempre polvo o sombra
        continue;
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
    if (inkSum < (smallMarks ? MIN_INK_SMALL_MARK : MIN_INK)) {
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
  opts: {
    threshold?: number;
    manualCorners?: [Point, Point, Point, Point];
    forcedRotation?: number;
    /** Idioma a usar si la hoja no tiene marca de idioma. */
    fallbackLocale: TemplateLocale;
  },
): ScanResult | { status: 'needs_corners'; width: number; height: number } {
  const gray = rgbaToGray(rgba, w, h);
  const corners = opts.manualCorners ?? findMarkers(gray, w, h);
  if (!corners) {
    return { status: 'needs_corners', width: w, height: h };
  }

  const { warpedGray, warpedW, warpedH, previewRgba, previewW, previewH, rotationIndex } =
    straightenFromCorners(gray, rgba, w, h, corners, opts.forcedRotation);
  const page = detectPageInfo(warpedGray, warpedW, warpedH);
  const layoutLocale = page.locale ?? opts.fallbackLocale;
  const { cells, emptyCellIds } =
    page.pageId === 'unknown'
      ? { cells: {}, emptyCellIds: [] }
      : extractCells(
          computeInkMask(warpedGray, warpedW, warpedH, opts.threshold ?? 0.58),
          warpedW,
          warpedH,
          page.pageId,
          layoutLocale,
        );

  return {
    corners,
    rotationIndex,
    page,
    layoutLocale,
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
