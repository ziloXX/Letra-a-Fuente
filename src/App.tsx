import { useCallback, useEffect, useMemo, useState } from 'react';
import { Camera, PenTool, Sparkles } from 'lucide-react';
import { DrawingStudio } from './components/DrawingStudio';
import { ExportPanel } from './components/ExportPanel';
import { GlyphGrid } from './components/GlyphGrid';
import { Header, type AppTab } from './components/Header';
import { HomeHero } from './components/HomeHero';
import { PhotoCapture } from './components/PhotoCapture';
import { PreviewStudio } from './components/PreviewStudio';
import { buildDemoSample } from './core/demoSample';
import { buildFonts, type FontBuildResult } from './core/fontBuilder';
import { getTemplateLayout, migrateLegacyMap } from './core/layout';
import type { GlyphBitmap } from './core/sheetScanner';
import {
  DEFAULT_FONT_SETTINGS,
  clearProjectDb,
  loadProjectFromDb,
  saveProjectToDb,
  type FontSettings,
} from './core/storage';
import { rasterizeStrokesToBitmap, type DrawnStroke } from './core/strokeRaster';
import { TRANSLATIONS, useI18n } from './i18n';

const DEFAULT_FONT_NAMES = new Set(
  Object.values(TRANSLATIONS).map((tr) => tr.defaults.fontName),
);
const DEMO_FONT_NAMES = new Set(
  Object.values(TRANSLATIONS).map((tr) => tr.defaults.demoFontName),
);

