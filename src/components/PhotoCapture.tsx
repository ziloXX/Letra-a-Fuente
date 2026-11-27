import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Move,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Point } from '../core/imageOps';
import { ALL_CELLS } from '../core/layout';
import { decodePhotoFile } from '../core/photoLoader';
import type { GlyphBitmap } from '../core/sheetScanner';
import type {
  ScannerWorkerRequest,
  ScannerWorkerResponse,
} from '../workers/scannerWorker';

interface PhotoSlotState {
  slotId: 'A' | 'B';
  fileName: string;
  previewUrl: string;
  origWidth: number;
  origHeight: number;
  status: 'idle' | 'scanning' | 'needs_corners' | 'ok' | 'error';
  errorMsg?: string;
  pageId?: 0 | 1;
  rotationIndex: number;
  corners?: [Point, Point, Point, Point];
  warpedPreview?: { rgba: Uint8ClampedArray; width: number; height: number };
  extractedCount: number;
  emptyChars: string[];
}

interface PhotoCaptureProps {
  inkThreshold: number;
  onChangeThreshold: (v: number) => void;
  onApplyScannedPage: (pageId: 0 | 1, pageCells: Record<string, GlyphBitmap>) => void;
  onClearScannedPage: (pageId: 0 | 1) => void;
}

function WarpedCanvas({
  rgba,
  width,
  height,
}: {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new ImageData(new Uint8ClampedArray(rgba), width, height);
    ctx.putImageData(img, 0, 0);
  }, [rgba, width, height]);
  return <canvas ref={ref} />;
}

function CornerAdjustModal({
  slot,
  onCancel,
  onConfirm,
}: {
  slot: PhotoSlotState;
  onCancel: () => void;
  onConfirm: (corners: [Point, Point, Point, Point]) => void;
}) {
  const defaultQuad: [Point, Point, Point, Point] = slot.corners ?? [
    [slot.origWidth * 0.1, slot.origHeight * 0.08],
    [slot.origWidth * 0.9, slot.origHeight * 0.08],
    [slot.origWidth * 0.9, slot.origHeight * 0.92],
    [slot.origWidth * 0.1, slot.origHeight * 0.92],
  ];
  const [pts, setPts] = useState<[Point, Point, Point, Point]>(defaultQuad);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const clientToOrig = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    return [nx * slot.origWidth, ny * slot.origHeight];
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null) return;
    e.preventDefault();
    const p = clientToOrig(e.clientX, e.clientY);
    setPts((prev) => {
      const next = [...prev] as [Point, Point, Point, Point];
      next[draggingIdx] = p;
      return next;
    });
  };

  const stopDrag = () => setDraggingIdx(null);
  const rHandle = Math.max(14, Math.round(Math.min(slot.origWidth, slot.origHeight) * 0.022));

  return (
    <div className="corner-editor-backdrop" role="dialog" aria-modal="true" aria-label="Ajustar esquinas">
      <div className="corner-editor-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
              Ubicá los 4 cuadrados negros de las esquinas
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Arrastrá cada punto al centro de los 4 marcadores cuadrados de la hoja.
            </p>
          </div>
        </div>

        <div className="corner-stage">
          <div className="corner-stage-inner">
            <img src={slot.previewUrl} alt="Foto para ajustar esquinas" />
            <svg
              ref={svgRef}
              className="corner-svg"
              viewBox={`0 0 ${slot.origWidth} ${slot.origHeight}`}
              preserveAspectRatio="none"
              onPointerMove={handlePointerMove}
              onPointerUp={stopDrag}
              onPointerCancel={stopDrag}
            >
              <polygon
                points={pts.map((p) => p.join(',')).join(' ')}
                fill="rgba(200, 75, 49, 0.14)"
                stroke="#c84b31"
                strokeWidth={Math.max(3, rHandle * 0.2)}
              />
              {pts.map((p, idx) => (
                <g
                  key={idx}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    svgRef.current?.setPointerCapture(e.pointerId);
                    setDraggingIdx(idx);
                  }}
                >
                  <circle cx={p[0]} cy={p[1]} r={rHandle * 1.9} fill="transparent" />
                  <circle
                    cx={p[0]}
                    cy={p[1]}
                    r={rHandle}
                    fill="#fffdf8"
                    stroke="#c84b31"
                    strokeWidth={Math.max(3, rHandle * 0.25)}
                  />
                  <circle cx={p[0]} cy={p[1]} r={rHandle * 0.35} fill="#1b2a5b" />
                </g>
              ))}
            </svg>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onConfirm(pts)}>
            Enderezar y recortar letras
          </button>
        </div>
      </div>
    </div>
  );
}

