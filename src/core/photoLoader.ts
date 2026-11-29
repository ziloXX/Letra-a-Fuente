/**
 * Decodifica fotos en el navegador: respeta la orientación de la cámara, reduce el tamaño
 * y convierte las fotos de iPhone (formato HEIF) solo cuando el archivo realmente lo es.
 */

import { AppError } from './errors';

export interface DecodedPhoto {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  previewUrl: string;
}

type DrawableSource = ImageBitmap | HTMLImageElement;

interface LoadedImage {
  source: DrawableSource;
  width: number;
  height: number;
  release: () => void;
}

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);

/** Revisa la cabecera del archivo: `ftyp` + marca HEIF/HEIC. */
export function hasHeifSignature(header: Uint8Array): boolean {
  if (header.length < 12) return false;
  const ascii = (from: number, to: number) => String.fromCharCode(...header.subarray(from, to));
  if (ascii(4, 8) !== 'ftyp') return false;
  if (HEIF_BRANDS.has(ascii(8, 12))) return true;
  // Marcas compatibles listadas después de la versión menor
  const boxSize = (header[0] << 24) | (header[1] << 16) | (header[2] << 8) | header[3];
  const end = Math.min(header.length, Math.max(16, boxSize));
  for (let off = 16; off + 4 <= end; off += 4) {
    if (HEIF_BRANDS.has(ascii(off, off + 4))) return true;
  }
  return false;
}

async function readHeader(blob: Blob, bytes = 64): Promise<Uint8Array> {
  try {
    return new Uint8Array(await blob.slice(0, bytes).arrayBuffer());
  } catch {
    return new Uint8Array(0);
  }
}

async function loadWithImageElement(blob: Blob): Promise<LoadedImage> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new AppError('photo_open'));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => {},
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function loadImage(blob: Blob): Promise<LoadedImage> {
  if (typeof createImageBitmap === 'function') {
    let bmp: ImageBitmap;
    try {
      bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      bmp = await createImageBitmap(blob);
    }
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
  }
  return loadWithImageElement(blob);
}

async function convertHeif(file: Blob): Promise<Blob> {
  try {
    const heicMod = await import('heic2any');
    const converter = heicMod.default as (opts: {
      blob: Blob;
      toType?: string;
      quality?: number;
    }) => Promise<Blob | Blob[]>;
    const converted = await converter({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    return Array.isArray(converted) ? converted[0] : converted;
  } catch (err) {
    throw new AppError('photo_iphone', err);
  }
}

export async function decodePhotoFile(file: File, maxDim = 2600): Promise<DecodedPhoto> {
  const isHeif = hasHeifSignature(await readHeader(file));

  let loaded: LoadedImage | null = null;
  if (!isHeif) {
    try {
      loaded = await loadImage(file);
    } catch (err) {
      throw new AppError('photo_open', err);
    }
  } else {
    // Algunos navegadores (Safari) ya abren estas fotos sin convertir
    try {
      loaded = await loadImage(file);
    } catch {
      loaded = null;
    }
    if (!loaded) {
      try {
        loaded = await loadImage(await convertHeif(file));
      } catch (err) {
        throw err instanceof AppError ? err : new AppError('photo_iphone', err);
      }
    }
  }

  const scale = Math.min(1, maxDim / Math.max(loaded.width, loaded.height));
  const width = Math.max(1, Math.round(loaded.width * scale));
  const height = Math.max(1, Math.round(loaded.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    loaded.release();
    throw new AppError('photo_open');
  }
  ctx.drawImage(loaded.source, 0, 0, width, height);
  loaded.release();

  const imgData = ctx.getImageData(0, 0, width, height);

  // Vista previa liviana para el editor de esquinas
  const prevScale = Math.min(1, 900 / Math.max(width, height));
  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = Math.max(1, Math.round(width * prevScale));
  prevCanvas.height = Math.max(1, Math.round(height * prevScale));
  const prevCtx = prevCanvas.getContext('2d');
  if (prevCtx) {
    prevCtx.drawImage(canvas, 0, 0, prevCanvas.width, prevCanvas.height);
  }
  const previewUrl = prevCanvas.toDataURL('image/jpeg', 0.85);

  return {
    rgba: imgData.data,
    width,
    height,
    previewUrl,
  };
}
