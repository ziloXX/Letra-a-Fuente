import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  GLYPH_BLOCKS,
  GUIDES_RATIO,
  getTemplateLayout,
  type CellSpec,
} from '../core/layout';
import type { GlyphBitmap } from '../core/sheetScanner';
import { useI18n } from '../i18n';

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
  const { locale, t } = useI18n();
  const [filter, setFilter] = useState<FilterMode>('all');
  const layout = getTemplateLayout(locale);

  const totalFilled = layout.allCells.filter((c) => Boolean(cells[c.id])).length;
  const totalMissing = layout.allCells.length - totalFilled;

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
            {t.grid.title}
          </h2>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {t.grid.subtitle}
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label={t.grid.filterAria}>
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            {t.grid.all(layout.allCells.length)}
          </button>
          <button
            type="button"
            className={filter === 'missing' ? 'active' : ''}
            onClick={() => setFilter('missing')}
          >
            {t.grid.missing(totalMissing)}
          </button>
          <button
            type="button"
            className={filter === 'variants' ? 'active' : ''}
            onClick={() => setFilter('variants')}
          >
            {t.grid.twoVersions}
          </button>
        </div>
      </div>

      {visibleBlocks.map((block) => {
        const raw = layout.cellsByBlock[block.id];
        const list = filterList(raw);
        if (list.length === 0) return null;
        const doneInBlock = raw.filter((c) => Boolean(cells[c.id])).length;

        return (
          <section key={block.id} className="glyph-section">
            <div className="glyph-section-head">
              <h3>{t.blocks[block.id].title}</h3>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                {t.grid.blockDone(doneInBlock, raw.length)}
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
                          {bm.source === 'photo' ? t.grid.photoBadge : t.grid.drawnBadge}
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
                        title={t.grid.deleteAria(spec.label)}
                        aria-label={t.grid.deleteAria(spec.label)}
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
