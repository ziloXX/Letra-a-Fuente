import { useState } from 'react';
import { Check, Copy, Download, FileArchive, Sparkles } from 'lucide-react';
import {
  buildWebKitZip,
  sanitizeFontName,
  type FontBuildResult,
} from '../core/fontBuilder';
import { useI18n } from '../i18n';

interface ExportPanelProps {
  fontName: string;
  fontResult: FontBuildResult | null;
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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportPanel({ fontName, fontResult }: ExportPanelProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const cleanName = sanitizeFontName(fontName);
  const slug = cleanName.toLowerCase();

  const cssSnippet = `@font-face {
  font-family: "${cleanName}";
  src: url("./${slug}.otf") format("opentype");
}

.mi-texto {
  font-family: "${cleanName}", cursive;
  font-feature-settings: "calt" 1;
}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cssSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // noop
    }
  };

  return (
    <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <span className="badge badge-ok" style={{ marginBottom: 8 }}>
          <Sparkles size={13} /> {t.exportPanel.badge}
        </span>
        <h3 style={{ margin: '4px 0 6px', fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
          {t.exportPanel.title(cleanName)}
        </h3>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          {fontResult
            ? t.exportPanel.summaryReady(fontResult.glyphCount)
            : t.exportPanel.summaryEmpty}
        </p>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        disabled={!fontResult}
        onClick={() =>
          fontResult && triggerDownload(fontResult.smartOtf, `${slug}.otf`, 'font/otf')
        }
      >
        <Download size={18} />
        {t.exportPanel.downloadMain}
      </button>

      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
        <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: 4 }}>
          {t.exportPanel.howToTitle}
        </strong>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <li>
            <strong>{t.exportPanel.windowsLabel}</strong> {t.exportPanel.windowsBody}
          </li>
          <li>
            <strong>{t.exportPanel.macLabel}</strong> {t.exportPanel.macBody}
          </li>
          <li>
            <strong>{t.exportPanel.appsLabel}</strong> {t.exportPanel.appsBodyBefore}
            <strong>{cleanName}</strong>
            {t.exportPanel.appsBodyAfter}
          </li>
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
            disabled={!fontResult}
            onClick={() => {
              if (!fontResult) return;
              const zip = buildWebKitZip(fontResult, cleanName);
              triggerDownload(new Uint8Array(zip), `${slug}-kit-web.zip`, 'application/zip');
            }}
          >
            <FileArchive size={16} />
            {t.exportPanel.downloadZip}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!fontResult}
              onClick={() =>
                fontResult && triggerDownload(fontResult.otfA, `${slug}-a.otf`, 'font/otf')
              }
            >
              <Download size={14} /> {t.exportPanel.versionA}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!fontResult}
              onClick={() =>
                fontResult && triggerDownload(fontResult.otfB, `${slug}-b.otf`, 'font/otf')
              }
            >
              <Download size={14} /> {t.exportPanel.versionB}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <strong style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>
              {t.exportPanel.cssLabel}
            </strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? t.exportPanel.copied : t.exportPanel.copy}
            </button>
          </div>
          <pre className="code-snippet">{cssSnippet}</pre>
        </div>
      </details>
    </aside>
  );
}
