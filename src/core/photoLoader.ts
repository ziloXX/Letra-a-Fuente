/**
 * Decodificador de fotos en el navegador con soporte de EXIF, redimensionado y fallback HEIC (iPhone).
 */

export interface DecodedPhoto {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  previewUrl: string;
}

async function blobToImageBitmap(blob: Blob): Promise<ImageBitmap> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      return await createImageBitmap(blob);
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D no disponible');
    ctx.drawImage(img, 0, 0);
    return await createImageBitmap(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function decodePhotoFile(file: File, maxDim = 2600): Promise<DecodedPhoto> {
  const lower = file.name.toLowerCase();
  const looksHeic =
    lower.endsWith('.heic') ||
    lower.endsWith('.heif') ||
    file.type === 'image/heic' ||
    file.type === 'image/heif';

  let bitmap: ImageBitmap | null = null;
  if (!looksHeic) {
    try {
      bitmap = await blobToImageBitmap(file);
    } catch {
      bitmap = null;
    }
  }

  if (!bitmap) {
    const heicMod = await import('heic2any');
    const converter = heicMod.default as (opts: {
      blob: Blob;
      toType?: string;
      quality?: number;
    }) => Promise<Blob | Blob[]>;
    const converted = await converter({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const outBlob = Array.isArray(converted) ? converted[0] : converted;
    bitmap = await blobToImageBitmap(outBlob);
  }

  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No se pudo crear contexto 2D');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const imgData = ctx.getImageData(0, 0, width, height);

  // Preview comprimido liviano para el editor de esquinas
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
