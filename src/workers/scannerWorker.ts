/**
 * Web Worker que endereza las fotos y recorta las letras fuera del hilo de la interfaz.
 * Guarda por foto (A/B) la imagen, la hoja enderezada y el mapa de tinta previo al umbral,
 * así mover la sensibilidad solo repite la comparación y el recorte de celdas.
 */

import { AppError, errorCodeOf, type AppErrorCode } from '../core/errors';
import { rgbaToGray, type Point } from '../core/imageOps';
import type { TemplateLocale } from '../core/layout';
import {
  computeInkNorm,
  detectPageInfo,
  extractCells,
  findMarkers,
  quantizeInkNorm,
  straightenFromCorners,
  thresholdInkQuantized,
  type GlyphBitmap,
  type PageInfo,
} from '../core/sheetScanner';

export type SlotId = 'A' | 'B';
type Quad = [Point, Point, Point, Point];

export type ScannerWorkerRequest =
  | {
      type: 'SCAN_PHOTO';
      requestId: number;
      slotId: SlotId;
      locale: TemplateLocale;
      rgba: Uint8ClampedArray;
      width: number;
      height: number;
      threshold: number;
    }
  | {
      type: 'RESCAN';
      requestId: number;
      slotId: SlotId;
      locale: TemplateLocale;
      threshold: number;
      manualCorners?: Quad;
      forcedRotation?: number;
    }
  | {
      type: 'RETHRESHOLD';
      requestId: number;
      slotId: SlotId;
      threshold: number;
    }
  | {
      type: 'OVERRIDE_PAGE';
      requestId: number;
      slotId: SlotId;
      pageId: 0 | 1;
      threshold: number;
    }
  | {
      type: 'CLEAR_SLOT';
      requestId: number;
      slotId: SlotId;
    };

export interface ExtractedCells {
  /** Hoja usada para recortar (la elegida a mano tiene prioridad sobre la detectada). */
  pageId: 0 | 1 | 'unknown';
  page: PageInfo;
  layoutLocale: TemplateLocale;
  cells: Record<string, GlyphBitmap>;
  emptyCellIds: string[];
}

export type ScannerWorkerResponse =
  | ({
      type: 'SCAN_RESULT';
      requestId: number;
      slotId: SlotId;
      status: 'ok';
      corners: Quad;
      rotationIndex: number;
      previewRgba: Uint8ClampedArray;
      previewW: number;
      previewH: number;
    } & ExtractedCells)
  | {
      type: 'SCAN_RESULT';
      requestId: number;
      slotId: SlotId;
      status: 'needs_corners';
      width: number;
      height: number;
    }
  | ({
      type: 'CELLS_RESULT';
      requestId: number;
      slotId: SlotId;
    } & ExtractedCells)
  | {
      type: 'SCAN_ERROR';
      requestId: number;
      slotId: SlotId;
      code: AppErrorCode;
    };

/**
 * Lo que queda guardado de la hoja enderezada: solo el mapa de tinta (en un byte por píxel)
 * y lo que se leyó de la hoja. La imagen enderezada en sí no se vuelve a usar.
 */
interface WarpedSheet {
  width: number;
  height: number;
  norm: Uint8Array;
  page: PageInfo;
}

interface CachedPhoto {
  rgba: Uint8ClampedArray;
  gray: Uint8Array;
  width: number;
  height: number;
  /** Idioma a usar si la hoja no trae marca de idioma (el de la app al subirla). */
  fallbackLocale: TemplateLocale;
  corners?: Quad;
  rotationIndex: number;
  warped?: WarpedSheet;
  pageOverride?: 0 | 1;
}

const cache = new Map<SlotId, CachedPhoto>();

function post(msg: ScannerWorkerResponse, transfer: Transferable[] = []): void {
  (self as unknown as Worker).postMessage(msg, transfer);
}

function cellBuffers(cells: Record<string, GlyphBitmap>): Transferable[] {
  return Object.values(cells).map((c) => c.data.buffer as ArrayBuffer);
}

