import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  ALL_CELLS,
  CELLS_BY_BLOCK,
  GLYPH_BLOCKS,
  GUIDES_RATIO,
  type CellSpec,
} from '../core/layout';
import type { GlyphBitmap } from '../core/sheetScanner';

interface GlyphGridProps {
  cells: Record<string, GlyphBitmap>;
  onEditCell: (cellId: string) => void;
  onDeleteCell: (cellId: string) => void;
}

type FilterMode = 'all' | 'missing' | 'variants';

function BitmapThumb({ bitmap }: { bitmap: GlyphBitmap }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = 160;
    const ch = 174;
    canvas.width = cw;
    canvas.height = ch;

    ctx.clearRect(0, 0, cw, ch);

    // Guías reales de la celda alineadas al bitmap
    const baseY = (bitmap.basePx / Math.max(1, bitmap.height)) * ch;
    const capY = GUIDES_RATIO.cap * ch;
    const midY = GUIDES_RATIO.mid * ch;

    ctx.strokeStyle = '#e6dfd2';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, capY);
    ctx.lineTo(cw - 8, capY);
    ctx.stroke();

    ctx.strokeStyle = '#d4ccbd';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(8, midY);
    ctx.lineTo(cw - 8, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#b4c7e7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, baseY);
    ctx.lineTo(cw - 8, baseY);
    ctx.stroke();

    // Tinta suavizada desde offscreen a la resolución de miniatura 2x
    const off = document.createElement('canvas');
    off.width = bitmap.width;
    off.height = bitmap.height;
    const octx = off.getContext('2d');
    if (!octx) return;

    const img = octx.createImageData(bitmap.width, bitmap.height);
    for (let i = 0; i < bitmap.data.length; i++) {
      if (bitmap.data[i]) {
        const j = i * 4;
        img.data[j] = 27;
        img.data[j + 1] = 42;
        img.data[j + 2] = 91;
        img.data[j + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, 0, 0, cw, ch);
  }, [bitmap]);

  return (
    <canvas
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
}

export function GlyphGrid({ cells, onEditCell, onDeleteCell }: GlyphGridProps) {
  const [filter, setFilter] = useState<FilterMode>('all');

  const totalFilled = ALL_CELLS.filter((c) => Boolean(cells[c.id])).length;
  const totalMissing = ALL_CELLS.length - totalFilled;

  const filterList = (list: readonly CellSpec[]) => {
    if (filter === 'missing') return list.filter((c) => !cells[c.id]);
    return list;
  };

  const visibleBlocks =
    filter === 'variants'
      ? GLYPH_BLOCKS.filter((b) => b.id === 'lower-a' || b.id === 'lower-b')
      : GLYPH_BLOCKS;

  return (
    <div>
      <div className="grid-toolbar">
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
            Grilla de letras
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            Tocá cualquier letra para dibujarla o corregirla sin volver a imprimir la hoja.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Filtrar letras">
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            Todas ({ALL_CELLS.length})
          </button>
          <button
            type="button"
            className={filter === 'missing' ? 'active' : ''}
            onClick={() => setFilter('missing')}
          >
            Faltantes ({totalMissing})
          </button>
          <button
            type="button"
            className={filter === 'variants' ? 'active' : ''}
            onClick={() => setFilter('variants')}
          >
            Dos versiones
          </button>
        </div>
      </div>

      {visibleBlocks.map((block) => {
        const raw = CELLS_BY_BLOCK[block.id];
        const list = filterList(raw);
        if (list.length === 0) return null;
        const doneInBlock = raw.filter((c) => Boolean(cells[c.id])).length;

        return (
          <section key={block.id} className="glyph-section">
            <div className="glyph-section-head">
              <h3>{block.title}</h3>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                {doneInBlock} / {raw.length} completas
              </span>
            </div>

            <div className="glyph-tiles">
              {list.map((spec) => {
                const bm = cells[spec.id];
                return (
                  <div
                    key={spec.id}
                    className={`glyph-tile ${bm ? '' : 'empty'}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => onEditCell(spec.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onEditCell(spec.id);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="tile-top">
                      <span>{spec.label}</span>
                      {bm && (
                        <span className="tile-source">
                          {bm.source === 'photo' ? 'Foto' : 'Dibujo'}
                        </span>
                      )}
                    </div>

                    <div className="tile-canvas-wrap">
                      {bm ? (
                        <BitmapThumb bitmap={bm} />
                      ) : (
                        <span style={{ fontSize: '1.5rem', color: '#c4baa8', fontFamily: 'Georgia, serif' }}>
                          {spec.char}
                        </span>
                      )}
                    </div>

                    {bm && (
                      <button
                        type="button"
                        className="tile-clear-btn"
                        title={`Borrar ${spec.label}`}
                        aria-label={`Borrar ${spec.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCell(spec.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
