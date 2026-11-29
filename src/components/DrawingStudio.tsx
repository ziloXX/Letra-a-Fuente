import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  ImageIcon,
  PenTool,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CELL_BM_H,
  CELL_BM_W,
  GLYPH_BLOCK_IDS,
  GUIDES_RATIO,
  findCellSpec,
  getTemplateLayout,
  type CellSpec,
  type GlyphBlockId,
} from '../core/layout';
import type { GlyphBitmap } from '../core/sheetScanner';
import {
  buildStrokePolygon,
  rasterizeGlyph,
  resampleBaseLayer,
  strokeOutlineToSvgPath,
  type DrawnStroke,
  type StrokePoint,
} from '../core/strokeRaster';
import { useI18n } from '../i18n';

interface DrawingStudioProps {
  cells: Record<string, GlyphBitmap>;
  strokesByCell: Record<string, DrawnStroke[]>;
  /** Letra original de la foto sobre la que se dibujó, por celda. */
  photoBases: Record<string, GlyphBitmap>;
  initialCellId?: string;
  onSaveCell: (
    cellId: string,
    bitmap: GlyphBitmap | null,
    strokes: DrawnStroke[],
    base: GlyphBitmap | null,
  ) => void;
  onClearCell: (cellId: string) => void;
  isModal?: boolean;
  onCloseModal?: () => void;
}

const PEN_PRESETS = [
  { id: 'thin', size: 6 },
  { id: 'medium', size: 10 },
  { id: 'bold', size: 15 },
] as const;

const INK = '#1b2a5b';
const CANVAS_SCALE = 2;

const TEXT_FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** Campos donde se escribe: ahí Ctrl+Z deshace el texto, no el dibujo. */
function isTextField(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(TEXT_FIELDS));
}

