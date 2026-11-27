/**
 * Persistencia local en IndexedDB sin dependencias externas.
 * Guarda el nombre de fuente, configuración, bitmaps empaquetados y trazos editables.
 */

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
  updatedAt: number;
}

const DB_NAME = 'letra-a-fuente-db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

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

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadProjectFromDb(): Promise<{
  fontName: string;
  settings: FontSettings;
  cells: Record<string, GlyphBitmap>;
  strokes: Record<string, DrawnStroke[]>;
} | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get('current');
      req.onsuccess = () => {
        const rec = req.result as PersistedProject | undefined;
        if (!rec) {
          resolve(null);
          return;
        }
        resolve({
          fontName: rec.fontName || 'MiLetra',
          settings: { ...DEFAULT_FONT_SETTINGS, ...rec.settings },
          cells: deserializeCells(rec.cells || {}),
          strokes: rec.strokes || {},
        });
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveProjectToDb(payload: {
  fontName: string;
  settings: FontSettings;
  cells: Record<string, GlyphBitmap>;
  strokes: Record<string, DrawnStroke[]>;
}): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: PersistedProject = {
        id: 'current',
        fontName: payload.fontName,
        settings: payload.settings,
        cells: serializeCells(payload.cells),
        strokes: payload.strokes,
        updatedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Silenciar en modo privado / storage restringido
  }
}

export async function clearProjectDb(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete('current');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // noop
  }
}
