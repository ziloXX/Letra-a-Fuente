/**
 * Web Worker que ejecuta el escaneo de perspectiva y re-umbralización fuera del hilo UI.
 */

import type { Point } from '../core/imageOps';
import type { TemplateLocale } from '../core/layout';
import {
  computeInkMask,
  detectPageId,
  extractCells,
  findMarkers,
  straightenFromCorners,
  type GlyphBitmap,
} from '../core/sheetScanner';

export type ScannerWorkerRequest =
  | {
      type: 'SCAN_PHOTO';
      requestId: number;
      slotId: string;
      locale: TemplateLocale;
      rgba: Uint8ClampedArray;
      width: number;
      height: number;
      threshold: number;
      manualCorners?: [Point, Point, Point, Point];
      forcedRotation?: number;
    }
  | {
      type: 'RESCAN_CACHED';
      requestId: number;
      slotId: string;
      locale: TemplateLocale;
      threshold: number;
      manualCorners?: [Point, Point, Point, Point];
      forcedRotation?: number;
    }
  | {
      type: 'RETHRESHOLD';
      requestId: number;
      slotId: string;
      locale: TemplateLocale;
      threshold: number;
    }
  | {
      type: 'OVERRIDE_PAGE';
      requestId: number;
      slotId: string;
      locale: TemplateLocale;
      pageId: 0 | 1;
      threshold: number;
    };

export type ScannerWorkerResponse =
  | {
      type: 'SCAN_RESULT';
      requestId: number;
      slotId: string;
      status: 'ok';
      corners: [Point, Point, Point, Point];
      rotationIndex: number;
      pageId: 0 | 1;
      previewRgba: Uint8ClampedArray;
      previewW: number;
      previewH: number;
      cells: Record<string, GlyphBitmap>;
      emptyCellIds: string[];
    }
  | {
      type: 'SCAN_RESULT';
      requestId: number;
      slotId: string;
      status: 'needs_corners';
      width: number;
      height: number;
    }
  | {
      type: 'RETHRESHOLD_RESULT';
      requestId: number;
      slotId: string;
      pageId: 0 | 1;
      cells: Record<string, GlyphBitmap>;
      emptyCellIds: string[];
    }
  | {
      type: 'SCAN_ERROR';
      requestId: number;
      slotId: string;
      message: string;
    };

interface CachedPhoto {
  rgba: Uint8ClampedArray;
  gray: Uint8Array;
  width: number;
  height: number;
  locale: TemplateLocale;
  corners?: [Point, Point, Point, Point];
  rotationIndex: number;
  warpedGray?: Uint8Array;
  warpedW?: number;
  warpedH?: number;
  pageId: 0 | 1;
}

const cache = new Map<string, CachedPhoto>();

function runStraightenAndExtract(
  entry: CachedPhoto,
  requestId: number,
  slotId: string,
  threshold: number,
  corners: [Point, Point, Point, Point],
  forcedRotation?: number,
): ScannerWorkerResponse {
  const {
    warpedGray,
    warpedW,
    warpedH,
    previewRgba,
    previewW,
    previewH,
    rotationIndex,
  } = straightenFromCorners(
    entry.gray,
    entry.rgba,
    entry.width,
    entry.height,
    corners,
    forcedRotation,
  );

  const pageId = detectPageId(warpedGray, warpedW, warpedH);
  entry.corners = corners;
  entry.rotationIndex = rotationIndex;
  entry.warpedGray = warpedGray;
  entry.warpedW = warpedW;
  entry.warpedH = warpedH;
  entry.pageId = pageId;

  const mask = computeInkMask(warpedGray, warpedW, warpedH, threshold);
  const { cells, emptyCellIds } = extractCells(mask, warpedW, warpedH, pageId, entry.locale);

  return {
    type: 'SCAN_RESULT',
    requestId,
    slotId,
    status: 'ok',
    corners,
    rotationIndex,
    pageId,
    previewRgba,
    previewW,
    previewH,
    cells,
    emptyCellIds,
  };
}

self.onmessage = (ev: MessageEvent<ScannerWorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === 'SCAN_PHOTO') {
      const gray = new Uint8Array(msg.width * msg.height);
      for (let i = 0, j = 0; i < gray.length; i++, j += 4) {
        gray[i] = Math.round(
          0.299 * msg.rgba[j] + 0.587 * msg.rgba[j + 1] + 0.114 * msg.rgba[j + 2],
        );
      }
      const entry: CachedPhoto = {
        rgba: msg.rgba,
        gray,
        width: msg.width,
        height: msg.height,
        locale: msg.locale,
        rotationIndex: msg.forcedRotation ?? 0,
        pageId: 0,
      };
      cache.set(msg.slotId, entry);

      const corners = msg.manualCorners ?? findMarkers(gray, msg.width, msg.height);
      if (!corners) {
        self.postMessage({
          type: 'SCAN_RESULT',
          requestId: msg.requestId,
          slotId: msg.slotId,
          status: 'needs_corners',
          width: msg.width,
          height: msg.height,
        } satisfies ScannerWorkerResponse);
        return;
      }

      const res = runStraightenAndExtract(
        entry,
        msg.requestId,
        msg.slotId,
        msg.threshold,
        corners,
        msg.forcedRotation,
      );
      self.postMessage(res);
      return;
    }

    if (msg.type === 'RESCAN_CACHED') {
      const entry = cache.get(msg.slotId);
      if (!entry) return;
      entry.locale = msg.locale;
      const corners = msg.manualCorners ?? entry.corners ?? findMarkers(entry.gray, entry.width, entry.height);
      if (!corners) {
        self.postMessage({
          type: 'SCAN_RESULT',
          requestId: msg.requestId,
          slotId: msg.slotId,
          status: 'needs_corners',
          width: entry.width,
          height: entry.height,
        } satisfies ScannerWorkerResponse);
        return;
      }
      const res = runStraightenAndExtract(
        entry,
        msg.requestId,
        msg.slotId,
        msg.threshold,
        corners,
        msg.forcedRotation,
      );
      self.postMessage(res);
      return;
    }

    if (msg.type === 'RETHRESHOLD' || msg.type === 'OVERRIDE_PAGE') {
      const entry = cache.get(msg.slotId);
      if (!entry || !entry.warpedGray || !entry.warpedW || !entry.warpedH) return;
      entry.locale = msg.locale;
      if (msg.type === 'OVERRIDE_PAGE') {
        entry.pageId = msg.pageId;
      }
      const mask = computeInkMask(
        entry.warpedGray,
        entry.warpedW,
        entry.warpedH,
        msg.threshold,
      );
      const { cells, emptyCellIds } = extractCells(
        mask,
        entry.warpedW,
        entry.warpedH,
        entry.pageId,
        entry.locale,
      );
      self.postMessage({
        type: 'RETHRESHOLD_RESULT',
        requestId: msg.requestId,
        slotId: msg.slotId,
        pageId: entry.pageId,
        cells,
        emptyCellIds,
      } satisfies ScannerWorkerResponse);
    }
  } catch (err) {
    self.postMessage({
      type: 'SCAN_ERROR',
      requestId: msg.requestId,
      slotId: msg.slotId,
      message: err instanceof Error ? err.message : 'Error procesando la foto',
    } satisfies ScannerWorkerResponse);
  }
};