function extract(entry: CachedPhoto, threshold: number): ExtractedCells {
  const warped = entry.warped;
  if (!warped) throw new AppError('cache_miss');
  const pageId = entry.pageOverride ?? warped.page.pageId;
  const layoutLocale = warped.page.locale ?? entry.fallbackLocale;
  const base = {
    pageId,
    page: warped.page,
    layoutLocale,
  };
  if (pageId === 'unknown') {
    return { ...base, cells: {}, emptyCellIds: [] };
  }
  const mask = thresholdInkQuantized(warped.norm, threshold);
  const { cells, emptyCellIds } = extractCells(mask, warped.width, warped.height, pageId, layoutLocale);
  return { ...base, cells, emptyCellIds };
}

function straightenAndExtract(
  entry: CachedPhoto,
  requestId: number,
  slotId: SlotId,
  threshold: number,
  corners: Quad,
  forcedRotation?: number,
): void {
  const straight = straightenFromCorners(
    entry.gray,
    entry.rgba,
    entry.width,
    entry.height,
    corners,
    forcedRotation,
  );
  entry.corners = corners;
  entry.rotationIndex = straight.rotationIndex;
  entry.pageOverride = undefined;
  entry.warped = undefined;
  entry.warped = {
    width: straight.warpedW,
    height: straight.warpedH,
    norm: quantizeInkNorm(computeInkNorm(straight.warpedGray, straight.warpedW, straight.warpedH)),
    page: detectPageInfo(straight.warpedGray, straight.warpedW, straight.warpedH),
  };

  const extracted = extract(entry, threshold);
  post(
    {
      type: 'SCAN_RESULT',
      requestId,
      slotId,
      status: 'ok',
      corners,
      rotationIndex: straight.rotationIndex,
      previewRgba: straight.previewRgba,
      previewW: straight.previewW,
      previewH: straight.previewH,
      ...extracted,
    },
    [straight.previewRgba.buffer as ArrayBuffer, ...cellBuffers(extracted.cells)],
  );
}

function needsCorners(requestId: number, slotId: SlotId, entry: CachedPhoto): void {
  post({
    type: 'SCAN_RESULT',
    requestId,
    slotId,
    status: 'needs_corners',
    width: entry.width,
    height: entry.height,
  });
}

function requireEntry(slotId: SlotId): CachedPhoto {
  const entry = cache.get(slotId);
  if (!entry) throw new AppError('cache_miss');
  return entry;
}

function handle(msg: ScannerWorkerRequest): void {
  switch (msg.type) {
    case 'SCAN_PHOTO': {
      const entry: CachedPhoto = {
        rgba: msg.rgba,
        gray: rgbaToGray(msg.rgba, msg.width, msg.height),
        width: msg.width,
        height: msg.height,
        fallbackLocale: msg.locale,
        rotationIndex: 0,
      };
      cache.set(msg.slotId, entry);
      const corners = findMarkers(entry.gray, entry.width, entry.height);
      if (!corners) {
        needsCorners(msg.requestId, msg.slotId, entry);
        return;
      }
      straightenAndExtract(entry, msg.requestId, msg.slotId, msg.threshold, corners);
      return;
    }

    case 'RESCAN': {
      const entry = requireEntry(msg.slotId);
      entry.fallbackLocale = msg.locale;
      const corners = msg.manualCorners ?? entry.corners ?? findMarkers(entry.gray, entry.width, entry.height);
      if (!corners) {
        needsCorners(msg.requestId, msg.slotId, entry);
        return;
      }
      straightenAndExtract(entry, msg.requestId, msg.slotId, msg.threshold, corners, msg.forcedRotation);
      return;
    }

    case 'RETHRESHOLD':
    case 'OVERRIDE_PAGE': {
      const entry = requireEntry(msg.slotId);
      if (msg.type === 'OVERRIDE_PAGE') entry.pageOverride = msg.pageId;
      const extracted = extract(entry, msg.threshold);
      post(
        { type: 'CELLS_RESULT', requestId: msg.requestId, slotId: msg.slotId, ...extracted },
        cellBuffers(extracted.cells),
      );
      return;
    }

    case 'CLEAR_SLOT':
      cache.delete(msg.slotId);
      return;
  }
}

self.onmessage = (ev: MessageEvent<ScannerWorkerRequest>) => {
  const msg = ev.data;
  try {
    handle(msg);
  } catch (err) {
    post({
      type: 'SCAN_ERROR',
      requestId: msg.requestId,
      slotId: msg.slotId,
      code: errorCodeOf(err, 'scan_failed'),
    });
  }
};
