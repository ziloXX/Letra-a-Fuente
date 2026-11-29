import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Sliders, Sparkles } from 'lucide-react';
import { groupWords, planAlternation, type PlannedChar } from '../core/alternation';
import type { AppErrorCode } from '../core/errors';
import type { FontBuildResult } from '../core/fontBuilder';
import { fileSlug } from '../core/fontNames';
import type { FontSettings } from '../core/storage';
import { TRANSLATIONS, useI18n } from '../i18n';

interface PreviewStudioProps {
  fontName: string;
  /** Hay letras guardadas (de este idioma o de otro): la fuente se está armando o ya está lista. */
  hasLetters: boolean;
  fontResult: FontBuildResult | null;
  buildError: AppErrorCode | null;
  settings: FontSettings;
  onChangeSettings: (next: FontSettings) => void;
  onGoToCapture: () => void;
}

type PaperStyle = 'ruled' | 'grid' | 'cream' | 'postit';
type InkColor = '#1b2a5b' | '#161b29' | '#4b5263' | '#7d1e2f';

interface Families {
  a: string;
  b: string;
}

const NOTE = {
  scale: 2,
  width: 960,
  padX: 56,
  padY: 58,
  lineH: 52,
  fontSize: 36,
} as const;

/** Alto máximo de la imagen exportada, en píxeles reales (los navegadores no admiten lienzos mucho más altos). */
const MAX_EXPORT_PX = 14_000;

/**
 * Parte el texto planificado en renglones que entran en `maxWidth`. Corta solo entre palabras;
 * una palabra más ancha que el renglón entero se corta letra por letra.
 */
export function wrapPlannedText(
  planned: readonly PlannedChar[],
  measure: (tk: PlannedChar) => number,
  maxWidth: number,
): PlannedChar[][] {
  const lines: PlannedChar[][] = [];
  const paragraphs: PlannedChar[][] = [[]];
  for (const tk of planned) {
    if (tk.kind === 'break') paragraphs.push([]);
    else if (tk.ch !== '\r') paragraphs[paragraphs.length - 1].push(tk);
  }

  for (const paraTokens of paragraphs) {
    if (paraTokens.length === 0) {
      lines.push([]);
      continue;
    }

    const words: PlannedChar[][] = [];
    let word: PlannedChar[] = [];
    for (const tk of paraTokens) {
      word.push(tk);
      if (tk.kind === 'space') {
        words.push(word);
        word = [];
      }
    }
    if (word.length > 0) words.push(word);

    let line: PlannedChar[] = [];
    let lineW = 0;
    for (const w of words) {
      const wordW = w.reduce((sum, tk) => sum + measure(tk), 0);
      // El espacio final puede quedar colgando fuera del renglón
      const trailing = w.filter((tk) => tk.kind === 'space').reduce((sum, tk) => sum + measure(tk), 0);
      const inkW = wordW - trailing;
      if (line.length > 0 && lineW + inkW > maxWidth) {
        lines.push(line);
        line = [];
        lineW = 0;
      }
      if (inkW <= maxWidth) {
        line.push(...w);
        lineW += wordW;
        continue;
      }
      // Palabra más ancha que el renglón: se corta letra por letra (el espacio final queda colgando)
      for (const tk of w) {
        const tw = measure(tk);
        if (line.length > 0 && lineW + tw > maxWidth && tk.kind !== 'space') {
          lines.push(line);
          line = [];
          lineW = 0;
        }
        line.push(tk);
        lineW += tw;
      }
    }
    if (line.length > 0) lines.push(line);
  }
  return lines;
}

