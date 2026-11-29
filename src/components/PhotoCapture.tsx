import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Globe,
  HelpCircle,
  Move,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Point } from '../core/imageOps';
import { findCellSpec, type TemplateLocale } from '../core/layout';
import { INK_THRESHOLD_RANGE } from '../core/storage';
import {
  SLOT_IDS,
  type PhotoScanner,
  type PhotoSlotState,
  type Quad,
  type SlotId,
} from '../hooks/usePhotoScanner';
import { LOCALE_OPTIONS, useI18n } from '../i18n';
import { Modal } from './Modal';

interface PhotoCaptureProps {
  scanner: PhotoScanner;
  inkThreshold: number;
  onChangeThreshold: (v: number) => void;
  /** Quitar una foto; si no se indica, se quita sin poder deshacerlo. */
  onRemovePhoto?: (slotId: SlotId) => void;
}

const THRESHOLD_MIN = INK_THRESHOLD_RANGE.min;
/** Tope seguro: más arriba, las guías y letras grises de la plantilla cuentan como tinta. */
const THRESHOLD_MAX = INK_THRESHOLD_RANGE.max;
const THRESHOLD_DEBOUNCE_MS = 150;

function languageName(code: TemplateLocale): string {
  return LOCALE_OPTIONS.find((o) => o.code === code)?.nativeName ?? code;
}

function WarpedCanvas({ rgba, width, height }: { rgba: Uint8ClampedArray; width: number; height: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  }, [rgba, width, height]);
  return <canvas ref={ref} aria-hidden="true" />;
}

function CornerAdjustModal({
  slot,
  onCancel,
  onConfirm,
}: {
  slot: PhotoSlotState;
  onCancel: () => void;
  onConfirm: (corners: Quad) => void;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const hintId = useId();
  const [pts, setPts] = useState<Quad>(
    () =>
      slot.corners ?? [
        [slot.origWidth * 0.1, slot.origHeight * 0.08],
        [slot.origWidth * 0.9, slot.origHeight * 0.08],
        [slot.origWidth * 0.9, slot.origHeight * 0.92],
        [slot.origWidth * 0.1, slot.origHeight * 0.92],
      ],
  );
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  /** Dedo (o mouse) que arrastra la esquina: un segundo dedo a la vez no la mueve. */
  const dragPointerId = useRef<number | null>(null);

  const clamp = (p: Point): Point => [
    Math.max(0, Math.min(slot.origWidth, p[0])),
    Math.max(0, Math.min(slot.origHeight, p[1])),
  ];

  const movePoint = (idx: number, p: Point) => {
    setPts((prev) => {
      const next = [...prev] as Quad;
      next[idx] = clamp(p);
      return next;
    });
  };

  const clientToOrig = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    return [nx * slot.origWidth, ny * slot.origHeight];
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null || e.pointerId !== dragPointerId.current) return;
    e.preventDefault();
    movePoint(draggingIdx, clientToOrig(e.clientX, e.clientY));
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<SVGGElement>) => {
    const step = Math.max(1, Math.min(slot.origWidth, slot.origHeight) * 0.004) * (e.shiftKey ? 10 : 1);
    const delta: Record<string, Point> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = delta[e.key];
    if (!d) return;
    e.preventDefault();
    movePoint(idx, [pts[idx][0] + d[0], pts[idx][1] + d[1]]);
  };

  const stopDrag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== dragPointerId.current) return;
    dragPointerId.current = null;
    setDraggingIdx(null);
  };
  const rHandle = Math.max(14, Math.round(Math.min(slot.origWidth, slot.origHeight) * 0.022));

  return (
    <Modal
      onClose={onCancel}
      labelledBy={titleId}
      describedBy={hintId}
      backdropClassName="corner-editor-backdrop"
      panelClassName="corner-editor-modal"
      closeOnBackdrop={false}
    >
      <div>
        <h3 id={titleId} style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
          {t.photo.cornerModal.title}
        </h3>
        <p id={hintId} style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          {t.photo.cornerModal.subtitle} {t.photo.cornerModal.keyboardHint}
        </p>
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
            onLostPointerCapture={stopDrag}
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
                className="corner-handle"
                role="button"
                tabIndex={0}
                aria-label={t.photo.cornerModal.handleAria(t.photo.cornerModal.handleNames[idx])}
                aria-describedby={hintId}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onFocus={() => setFocusedIdx(idx)}
                onBlur={() => setFocusedIdx((f) => (f === idx ? null : f))}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragPointerId.current !== null) return;
                  dragPointerId.current = e.pointerId;
                  svgRef.current?.setPointerCapture?.(e.pointerId);
                  setDraggingIdx(idx);
                }}
              >
                <circle cx={p[0]} cy={p[1]} r={rHandle * 1.9} fill="transparent" />
                {focusedIdx === idx && (
                  <>
                    {/* Aro de foco azul con borde claro: se ve sobre papel blanco y sobre fondos oscuros */}
                    <circle
                      cx={p[0]}
                      cy={p[1]}
                      r={rHandle * 1.6}
                      fill="none"
                      stroke="#fffdf8"
                      strokeWidth={Math.max(6, rHandle * 0.55)}
                    />
                    <circle
                      cx={p[0]}
                      cy={p[1]}
                      r={rHandle * 1.6}
                      fill="none"
                      stroke="#2f5fd0"
                      strokeWidth={Math.max(3, rHandle * 0.3)}
                    />
                  </>
                )}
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
    </Modal>
  );
}

