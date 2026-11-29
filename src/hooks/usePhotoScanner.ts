/**
 * Estado de las dos fotos de plantilla y su worker. Vive en App para que las fotos cargadas
 * no se pierdan al cambiar de pestaña, y el worker no se recrea al cambiar de idioma.
 * Cada foto recuerda qué letras aportó, así cambiar de foto, rotarla o elegir otra hoja
 * solo reemplaza sus propias letras.
 */

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { errorCodeOf, type AppErrorCode } from '../core/errors';
import type { Point } from '../core/imageOps';
import type { TemplateLocale } from '../core/layout';
import { decodePhotoFile } from '../core/photoLoader';
import type { GlyphBitmap, PageInfo } from '../core/sheetScanner';
import { mergeSlotContribution, type CellMap } from '../core/slotMerge';
import type {
  ExtractedCells,
  ScannerWorkerRequest,
  ScannerWorkerResponse,
  SlotId,
} from '../workers/scannerWorker';

export type { SlotId };
export type Quad = [Point, Point, Point, Point];

export type SlotStatus = 'idle' | 'scanning' | 'needs_corners' | 'uncertain_page' | 'ok' | 'error';

export interface PhotoSlotState {
  slotId: SlotId;
  previewUrl: string;
  origWidth: number;
  origHeight: number;
  status: SlotStatus;
  errorCode?: AppErrorCode;
  pageId?: 0 | 1;
  page?: PageInfo;
  layoutLocale?: TemplateLocale;
  rotationIndex: number;
  corners?: Quad;
  warpedPreview?: { rgba: Uint8ClampedArray; width: number; height: number };
  extractedCount: number;
  emptyCellIds: string[];
}

/**
 * Tarjetas guardadas al vaciar el proyecto, cargar la muestra o quitar una foto, para poder
 * deshacerlo con las fotos incluidas. El worker conserva esas fotos hasta que el respaldo se descarta.
 */
export interface ScannerSnapshot {
  /** Tarjetas que guarda este respaldo (las demás siguen como estaban). */
  slotIds: readonly SlotId[];
  /** Al volver, la foto devuelve también sus letras (cuando se quitó sola, con «Quitar foto»). */
  restoresLetters: boolean;
  slots: Record<SlotId, PhotoSlotState>;
  contributions: Record<SlotId, CellMap>;
  generation: Record<SlotId, number>;
}

export interface PhotoScanner {
  slots: Record<SlotId, PhotoSlotState>;
  loadFile: (slotId: SlotId, file: File) => Promise<void>;
  confirmCorners: (slotId: SlotId, corners: Quad) => void;
  rotate: (slotId: SlotId) => void;
  setPage: (slotId: SlotId, pageId: 0 | 1) => void;
  rethreshold: (threshold: number) => void;
  remove: (slotId: SlotId) => void;
  /** Quita la foto y sus letras, pero la guarda para poder devolverla con «Deshacer». */
  detach: (slotId: SlotId) => ScannerSnapshot;
  /** Vacía las tarjetas sin tocar las letras ni olvidar todavía las fotos. */
  suspend: (slotIds?: readonly SlotId[]) => ScannerSnapshot;
  /** Devuelve las tarjetas del respaldo; false si alguna foto cambió mientras tanto. */
  resume: (snapshot: ScannerSnapshot) => boolean;
  /** Olvida para siempre las fotos del respaldo que no se volvieron a usar. */
  discard: (snapshot: ScannerSnapshot) => void;
}

export const SLOT_IDS: readonly SlotId[] = ['A', 'B'];

export function emptySlot(slotId: SlotId): PhotoSlotState {
  return {
    slotId,
    previewUrl: '',
    origWidth: 0,
    origHeight: 0,
    status: 'idle',
    rotationIndex: 0,
    extractedCount: 0,
    emptyCellIds: [],
  };
}

function otherSlot(slotId: SlotId): SlotId {
  return slotId === 'A' ? 'B' : 'A';
}

type RequestBody = ScannerWorkerRequest extends infer U
  ? U extends ScannerWorkerRequest
    ? Omit<U, 'requestId'>
    : never
  : never;

