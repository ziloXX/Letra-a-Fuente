/**
 * Rasterizador de trazos vectoriales (dedo / stylus / mouse) usando perfect-freehand
 * hacia el mismo formato GlyphBitmap usado por el escáner de fotos.
 */

import { getStroke, type StrokeOptions } from 'perfect-freehand';
import type { Point } from './imageOps';
import { CELL_BM_H, CELL_BM_W, DRAWN_BASE_PX } from './layout';
import type { GlyphBitmap } from './sheetScanner';

export type StrokePoint = [number, number, number]; // x, y normalizados en 0..1; pressure 0..1

export interface DrawnStroke {
  points: StrokePoint[];
  size: number; // grosor en px sobre grilla de referencia ~260px
  isEraser?: boolean;
  simulatePressure: boolean;
}

export function buildStrokePolygon(
  stroke: DrawnStroke,
  targetW: number,
  targetH: number,
): Point[] {
  if (stroke.points.length === 0) return [];

  const scaleFactor = Math.min(targetW, targetH) / CELL_BM_W;
  const scaledPts: Array<[number, number, number]> = stroke.points.map(([nx, ny, p]) => [
    nx * targetW,
    ny * targetH,
    p,
  ]);

  const opts: StrokeOptions = {
    size: stroke.size * scaleFactor,
    thinning: stroke.simulatePressure ? 0.42 : 0.55,
    smoothing: 0.55,
    streamline: 0.52,
    simulatePressure: stroke.simulatePressure,
    easing: (t) => t,
    start: { taper: 0, cap: true },
    end: { taper: 0, cap: true },
    last: true,
  };

  const outline = getStroke(scaledPts, opts);
  return outline.map(([x, y]) => [x, y]);
}

/**
 * Rellenador de polígonos por scanline usando regla non-zero winding (sin dependencias de DOM)
 * para evitar huecos internos cuando los contornos de perfect-freehand se autointersecan.
 */
function fillPolygonNonZero(
  buf: Uint8Array,
  w: number,
  h: number,
  poly: Point[],
  value: 0 | 1,
): void {
  const n = poly.length;
  if (n < 3) return;

  let minY = h;
  let maxY = 0;
  for (let i = 0; i < n; i++) {
    const y = poly[i][1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const yStart = Math.max(0, Math.floor(minY));
  const yEnd = Math.min(h - 1, Math.ceil(maxY));
  const crossings: Array<{ x: number; dir: 1 | -1 }> = [];

  for (let y = yStart; y <= yEnd; y++) {
    const py = y + 0.5;
    crossings.length = 0;
    for (let i = 0; i < n; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % n];
      if (y1 <= py && y2 > py) {
        const t = (py - y1) / (y2 - y1);
        crossings.push({ x: x1 + t * (x2 - x1), dir: 1 });
      } else if (y2 <= py && y1 > py) {
        const t = (py - y1) / (y2 - y1);
        crossings.push({ x: x1 + t * (x2 - x1), dir: -1 });
      }
    }
    if (crossings.length < 2) continue;
    crossings.sort((a, b) => a.x - b.x);
    const row = y * w;
    let winding = 0;
    for (let k = 0; k + 1 < crossings.length; k++) {
      winding += crossings[k].dir;
      if (winding !== 0) {
        const xStart = Math.max(0, Math.floor(crossings[k].x + 0.5));
        const xEnd = Math.min(w - 1, Math.floor(crossings[k + 1].x - 0.5));
        for (let x = xStart; x <= xEnd; x++) {
          buf[row + x] = value;
        }
      }
    }
  }
}

/**
 * Lleva la letra de una foto a la grilla de dibujo (vecino más cercano), alineando la línea base.
 * Sirve como capa de fondo editable: los trazos se suman y la goma también la borra.
 */
export function resampleBaseLayer(base: GlyphBitmap, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height);
  const targetBase = DRAWN_BASE_PX * (height / CELL_BM_H);
  const sy = base.height / height;
  const sx = base.width / width;
  for (let y = 0; y < height; y++) {
    const srcY = Math.floor(base.basePx + (y + 0.5 - targetBase) * sy);
    if (srcY < 0 || srcY >= base.height) continue;
    const srcRow = srcY * base.width;
    const dstRow = y * width;
    for (let x = 0; x < width; x++) {
      const srcX = Math.min(base.width - 1, Math.floor((x + 0.5) * sx));
      out[dstRow + x] = base.data[srcRow + srcX] ? 1 : 0;
    }
  }
  return out;
}

function rasterizeViaCanvas2D(
  strokes: DrawnStroke[],
  width: number,
  height: number,
  baseLayer: Uint8Array | null,
): Uint8Array | null {
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (baseLayer) {
    const img = ctx.createImageData(width, height);
    for (let i = 0; i < baseLayer.length; i++) {
      if (baseLayer[i]) img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  for (const stroke of strokes) {
    const poly = buildStrokePolygon(stroke, width, height);
    const pathStr = strokeOutlineToSvgPath(poly);
    if (!pathStr) continue;
    ctx.globalCompositeOperation = stroke.isEraser ? 'destination-out' : 'source-over';
    ctx.fillStyle = '#000';
    ctx.fill(new Path2D(pathStr), 'nonzero');
  }

  const rgba = ctx.getImageData(0, 0, width, height).data;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) {
    data[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
  }
  return data;
}

/**
 * Rasteriza los trazos (y opcionalmente la letra de foto de fondo) en el formato del escáner.
 * Las gomas borran en orden todo lo anterior, incluida la foto de fondo.
 */
export function rasterizeGlyph(
  strokes: DrawnStroke[],
  base: GlyphBitmap | null = null,
  width = CELL_BM_W,
  height = CELL_BM_H,
): GlyphBitmap | null {
  if (strokes.length === 0 && !base) return null;
  const baseLayer = base ? resampleBaseLayer(base, width, height) : null;

  let data = rasterizeViaCanvas2D(strokes, width, height, baseLayer);
  if (!data) {
    data = baseLayer ? baseLayer.slice() : new Uint8Array(width * height);
    for (const stroke of strokes) {
      const poly = buildStrokePolygon(stroke, width, height);
      if (poly.length < 3) continue;
      fillPolygonNonZero(data, width, height, poly, stroke.isEraser ? 0 : 1);
    }
  }

  let inkSum = 0;
  for (let i = 0; i < data.length; i++) inkSum += data[i];
  if (inkSum < 20) return null;

  const basePx = Math.round(DRAWN_BASE_PX * (height / CELL_BM_H));
  return {
    width,
    height,
    data,
    basePx,
    source: 'drawn',
  };
}

export function rasterizeStrokesToBitmap(
  strokes: DrawnStroke[],
  width = CELL_BM_W,
  height = CELL_BM_H,
): GlyphBitmap | null {
  if (strokes.length === 0) return null;
  return rasterizeGlyph(strokes, null, width, height);
}

export function strokeOutlineToSvgPath(poly: Point[]): string {
  if (poly.length < 3) return '';
  const parts: string[] = ['M', poly[0][0].toFixed(2), poly[0][1].toFixed(2), 'Q'];
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const mx = (x0 + x1) * 0.5;
    const my = (y0 + y1) * 0.5;
    parts.push(x0.toFixed(2), y0.toFixed(2), mx.toFixed(2), my.toFixed(2));
  }
  parts.push('Z');
  return parts.join(' ');
}
