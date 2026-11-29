/**
 * Cliente del worker de fuentes para la interfaz. Mantiene fuera del paquete principal
 * todo el armado de fuentes y del .zip, envía solo las letras que cambiaron y descarta
 * resultados viejos por número de pedido. Si el navegador no tiene workers, arma en el hilo principal.
 */

import type { FontWorkerRequest, FontWorkerResponse } from '../workers/fontWorker';
import { AppError, errorCodeOf } from './errors';
import type { FontBuildOptions, FontBuildResult, FontCompiler } from './fontBuilder';
import type { GlyphBitmap } from './sheetScanner';
import type { WebKitContent, WebKitFonts } from './webKit';

interface Pending {
  kind: 'build' | 'zip';
  resolve: (value: FontBuildResult | Uint8Array | null) => void;
  reject: (err: AppError) => void;
}

interface MainThreadBuilder {
  compiler: FontCompiler;
  buildZip: (fonts: WebKitFonts, content: WebKitContent) => Uint8Array;
}

export class FontClient {
  private worker: Worker | null = null;
  private sent = new Map<string, GlyphBitmap>();
  private needsFullSync = true;
  private nextId = 1;
  private latestBuild = 0;
  private pending = new Map<number, Pending>();
  private mainThread: Promise<MainThreadBuilder> | null = null;
  private disposed = false;

  private getWorker(): Worker | null {
    if (this.worker) return this.worker;
    if (typeof Worker === 'undefined') return null;
    const worker = new Worker(new URL('../workers/fontWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<FontWorkerResponse>) => this.onMessage(ev.data);
    worker.onerror = (ev) => {
      ev.preventDefault?.();
      this.crash();
    };
    worker.onmessageerror = () => this.crash();
    this.worker = worker;
    this.needsFullSync = true;
    return worker;
  }

  /** Corta el worker; al cerrar la app los armados pendientes simplemente se descartan. */
  private crash(closing = false): void {
    this.worker?.terminate();
    this.worker = null;
    this.sent.clear();
    this.needsFullSync = true;
    for (const [id, p] of this.pending) {
      this.pending.delete(id);
      if (closing && p.kind === 'build') p.resolve(null);
      else p.reject(new AppError(p.kind === 'build' ? 'font_build' : 'zip_build'));
    }
  }

  private onMessage(msg: FontWorkerResponse): void {
    const p = this.pending.get(msg.requestId);
    if (!p) return;
    this.pending.delete(msg.requestId);
    if (msg.type === 'ERROR') {
      if (p.kind === 'build') {
        // El worker pudo quedar a medio sincronizar: la próxima vez se envía todo
        this.sent.clear();
        this.needsFullSync = true;
        // Un error de un armado que ya fue reemplazado no se muestra: vale el más nuevo
        if (msg.requestId < this.latestBuild) {
          p.resolve(null);
          return;
        }
      }
      p.reject(new AppError(msg.code));
      return;
    }
    if (msg.type === 'BUILD_RESULT') {
      p.resolve(msg.requestId < this.latestBuild ? null : msg.result);
      return;
    }
    p.resolve(msg.zip);
  }

  private request<T extends FontBuildResult | Uint8Array | null>(
    kind: Pending['kind'],
    msg: FontWorkerRequest,
    worker: Worker,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.pending.set(msg.requestId, {
        kind,
        resolve: resolve as Pending['resolve'],
        reject,
      });
      try {
        worker.postMessage(msg);
      } catch (err) {
        this.pending.delete(msg.requestId);
        // Esas letras nunca llegaron: la próxima vez se vuelve a enviar todo
        this.needsFullSync = true;
        this.sent.clear();
        reject(new AppError(kind === 'build' ? 'font_build' : 'zip_build', err));
      }
    });
  }

  private loadMainThread(): Promise<MainThreadBuilder> {
    this.mainThread ??= Promise.all([import('./fontBuilder'), import('./webKit')]).then(
      ([fb, wk]) => ({ compiler: fb.createFontCompiler(), buildZip: wk.buildWebKitZip }),
    );
    return this.mainThread;
  }

  /** Arma las fuentes. Devuelve null si mientras tanto se pidió una versión más nueva. */
  async build(
    cells: Record<string, GlyphBitmap>,
    options: FontBuildOptions,
  ): Promise<FontBuildResult | null> {
    if (this.disposed) return null;
    const requestId = this.nextId++;
    this.latestBuild = requestId;
    const worker = this.getWorker();

    if (!worker) {
      try {
        const { compiler } = await this.loadMainThread();
        const result = compiler.build(cells, options);
        return requestId < this.latestBuild ? null : result;
      } catch (err) {
        if (requestId < this.latestBuild) return null;
        throw new AppError(errorCodeOf(err, 'font_build'), err);
      }
    }

    const reset = this.needsFullSync;
    const upserts: Record<string, GlyphBitmap> = {};
    const removes: string[] = [];
    if (reset) this.sent.clear();
    for (const [id, bm] of Object.entries(cells)) {
      if (this.sent.get(id) !== bm) {
        upserts[id] = bm;
        this.sent.set(id, bm);
      }
    }
    for (const id of [...this.sent.keys()]) {
      if (!(id in cells)) {
        removes.push(id);
        this.sent.delete(id);
      }
    }
    this.needsFullSync = false;
    return this.request<FontBuildResult | null>(
      'build',
      { type: 'BUILD', requestId, upserts, removes, reset, options },
      worker,
    );
  }

  async buildZip(fonts: WebKitFonts, content: WebKitContent): Promise<Uint8Array> {
    if (this.disposed) throw new AppError('zip_build');
    const worker = this.getWorker();
    if (!worker) {
      try {
        const { buildZip } = await this.loadMainThread();
        return buildZip(fonts, content);
      } catch (err) {
        throw new AppError(errorCodeOf(err, 'zip_build'), err);
      }
    }
    return this.request<Uint8Array>(
      'zip',
      { type: 'BUILD_ZIP', requestId: this.nextId++, fonts, content },
      worker,
    );
  }

  dispose(): void {
    this.disposed = true;
    this.crash(true);
  }
}
