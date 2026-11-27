import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  PenTool,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  ALL_CELLS,
  CELLS_BY_BLOCK,
  CELL_BM_H,
  CELL_BM_W,
  CELL_BY_ID,
  GLYPH_BLOCKS,
  GUIDES_RATIO,
  type GlyphBlockId,
} from '../core/layout';
import type { GlyphBitmap } from '../core/sheetScanner';
import {
  buildStrokePolygon,
  rasterizeStrokesToBitmap,
  strokeOutlineToSvgPath,
  type DrawnStroke,
  type StrokePoint,
} from '../core/strokeRaster';

interface DrawingStudioProps {
  cells: Record<string, GlyphBitmap>;
  strokesByCell: Record<string, DrawnStroke[]>;
  initialCellId?: string;
  onSaveCell: (cellId: string, bitmap: GlyphBitmap | null, strokes: DrawnStroke[]) => void;
  isModal?: boolean;
  onCloseModal?: () => void;
}

const PEN_PRESETS = [
  { id: 'thin', label: 'Fino', size: 6 },
  { id: 'medium', label: 'Medio', size: 10 },
  { id: 'bold', label: 'Grueso', size: 15 },
] as const;

export function DrawingStudio({
  cells,
  strokesByCell,
  initialCellId,
  onSaveCell,
  isModal = false,
  onCloseModal,
}: DrawingStudioProps) {
  const initialSpec = (initialCellId && CELL_BY_ID[initialCellId]) || ALL_CELLS[0];
  const [blockId, setBlockId] = useState<GlyphBlockId>(initialSpec.block);
  const [activeCellId, setActiveCellId] = useState<string>(initialSpec.id);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [penSize, setPenSize] = useState<number>(10);
  const [showGhost, setShowGhost] = useState<boolean>(true);
  const [liveStroke, setLiveStroke] = useState<DrawnStroke | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerId = useRef<number | null>(null);

  useEffect(() => {
    if (initialCellId && CELL_BY_ID[initialCellId]) {
      setActiveCellId(initialCellId);
      setBlockId(CELL_BY_ID[initialCellId].block);
    }
  }, [initialCellId]);

  const blockCells = CELLS_BY_BLOCK[blockId];
  const activeCell = CELL_BY_ID[activeCellId] ?? blockCells[0];
  const currentStrokes = strokesByCell[activeCell.id] ?? [];
  const existingBitmap = cells[activeCell.id];

  // Si la celda vino de una foto y no tiene trazos vectoriales previos, mostramos su bitmap como fondo editable
  const photoBackdropUrl = useMemo(() => {
    if (!existingBitmap || currentStrokes.length > 0 || existingBitmap.source !== 'photo') {
      return null;
    }
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = existingBitmap.width;
    canvas.height = existingBitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(existingBitmap.width, existingBitmap.height);
    for (let i = 0; i < existingBitmap.data.length; i++) {
      if (existingBitmap.data[i]) {
        const j = i * 4;
        img.data[j] = 27;
        img.data[j + 1] = 42;
        img.data[j + 2] = 91;
        img.data[j + 3] = 75;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
  }, [existingBitmap, currentStrokes.length]);

  const selectBlock = (nextBlock: GlyphBlockId) => {
    setBlockId(nextBlock);
    const list = CELLS_BY_BLOCK[nextBlock];
    const firstEmpty = list.find((c) => !cells[c.id]) ?? list[0];
    setActiveCellId(firstEmpty.id);
    setLiveStroke(null);
  };

  const stepCell = useCallback(
    (delta: number) => {
      const idx = blockCells.findIndex((c) => c.id === activeCell.id);
      const nextIdx = (idx + delta + blockCells.length) % blockCells.length;
      setActiveCellId(blockCells[nextIdx].id);
      setLiveStroke(null);
    },
    [blockCells, activeCell.id],
  );

  const commitStrokes = useCallback(
    (nextStrokes: DrawnStroke[]) => {
      const bm = rasterizeStrokesToBitmap(nextStrokes, CELL_BM_W, CELL_BM_H);
      onSaveCell(activeCell.id, bm, nextStrokes);
    },
    [activeCell.id, onSaveCell],
  );

  const handleUndo = useCallback(() => {
    if (currentStrokes.length === 0) return;
    commitStrokes(currentStrokes.slice(0, -1));
  }, [currentStrokes, commitStrokes]);

  const handleClear = useCallback(() => {
    onSaveCell(activeCell.id, null, []);
    setLiveStroke(null);
  }, [activeCell.id, onSaveCell]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepCell(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepCell(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, stepCell]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const hasRealPressure = e.pointerType === 'pen' && e.pressure > 0 && e.pressure !== 0.5;
    const p = hasRealPressure ? e.pressure : 0.5;
    return [x, y, p];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (tool === 'eraser' && currentStrokes.length === 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    const pt = toNormalizedPoint(e);
    const hasPen = e.pointerType === 'pen';
    setLiveStroke({
      points: [pt],
      size: tool === 'eraser' ? Math.max(20, penSize * 2.2) : penSize,
      isEraser: tool === 'eraser',
      simulatePressure: !hasPen,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    const pt = toNormalizedPoint(e);
    setLiveStroke((prev) => (prev ? { ...prev, points: [...prev.points, pt] } : prev));
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!liveStroke) return;
    // Un punto aislado (p. ej. el punto de la i/j o un punto final) necesita un mínimo desplazamiento para rasterizarse bien
    const pts =
      liveStroke.points.length === 1
        ? [liveStroke.points[0], [liveStroke.points[0][0] + 0.002, liveStroke.points[0][1] + 0.002, liveStroke.points[0][2]] as StrokePoint]
        : liveStroke.points;
    const completed = { ...liveStroke, points: pts };
    setLiveStroke(null);
    commitStrokes([...currentStrokes, completed]);
  };

  const renderedPaths = useMemo(() => {
    const all = liveStroke ? [...currentStrokes, liveStroke] : currentStrokes;
    return all.map((st, idx) => {
      const poly = buildStrokePolygon(st, CELL_BM_W, CELL_BM_H);
      return {
        key: idx,
        d: strokeOutlineToSvgPath(poly),
        isEraser: Boolean(st.isEraser),
      };
    });
  }, [currentStrokes, liveStroke]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(2, 2);
    for (const p of renderedPaths) {
      if (!p.d) continue;
      if (p.isEraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = '#000';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#1b2a5b';
      }
      ctx.fill(new Path2D(p.d), 'nonzero');
    }
    ctx.restore();
  }, [renderedPaths]);

  const capY = GUIDES_RATIO.cap * CELL_BM_H;
  const midY = GUIDES_RATIO.mid * CELL_BM_H;
  const baseY = GUIDES_RATIO.base * CELL_BM_H;

  return (
    <div className="draw-studio">
      {isModal && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
              Editar letra: {activeCell.label}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Dibujá encima con dedo, lápiz o mouse. Se guarda automáticamente.
            </p>
          </div>
          {onCloseModal && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCloseModal}>
              <X size={16} /> Cerrar
            </button>
          )}
        </div>
      )}

      {!isModal && (
        <div className="block-pills" role="tablist" aria-label="Bloques de caracteres">
          {GLYPH_BLOCKS.map((b) => {
            const list = CELLS_BY_BLOCK[b.id];
            const done = list.filter((c) => Boolean(cells[c.id])).length;
            return (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={blockId === b.id}
                className={`block-pill ${blockId === b.id ? 'active' : ''}`}
                onClick={() => selectBlock(b.id)}
              >
                <strong>{b.title}</strong>
                <span>
                  {done} / {list.length} listas
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!isModal && (
        <div className="char-strip" aria-label="Caracteres del bloque">
          {blockCells.map((c) => {
            const hasGlyph = Boolean(cells[c.id]);
            return (
              <button
                key={c.id}
                type="button"
                className={`char-chip ${hasGlyph ? 'done' : ''} ${c.id === activeCell.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveCellId(c.id);
                  setLiveStroke(null);
                }}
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
          {photoBackdropUrl && (
            <img
              src={photoBackdropUrl}
              alt=""
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
              }}
            />
          )}

          <div className="pad-char-badge">{activeCell.label}</div>

          {/* Capa inferior fija: líneas guía y letra de referencia */}
          <svg
            className="pad-svg"
            viewBox={`0 0 ${CELL_BM_W} ${CELL_BM_H}`}
            style={{ pointerEvents: 'none' }}
          >
            {/* Guías de la plantilla */}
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

          {/* Capa superior transparente para los trazos del usuario (la goma solo recorta tinta) */}
          <canvas
            ref={canvasRef}
            className="pad-canvas"
            width={CELL_BM_W * 2}
            height={CELL_BM_H * 2}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
          />
        </div>

        <div className="draw-sidebar card">
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
              HERRAMIENTA Y TRAZO
            </div>
            <div className="tool-row">
              <button
                type="button"
                className={`btn btn-sm ${tool === 'pen' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTool('pen')}
              >
                <PenTool size={15} /> Birome
              </button>
              <button
                type="button"
                className={`btn btn-sm ${tool === 'eraser' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTool('eraser')}
              >
                <Eraser size={15} /> Goma
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setShowGhost((g) => !g)}
              >
                {showGhost ? <Eye size={15} /> : <EyeOff size={15} />}
                {showGhost ? 'Ocultar guía' : 'Ver guía'}
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
              GROSOR DE PUNTA
            </div>
            <div className="tool-row">
              {PEN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`btn btn-sm ${penSize === p.size ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    setPenSize(p.size);
                    setTool('pen');
                  }}
                >
                  {p.label}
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
              <Undo2 size={15} /> Deshacer
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleClear}
              disabled={currentStrokes.length === 0 && !existingBitmap}
            >
              <Trash2 size={15} /> Borrar letra
            </button>
          </div>

          <div
            style={{
              padding: '10px 12px',
              background: 'var(--surface-alt)',
              borderRadius: '10px',
              fontSize: '0.83rem',
              color: 'var(--ink-muted)',
              lineHeight: 1.45,
            }}
          >
            <strong>Tip:</strong> apoyá la base de cada letra en la línea azul. Minúsculas hasta la
            línea punteada; mayúsculas hasta la línea superior. Si dibujás con lápiz táctil, la
            presión cambia el grosor del trazo.
          </div>

          {!isModal && (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 4 }}>
              <button type="button" className="btn btn-secondary" onClick={() => stepCell(-1)}>
                <ChevronLeft size={17} /> Anterior
              </button>
              <button type="button" className="btn btn-primary" onClick={() => stepCell(1)}>
                Siguiente <ChevronRight size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
