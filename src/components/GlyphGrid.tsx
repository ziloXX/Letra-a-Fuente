import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  GLYPH_BLOCK_IDS,
  GUIDES_RATIO,
  findCellSpec,
  getTemplateLayout,
  type CellSpec,
} from '../core/layout';
import type { GlyphBitmap } from '../core/sheetScanner';
import { useI18n } from '../i18n';

interface GlyphGridProps {
  cells: Record<string, GlyphBitmap>;
  photoBases: Record<string, GlyphBitmap>;
  onEditCell: (cellId: string) => void;
  onDeleteCell: (cellId: string) => void;
  /** Borrado en bloque (pide confirmación arriba). */
  onDeleteCells: (cellIds: string[]) => void;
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

  return <canvas ref={ref} aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }} />;
}

interface TileProps {
  spec: CellSpec;
  bitmap?: GlyphBitmap;
  edited: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function GlyphTile({ spec, bitmap, edited, onEdit, onDelete }: TileProps) {
  const { t } = useI18n();
  const badge = bitmap
    ? edited
      ? t.grid.editedBadge
      : bitmap.source === 'photo'
        ? t.grid.photoBadge
        : t.grid.drawnBadge
    : null;

  return (
    <div className={`glyph-tile ${bitmap ? 'has-clear' : 'empty'}`}>
      <button type="button" className="tile-main" onClick={onEdit} aria-label={t.grid.editAria(spec.label)}>
        <span className="tile-top">
          <span>{spec.label}</span>
          {badge && <span className="tile-source">{badge}</span>}
        </span>
        <span className="tile-canvas-wrap">
          {bitmap ? (
            <BitmapThumb bitmap={bitmap} />
          ) : (
            <span className="tile-placeholder" aria-hidden="true">
              {spec.char}
            </span>
          )}
        </span>
      </button>

      {bitmap && (
        <button
          type="button"
          className="tile-clear-btn"
          title={t.grid.deleteAria(spec.label)}
          aria-label={t.grid.deleteAria(spec.label)}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function GlyphGrid({ cells, photoBases, onEditCell, onDeleteCell, onDeleteCells }: GlyphGridProps) {
  const { locale, t } = useI18n();
  const [filter, setFilter] = useState<FilterMode>('all');
  const layout = getTemplateLayout(locale);

  const totalFilled = layout.allCells.filter((c) => Boolean(cells[c.id])).length;
  const totalMissing = layout.allCells.length - totalFilled;

  const otherLanguage = Object.keys(cells)
    .filter((id) => !layout.cellById[id])
    .map((id) => findCellSpec(id, locale))
    .filter((spec): spec is CellSpec => spec !== null);

  const filterList = (list: readonly CellSpec[]) =>
    filter === 'missing' ? list.filter((c) => !cells[c.id]) : list;

  const visibleBlocks =
    filter === 'variants'
      ? GLYPH_BLOCK_IDS.filter((id) => id === 'lower-a' || id === 'lower-b')
      : GLYPH_BLOCK_IDS;

  const filters: Array<[FilterMode, string]> = [
    ['all', t.grid.all(layout.allCells.length)],
    ['missing', t.grid.missing(totalMissing)],
    ['variants', t.grid.twoVersions],
  ];

  const renderTile = (spec: CellSpec) => (
    <GlyphTile
      key={spec.id}
      spec={spec}
      bitmap={cells[spec.id]}
      edited={Boolean(photoBases[spec.id])}
      onEdit={() => onEditCell(spec.id)}
      onDelete={() => onDeleteCell(spec.id)}
    />
  );

  return (
    <div>
      <div className="grid-toolbar">
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>{t.grid.title}</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>{t.grid.subtitle}</p>
        </div>

        <div className="segmented" role="group" aria-label={t.grid.filterAria}>
          {filters.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={filter === id ? 'active' : ''}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleBlocks.map((blockId) => {
        const raw = layout.cellsByBlock[blockId];
        const list = filterList(raw);
        if (list.length === 0) return null;
        const doneInBlock = raw.filter((c) => Boolean(cells[c.id])).length;

        return (
          <section key={blockId} className="glyph-section">
            <div className="glyph-section-head">
              <h3>{t.blocks[blockId].title}</h3>
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                {t.grid.blockDone(doneInBlock, raw.length)}
              </span>
            </div>
            <div className="glyph-tiles">{list.map(renderTile)}</div>
          </section>
        );
      })}

      {filter === 'all' && otherLanguage.length > 0 && (
        <section className="glyph-section other-language">
          <div className="glyph-section-head">
            <div>
              <h3>{t.grid.otherTitle}</h3>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                {t.grid.otherBody(otherLanguage.length)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onDeleteCells(otherLanguage.map((s) => s.id))}
            >
              <Trash2 size={15} aria-hidden="true" /> {t.grid.otherDeleteAll}
            </button>
          </div>
          <div className="glyph-tiles">{otherLanguage.map(renderTile)}</div>
        </section>
      )}
    </div>
  );
}