/** Elementos donde las flechas tienen su propio significado. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(`${TEXT_FIELDS}, button, a[href]`));
}

function strokeToPath(st: DrawnStroke): { d: string; isEraser: boolean } {
  return {
    d: strokeOutlineToSvgPath(buildStrokePolygon(st, CELL_BM_W, CELL_BM_H)),
    isEraser: Boolean(st.isEraser),
  };
}

function baseLayerCanvas(base: GlyphBitmap | null): HTMLCanvasElement | null {
  if (!base || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = CELL_BM_W;
  canvas.height = CELL_BM_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const layer = resampleBaseLayer(base, CELL_BM_W, CELL_BM_H);
  const img = ctx.createImageData(CELL_BM_W, CELL_BM_H);
  for (let i = 0; i < layer.length; i++) {
    if (!layer[i]) continue;
    const j = i * 4;
    img.data[j] = 27;
    img.data[j + 1] = 42;
    img.data[j + 2] = 91;
    img.data[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function DrawingStudio({
  cells,
  strokesByCell,
  photoBases,
  initialCellId,
  onSaveCell,
  onClearCell,
  isModal = false,
  onCloseModal,
}: DrawingStudioProps) {
  const { locale, t } = useI18n();
  const layout = getTemplateLayout(locale);
  const initialSpec: CellSpec =
    (initialCellId && findCellSpec(initialCellId, locale)) || layout.allCells[0];
  const [blockId, setBlockId] = useState<GlyphBlockId>(initialSpec.block);
  const [activeCellId, setActiveCellId] = useState<string>(initialSpec.id);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penSize, setPenSize] = useState<number>(10);
  const [showGhost, setShowGhost] = useState<boolean>(true);
  const liveStrokeRef = useRef<DrawnStroke | null>(null);
  const [liveTick, setLiveTick] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const activePointerType = useRef<string | null>(null);

  useEffect(() => {
    if (!initialCellId) return;
    const spec = findCellSpec(initialCellId, locale);
    if (spec) {
      setActiveCellId(spec.id);
      setBlockId(spec.block);
    }
  }, [initialCellId, locale]);

  const blockCells = layout.cellsByBlock[blockId];
  const activeCell: CellSpec = findCellSpec(activeCellId, locale) ?? blockCells[0];

  // Al cambiar de idioma la letra elegida puede no existir en la plantilla nueva:
  // se pasa a la primera del bloque para que Anterior/Siguiente sigan funcionando
  const activeInBlock = blockCells.some((c) => c.id === activeCellId);
  useEffect(() => {
    if (!isModal && !activeInBlock) setActiveCellId(blockCells[0].id);
  }, [isModal, activeInBlock, blockCells]);

  const currentStrokes = useMemo(
    () => strokesByCell[activeCell.id] ?? [],
    [strokesByCell, activeCell.id],
  );
  const existingBitmap = cells[activeCell.id];

  // Capa de foto: la guardada al empezar a retocar, o la letra de foto todavía intacta
  const storedBase = photoBases[activeCell.id] ?? null;
  const base: GlyphBitmap | null =
    storedBase ??
    (existingBitmap && existingBitmap.source === 'photo' && currentStrokes.length === 0
      ? existingBitmap
      : null);
  const baseCanvas = useMemo(() => baseLayerCanvas(base), [base]);

  const clearLive = () => {
    liveStrokeRef.current = null;
    activePointerId.current = null;
    activePointerType.current = null;
    setLiveTick((n) => n + 1);
  };

  const selectCell = (id: string) => {
    setActiveCellId(id);
    clearLive();
  };

  const selectBlock = (nextBlock: GlyphBlockId) => {
    setBlockId(nextBlock);
    const list = layout.cellsByBlock[nextBlock];
    selectCell((list.find((c) => !cells[c.id]) ?? list[0]).id);
  };

  const stepCell = useCallback(
    (delta: number) => {
      const idx = blockCells.findIndex((c) => c.id === activeCell.id);
      const nextIdx = idx === -1 ? 0 : (idx + delta + blockCells.length) % blockCells.length;
      setActiveCellId(blockCells[nextIdx].id);
      liveStrokeRef.current = null;
      setLiveTick((n) => n + 1);
    },
    [blockCells, activeCell.id],
  );

  const commitStrokes = useCallback(
    (nextStrokes: DrawnStroke[]) => {
      if (nextStrokes.length === 0 && base) {
        // Sin trazos propios vuelve la letra de la foto tal cual estaba
        onSaveCell(activeCell.id, base, [], null);
        return;
      }
      const bm = rasterizeGlyph(nextStrokes, base, CELL_BM_W, CELL_BM_H);
      onSaveCell(activeCell.id, bm, nextStrokes, base);
    },
    [activeCell.id, base, onSaveCell],
  );

  const handleUndo = useCallback(() => {
    if (currentStrokes.length === 0) return;
    commitStrokes(currentStrokes.slice(0, -1));
  }, [currentStrokes, commitStrokes]);

  const handleRestoreOriginal = () => {
    if (!storedBase) return;
    onSaveCell(activeCell.id, storedBase, [], null);
    clearLive();
  };

  const handleClear = () => {
    onClearCell(activeCell.id);
    clearLive();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const root = rootRef.current;
      const target = e.target;
      const inStudio = target === document.body || (target instanceof Node && Boolean(root?.contains(target)));
      if (!inStudio) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
        // Tras tocar un botón (Goma, Grosor…) el foco queda en él y el atajo tiene que seguir andando
        if (isTextField(target)) return;
        e.preventDefault();
        handleUndo();
        return;
      }
      // En la ventana de una sola letra no hay otras letras a las que pasar
      if (isModal || isInteractiveTarget(target)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepCell(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCell(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, stepCell, isModal]);

  const toNormalizedPoint = (
    ev: { clientX: number; clientY: number; pressure: number; pointerType: string },
    rect: DOMRect,
  ): StrokePoint => {
    const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
    const hasRealPressure = ev.pointerType === 'pen' && ev.pressure > 0 && ev.pressure !== 0.5;
    return [x, y, hasRealPressure ? ev.pressure : 0.5];
  };

  const canErase = currentStrokes.length > 0 || Boolean(base);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (activePointerId.current !== null) {
      // Mientras se dibuja, un segundo dedo o la palma apoyada no tocan el trazo en curso.
      // Solo el lápiz tiene prioridad: si la palma llegó primero, su marca se descarta.
      e.preventDefault();
      if (e.pointerType !== 'pen' || activePointerType.current === 'pen') return;
      const palmId = activePointerId.current;
      if (e.currentTarget.hasPointerCapture?.(palmId)) e.currentTarget.releasePointerCapture(palmId);
      clearLive();
    }
    if (tool === 'eraser' && !canErase) return;
    e.preventDefault();
    // preventDefault evita que el lienzo tome el foco: se suelta el botón que lo tenía
    // para que los atajos de teclado (Ctrl+Z, flechas) vuelvan a funcionar enseguida
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== e.currentTarget && focused !== document.body) {
      focused.blur();
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    activePointerId.current = e.pointerId;
    activePointerType.current = e.pointerType;
    const rect = e.currentTarget.getBoundingClientRect();
    liveStrokeRef.current = {
      points: [toNormalizedPoint(e, rect)],
      size: tool === 'eraser' ? Math.max(20, penSize * 2.2) : penSize,
      isEraser: tool === 'eraser',
      simulatePressure: e.pointerType !== 'pen',
    };
    setLiveTick((n) => n + 1);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const live = liveStrokeRef.current;
    if (activePointerId.current !== e.pointerId || !live) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const native = e.nativeEvent;
    const events = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [];
    for (const ev of events.length > 0 ? events : [native]) {
      live.points.push(toNormalizedPoint(ev, rect));
    }
    setLiveTick((n) => n + 1);
  };

  const finishStroke = (e: PointerEvent<HTMLCanvasElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    activePointerType.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const live = liveStrokeRef.current;
    liveStrokeRef.current = null;
    setLiveTick((n) => n + 1);
    if (!live) return;
    const first = live.points[0];
    const points =
      live.points.length === 1 ? [first, [first[0] + 0.002, first[1] + 0.002, first[2]] as StrokePoint] : live.points;
    commitStrokes([...currentStrokes, { ...live, points }]);
  };

  /**
   * El sistema cortó el trazo (palma apoyada, gesto, llamada) o el lienzo dejó de recibir ese
   * dedo sin que se levantara: se descarta sin guardar y el lienzo queda listo para el próximo.
   */
  const cancelStroke = (e: PointerEvent<HTMLCanvasElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    clearLive();
  };

  // Los trazos ya guardados se calculan una sola vez; mientras se dibuja solo cambia el trazo en curso
  const committedPaths = useMemo(() => currentStrokes.map(strokeToPath), [currentStrokes]);
  const livePath = useMemo(() => {
    const live = liveStrokeRef.current;
    return live ? strokeToPath(live) : null;
    // liveTick avisa cada punto nuevo del trazo en curso, que vive en una ref
  }, [liveTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    if (baseCanvas) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(baseCanvas, 0, 0, canvas.width, canvas.height);
    }
    ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
    for (const p of livePath ? [...committedPaths, livePath] : committedPaths) {
      if (!p.d) continue;
      ctx.globalCompositeOperation = p.isEraser ? 'destination-out' : 'source-over';
      ctx.fillStyle = p.isEraser ? '#000' : INK;
      ctx.fill(new Path2D(p.d), 'nonzero');
    }
    ctx.restore();
  }, [committedPaths, livePath, baseCanvas]);

  const capY = GUIDES_RATIO.cap * CELL_BM_H;
  const midY = GUIDES_RATIO.mid * CELL_BM_H;
  const baseY = GUIDES_RATIO.base * CELL_BM_H;

  return (
    <div className="draw-studio" ref={rootRef}>
      {isModal && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
              {t.draw.modalTitle(activeCell.label)}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {t.draw.modalSubtitle}
            </p>
          </div>
          {onCloseModal && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCloseModal}>
              <X size={16} aria-hidden="true" /> {t.draw.close}
            </button>
          )}
        </div>
      )}

      {!isModal && (
        <div className="block-pills" role="group" aria-label={t.draw.blocksAria}>
          {GLYPH_BLOCK_IDS.map((id) => {
            const list = layout.cellsByBlock[id];
            const done = list.filter((c) => Boolean(cells[c.id])).length;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={blockId === id}
                className={`block-pill ${blockId === id ? 'active' : ''}`}
                onClick={() => selectBlock(id)}
              >
                <strong>{t.blocks[id].title}</strong>
                <span>{t.draw.blockReady(done, list.length)}</span>
              </button>
            );
          })}
        </div>
      )}

      {!isModal && (
        <div className="char-strip" role="group" aria-label={t.draw.charsAria}>
          {blockCells.map((c) => {
            const hasGlyph = Boolean(cells[c.id]);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === activeCell.id}
                className={`char-chip ${hasGlyph ? 'done' : ''} ${c.id === activeCell.id ? 'active' : ''}`}
                onClick={() => selectCell(c.id)}
                title={c.label}
              >
                {c.char}
              </button>
            );
          })}
        </div>
      )}

      <div className="draw-card">
        <div className="pad-frame">
          <div className="pad-char-badge" aria-hidden="true">
            {activeCell.label}
          </div>

          <svg
            className="pad-svg"
            viewBox={`0 0 ${CELL_BM_W} ${CELL_BM_H}`}
            style={{ pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <line x1={12} y1={capY} x2={CELL_BM_W - 12} y2={capY} stroke="#d7cfbf" strokeWidth={1.2} />
            <line
              x1={12}
              y1={midY}
              x2={CELL_BM_W - 12}
              y2={midY}
              stroke="#c6beb0"
              strokeWidth={1.2}
              strokeDasharray="4 6"
            />
            <line x1={12} y1={baseY} x2={CELL_BM_W - 12} y2={baseY} stroke="#8ea9d9" strokeWidth={2} />

            {showGhost && (
              <text
                x={CELL_BM_W / 2}
                y={baseY}
                textAnchor="middle"
                fill="rgba(27, 42, 91, 0.09)"
                fontFamily="Georgia, serif"
                fontSize={Math.round((baseY - capY) * 1.32)}
              >
                {activeCell.char}
              </text>
            )}
          </svg>

          <canvas
            ref={canvasRef}
            className="pad-canvas"
            width={CELL_BM_W * CANVAS_SCALE}
            height={CELL_BM_H * CANVAS_SCALE}
            role="img"
            aria-label={t.draw.padAria(activeCell.label)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={cancelStroke}
            onLostPointerCapture={cancelStroke}
          />
        </div>

        <div className="draw-sidebar card">
          {base && (
            <p className="photo-layer-hint">
              <ImageIcon size={15} aria-hidden="true" /> {t.draw.photoLayerHint}
            </p>
          )}

          <div>
            <div className="sidebar-label">{t.draw.toolSection}</div>
            <div className="tool-row">
              <button
                type="button"
                aria-pressed={tool === 'pen'}
                className={`btn btn-sm ${tool === 'pen' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTool('pen')}
              >
                <PenTool size={15} aria-hidden="true" /> {t.draw.pen}
              </button>
              <button
                type="button"
                aria-pressed={tool === 'eraser'}
                className={`btn btn-sm ${tool === 'eraser' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTool('eraser')}
              >
                <Eraser size={15} aria-hidden="true" /> {t.draw.eraser}
              </button>
              <button
                type="button"
                aria-pressed={showGhost}
                className="btn btn-sm btn-secondary"
                onClick={() => setShowGhost((g) => !g)}
              >
                {showGhost ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
                {showGhost ? t.draw.hideGuide : t.draw.showGuide}
              </button>
            </div>
          </div>

          <div>
            <div className="sidebar-label">{t.draw.sizeSection}</div>
            <div className="tool-row">
              {PEN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={penSize === p.size}
                  className={`btn btn-sm ${penSize === p.size ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setPenSize(p.size);
                    setTool('pen');
                  }}
                >
                  {t.draw.sizes[p.id]}
                </button>
              ))}
            </div>
          </div>

          <div className="tool-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleUndo}
              disabled={currentStrokes.length === 0}
            >
              <Undo2 size={15} aria-hidden="true" /> {t.draw.undo}
            </button>
            {storedBase && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleRestoreOriginal}>
                <ImageIcon size={15} aria-hidden="true" /> {t.draw.restoreOriginal}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleClear}
              disabled={currentStrokes.length === 0 && !existingBitmap}
            >
              <Trash2 size={15} aria-hidden="true" /> {t.draw.clearLetter}
            </button>
          </div>

          <div className="tip-box">
            <strong>{t.draw.tipLabel}</strong> {t.draw.tipBody}
          </div>

          {!isModal && (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 4 }}>
              <button type="button" className="btn btn-secondary" onClick={() => stepCell(-1)}>
                <ChevronLeft size={17} aria-hidden="true" /> {t.draw.prev}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => stepCell(1)}>
                {t.draw.next} <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