export function App() {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [captureMode, setCaptureMode] = useState<'draw' | 'photo'>('draw');
  const [fontName, setFontName] = useState(t.defaults.fontName);
  const [settings, setSettings] = useState<FontSettings>(DEFAULT_FONT_SETTINGS);
  const [cells, setCells] = useState<Record<string, GlyphBitmap>>({});
  const [strokesByCell, setStrokesByCell] = useState<Record<string, DrawnStroke[]>>({});
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [fontResult, setFontResult] = useState<FontBuildResult | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);

  useEffect(() => {
    loadProjectFromDb().then((saved) => {
      if (saved) {
        const healedCells = migrateLegacyMap(saved.cells);
        const migratedStrokes = migrateLegacyMap(saved.strokes);
        for (const [id, st] of Object.entries(migratedStrokes)) {
          if (st && st.length > 0) {
            const bm = rasterizeStrokesToBitmap(st);
            if (bm) healedCells[id] = bm;
          }
        }
        setFontName(saved.fontName);
        setSettings(saved.settings);
        setCells(healedCells);
        setStrokesByCell(migratedStrokes);
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    setFontName((prev) => {
      if (DEFAULT_FONT_NAMES.has(prev)) return t.defaults.fontName;
      if (DEMO_FONT_NAMES.has(prev)) return t.defaults.demoFontName;
      return prev;
    });
  }, [t.defaults.fontName, t.defaults.demoFontName]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      saveProjectToDb({
        fontName,
        settings,
        cells,
        strokes: strokesByCell,
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [hydrated, fontName, settings, cells, strokesByCell]);

  const filledCount = useMemo(
    () => getTemplateLayout(locale).allCells.filter((c) => Boolean(cells[c.id])).length,
    [cells, locale],
  );

  useEffect(() => {
    if (filledCount === 0) {
      setFontResult(null);
      setBuildError(null);
      return;
    }
    const timer = setTimeout(() => {
      try {
        const res = buildFonts(cells, {
          familyName: fontName,
          equalize: settings.equalize,
          side: settings.side,
          spaceWidth: settings.spaceWidth,
          thickness: settings.thickness,
          smoothing: settings.smoothing,
          replaceHeart: settings.replaceHeart,
        });
        setFontResult(res);
        setBuildError(null);
      } catch (err) {
        setBuildError(err instanceof Error ? err.message : t.errors.buildFont);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [cells, fontName, settings, filledCount, t.errors.buildFont]);

  const handleSaveDrawnCell = useCallback(
    (cellId: string, bitmap: GlyphBitmap | null, strokes: DrawnStroke[]) => {
      setStrokesByCell((prev) => {
        const next = { ...prev };
        if (strokes.length === 0) delete next[cellId];
        else next[cellId] = strokes;
        return next;
      });
      setCells((prev) => {
        const next = { ...prev };
        if (bitmap) next[cellId] = bitmap;
        else delete next[cellId];
        return next;
      });
    },
    [],
  );

  const handleDeleteCell = useCallback((cellId: string) => {
    setCells((prev) => {
      const next = { ...prev };
      delete next[cellId];
      return next;
    });
    setStrokesByCell((prev) => {
      const next = { ...prev };
      delete next[cellId];
      return next;
    });
  }, []);

  const handleApplyScannedPage = useCallback(
    (pageId: 0 | 1, pageCells: Record<string, GlyphBitmap>) => {
      const pageCellIds = new Set(
        getTemplateLayout(locale).allCells.filter((c) => c.page === pageId).map((c) => c.id),
      );
      setCells((prev) => {
        const next: Record<string, GlyphBitmap> = {};
        for (const [id, bm] of Object.entries(prev)) {
          if (!pageCellIds.has(id) || bm.source === 'drawn') {
            next[id] = bm;
          }
        }
        for (const [id, bm] of Object.entries(pageCells)) {
          if (!next[id]) {
            next[id] = bm;
          }
        }
        return next;
      });
    },
    [locale],
  );

  const handleClearScannedPage = useCallback(
    (pageId: 0 | 1) => {
      const pageCellIds = new Set(
        getTemplateLayout(locale).allCells.filter((c) => c.page === pageId).map((c) => c.id),
      );
      setCells((prev) => {
        const next: Record<string, GlyphBitmap> = {};
        for (const [id, bm] of Object.entries(prev)) {
          if (!pageCellIds.has(id) || bm.source === 'drawn') {
            next[id] = bm;
          }
        }
        return next;
      });
    },
    [locale],
  );

  const handleLoadDemo = () => {
    const demo = buildDemoSample(locale);
    setCells(demo.cells);
    setStrokesByCell(demo.strokes);
    setFontName(t.defaults.demoFontName);
    setActiveTab('studio');
  };

  const handleResetProject = async () => {
    setCells({});
    setStrokesByCell({});
    setFontName(t.defaults.fontName);
    setSettings(DEFAULT_FONT_SETTINGS);
    setFontResult(null);
    await clearProjectDb();
    setActiveTab('home');
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        fontName={fontName}
        onChangeFontName={setFontName}
        filledCount={filledCount}
        onResetProject={handleResetProject}
      />

      <main className="main-content">
        {activeTab === 'home' && (
          <HomeHero
            filledCount={filledCount}
            onStartPhotos={() => {
              setCaptureMode('photo');
              setActiveTab('capture');
            }}
            onStartDraw={() => {
              setCaptureMode('draw');
              setActiveTab('capture');
            }}
            onLoadDemo={handleLoadDemo}
            onOpenStudio={() => setActiveTab('studio')}
          />
        )}

        {activeTab === 'capture' && (
          <div className="capture-workspace">
            <div className="capture-subtabs">
              <div className="segmented" role="tablist" aria-label={t.capture.modeAria}>
                <button
                  type="button"
                  className={captureMode === 'draw' ? 'active' : ''}
                  onClick={() => setCaptureMode('draw')}
                >
                  <PenTool size={16} /> {t.capture.drawTab}
                </button>
                <button
                  type="button"
                  className={captureMode === 'photo' ? 'active' : ''}
                  onClick={() => setCaptureMode('photo')}
                >
                  <Camera size={16} /> {t.capture.photoTab}
                </button>
              </div>

              {filledCount > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveTab('studio')}
                >
                  <Sparkles size={15} /> {t.capture.goStudio(filledCount)}
                </button>
              )}
            </div>

            {captureMode === 'draw' ? (
              <DrawingStudio
                cells={cells}
                strokesByCell={strokesByCell}
                onSaveCell={handleSaveDrawnCell}
              />
            ) : (
              <PhotoCapture
                inkThreshold={settings.inkThreshold}
                onChangeThreshold={(v) => setSettings((s) => ({ ...s, inkThreshold: v }))}
                onApplyScannedPage={handleApplyScannedPage}
                onClearScannedPage={handleClearScannedPage}
              />
            )}
          </div>
        )}

        {activeTab === 'grid' && (
          <GlyphGrid
            cells={cells}
            onEditCell={(id) => setEditingCellId(id)}
            onDeleteCell={handleDeleteCell}
          />
        )}

        {activeTab === 'studio' && (
          <div className="studio-grid">
            <PreviewStudio
              fontName={fontName}
              filledCount={filledCount}
              fontResult={fontResult}
              buildError={buildError}
              settings={settings}
              onChangeSettings={setSettings}
              onGoToCapture={() => setActiveTab('capture')}
            />
            <ExportPanel fontName={fontName} fontResult={fontResult} />
          </div>
        )}
      </main>

      {editingCellId && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.draw.modalAria}
          onClick={() => setEditingCellId(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <DrawingStudio
              cells={cells}
              strokesByCell={strokesByCell}
              initialCellId={editingCellId}
              onSaveCell={handleSaveDrawnCell}
              isModal
              onCloseModal={() => setEditingCellId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