interface Options {
  setCells: Dispatch<SetStateAction<Record<string, GlyphBitmap>>>;
  locale: TemplateLocale;
  inkThreshold: number;
}

export function usePhotoScanner({ setCells, locale, inkThreshold }: Options): PhotoScanner {
  const [slots, setSlots] = useState<Record<SlotId, PhotoSlotState>>(() => ({
    A: emptySlot('A'),
    B: emptySlot('B'),
  }));

  const workerRef = useRef<Worker | null>(null);
  const nextRequestId = useRef(1);
  const latestAny = useRef<Record<SlotId, number>>({ A: 0, B: 0 });
  const latestScan = useRef<Record<SlotId, number>>({ A: 0, B: 0 });
  /** Cambia cada vez que una foto se carga, se quita o pasa a un respaldo. */
  const generation = useRef<Record<SlotId, number>>({ A: 0, B: 0 });
  const contributions = useRef<Record<SlotId, CellMap>>({ A: {}, B: {} });
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const thresholdRef = useRef(inkThreshold);
  thresholdRef.current = inkThreshold;

  const patchSlot = useCallback((slotId: SlotId, patch: Partial<PhotoSlotState>) => {
    setSlots((prev) => ({ ...prev, [slotId]: { ...prev[slotId], ...patch } }));
  }, []);

  const applyContribution = useCallback(
    (slotId: SlotId, next: CellMap) => {
      const previous = contributions.current[slotId];
      if (previous === next) return;
      contributions.current[slotId] = next;
      const other = contributions.current[otherSlot(slotId)];
      if (Object.keys(previous).length === 0 && Object.keys(next).length === 0) return;
      setCells((cells) => mergeSlotContribution(cells, previous, next, other));
    },
    [setCells],
  );

  const applyExtracted = useCallback(
    (slotId: SlotId, ex: ExtractedCells) => {
      applyContribution(slotId, ex.cells);
      patchSlot(slotId, {
        status: ex.pageId === 'unknown' ? 'uncertain_page' : 'ok',
        errorCode: undefined,
        pageId: ex.pageId === 'unknown' ? undefined : ex.pageId,
        page: ex.page,
        layoutLocale: ex.layoutLocale,
        extractedCount: Object.keys(ex.cells).length,
        emptyCellIds: ex.emptyCellIds,
      });
    },
    [applyContribution, patchSlot],
  );

  const handleMessage = useCallback(
    (msg: ScannerWorkerResponse) => {
      const slotId = msg.slotId;
      const isCurrent = msg.requestId >= latestAny.current[slotId];

      if (msg.type === 'SCAN_ERROR') {
        if (isCurrent) patchSlot(slotId, { status: 'error', errorCode: msg.code });
        return;
      }

      if (msg.type === 'CELLS_RESULT') {
        if (isCurrent) applyExtracted(slotId, msg);
        return;
      }

      // SCAN_RESULT: la geometría vale si es la última foto/esquinas pedidas
      if (msg.requestId < latestScan.current[slotId]) return;
      if (msg.status === 'needs_corners') {
        patchSlot(slotId, {
          status: 'needs_corners',
          origWidth: msg.width,
          origHeight: msg.height,
          warpedPreview: undefined,
        });
        return;
      }
      patchSlot(slotId, {
        corners: msg.corners,
        rotationIndex: msg.rotationIndex,
        warpedPreview: { rgba: msg.previewRgba, width: msg.previewW, height: msg.previewH },
      });
      // Las letras valen solo si no hay un pedido más nuevo (por ejemplo, otra sensibilidad)
      if (isCurrent) applyExtracted(slotId, msg);
    },
    [applyExtracted, patchSlot],
  );

  const handleMessageRef = useRef(handleMessage);
  handleMessageRef.current = handleMessage;

  const failScanning = useCallback((code: AppErrorCode) => {
    setSlots((prev) => {
      const next = { ...prev };
      for (const id of SLOT_IDS) {
        if (next[id].status === 'scanning') next[id] = { ...next[id], status: 'error', errorCode: code };
      }
      return next;
    });
  }, []);

  const getWorker = useCallback((): Worker | null => {
    if (workerRef.current) return workerRef.current;
    if (typeof Worker === 'undefined') return null;
    const worker = new Worker(new URL('../workers/scannerWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (ev: MessageEvent<ScannerWorkerResponse>) => handleMessageRef.current(ev.data);
    worker.onerror = (ev) => {
      ev.preventDefault?.();
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
      failScanning('worker_crashed');
    };
    worker.onmessageerror = () => failScanning('scan_failed');
    workerRef.current = worker;
    return worker;
  }, [failScanning]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  /**
   * Reserva el número del próximo pedido de esa foto: desde ese momento cualquier respuesta
   * a un pedido anterior queda vieja y se ignora.
   */
  const reserve = useCallback((slotId: SlotId, replacesGeometry: boolean): number => {
    const requestId = nextRequestId.current++;
    latestAny.current[slotId] = requestId;
    if (replacesGeometry) latestScan.current[slotId] = requestId;
    return requestId;
  }, []);

  const post = useCallback(
    (body: RequestBody, transfer: Transferable[] = [], reserved?: number): boolean => {
      const worker = getWorker();
      if (!worker) {
        patchSlot(body.slotId, { status: 'error', errorCode: 'scan_failed' });
        return false;
      }
      const requestId =
        reserved ??
        reserve(body.slotId, body.type === 'SCAN_PHOTO' || body.type === 'RESCAN' || body.type === 'CLEAR_SLOT');
      worker.postMessage({ ...body, requestId } as ScannerWorkerRequest, transfer);
      return true;
    },
    [getWorker, patchSlot, reserve],
  );

  /** Olvida la foto de ese lugar en el worker y descarta lo que estuviera en camino. */
  const clearInWorker = useCallback(
    (slotId: SlotId) => {
      const requestId = reserve(slotId, true);
      if (workerRef.current) post({ type: 'CLEAR_SLOT', slotId }, [], requestId);
    },
    [post, reserve],
  );

  const loadFile = useCallback(
    async (slotId: SlotId, file: File) => {
      // El pedido se reserva antes de abrir la foto (las de iPhone tardan en convertirse):
      // así ningún resultado ni error de la foto anterior pisa a esta mientras tanto
      const seq = reserve(slotId, true);
      generation.current[slotId]++;
      const stillCurrent = () => seq === latestAny.current[slotId];
      // La foto anterior de este lugar deja de aportar letras
      applyContribution(slotId, {});
      setSlots((prev) => ({
        ...prev,
        [slotId]: { ...emptySlot(slotId), status: 'scanning' },
      }));
      try {
        const decoded = await decodePhotoFile(file);
        if (!stillCurrent()) return;
        patchSlot(slotId, {
          previewUrl: decoded.previewUrl,
          origWidth: decoded.width,
          origHeight: decoded.height,
        });
        post(
          {
            type: 'SCAN_PHOTO',
            slotId,
            locale: localeRef.current,
            rgba: decoded.rgba,
            width: decoded.width,
            height: decoded.height,
            threshold: thresholdRef.current,
          },
          [decoded.rgba.buffer as ArrayBuffer],
          seq,
        );
      } catch (err) {
        if (!stillCurrent()) return;
        patchSlot(slotId, {
          status: 'error',
          errorCode: errorCodeOf(err, 'photo_open'),
        });
        // La foto que se quería reemplazar ya no se usa: el lector la olvida
        clearInWorker(slotId);
      }
    },
    [applyContribution, clearInWorker, patchSlot, post, reserve],
  );

  const rescan = useCallback(
    (slotId: SlotId, extra: { manualCorners?: Quad; forcedRotation?: number }) => {
      patchSlot(slotId, { status: 'scanning', errorCode: undefined });
      post({
        type: 'RESCAN',
        slotId,
        locale: localeRef.current,
        threshold: thresholdRef.current,
        ...extra,
      });
    },
    [patchSlot, post],
  );

  const confirmCorners = useCallback(
    (slotId: SlotId, corners: Quad) => rescan(slotId, { manualCorners: corners }),
    [rescan],
  );

  const rotate = useCallback(
    (slotId: SlotId) => {
      const s = slotsRef.current[slotId];
      if (!s.corners) return;
      rescan(slotId, { manualCorners: s.corners, forcedRotation: (s.rotationIndex + 1) % 4 });
    },
    [rescan],
  );

  const setPage = useCallback(
    (slotId: SlotId, pageId: 0 | 1) => {
      post({ type: 'OVERRIDE_PAGE', slotId, pageId, threshold: thresholdRef.current });
    },
    [post],
  );

  const rethreshold = useCallback(
    (threshold: number) => {
      thresholdRef.current = threshold;
      for (const slotId of SLOT_IDS) {
        if (slotsRef.current[slotId].status === 'ok') {
          post({ type: 'RETHRESHOLD', slotId, threshold });
        }
      }
    },
    [post],
  );

  const remove = useCallback(
    (slotId: SlotId) => {
      generation.current[slotId]++;
      applyContribution(slotId, {});
      clearInWorker(slotId);
      setSlots((prev) => ({ ...prev, [slotId]: emptySlot(slotId) }));
    },
    [applyContribution, clearInWorker],
  );

  const suspend = useCallback(
    (slotIds: readonly SlotId[] = SLOT_IDS): ScannerSnapshot => {
      const saved = slotsRef.current;
      const snapshot: ScannerSnapshot = {
        slotIds: [...slotIds],
        restoresLetters: false,
        slots: { ...saved },
        contributions: { ...contributions.current },
        generation: { ...generation.current },
      };
      for (const slotId of slotIds) {
        if (saved[slotId].status === 'scanning') {
          // Una foto a medio leer no se puede recuperar tal cual: se olvida ya
          snapshot.slots[slotId] = emptySlot(slotId);
          snapshot.contributions[slotId] = {};
          clearInWorker(slotId);
        } else {
          // Lo que estuviera en camino (otra sensibilidad, otra hoja) ya no corresponde
          reserve(slotId, true);
        }
        generation.current[slotId]++;
        snapshot.generation[slotId] = generation.current[slotId];
        contributions.current[slotId] = {};
      }
      setSlots((prev) => {
        const next = { ...prev };
        for (const slotId of slotIds) next[slotId] = emptySlot(slotId);
        return next;
      });
      return snapshot;
    },
    [clearInWorker, reserve],
  );

  const detach = useCallback(
    (slotId: SlotId): ScannerSnapshot => {
      const snapshot = { ...suspend([slotId]), restoresLetters: true };
      const previous = snapshot.contributions[slotId];
      if (Object.keys(previous).length > 0) {
        const other = contributions.current[otherSlot(slotId)];
        setCells((cells) => mergeSlotContribution(cells, previous, {}, other));
      }
      return snapshot;
    },
    [setCells, suspend],
  );

  const resume = useCallback(
    (snapshot: ScannerSnapshot): boolean => {
      if (snapshot.slotIds.some((id) => generation.current[id] !== snapshot.generation[id])) return false;
      for (const slotId of snapshot.slotIds) {
        generation.current[slotId]++;
        if (snapshot.restoresLetters) applyContribution(slotId, snapshot.contributions[slotId]);
        else contributions.current[slotId] = snapshot.contributions[slotId];
      }
      setSlots((prev) => {
        const next = { ...prev };
        for (const slotId of snapshot.slotIds) next[slotId] = snapshot.slots[slotId];
        return next;
      });
      return true;
    },
    [applyContribution],
  );

  const discard = useCallback(
    (snapshot: ScannerSnapshot) => {
      for (const slotId of snapshot.slotIds) {
        if (generation.current[slotId] !== snapshot.generation[slotId]) continue;
        if (snapshot.slots[slotId].status !== 'idle') clearInWorker(slotId);
      }
    },
    [clearInWorker],
  );

  return {
    slots,
    loadFile,
    confirmCorners,
    rotate,
    setPage,
    rethreshold,
    remove,
    detach,
    suspend,
    resume,
    discard,
  };
}
