/**
 * Web Worker que arma las fuentes y el paquete web fuera del hilo de la interfaz.
 * Conserva las letras recibidas (solo llegan las que cambiaron) y los trazados ya vectorizados.
 */

import { errorCodeOf, type AppErrorCode } from '../core/errors';
import { createFontCompiler, type FontBuildOptions, type FontBuildResult } from '../core/fontBuilder';
import type { GlyphBitmap } from '../core/sheetScanner';
import { buildWebKitZip, type WebKitContent, type WebKitFonts } from '../core/webKit';

export type FontWorkerRequest =
  | {
      type: 'BUILD';
      requestId: number;
      /** Letras nuevas o modificadas desde el último pedido. */
      upserts: Record<string, GlyphBitmap>;
      removes: string[];
      /** true cuando `upserts` trae el proyecto entero (por ejemplo, tras reiniciar el worker). */
      reset: boolean;
      options: FontBuildOptions;
    }
  | {
      type: 'BUILD_ZIP';
      requestId: number;
      fonts: WebKitFonts;
      content: WebKitContent;
    };

export type FontWorkerResponse =
  | { type: 'BUILD_RESULT'; requestId: number; result: FontBuildResult }
  | { type: 'ZIP_RESULT'; requestId: number; zip: Uint8Array }
  | { type: 'ERROR'; requestId: number; code: AppErrorCode };

const compiler = createFontCompiler();
let cells: Record<string, GlyphBitmap> = {};

function post(msg: FontWorkerResponse, transfer: Transferable[] = []): void {
  (self as unknown as Worker).postMessage(msg, transfer);
}

self.onmessage = (ev: MessageEvent<FontWorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === 'BUILD') {
      if (msg.reset) cells = {};
      for (const id of msg.removes) delete cells[id];
      Object.assign(cells, msg.upserts);
      const result = compiler.build(cells, msg.options);
      post({ type: 'BUILD_RESULT', requestId: msg.requestId, result });
      return;
    }
    const zip = buildWebKitZip(msg.fonts, msg.content);
    post({ type: 'ZIP_RESULT', requestId: msg.requestId, zip }, [zip.buffer as ArrayBuffer]);
  } catch (err) {
    post({
      type: 'ERROR',
      requestId: msg.requestId,
      code: errorCodeOf(err, msg.type === 'BUILD' ? 'font_build' : 'zip_build'),
    });
  }
};
