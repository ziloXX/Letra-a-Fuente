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
import { getTemplateLayout } from '../core/layout';
import { decodePhotoFile } from '../core/photoLoader';
import type { GlyphBitmap } from '../core/sheetScanner';
import { useI18n } from '../i18n';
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
  const { t } = useI18n();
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
    <div
      className="corner-editor-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.photo.cornerModal.aria}
    >
      <div className="corner-editor-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
              {t.photo.cornerModal.title}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {t.photo.cornerModal.subtitle}
            </p>
          </div>
        </div>

        <div className="corner-stage">
          <div className="corner-stage-inner">
            <img src={slot.previewUrl} alt={t.photo.cornerModal.imgAlt} />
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
            {t.photo.cornerModal.cancel}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onConfirm(pts)}>
            {t.photo.cornerModal.confirm}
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
  const { locale, t } = useI18n();
  const [slots, setSlots] = useState<Record<'A' | 'B', PhotoSlotState>>({
    A: EMPTY_SLOT('A'),
    B: EMPTY_SLOT('B'),
  });
  const [editingCornerSlot, setEditingCornerSlot] = useState<'A' | 'B' | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(1);
  const thresholdRef = useRef(inkThreshold);
  thresholdRef.current = inkThreshold;
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const emptyCharsFromIds = useCallback((ids: string[]) => {
    const set = new Set(ids);
    return getTemplateLayout(localeRef.current).allCells
      .filter((c) => set.has(c.id))
      .map((c) => c.label);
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

  type WorkerPayload = ScannerWorkerRequest extends infer U
    ? U extends unknown
      ? Omit<U, 'locale'>
      : never
    : never;

  const postToWorker = (msg: WorkerPayload) => {
    workerRef.current?.postMessage({ ...msg, locale: localeRef.current } as ScannerWorkerRequest);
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
    } catch {
      setSlots((prev) => ({
        ...prev,
        [slotId]: {
          ...prev[slotId],
          status: 'error',
          errorMsg: t.photo.openError,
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
  const plantillaUrl = `${import.meta.env.BASE_URL}templates/template-${locale}.pdf`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        className="alert-banner info"
        style={{ justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}
      >
        <div>
          <strong>{t.photo.howToTitle}</strong> {t.photo.howToBefore}
          <strong>{t.photo.howToStrong}</strong>
          {t.photo.howToAfter}
        </div>
        <a className="btn btn-secondary btn-sm" href={plantillaUrl} download={t.defaults.templateFileName}>
          <Download size={15} /> {t.photo.downloadTemplate}
        </a>
      </div>

      {duplicatePage && (
        <div className="alert-banner warning">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{t.photo.duplicateTitle((slots.A.pageId ?? 0) + 1)}</strong>{' '}
            {t.photo.duplicateBody}
          </div>
        </div>
      )}

      {hasAnyLoaded && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="control-label">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={16} /> {t.photo.sensitivity}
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
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.78rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span>{t.photo.strictHint}</span>
            <span>{t.photo.sensitiveHint}</span>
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
                  {t.photo.photoSlot(idx + 1)}
                </strong>
                {s.status === 'ok' && s.pageId !== undefined && (
                  <span className="badge badge-ok">
                    <CheckCircle2 size={14} /> {t.photo.sheetBadge(s.pageId + 1, s.extractedCount)}
                  </span>
                )}
                {s.status === 'scanning' && (
                  <span className="badge badge-neutral">{t.photo.processing}</span>
                )}
                {s.status === 'needs_corners' && (
                  <span className="badge badge-warn">{t.photo.needsCorners}</span>
                )}
                {s.status === 'error' && <span className="badge badge-warn">{t.photo.error}</span>}
              </div>

              {s.status === 'idle' && (
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.45 }}>
                  {t.photo.idleBody}
                </p>
              )}

              {s.status === 'error' && (
                <div className="alert-banner warning">
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{s.errorMsg || t.photo.openError}</span>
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
                  <strong>{t.photo.emptyLetters(s.emptyChars.length)}</strong>{' '}
                  {s.emptyChars.slice(0, 12).join(' ')}
                  {s.emptyChars.length > 12 ? '…' : ''}
                  {t.photo.emptyLettersHint}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={15} />{' '}
                  {s.status === 'idle' ? t.photo.choosePhoto : t.photo.changePhoto}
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
                  <Camera size={15} /> {t.photo.camera}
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
                    <Move size={15} /> {t.photo.corners}
                  </button>
                )}

                {s.status === 'ok' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRotateSlot(slotId)}
                      title={t.photo.rotateTitle}
                    >
                      <RotateCw size={15} /> {t.photo.rotate}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOverridePage(slotId, s.pageId === 0 ? 1 : 0)}
                    >
                      {t.photo.switchSheet(s.pageId === 0 ? 2 : 1)}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveSlot(slotId)}
                      title={t.photo.removePhotoTitle}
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