const EMPTY_SLOT = (slotId: 'A' | 'B'): PhotoSlotState => ({
  slotId,
  fileName: '',
  previewUrl: '',
  origWidth: 0,
  origHeight: 0,
  status: 'idle',
  rotationIndex: 0,
  extractedCount: 0,
  emptyChars: [],
});

export function PhotoCapture({
  inkThreshold,
  onChangeThreshold,
  onApplyScannedPage,
  onClearScannedPage,
}: PhotoCaptureProps) {
  const [slots, setSlots] = useState<Record<'A' | 'B', PhotoSlotState>>({
    A: EMPTY_SLOT('A'),
    B: EMPTY_SLOT('B'),
  });
  const [editingCornerSlot, setEditingCornerSlot] = useState<'A' | 'B' | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(1);
  const thresholdRef = useRef(inkThreshold);
  thresholdRef.current = inkThreshold;

  const emptyCharsFromIds = useCallback((ids: string[]) => {
    const set = new Set(ids);
    return ALL_CELLS.filter((c) => set.has(c.id)).map((c) => c.label);
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/scannerWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (ev: MessageEvent<ScannerWorkerResponse>) => {
      const msg = ev.data;
      const slotKey = msg.slotId as 'A' | 'B';

      if (msg.type === 'SCAN_ERROR') {
        setSlots((prev) => ({
          ...prev,
          [slotKey]: {
            ...prev[slotKey],
            status: 'error',
            errorMsg: msg.message,
          },
        }));
        return;
      }

      if (msg.type === 'SCAN_RESULT') {
        if (msg.status === 'needs_corners') {
          setSlots((prev) => ({
            ...prev,
            [slotKey]: {
              ...prev[slotKey],
              status: 'needs_corners',
            },
          }));
          setEditingCornerSlot(slotKey);
          return;
        }

        const emptyChars = emptyCharsFromIds(msg.emptyCellIds);
        onApplyScannedPage(msg.pageId, msg.cells);
        setSlots((prev) => ({
          ...prev,
          [slotKey]: {
            ...prev[slotKey],
            status: 'ok',
            errorMsg: undefined,
            pageId: msg.pageId,
            rotationIndex: msg.rotationIndex,
            corners: msg.corners,
            warpedPreview: {
              rgba: msg.previewRgba,
              width: msg.previewW,
              height: msg.previewH,
            },
            extractedCount: Object.keys(msg.cells).length,
            emptyChars,
          },
        }));
        return;
      }

      if (msg.type === 'RETHRESHOLD_RESULT') {
        const emptyChars = emptyCharsFromIds(msg.emptyCellIds);
        onApplyScannedPage(msg.pageId, msg.cells);
        setSlots((prev) => ({
          ...prev,
          [slotKey]: {
            ...prev[slotKey],
            pageId: msg.pageId,
            extractedCount: Object.keys(msg.cells).length,
            emptyChars,
          },
        }));
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [emptyCharsFromIds, onApplyScannedPage]);

  const postToWorker = (msg: ScannerWorkerRequest) => {
    workerRef.current?.postMessage(msg);
  };

  const handleFileSelected = async (slotId: 'A' | 'B', file: File) => {
    setSlots((prev) => ({
      ...prev,
      [slotId]: {
        ...EMPTY_SLOT(slotId),
        fileName: file.name,
        status: 'scanning',
      },
    }));

    try {
      const decoded = await decodePhotoFile(file);
      setSlots((prev) => ({
        ...prev,
        [slotId]: {
          ...prev[slotId],
          previewUrl: decoded.previewUrl,
          origWidth: decoded.width,
          origHeight: decoded.height,
        },
      }));
      postToWorker({
        type: 'SCAN_PHOTO',
        requestId: reqIdRef.current++,
        slotId,
        rgba: decoded.rgba,
        width: decoded.width,
        height: decoded.height,
        threshold: thresholdRef.current,
      });
    } catch (err) {
      setSlots((prev) => ({
        ...prev,
        [slotId]: {
          ...prev[slotId],
          status: 'error',
          errorMsg:
            err instanceof Error
              ? err.message
              : 'No se pudo abrir la foto. Probá con otra imagen.',
        },
      }));
    }
  };

  const handleThresholdSlide = (nextVal: number) => {
    onChangeThreshold(nextVal);
    (['A', 'B'] as const).forEach((slotId) => {
      if (slots[slotId].status === 'ok') {
        postToWorker({
          type: 'RETHRESHOLD',
          requestId: reqIdRef.current++,
          slotId,
          threshold: nextVal,
        });
      }
    });
  };

  const handleRotateSlot = (slotId: 'A' | 'B') => {
    const s = slots[slotId];
    if (!s.corners) return;
    const nextRot = (s.rotationIndex + 1) % 4;
    postToWorker({
      type: 'RESCAN_CACHED',
      requestId: reqIdRef.current++,
      slotId,
      threshold: thresholdRef.current,
      manualCorners: s.corners,
      forcedRotation: nextRot,
    });
  };

  const handleOverridePage = (slotId: 'A' | 'B', nextPage: 0 | 1) => {
    postToWorker({
      type: 'OVERRIDE_PAGE',
      requestId: reqIdRef.current++,
      slotId,
      pageId: nextPage,
      threshold: thresholdRef.current,
    });
  };

  const handleRemoveSlot = (slotId: 'A' | 'B') => {
    const prevPage = slots[slotId].pageId;
    setSlots((prev) => ({ ...prev, [slotId]: EMPTY_SLOT(slotId) }));
    if (prevPage !== undefined) {
      const other = slotId === 'A' ? slots.B : slots.A;
      if (other.pageId !== prevPage) {
        onClearScannedPage(prevPage);
      }
    }
  };

  const duplicatePage =
    slots.A.status === 'ok' &&
    slots.B.status === 'ok' &&
    slots.A.pageId !== undefined &&
    slots.A.pageId === slots.B.pageId;

  const hasAnyLoaded = slots.A.status === 'ok' || slots.B.status === 'ok';
  const plantillaUrl = `${import.meta.env.BASE_URL}plantilla.pdf`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="alert-banner info" style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <strong>¿Cómo sacar las fotos?</strong> Imprimí la plantilla en tamaño real (100 %),
          escribí con birome o fibra oscura y sacá una foto por hoja con luz pareja y los{' '}
          <strong>4 cuadrados negros a la vista</strong>.
        </div>
        <a className="btn btn-secondary btn-sm" href={plantillaUrl} download="plantilla.pdf">
          <Download size={15} /> Descargar plantilla
        </a>
      </div>

      {duplicatePage && (
        <div className="alert-banner warning">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Ambas fotos se detectaron como Hoja {(slots.A.pageId ?? 0) + 1}.</strong> Si
            subiste las dos hojas distintas y la marquita superior no se leyó bien, podés cambiar
            manualmente cuál es cuál con el botón <em>Cambiar a Hoja</em> en una de las tarjetas.
          </div>
        </div>
      )}

      {hasAnyLoaded && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="control-label">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={16} /> Sensibilidad de tinta
            </span>
            <span className="val">{Math.round(((inkThreshold - 0.38) / 0.4) * 100)} %</span>
          </div>
          <input
            type="range"
            min={0.38}
            max={0.78}
            step={0.01}
            value={inkThreshold}
            onChange={(e) => handleThresholdSlide(parseFloat(e.target.value))}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            <span>Más estricto (evita manchas/sombras)</span>
            <span>Más sensible (rescata birome clarita)</span>
          </div>
        </div>
      )}

      <div className="photo-slots">
        {(['A', 'B'] as const).map((slotId, idx) => {
          const s = slots[slotId];
          return (
            <div key={slotId} className={`photo-slot-card ${s.status === 'ok' ? 'loaded' : ''}`}>
              <div className="slot-header">
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--ink)' }}>
                  Foto {idx + 1}
                </strong>
                {s.status === 'ok' && s.pageId !== undefined && (
                  <span className="badge badge-ok">
                    <CheckCircle2 size={14} /> Hoja {s.pageId + 1} de 2 · {s.extractedCount} letras
                  </span>
                )}
                {s.status === 'scanning' && <span className="badge badge-neutral">Procesando…</span>}
                {s.status === 'needs_corners' && (
                  <span className="badge badge-warn">Requiere marcar esquinas</span>
                )}
                {s.status === 'error' && <span className="badge badge-warn">Error</span>}
              </div>

              {s.status === 'idle' && (
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.45 }}>
                  El orden no importa: reconocemos automáticamente si es la Hoja 1 (minúsculas) o
                  la Hoja 2 (mayúsculas, números y signos). Podés usar cualquier foto de tu celular.
                </p>
              )}

              {s.status === 'error' && (
                <div className="alert-banner warning">
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{s.errorMsg}</span>
                </div>
              )}

              {s.warpedPreview && (
                <div className="sheet-preview-box">
                  <WarpedCanvas
                    rgba={s.warpedPreview.rgba}
                    width={s.warpedPreview.width}
                    height={s.warpedPreview.height}
                  />
                </div>
              )}

              {s.status === 'ok' && s.emptyChars.length > 0 && (
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  <strong>Letras vacías ({s.emptyChars.length}):</strong>{' '}
                  {s.emptyChars.slice(0, 12).join(' ')}
                  {s.emptyChars.length > 12 ? '…' : ''} — podés dibujarlas en la Grilla o subir la
                  sensibilidad de tinta.
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={15} /> {s.status === 'idle' ? 'Elegir foto' : 'Cambiar foto'}
                  <input
                    type="file"
                    accept="image/*,.heic,.heif"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileSelected(slotId, f);
                      e.target.value = '';
                    }}
                  />
                </label>

                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Camera size={15} /> Cámara
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileSelected(slotId, f);
                      e.target.value = '';
                    }}
                  />
                </label>

                {s.previewUrl && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingCornerSlot(slotId)}
                  >
                    <Move size={15} /> Esquinas
                  </button>
                )}

                {s.status === 'ok' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRotateSlot(slotId)}
                      title="Rotar 90 grados si quedó de lado o al revés"
                    >
                      <RotateCw size={15} /> Rotar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOverridePage(slotId, s.pageId === 0 ? 1 : 0)}
                    >
                      Cambiar a Hoja {s.pageId === 0 ? 2 : 1}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveSlot(slotId)}
                      title="Quitar foto"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editingCornerSlot && slots[editingCornerSlot].previewUrl && (
        <CornerAdjustModal
          slot={slots[editingCornerSlot]}
          onCancel={() => setEditingCornerSlot(null)}
          onConfirm={(manualCorners) => {
            const target = editingCornerSlot;
            setEditingCornerSlot(null);
            setSlots((prev) => ({
              ...prev,
              [target]: { ...prev[target], status: 'scanning' },
            }));
            postToWorker({
              type: 'RESCAN_CACHED',
              requestId: reqIdRef.current++,
              slotId: target,
              threshold: thresholdRef.current,
              manualCorners,
            });
          }}
        />
      )}
    </div>
  );
}
