import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Camera, PenTool, Sparkles, X } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DrawingStudio } from './components/DrawingStudio';
import { ExportPanel } from './components/ExportPanel';
import { GlyphGrid } from './components/GlyphGrid';
import { Header, type AppTab } from './components/Header';
import { HomeHero } from './components/HomeHero';
import { Modal } from './components/Modal';
import { PhotoCapture } from './components/PhotoCapture';
import { PreviewStudio } from './components/PreviewStudio';
import { UndoToast } from './components/UndoToast';
import { buildDemoSample } from './core/demoSample';
import { AppError, errorCodeOf, type AppErrorCode } from './core/errors';
import { FontClient } from './core/fontClient';
import type { FontBuildOptions, FontBuildResult } from './core/fontBuilder';
import { findCellSpec, getTemplateLayout, migrateLegacyMap } from './core/layout';
import type { GlyphBitmap } from './core/sheetScanner';
import { staleEditIds } from './core/slotMerge';
import {
  DEFAULT_FONT_SETTINGS,
  loadProjectFromDb,
  saveProjectToDb,
  type FontSettings,
} from './core/storage';
import { rasterizeGlyph, type DrawnStroke } from './core/strokeRaster';
import type { WebKitContent, WebKitFonts } from './core/webKit';
import { SLOT_IDS, usePhotoScanner, type ScannerSnapshot, type SlotId } from './hooks/usePhotoScanner';
import { TRANSLATIONS, useI18n, type Translations } from './i18n';

const DEFAULT_FONT_NAMES = new Set(Object.values(TRANSLATIONS).map((tr) => tr.defaults.fontName));
const DEMO_FONT_NAMES = new Set(Object.values(TRANSLATIONS).map((tr) => tr.defaults.demoFontName));

type CellMap = Record<string, GlyphBitmap>;
type StrokeMap = Record<string, DrawnStroke[]>;

interface ProjectSnapshot {
  cells: CellMap;
  strokes: StrokeMap;
  bases: CellMap;
  fontName: string;
  settings: FontSettings;
}

interface UndoEntry {
  key: number;
  message: (t: Translations) => string;
  /** Proyecto completo a devolver; al quitar una foto alcanza con devolver la foto y sus letras. */
  snapshot?: ProjectSnapshot;
  /** Tarjetas de fotos que se vaciaron junto con las letras. */
  photos?: ScannerSnapshot;
}

/** Letras y ajustes con los que se armó la fuente que está a la vista. */
interface BuiltFrom {
  cells: CellMap;
  options: FontBuildOptions;
}

type ConfirmRequest =
  | { kind: 'demo' }
  | { kind: 'reset' }
  | { kind: 'deleteOther'; ids: string[] };

function without<T>(record: Record<string, T>, ids: Iterable<string>): Record<string, T> {
  const next = { ...record };
  for (const id of ids) delete next[id];
  return next;
}