export function PhotoCapture({ scanner, inkThreshold, onChangeThreshold, onRemovePhoto }: PhotoCaptureProps) {
  const { locale, setLocale, t } = useI18n();
  const { slots } = scanner;
  const [editingCornerSlot, setEditingCornerSlot] = useState<SlotId | null>(null);
  const [sliderValue, setSliderValue] = useState(inkThreshold);
  const sliderId = useId();
  const sliderHintId = useId();

  // Abre el editor de esquinas apenas una foto lo necesita
  const prevStatus = useRef<Record<SlotId, PhotoSlotState['status']>>({
    A: slots.A.status,
    B: slots.B.status,
  });
  useEffect(() => {
    for (const id of SLOT_IDS) {
      if (slots[id].status === 'needs_corners' && prevStatus.current[id] !== 'needs_corners') {
        setEditingCornerSlot(id);
      }
      prevStatus.current[id] = slots[id].status;
    }
  }, [slots]);

  useEffect(() => {
    setSliderValue(inkThreshold);
  }, [inkThreshold]);

  // La sensibilidad se aplica un momento después de soltar el control; si antes se cambia
  // de pestaña, se aplica igual al salir para no perder el cambio
  const { rethreshold } = scanner;
  const applyThreshold = useRef<(v: number) => void>(() => {});
  applyThreshold.current = (v: number) => {
    onChangeThreshold(v);
    rethreshold(v);
  };
  const pendingThreshold = useRef<number | null>(null);
  useEffect(() => {
    if (sliderValue === inkThreshold) {
      pendingThreshold.current = null;
      return;
    }
    pendingThreshold.current = sliderValue;
    const timer = setTimeout(() => {
      pendingThreshold.current = null;
      applyThreshold.current(sliderValue);
    }, THRESHOLD_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [sliderValue, inkThreshold]);
  useEffect(
    () => () => {
      const pending = pendingThreshold.current;
      pendingThreshold.current = null;
      if (pending !== null) applyThreshold.current(pending);
    },
    [],
  );

  const okSlots = SLOT_IDS.map((id) => slots[id]).filter((s) => s.status === 'ok');
  const duplicatePage =
    okSlots.length === 2 && okSlots[0].pageId !== undefined && okSlots[0].pageId === okSlots[1].pageId;
  const hasAnyLoaded = okSlots.length > 0;
  const foreignLocales = Array.from(
    new Set(
      SLOT_IDS.map((id) => slots[id].page?.locale).filter(
        (loc): loc is TemplateLocale => Boolean(loc) && loc !== locale,
      ),
    ),
  );
  const plantillaUrl = `${import.meta.env.BASE_URL}templates/template-${locale}.pdf`;
  const sensitivityPct = Math.round(((sliderValue - THRESHOLD_MIN) / (THRESHOLD_MAX - THRESHOLD_MIN)) * 100);

  const emptyLabels = (s: PhotoSlotState) =>
    s.emptyCellIds.map((id) => findCellSpec(id, s.layoutLocale ?? locale)?.label ?? id);

  const fileInput = (slotId: SlotId, camera: boolean, label: string) => (
    <input
      type="file"
      accept={camera ? 'image/*' : 'image/*,.heic,.heif'}
      capture={camera ? 'environment' : undefined}
      className="visually-hidden-input"
      aria-label={label}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void scanner.loadFile(slotId, f);
        e.target.value = '';
      }}
    />
  );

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
          <span className="language-reminder">
            <Globe size={14} aria-hidden="true" /> {t.photo.languageReminder(languageName(locale))}
          </span>
        </div>
        <a className="btn btn-secondary btn-sm" href={plantillaUrl} download={t.defaults.templateFileName}>
          <Download size={15} aria-hidden="true" /> {t.photo.downloadTemplate}
        </a>
      </div>

      <div aria-live="polite" className="notice-stack">
        {foreignLocales.map((loc) => (
          <div key={loc} className="alert-banner warning" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Globe size={20} style={{ flexShrink: 0 }} aria-hidden="true" />
            <div style={{ flex: '1 1 260px' }}>
              <strong>{t.photo.otherLanguageTitle(languageName(loc))}</strong> {t.photo.otherLanguageBody}
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLocale(loc)}>
              {t.photo.switchAppLanguage(languageName(loc))}
            </button>
          </div>
        ))}

        {duplicatePage && (
          <div className="alert-banner warning">
            <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div>
              <strong>{t.photo.duplicateTitle((okSlots[0].pageId ?? 0) + 1)}</strong> {t.photo.duplicateBody}
            </div>
          </div>
        )}
      </div>

      {hasAnyLoaded && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="control-label">
            <label htmlFor={sliderId} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={16} aria-hidden="true" /> {t.photo.sensitivity}
            </label>
            <span className="val" aria-hidden="true">
              {sensitivityPct} %
            </span>
          </div>
          <input
            id={sliderId}
            type="range"
            min={THRESHOLD_MIN}
            max={THRESHOLD_MAX}
            step={0.01}
            value={sliderValue}
            aria-describedby={sliderHintId}
            aria-valuetext={`${sensitivityPct} %`}
            onChange={(e) => setSliderValue(parseFloat(e.target.value))}
          />
          <div
            id={sliderHintId}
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
        {SLOT_IDS.map((slotId, idx) => {
          const s = slots[slotId];
          const empty = s.status === 'ok' ? emptyLabels(s) : [];
          const slotName = t.photo.photoSlot(idx + 1);
          const chooseLabel = s.status === 'idle' ? t.photo.choosePhoto : t.photo.changePhoto;
          return (
            <div key={slotId} className={`photo-slot-card ${s.status === 'ok' ? 'loaded' : ''}`}>
              <div className="slot-header" aria-live="polite">
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--ink)' }}>
                  {slotName}
                </strong>
                {s.status === 'ok' && s.pageId !== undefined && (
                  <span className="badge badge-ok">
                    <CheckCircle2 size={14} aria-hidden="true" /> {t.photo.sheetBadge(s.pageId + 1, s.extractedCount)}
                  </span>
                )}
                {s.status === 'scanning' && <span className="badge badge-neutral">{t.photo.processing}</span>}
                {s.status === 'needs_corners' && <span className="badge badge-warn">{t.photo.needsCorners}</span>}
                {s.status === 'uncertain_page' && (
                  <span className="badge badge-warn">
                    <HelpCircle size={14} aria-hidden="true" /> {t.photo.uncertainBadge}
                  </span>
                )}
                {s.status === 'error' && <span className="badge badge-warn">{t.photo.error}</span>}
              </div>

              {s.status === 'idle' && (
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.45 }}>
                  {t.photo.idleBody}
                </p>
              )}

              {s.status === 'error' && (
                <div className="alert-banner warning" role="alert">
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span>{t.errors[s.errorCode ?? 'photo_open']}</span>
                </div>
              )}

              {s.status === 'uncertain_page' && (
                <div className="alert-banner warning" role="alert" style={{ flexDirection: 'column' }}>
                  <div>
                    <strong>{t.photo.uncertainTitle}</strong>{' '}
                    {s.page && !s.page.layoutOk ? t.photo.uncertainLayoutBody : t.photo.uncertainBody}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {([0, 1] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => scanner.setPage(slotId, p)}
                      >
                        {t.photo.pickSheet(p + 1)}
                      </button>
                    ))}
                  </div>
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

              {empty.length > 0 && (
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  <strong>{t.photo.emptyLetters(empty.length)}</strong> {empty.slice(0, 12).join(' ')}
                  {empty.length > 12 ? '…' : ''}
                  {t.photo.emptyLettersHint}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <label className="btn btn-primary btn-sm file-button">
                  <Upload size={15} aria-hidden="true" /> {chooseLabel}
                  {fileInput(slotId, false, t.photo.slotAction(chooseLabel, slotName))}
                </label>

                <label className="btn btn-secondary btn-sm file-button">
                  <Camera size={15} aria-hidden="true" /> {t.photo.camera}
                  {fileInput(slotId, true, t.photo.slotAction(t.photo.camera, slotName))}
                </label>

                {s.previewUrl && s.status !== 'scanning' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingCornerSlot(slotId)}
                  >
                    <Move size={15} aria-hidden="true" /> {t.photo.corners}
                  </button>
                )}

                {(s.status === 'ok' || s.status === 'uncertain_page') && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => scanner.rotate(slotId)}
                    title={t.photo.rotateTitle}
                  >
                    <RotateCw size={15} aria-hidden="true" /> {t.photo.rotate}
                  </button>
                )}

                {s.status === 'ok' && s.pageId !== undefined && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => scanner.setPage(slotId, s.pageId === 0 ? 1 : 0)}
                  >
                    {t.photo.switchSheet(s.pageId === 0 ? 2 : 1)}
                  </button>
                )}

                {s.status !== 'idle' && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => (onRemovePhoto ? onRemovePhoto(slotId) : scanner.remove(slotId))}
                    title={t.photo.removePhotoTitle}
                    aria-label={t.photo.slotAction(t.photo.removePhotoTitle, slotName)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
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
            scanner.confirmCorners(target, manualCorners);
          }}
        />
      )}
    </div>
  );
}
