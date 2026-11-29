import { useState } from 'react';
import { AlertTriangle, Check, Copy, Download, FileArchive, Info, Loader2, Sparkles } from 'lucide-react';
import { errorCodeOf, type AppErrorCode } from '../core/errors';
import type { FontBuildResult } from '../core/fontBuilder';
import { cssString, fontNameParts, webKitFontFileNames } from '../core/fontNames';
import type { WebKitContent, WebKitFonts } from '../core/webKit';
import { useI18n, type Locale, type Translations } from '../i18n';

interface ExportPanelProps {
  fontName: string;
  fontResult: FontBuildResult | null;
  /**
   * La fuente se está rearmando (por ejemplo, tras cambiar el nombre o un ajuste): mientras tanto
   * no se descarga, para que el archivo siempre tenga el nombre y los ajustes de ahora.
   */
  isBuilding?: boolean;
  onBuildZip: (fonts: WebKitFonts, content: WebKitContent) => Promise<Uint8Array>;
}

function triggerDownload(data: BlobPart, filename: string, mime: string) {
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Algunos navegadores (Safari en iPhone) tardan en empezar la descarga
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Textos y nombres de archivo del paquete web en el idioma de la app. */
export function webKitContentFor(
  t: Translations,
  locale: Locale,
  displayName: string,
  slug: string,
): WebKitContent {
  const fonts = webKitFontFileNames(slug);
  const files = {
    readme: `${t.webKit.readmeName}.txt`,
    example: `${t.webKit.exampleName}.html`,
    script: `${t.webKit.scriptName}.js`,
  };
  return {
    lang: locale,
    displayName,
    slug,
    files,
    pageTitle: t.webKit.pageTitle(displayName),
    sampleText: t.webKit.sampleText,
    singleFileText: t.webKit.singleFileText,
    placeholder: t.webKit.placeholder,
    readme: t.webKit.readme({
      name: displayName,
      fontFile: fonts.smart,
      fontA: fonts.a,
      fontB: fonts.b,
      example: files.example,
      script: files.script,
    }),
  };
}

export function ExportPanel({ fontName, fontResult, isBuilding = false, onBuildZip }: ExportPanelProps) {
  const { locale, t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState<AppErrorCode | null>(null);
  const { display, slug: rawSlug } = fontNameParts(fontName, t.defaults.fontName);
  const slug = rawSlug.toLowerCase();
  const fileNames = webKitFontFileNames(slug);
  const updating = isBuilding && Boolean(fontResult);
  const canDownload = Boolean(fontResult) && !isBuilding;

  const family = cssString(display);
  const cssSnippet = `@font-face {
  font-family: ${family};
  src: url("./${fileNames.smart}") format("opentype");
}

.${t.exportPanel.cssClassName} {
  font-family: ${family}, cursive;
}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cssSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // el navegador no permitió copiar: el código queda visible para copiarlo a mano
    }
  };

  const handleZip = async () => {
    if (!fontResult || isBuilding) return;
    setZipBusy(true);
    setZipError(null);
    try {
      const zip = await onBuildZip(
        { smartOtf: fontResult.smartOtf, otfA: fontResult.otfA, otfB: fontResult.otfB },
        webKitContentFor(t, locale, display, slug),
      );
      triggerDownload(zip as BlobPart, `${slug}-${t.webKit.zipName}.zip`, 'application/zip');
    } catch (err) {
      setZipError(errorCodeOf(err, 'zip_build'));
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <span className="badge badge-ok" style={{ marginBottom: 8 }}>
          <Sparkles size={13} aria-hidden="true" /> {t.exportPanel.badge}
        </span>
        <h2 style={{ margin: '4px 0 6px', fontSize: '1.17rem', fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
          {t.exportPanel.title(display)}
        </h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-muted)', lineHeight: 1.45 }} aria-live="polite">
          {fontResult ? t.exportPanel.summaryReady(fontResult.glyphCount) : t.exportPanel.summaryEmpty}
        </p>
      </div>

      <div aria-live="polite">
        {updating && (
          <p className="export-updating" role="status">
            <Loader2 size={15} aria-hidden="true" /> {t.exportPanel.updating}
          </p>
        )}
      </div>

      <button
        type="button"
        className="btn btn-primary"
        disabled={!canDownload}
        onClick={() => canDownload && fontResult && triggerDownload(fontResult.smartOtf, fileNames.smart, 'font/otf')}
      >
        <Download size={18} aria-hidden="true" />
        {t.exportPanel.downloadMain}
      </button>

      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
        <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: 4 }}>{t.exportPanel.howToTitle}</strong>
        <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <li>
            <strong>{t.exportPanel.windowsLabel}</strong> {t.exportPanel.windowsBody}
          </li>
          <li>
            <strong>{t.exportPanel.macLabel}</strong> {t.exportPanel.macBody}
          </li>
          <li>
            <strong>{t.exportPanel.wordLabel}</strong> {t.exportPanel.wordBody}
          </li>
          <li>
            <strong>{t.exportPanel.appsLabel}</strong> {t.exportPanel.appsBodyBefore}
            <strong>{display}</strong>
            {t.exportPanel.appsBodyAfter}
          </li>
        </ul>
      </div>

      <div className="limits-box">
        <strong>
          <Info size={14} aria-hidden="true" /> {t.exportPanel.limitsTitle}
        </strong>
        <ul>
          <li>{t.exportPanel.canvaBody}</li>
          <li>{t.exportPanel.onlineBody}</li>
          <li>{t.exportPanel.mobileBody}</li>
        </ul>
      </div>

      <details
        style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 12,
          fontSize: '0.84rem',
          color: 'var(--ink-muted)',
        }}
      >
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--ink)' }}>
          {t.exportPanel.webSummary}
        </summary>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={!canDownload || zipBusy}
            onClick={handleZip}
          >
            <FileArchive size={16} aria-hidden="true" />
            {zipBusy ? t.exportPanel.preparingZip : t.exportPanel.downloadZip}
          </button>
          <div aria-live="polite">
            {zipError && (
              <div className="alert-banner warning" role="alert">
                <AlertTriangle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>{t.errors[zipError]}</span>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canDownload}
              onClick={() => canDownload && fontResult && triggerDownload(fontResult.otfA, fileNames.a, 'font/otf')}
            >
              <Download size={14} aria-hidden="true" /> {t.exportPanel.versionA}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canDownload}
              onClick={() => canDownload && fontResult && triggerDownload(fontResult.otfB, fileNames.b, 'font/otf')}
            >
              <Download size={14} aria-hidden="true" /> {t.exportPanel.versionB}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <strong style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>{t.exportPanel.cssLabel}</strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopy} aria-live="polite">
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? t.exportPanel.copied : t.exportPanel.copy}
            </button>
          </div>
          <pre className="code-snippet">{cssSnippet}</pre>
        </div>
      </details>
    </aside>
  );
}