export function App() {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [captureMode, setCaptureMode] = useState<'draw' | 'photo'>('draw');
  const [fontName, setFontName] = useState(t.defaults.fontName);
  const [settings, setSettings] = useState<FontSettings>(DEFAULT_FONT_SETTINGS);
  const [cells, setCells] = useState<CellMap>({});
  const [strokesByCell, setStrokesByCell] = useState<StrokeMap>({});
  const [photoBases, setPhotoBases] = useState<CellMap>({});
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<AppErrorCode | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [undo, setUndo] = useState<UndoEntry | null>(null);

  const [fontResult, setFontResult] = useState<FontBuildResult | null>(null);
  const [builtFrom, setBuiltFrom] = useState<BuiltFrom | null>(null);
  const [buildError, setBuildError] = useState<AppErrorCode | null>(null);

  const scanner = usePhotoScanner({ setCells, locale, inkThreshold: settings.inkThreshold });

  const stateRef = useRef<ProjectSnapshot>({
    cells,
    strokes: strokesByCell,
    bases: photoBases,
    fontName,
    settings,
  });
  stateRef.current = { cells, strokes: strokesByCell, bases: photoBases, fontName, settings };

  useEffect(() => {
    let cancelled = false;
    loadProjectFromDb()
      .then((saved) => {
        if (cancelled || !saved) return;
        const healedCells = migrateLegacyMap(saved.cells);
        const strokes = migrateLegacyMap(saved.strokes);
        const bases = migrateLegacyMap(saved.bases);
        for (const [id, st] of Object.entries(strokes)) {
          if (st && st.length > 0) {
            const bm = rasterizeGlyph(st, bases[id] ?? null);
            if (bm) healedCells[id] = bm;
          }
        }
        if (saved.fontName) setFontName(saved.fontName);
        setSettings(saved.settings);
        setCells(healedCells);
        setStrokesByCell(strokes);
        setPhotoBases(bases);
      })
      .catch((err) => {
        if (!cancelled) setStorageError(errorCodeOf(err, 'storage_unavailable'));
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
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
        bases: photoBases,
      })
        .then(() => setStorageError(null))
        .catch((err) => setStorageError(errorCodeOf(err, 'storage_failed')));
    }, 350);
    return () => clearTimeout(timer);
  }, [hydrated, fontName, settings, cells, strokesByCell, photoBases]);

  const layout = getTemplateLayout(locale);
  const filledCount = useMemo(
    () => layout.allCells.filter((c) => Boolean(cells[c.id])).length,
    [cells, layout],
  );
  // Incluye letras guardadas de plantillas de otro idioma: también forman parte de la fuente
  const totalCellCount = Object.keys(cells).length;
  const hasAnyCell = totalCellCount > 0;
  const resolvedFontName = fontName.trim() || t.defaults.fontName;

  const fontClientRef = useRef<FontClient | null>(null);
  useEffect(() => {
    const client = new FontClient();
    fontClientRef.current = client;
    return () => {
      client.dispose();
      if (fontClientRef.current === client) fontClientRef.current = null;
    };
  }, []);

  const { equalize, side, spaceWidth, thickness, smoothing, replaceHeart } = settings;
  const buildOptions = useMemo<FontBuildOptions>(
    () => ({ familyName: resolvedFontName, equalize, side, spaceWidth, thickness, smoothing, replaceHeart }),
    [resolvedFontName, equalize, side, spaceWidth, thickness, smoothing, replaceHeart],
  );
  useEffect(() => {
    if (!hydrated) return;
    if (!hasAnyCell) {
      setFontResult(null);
      setBuiltFrom(null);
      setBuildError(null);
      return;
    }
    // Un armado que termina después de que cambiaron las letras o los ajustes ya no vale
    let cancelled = false;
    const timer = setTimeout(() => {
      fontClientRef.current
        ?.build(cells, buildOptions)
        .then((res) => {
          if (cancelled || !res) return;
          setFontResult(res);
          setBuiltFrom({ cells, options: buildOptions });
          setBuildError(null);
        })
        .catch((err) => {
          if (cancelled) return;
          setBuildError(errorCodeOf(err, 'font_build'));
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hydrated, hasAnyCell, cells, buildOptions]);

  // La fuente a la vista todavía es la anterior (por ejemplo, recién se cambió el nombre):
  // mientras se arma la nueva, las descargas esperan para no bajar la versión vieja
  const isBuilding =
    hydrated &&
    hasAnyCell &&
    !buildError &&
    (builtFrom?.cells !== cells || builtFrom?.options !== buildOptions);

  const buildZip = useCallback((fonts: WebKitFonts, content: WebKitContent) => {
    const client = fontClientRef.current;
    if (!client) return Promise.reject(new AppError('zip_build'));
    return client.buildZip(fonts, content);
  }, []);

  const { suspend: suspendPhotos, resume: resumePhotos, discard: discardPhotos } = scanner;
  const undoRef = useRef<UndoEntry | null>(null);
  undoRef.current = undo;

  /** Cierra el aviso de deshacer; las fotos que guardaba se olvidan si nadie las volvió a usar. */
  const closeUndo = useCallback(
    (entry: UndoEntry | null) => {
      if (entry?.photos) discardPhotos(entry.photos);
    },
    [discardPhotos],
  );

  const offerUndo = useCallback(
    (message: UndoEntry['message'], snapshot?: ProjectSnapshot, photos?: ScannerSnapshot) => {
      closeUndo(undoRef.current);
      const entry: UndoEntry = { key: Date.now(), message, snapshot, photos };
      undoRef.current = entry;
      setUndo(entry);
    },
    [closeUndo],
  );

  const restoreSnapshot = useCallback((snap: ProjectSnapshot) => {
    setCells(snap.cells);
    setStrokesByCell(snap.strokes);
    setPhotoBases(snap.bases);
    setFontName(snap.fontName);
    setSettings(snap.settings);
  }, []);

  const handleUndo = useCallback(() => {
    const entry = undoRef.current;
    if (entry) {
      if (entry.snapshot) restoreSnapshot(entry.snapshot);
      if (entry.photos && !resumePhotos(entry.photos)) discardPhotos(entry.photos);
    }
    undoRef.current = null;
    setUndo(null);
  }, [restoreSnapshot, resumePhotos, discardPhotos]);

  const dismissUndo = useCallback(() => {
    closeUndo(undoRef.current);
    undoRef.current = null;
    setUndo(null);
  }, [closeUndo]);

  // Si después de vaciar se sube otra foto en una de esas tarjetas, deshacer ya no puede
  // devolverla sin mezclarla con la nueva: el aviso se cierra y quedan las letras de ahora
  const busySlots = SLOT_IDS.filter((id) => scanner.slots[id].status !== 'idle').join(' ');
  useEffect(() => {
    const saved = undoRef.current?.photos;
    if (saved && saved.slotIds.some((id) => busySlots.split(' ').includes(id))) dismissUndo();
  }, [busySlots, dismissUndo]);

  // Los retoques de una letra que se vació o que volvió a llenar una foto nueva se olvidan
  useEffect(() => {
    const stale = staleEditIds(cells, strokesByCell, photoBases);
    if (stale.length === 0) return;
    setStrokesByCell((prev) => without(prev, stale));
    setPhotoBases((prev) => without(prev, stale));
  }, [cells, strokesByCell, photoBases]);

  const deleteCells = useCallback(
    (ids: string[], message: UndoEntry['message']) => {
      if (ids.length === 0) return;
      const snapshot = stateRef.current;
      setCells((prev) => without(prev, ids));
      setStrokesByCell((prev) => without(prev, ids));
      setPhotoBases((prev) => without(prev, ids));
      offerUndo(message, snapshot);
    },
    [offerUndo],
  );

  const handleDeleteCell = useCallback(
    (cellId: string) => {
      const label = findCellSpec(cellId, locale)?.label ?? cellId;
      deleteCells([cellId], (tr) => tr.undo.letterDeleted(label));
    },
    [deleteCells, locale],
  );

  const handleSaveDrawnCell = useCallback(
    (cellId: string, bitmap: GlyphBitmap | null, strokes: DrawnStroke[], base: GlyphBitmap | null) => {
      if (!bitmap && strokes.length > 0 && stateRef.current.cells[cellId]) {
        // La goma borró la letra entera: es lo mismo que borrarla (con sus retoques y su foto
        // original) y se puede deshacer. Deshacer el único trazo con Ctrl+Z no pasa por acá.
        handleDeleteCell(cellId);
        return;
      }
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
      setPhotoBases((prev) => {
        if (base && bitmap) return prev[cellId] === base ? prev : { ...prev, [cellId]: base };
        return cellId in prev ? without(prev, [cellId]) : prev;
      });
    },
    [handleDeleteCell],
  );

  const { detach: detachPhoto, remove: removePhoto } = scanner;
  const slotsRef = useRef(scanner.slots);
  slotsRef.current = scanner.slots;
  const handleRemovePhoto = useCallback(
    (slotId: SlotId) => {
      const status = slotsRef.current[slotId].status;
      if (status !== 'ok' && status !== 'uncertain_page') {
        removePhoto(slotId);
        return;
      }
      // Una foto ya leída se guarda un rato: «Deshacer» la devuelve con sus esquinas y sus letras
      const photos = detachPhoto(slotId);
      const photoNumber = SLOT_IDS.indexOf(slotId) + 1;
      offerUndo((tr) => tr.undo.photoRemoved(photoNumber), undefined, photos);
    },
    [detachPhoto, removePhoto, offerUndo],
  );

  const handleChangeThreshold = useCallback((inkThreshold: number) => {
    setSettings((s) => ({ ...s, inkThreshold }));
  }, []);

  const loadDemo = () => {
    const snapshot = stateRef.current;
    const demo = buildDemoSample(locale);
    // Las tarjetas de fotos se vacían: sus letras ya no forman parte de la muestra
    const photos = suspendPhotos();
    setCells(demo.cells);
    setStrokesByCell(demo.strokes);
    setPhotoBases({});
    setFontName(t.defaults.demoFontName);
    setActiveTab('studio');
    if (Object.keys(snapshot.cells).length > 0) {
      offerUndo((tr) => tr.undo.demoLoaded, snapshot, photos);
    } else {
      discardPhotos(photos);
    }
  };

  const resetProject = () => {
    const snapshot = stateRef.current;
    const photos = suspendPhotos();
    setCells({});
    setStrokesByCell({});
    setPhotoBases({});
    setFontName(t.defaults.fontName);
    setSettings(DEFAULT_FONT_SETTINGS);
    setFontResult(null);
    setActiveTab('home');
    offerUndo((tr) => tr.undo.projectReset, snapshot, photos);
  };

  const handleConfirm = () => {
    const req = confirm;
    setConfirm(null);
    if (!req) return;
    if (req.kind === 'demo') loadDemo();
    else if (req.kind === 'reset') resetProject();
    else deleteCells(req.ids, (tr) => tr.undo.otherDeleted(req.ids.length));
  };

  const confirmTexts = confirm
    ? confirm.kind === 'demo'
      ? {
          title: t.confirm.demoTitle,
          body: t.confirm.demoBody(Object.keys(cells).length),
          label: t.confirm.demoConfirm,
        }
      : confirm.kind === 'reset'
        ? {
            title: t.confirm.resetTitle,
            body: t.confirm.resetBody(Object.keys(cells).length),
            label: t.confirm.resetConfirm,
          }
        : {
            title: t.confirm.deleteOtherTitle,
            body: t.confirm.deleteOtherBody(confirm.ids.length),
            label: t.confirm.deleteOtherConfirm,
          }
    : null;

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        fontName={fontName}
        onChangeFontName={setFontName}
        filledCount={filledCount}
        totalCellCount={totalCellCount}
        canReset={hasAnyCell}
        onResetProject={() => setConfirm({ kind: 'reset' })}
      />

      <main className="main-content">
        {storageError && (
          <div className="alert-banner warning storage-notice" role="status" aria-live="polite">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>{t.errors[storageError]}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => setStorageError(null)}
              aria-label={t.undo.dismiss}
              title={t.undo.dismiss}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {!hydrated ? (
          <p className="loading-state" role="status" aria-live="polite">
            {t.app.loading}
          </p>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeHero
                letterCount={totalCellCount}
                onStartPhotos={() => {
                  setCaptureMode('photo');
                  setActiveTab('capture');
                }}
                onStartDraw={() => {
                  setCaptureMode('draw');
                  setActiveTab('capture');
                }}
                onLoadDemo={() => (hasAnyCell ? setConfirm({ kind: 'demo' }) : loadDemo())}
                onOpenStudio={() => setActiveTab('studio')}
              />
            )}

            {activeTab === 'capture' && (
              <div className="capture-workspace">
                <div className="capture-subtabs">
                  <div className="segmented" role="group" aria-label={t.capture.modeAria}>
                    <button
                      type="button"
                      className={captureMode === 'draw' ? 'active' : ''}
                      aria-pressed={captureMode === 'draw'}
                      onClick={() => setCaptureMode('draw')}
                    >
                      <PenTool size={16} aria-hidden="true" /> {t.capture.drawTab}
                    </button>
                    <button
                      type="button"
                      className={captureMode === 'photo' ? 'active' : ''}
                      aria-pressed={captureMode === 'photo'}
                      onClick={() => setCaptureMode('photo')}
                    >
                      <Camera size={16} aria-hidden="true" /> {t.capture.photoTab}
                    </button>
                  </div>

                  {hasAnyCell && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('studio')}
                    >
                      <Sparkles size={15} aria-hidden="true" /> {t.capture.goStudio(totalCellCount)}
                    </button>
                  )}
                </div>

                {captureMode === 'draw' ? (
                  <DrawingStudio
                    cells={cells}
                    strokesByCell={strokesByCell}
                    photoBases={photoBases}
                    onSaveCell={handleSaveDrawnCell}
                    onClearCell={handleDeleteCell}
                  />
                ) : (
                  <PhotoCapture
                    scanner={scanner}
                    inkThreshold={settings.inkThreshold}
                    onChangeThreshold={handleChangeThreshold}
                    onRemovePhoto={handleRemovePhoto}
                  />
                )}
              </div>
            )}

            {activeTab === 'grid' && (
              <GlyphGrid
                cells={cells}
                photoBases={photoBases}
                onEditCell={(id) => setEditingCellId(id)}
                onDeleteCell={handleDeleteCell}
                onDeleteCells={(ids) => setConfirm({ kind: 'deleteOther', ids })}
              />
            )}

            {activeTab === 'studio' && (
              <div className="studio-grid">
                <PreviewStudio
                  fontName={resolvedFontName}
                  hasLetters={hasAnyCell}
                  fontResult={fontResult}
                  buildError={buildError}
                  settings={settings}
                  onChangeSettings={setSettings}
                  onGoToCapture={() => setActiveTab('capture')}
                />
                <ExportPanel
                  fontName={resolvedFontName}
                  fontResult={fontResult}
                  isBuilding={isBuilding}
                  onBuildZip={buildZip}
                />
              </div>
            )}
          </>
        )}
      </main>

      {editingCellId && (
        <Modal onClose={() => setEditingCellId(null)} label={t.draw.modalAria}>
          <DrawingStudio
            cells={cells}
            strokesByCell={strokesByCell}
            photoBases={photoBases}
            initialCellId={editingCellId}
            onSaveCell={handleSaveDrawnCell}
            onClearCell={handleDeleteCell}
            isModal
            onCloseModal={() => setEditingCellId(null)}
          />
        </Modal>
      )}

      {confirm && confirmTexts && (
        <ConfirmDialog
          title={confirmTexts.title}
          body={confirmTexts.body}
          confirmLabel={confirmTexts.label}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {undo && (
        <UndoToast
          key={undo.key}
          toastKey={undo.key}
          message={undo.message(t)}
          onUndo={handleUndo}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  );
}
export default App;