export function PreviewStudio({
  fontName,
  hasLetters,
  fontResult,
  buildError,
  settings,
  onChangeSettings,
  onGoToCapture,
}: PreviewStudioProps) {
  const { t } = useI18n();
  const [text, setText] = useState(t.preview.sampleText);
  const [paper, setPaper] = useState<PaperStyle>('ruled');
  const [ink, setInk] = useState<InkColor>('#1b2a5b');
  const [families, setFamilies] = useState<Families | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const revRef = useRef(0);
  const loadedFontsRef = useRef<FontFace[]>([]);
  const ids = {
    text: useId(),
    equalize: useId(),
    equalizeDesc: useId(),
    tilt: useId(),
    tiltDesc: useId(),
    heart: useId(),
    heartDesc: useId(),
    spacing: useId(),
    space: useId(),
    smoothing: useId(),
    thickness: useId(),
  };

  useEffect(() => {
    setText((prev) => {
      const isBuiltInSample = Object.values(TRANSLATIONS).some((tr) => tr.preview.sampleText === prev);
      return isBuiltInSample ? t.preview.sampleText : prev;
    });
  }, [t.preview.sampleText]);

  useEffect(() => {
    if (!fontResult) {
      setFamilies(null);
      setPreviewFailed(false);
      return;
    }
    let cancelled = false;
    const rev = ++revRef.current;
    const aName = `LP_A_${rev}`;
    const bName = `LP_B_${rev}`;

    const loadAll = async () => {
      const fA = new FontFace(aName, fontResult.otfA);
      const fB = new FontFace(bName, fontResult.otfB);
      await Promise.all([fA.load(), fB.load()]);
      if (cancelled) return;
      for (const old of loadedFontsRef.current) document.fonts.delete(old);
      document.fonts.add(fA);
      document.fonts.add(fB);
      loadedFontsRef.current = [fA, fB];
      setFamilies({ a: aName, b: bName });
      setPreviewFailed(false);
    };

    loadAll().catch(() => {
      // El navegador no pudo mostrar la fuente: se avisa en vez de quedar en «Preparando»
      if (!cancelled) setPreviewFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [fontResult]);

  useEffect(() => {
    return () => {
      for (const f of loadedFontsRef.current) document.fonts.delete(f);
    };
  }, []);

  const planned = useMemo(
    () => planAlternation(text, settings.organicVariation),
    [text, settings.organicVariation],
  );
  const segments = useMemo(() => groupWords(planned), [planned]);

  const exportNoteImage = () => {
    if (!families) return;
    const { scale, width, padX, padY, lineH, fontSize } = NOTE;
    const mctx = document.createElement('canvas').getContext('2d');
    if (!mctx) return;
    const fontFor = (tk: PlannedChar) => `${fontSize}px "${tk.variant ? families.b : families.a}", cursive`;
    const measure = (tk: PlannedChar) => {
      mctx.font = fontFor(tk);
      return mctx.measureText(tk.ch).width;
    };
    const lines = wrapPlannedText(planned, measure, width - padX * 2);

    const height = Math.max(360, padY * 2 + lines.length * lineH + 24);
    // Notas muy largas: se baja la resolución para no pasar el alto máximo de un lienzo
    const pxScale = Math.min(scale, MAX_EXPORT_PX / height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * pxScale));
    canvas.height = Math.max(1, Math.round(height * pxScale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(pxScale, pxScale);

    ctx.fillStyle = paper === 'cream' ? '#f9f3e3' : paper === 'postit' ? '#fff3a8' : '#fffdf8';
    ctx.fillRect(0, 0, width, height);

    if (paper === 'ruled') {
      ctx.strokeStyle = '#c9d7ef';
      ctx.lineWidth = 1.2;
      for (let y = padY + fontSize * 0.85; y < height - 24; y += lineH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    } else if (paper === 'grid') {
      ctx.strokeStyle = 'rgba(201, 215, 239, 0.55)';
      ctx.lineWidth = 1;
      for (let x = 28; x < width; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 28; y < height; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = ink;
    ctx.textBaseline = 'alphabetic';
    lines.forEach((line, lineIdx) => {
      let x = padX;
      const baseY = padY + fontSize * 0.85 + lineIdx * lineH;
      for (const tk of line) {
        ctx.font = fontFor(tk);
        const w = ctx.measureText(tk.ch).width;
        ctx.save();
        ctx.translate(x + w * 0.5, baseY + tk.yEm * fontSize);
        if (tk.rotDeg !== 0) ctx.rotate((tk.rotDeg * Math.PI) / 180);
        ctx.fillText(tk.ch, -w * 0.5, 0);
        ctx.restore();
        x += w;
      }
    });

    const fileName = `${fileSlug(fontName, t.defaults.fontName)}-${t.preview.imageFileName}.png`;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }, 'image/png');
  };

  if (!hasLetters && !fontResult) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '44px 24px' }}>
        <Sparkles size={34} color="#c84b31" aria-hidden="true" />
        <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', marginBottom: 8 }}>
          {t.preview.emptyTitle}
        </h2>
        <p style={{ color: 'var(--ink-muted)', maxWidth: 460, margin: '0 auto 18px' }}>{t.preview.emptyBody}</p>
        <button type="button" className="btn btn-primary" onClick={onGoToCapture}>
          {t.preview.emptyCta}
        </button>
      </div>
    );
  }

  const toggles: Array<{
    key: 'equalize' | 'organicVariation' | 'replaceHeart';
    id: string;
    descId: string;
    title: string;
    desc: string;
  }> = [
    { key: 'equalize', id: ids.equalize, descId: ids.equalizeDesc, title: t.preview.equalizeTitle, desc: t.preview.equalizeDesc },
    { key: 'organicVariation', id: ids.tilt, descId: ids.tiltDesc, title: t.preview.tiltTitle, desc: t.preview.tiltDesc },
    { key: 'replaceHeart', id: ids.heart, descId: ids.heartDesc, title: t.preview.heartTitle, desc: t.preview.heartDesc },
  ];

  const sliders: Array<{
    key: 'side' | 'spaceWidth' | 'smoothing';
    id: string;
    label: string;
    min: number;
    max: number;
    step: number;
    parse: (v: string) => number;
  }> = [
    { key: 'side', id: ids.spacing, label: t.preview.letterSpacing, min: 10, max: 90, step: 2, parse: (v) => parseInt(v, 10) },
    { key: 'spaceWidth', id: ids.space, label: t.preview.spaceWidth, min: 180, max: 520, step: 10, parse: (v) => parseInt(v, 10) },
    { key: 'smoothing', id: ids.smoothing, label: t.preview.smoothing, min: 0.35, max: 1.45, step: 0.05, parse: parseFloat },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div aria-live="polite">
        {buildError && (
          <div className="alert-banner warning" role="alert">
            <strong>{t.preview.errorPrefix}</strong> {t.errors[buildError]}
          </div>
        )}
      </div>

      <div className={`paper-stage paper-${paper}`}>
        {families ? (
          <p className="paper-rendered-text" style={{ color: ink }}>
            {segments.map((seg) =>
              seg.kind === 'break' ? (
                <br key={seg.start} />
              ) : seg.kind === 'space' ? (
                <span key={seg.start} style={{ fontFamily: `"${families.a}", cursive`, whiteSpace: 'pre' }}>
                  {seg.token.ch}
                </span>
              ) : (
                // Cada palabra va junta: el renglón solo se corta entre palabras
                <span key={seg.start} className="lp-word">
                  {seg.tokens.map((tk, i) => (
                    <span
                      key={i}
                      style={{
                        display: 'inline-block',
                        whiteSpace: 'pre',
                        fontFamily: `"${tk.variant ? families.b : families.a}", "${families.a}", cursive`,
                        transform:
                          tk.rotDeg !== 0 || tk.yEm !== 0
                            ? `translateY(${tk.yEm.toFixed(3)}em) rotate(${tk.rotDeg.toFixed(2)}deg)`
                            : undefined,
                      }}
                    >
                      {tk.ch}
                    </span>
                  ))}
                </span>
              ),
            )}
          </p>
        ) : buildError ? null : previewFailed ? (
          <p className="alert-banner warning" role="alert" style={{ margin: 0 }}>
            {t.preview.previewFailed}
          </p>
        ) : (
          <p style={{ color: 'var(--ink-muted)', margin: 0 }} role="status" aria-live="polite">
            {t.preview.loading}
          </p>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label htmlFor={ids.text} className="sr-only">
          {t.preview.textareaLabel}
        </label>
        <textarea
          id={ids.text}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.preview.textareaPlaceholder}
          className="preview-textarea"
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="segmented" role="group" aria-label={t.preview.paperAria}>
              {(
                [
                  ['ruled', t.preview.papers.ruled],
                  ['grid', t.preview.papers.grid],
                  ['cream', t.preview.papers.cream],
                  ['postit', t.preview.papers.postit],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={paper === id ? 'active' : ''}
                  aria-pressed={paper === id}
                  onClick={() => setPaper(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} role="group" aria-label={t.preview.inkAria}>
              {(
                [
                  ['#1b2a5b', t.preview.inks.blue],
                  ['#161b29', t.preview.inks.black],
                  ['#4b5263', t.preview.inks.pencil],
                  ['#7d1e2f', t.preview.inks.burgundy],
                ] as const
              ).map(([hex, label]) => (
                <button
                  key={hex}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={ink === hex}
                  onClick={() => setInk(hex)}
                  className="ink-swatch"
                  style={{
                    background: hex,
                    border: ink === hex ? '3px solid #c84b31' : '2px solid #fff',
                  }}
                />
              ))}
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={exportNoteImage} disabled={!families}>
            <ImageIcon size={15} aria-hidden="true" /> {t.preview.saveImage}
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--ink)' }}>
          <Sliders size={16} aria-hidden="true" /> {t.preview.settingsTitle}
        </strong>

        {toggles.map(({ key, id, descId, title, desc }) => (
          <div className="toggle-row" key={key}>
            <div>
              <label htmlFor={id}>
                <strong>{title}</strong>
              </label>
              <div id={descId} style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                {desc}
              </div>
            </div>
            <input
              id={id}
              type="checkbox"
              aria-describedby={descId}
              checked={settings[key]}
              onChange={(e) => onChangeSettings({ ...settings, [key]: e.target.checked })}
            />
          </div>
        ))}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          {sliders.map(({ key, id, label, min, max, step, parse }) => {
            const pct = Math.round(((settings[key] - min) / (max - min)) * 100);
            return (
              <div className="control-group" key={key}>
                <div className="control-label">
                  <label htmlFor={id}>{label}</label>
                  <span className="val" aria-hidden="true">
                    {pct} %
                  </span>
                </div>
                <input
                  id={id}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={settings[key]}
                  aria-valuetext={`${pct} %`}
                  onChange={(e) => onChangeSettings({ ...settings, [key]: parse(e.target.value) })}
                />
              </div>
            );
          })}

          <div className="control-group">
            <div className="control-label">
              <span id={ids.thickness}>{t.preview.thickness}</span>
            </div>
            <div className="segmented" style={{ width: 'fit-content' }} role="group" aria-labelledby={ids.thickness}>
              {(
                [
                  [-1, t.preview.thicknessOptions.thin],
                  [0, t.preview.thicknessOptions.original],
                  [1, t.preview.thicknessOptions.thick],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={settings.thickness === v ? 'active' : ''}
                  aria-pressed={settings.thickness === v}
                  onClick={() => onChangeSettings({ ...settings, thickness: v })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
