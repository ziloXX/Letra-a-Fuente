/**
 * Guardado local en IndexedDB sin dependencias externas.
 * Guarda el nombre de fuente, los ajustes, las letras empaquetadas, los trazos editables
 * y la letra original de foto sobre la que se dibujó (para poder restaurarla).
 * Usa una sola conexión y nunca deja promesas colgadas: los fallos llegan como `AppError`.
 */

import { AppError } from './errors';
import type { GlyphBitmap } from './sheetScanner';
import type { DrawnStroke } from './strokeRaster';

export interface FontSettings {
  equalize: boolean;
  side: number;
  spaceWidth: number;
  thickness: number;
  smoothing: number;
  replaceHeart: boolean;
  inkThreshold: number;
  organicVariation: boolean;
}

/**
 * Sensibilidad de tinta que se puede elegir. Más arriba de 0,72 empiezan a contar como tinta
 * las líneas guía y las letras de referencia que la plantilla imprime en gris claro.
 */
export const INK_THRESHOLD_RANGE = { min: 0.38, max: 0.72 } as const;

export function clampInkThreshold(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_FONT_SETTINGS.inkThreshold;
  return Math.min(INK_THRESHOLD_RANGE.max, Math.max(INK_THRESHOLD_RANGE.min, value));
}

export const DEFAULT_FONT_SETTINGS: FontSettings = {
  equalize: true,
  side: 38,
  spaceWidth: 330,
  thickness: 0,
  smoothing: 0.85,
  replaceHeart: true,
  inkThreshold: 0.58,
  organicVariation: true,
};

export interface PersistedGlyph {
  width: number;
  height: number;
  basePx: number;
  source: 'photo' | 'drawn';
  packedBits: Uint8Array;
}

export interface PersistedProject {
  id: 'current';
  fontName: string;
  settings: FontSettings;
  cells: Record<string, PersistedGlyph>;
  strokes: Record<string, DrawnStroke[]>;
  bases?: Record<string, PersistedGlyph>;
  updatedAt: number;
}

export interface ProjectData {
  /** Vacío si nunca se eligió un nombre (la interfaz usa el nombre por defecto del idioma). */
  fontName: string;
  settings: FontSettings;
  cells: Record<string, GlyphBitmap>;
  strokes: Record<string, DrawnStroke[]>;
  bases: Record<string, GlyphBitmap>;
}

const DB_NAME = 'letra-a-fuente-db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const PROJECT_KEY = 'current';

export function packBits(data: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(Math.ceil(data.length / 8));
  for (let i = 0; i < data.length; i++) {
    if (data[i]) bytes[i >> 3] |= 1 << (i & 7);
  }
  return bytes;
}

export function unpackBits(bytes: Uint8Array, length: number): Uint8Array {
  const data = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    data[i] = (bytes[i >> 3] >> (i & 7)) & 1;
  }
  return data;
}

export function serializeCells(cells: Record<string, GlyphBitmap>): Record<string, PersistedGlyph> {
  const out: Record<string, PersistedGlyph> = {};
  for (const [id, bm] of Object.entries(cells)) {
    out[id] = {
      width: bm.width,
      height: bm.height,
      basePx: bm.basePx,
      source: bm.source,
      packedBits: packBits(bm.data),
    };
  }
  return out;
}

export function deserializeCells(
  persisted: Record<string, PersistedGlyph>,
): Record<string, GlyphBitmap> {
  const out: Record<string, GlyphBitmap> = {};
  for (const [id, g] of Object.entries(persisted)) {
    out[id] = {
      width: g.width,
      height: g.height,
      basePx: g.basePx,
      source: g.source,
      data: unpackBits(g.packedBits, g.width * g.height),
    };
  }
  return out;
}

function storageError(err: unknown): AppError {
  const name = err && typeof err === 'object' ? (err as { name?: string }).name : undefined;
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return new AppError('storage_quota', err);
  }
  return new AppError('storage_failed', err);
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const attempt = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new AppError('storage_unavailable'));
      return;
    }
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(new AppError('storage_unavailable', err));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const forget = () => {
        if (dbPromise === attempt) dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        forget();
      };
      db.onclose = forget;
      resolve(db);
    };
    req.onerror = () => reject(new AppError('storage_unavailable', req.error));
    req.onblocked = () => reject(new AppError('storage_unavailable'));
  });
  dbPromise = attempt;
  attempt.catch(() => {
    if (dbPromise === attempt) dbPromise = null;
  });
  return attempt;
}

/** Ejecuta una transacción y resuelve solo cuando se confirma; rechaza si falla o se aborta. */
async function runTransaction<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest | void,
): Promise<T | undefined> {
  const db = await openDb();
  return new Promise<T | undefined>((resolve, reject) => {
    let tx: IDBTransaction;
    try {
      tx = db.transaction(STORE_NAME, mode);
    } catch (err) {
      if (dbPromise) dbPromise = null;
      reject(storageError(err));
      return;
    }
    let result: T | undefined;
    let settled = false;
    /** Error del pedido que falló: llega antes que el de la transacción. */
    let requestError: unknown = null;
    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(storageError(err));
    };
    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    // Cuando falla un pedido (por ejemplo, por falta de espacio), su error sube a la transacción
    // mientras `tx.error` todavía está vacío; recién al cancelarse la transacción lo completa.
    // Se usa el primero que se conozca y, si todavía no hay ninguno, se espera la cancelación.
    tx.onerror = (ev: Event) => {
      const err = tx.error ?? (ev.target as { error?: unknown } | null)?.error ?? requestError;
      if (err) fail(err);
    };
    tx.onabort = () => fail(tx.error ?? requestError);
    try {
      const req = work(tx.objectStore(STORE_NAME));
      if (req) {
        req.onsuccess = () => {
          result = req.result as T;
        };
        req.onerror = () => {
          requestError = req.error;
        };
      }
    } catch (err) {
      fail(err);
      try {
        tx.abort();
      } catch {
        // la transacción ya terminó
      }
    }
  });
}

function sanitizeSettings(saved: Partial<FontSettings> | undefined): FontSettings {
  const settings = { ...DEFAULT_FONT_SETTINGS, ...saved };
  // Versiones anteriores permitían una sensibilidad que ya captaba las guías grises
  settings.inkThreshold = clampInkThreshold(settings.inkThreshold);
  return settings;
}

export async function loadProjectFromDb(): Promise<ProjectData | null> {
  const rec = await runTransaction<PersistedProject>('readonly', (store) => store.get(PROJECT_KEY));
  if (!rec) return null;
  return {
    fontName: typeof rec.fontName === 'string' ? rec.fontName : '',
    settings: sanitizeSettings(rec.settings),
    cells: deserializeCells(rec.cells || {}),
    strokes: rec.strokes || {},
    bases: deserializeCells(rec.bases || {}),
  };
}

export async function saveProjectToDb(payload: ProjectData): Promise<void> {
  const record: PersistedProject = {
    id: PROJECT_KEY,
    fontName: payload.fontName,
    settings: payload.settings,
    cells: serializeCells(payload.cells),
    strokes: payload.strokes,
    bases: serializeCells(payload.bases),
    updatedAt: Date.now(),
  };
  await runTransaction('readwrite', (store) => store.put(record));
}
