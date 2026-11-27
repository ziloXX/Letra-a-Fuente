import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Sliders, Sparkles } from 'lucide-react';
import type { FontBuildResult } from '../core/fontBuilder';
import type { FontSettings } from '../core/storage';

interface PreviewStudioProps {
  fontName: string;
  filledCount: number;
  fontResult: FontBuildResult | null;
  buildError: string | null;
  settings: FontSettings;
  onChangeSettings: (next: FontSettings) => void;
  onGoToCapture: () => void;
}

type PaperStyle = 'ruled' | 'grid' | 'cream' | 'postit';
type InkColor = '#1b2a5b' | '#161b29' | '#4b5263' | '#7d1e2f';

const SAMPLE_TEXT =
  'Hola! Esto está escrito con mi propia letra.\nEn lluvia, perro o acceso las letras repetidas usan versiones distintas. ♥';

function hashPos(idx: number, code: number): number {
  let x = ((idx + 1) * 2654435761) ^ (code * 374761393);
  x = Math.imul((x >>> 16) ^ x, 0x45d9f3b);
  x = ((x >>> 16) ^ x) >>> 0;
  return (x % 1000) / 1000;
}

interface CharToken {
  ch: string;
  variant: 0 | 1;
  rotDeg: number;
  yEm: number;
  isBreak: boolean;
}

function tokenizeHandwriting(text: string, organic: boolean): CharToken[] {
  const MINUSCULA = /[a-zñáéíóúü]/;
  let lastCh = '';
  let lastVar: 0 | 1 = 0;
  const tokens: CharToken[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') {
      lastCh = '';
      tokens.push({ ch, variant: 0, rotDeg: 0, yEm: 0, isBreak: true });
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      lastCh = '';
      tokens.push({ ch, variant: 0, rotDeg: 0, yEm: 0, isBreak: false });
      continue;
    }
    const code = ch.charCodeAt(0);
    let v: 0 | 1 = 0;
    if (MINUSCULA.test(ch)) {
      v = ch === lastCh ? (lastVar === 0 ? 1 : 0) : hashPos(i, code) < 0.5 ? 0 : 1;
      lastCh = ch;
      lastVar = v;
    } else {
      lastCh = '';
    }
    const rotDeg = organic ? (hashPos(i * 3 + 7, code) * 2 - 1) * 1.45 : 0;
    const yEm = organic ? (hashPos(i * 5 + 13, code) * 2 - 1) * 0.032 : 0;
    tokens.push({ ch, variant: v, rotDeg, yEm, isBreak: false });
  }
  return tokens;
}

export function PreviewStudio({
  fontName,
  filledCount,
  fontResult,
  buildError,
  settings,
  onChangeSettings,
  onGoToCapture,
}: PreviewStudioProps) {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [paper, setPaper] = useState<PaperStyle>('ruled');
  const [ink, setInk] = useState<InkColor>('#1b2a5b');
  const [families, setFamilies] = useState<{ a: string; b: string } | null>(null);
  const revRef = useRef(0);
  const loadedFontsRef = useRef<FontFace[]>([]);

  useEffect(() => {
    if (!fontResult) {
      setFamilies(null);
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

      for (const old of loadedFontsRef.current) {
        document.fonts.delete(old);
      }
      document.fonts.add(fA);
      document.fonts.add(fB);
      loadedFontsRef.current = [fA, fB];
      setFamilies({ a: aName, b: bName });
    };

    loadAll().catch(() => {
      // Silenciar si FontFace falla en navegador restringido
    });

    return () => {
      cancelled = true;
    };
  }, [fontResult]);

  useEffect(() => {
    return () => {
      for (const f of loadedFontsRef.current) {
        document.fonts.delete(f);
      }
    };
  }, []);

  const tokens = useMemo(
    () => tokenizeHandwriting(text, settings.organicVariation),
    [text, settings.organicVariation],
  );

  const exportNoteImage = () => {
    if (!families) return;
    const scale = 2;
    const width = 960;
    const padX = 56;
    const padY = 58;
    const lineH = 52;
    const fontSize = 36;

    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    if (!mctx) return;

    const maxLineW = width - padX * 2;
    const lines: CharToken[][] = [];
    const rawParas = text.split('\n');
    let globalCursor = 0;

    for (const para of rawParas) {
      const paraTokens = tokens.slice(globalCursor, globalCursor + para.length);
      globalCursor += para.length + 1;

      if (paraTokens.length === 0) {
        lines.push([]);
        continue;
      }

      let currentLine: CharToken[] = [];
      let currentW = 0;
      const words: CharToken[][] = [];
      let word: CharToken[] = [];
      for (const tk of paraTokens) {
        word.push(tk);
        if (tk.ch === ' ') {
          words.push(word);
          word = [];
        }
      }
      if (word.length > 0) words.push(word);

      for (const wTokens of words) {
        let wWidth = 0;
        for (const tk of wTokens) {
          mctx.font = `${fontSize}px "${tk.variant ? families.b : families.a}", cursive`;
          wWidth += mctx.measureText(tk.ch).width;
        }
        if (currentLine.length > 0 && currentW + wWidth > maxLineW) {
          lines.push(currentLine);
          currentLine = [...wTokens];
          currentW = wWidth;
        } else {
          currentLine.push(...wTokens);
          currentW += wWidth;
        }
      }
      if (currentLine.length > 0) lines.push(currentLine);
    }

    const height = Math.max(360, padY * 2 + lines.length * lineH + 24);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);

    if (paper === 'cream') ctx.fillStyle = '#f9f3e3';
    else if (paper === 'postit') ctx.fillStyle = '#fff3a8';
    else ctx.fillStyle = '#fffdf8';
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
        const fam = tk.variant ? families.b : families.a;
        ctx.font = `${fontSize}px "${fam}", cursive`;
        const w = ctx.measureText(tk.ch).width;
        ctx.save();
        ctx.translate(x + w * 0.5, baseY + tk.yEm * fontSize);
        if (tk.rotDeg !== 0) ctx.rotate((tk.rotDeg * Math.PI) / 180);
        ctx.fillText(tk.ch, -w * 0.5, 0);
        ctx.restore();
        x += w;
      }
    });

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fontName || 'miletra').toLowerCase()}-nota.png`;
    a.click();
  };

  if (filledCount === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '44px 24px' }}>
        <Sparkles size={34} color="#c84b31" />
        <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', marginBottom: 8 }}>
          Todavía no hay letras cargadas
        </h2>
        <p style={{ color: 'var(--ink-muted)', maxWidth: 460, margin: '0 auto 18px' }}>
          Subí las fotos de tu plantilla o dibujá algunas minúsculas en pantalla para ver tu fuente
          cobrar vida acá.
        </p>
        <button type="button" className="btn btn-primary" onClick={onGoToCapture}>
          Ir a Capturar o Dibujar
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {buildError && (
        <div className="alert-banner warning">
          <strong>No se pudo armar la fuente:</strong> {buildError}
        </div>
      )}

      <div className={`paper-stage paper-${paper}`}>
        {families ? (
          <p className="paper-rendered-text" style={{ color: ink }}>
            {tokens.map((tk, idx) =>
              tk.isBreak ? (
                <br key={idx} />
              ) : tk.ch === ' ' || tk.ch === '\t' ? (
                <span
                  key={idx}
                  style={{
                    fontFamily: `"${families.a}", cursive`,
                    whiteSpace: 'pre',
                  }}
                >
                  {tk.ch}
                </span>
              ) : (
                <span
                  key={idx}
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
              ),
            )}
          </p>
        ) : (
          <p style={{ color: 'var(--ink-muted)', margin: 0 }}>Preparando tu fuente…</p>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribí cualquier frase para probar tu letra..."
          style={{
            width: '100%',
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--border-strong)',
            fontSize: '0.96rem',
            resize: 'vertical',
            background: '#fff',
          }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="segmented" aria-label="Tipo de papel">
              {(
                [
                  ['ruled', 'Rayado'],
                  ['grid', 'Cuadriculado'],
                  ['cream', 'Liso'],
                  ['postit', 'Post-it'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={paper === id ? 'active' : ''}
                  onClick={() => setPaper(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} aria-label="Color de tinta">
              {(
                [
                  ['#1b2a5b', 'Birome azul'],
                  ['#161b29', 'Tinta negra'],
                  ['#4b5263', 'Lápiz'],
                  ['#7d1e2f', 'Bordó'],
                ] as const
              ).map(([hex, label]) => (
                <button
                  key={hex}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => setInk(hex)}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: hex,
                    border: ink === hex ? '3px solid #c84b31' : '2px solid #fff',
                    boxShadow: '0 0 0 1px rgba(0,0,0,0.2)',
                  }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={exportNoteImage}
            disabled={!families}
          >
            <ImageIcon size={15} /> Guardar como imagen
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--ink)' }}>
          <Sliders size={16} /> Ajustes de tu letra
        </strong>

        <div className="toggle-row">
          <div>
            <strong>Emparejar tamaño de minúsculas</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Hace que todas las minúsculas midan parecido, dejando más altas la b, d, l y por
              debajo del renglón la g, j, p, q, y
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.equalize}
            onChange={(e) => onChangeSettings({ ...settings, equalize: e.target.checked })}
          />
        </div>

        <div className="toggle-row">
          <div>
            <strong>Inclinación natural en la vista previa</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Le da una pequeña inclinación a cada letra para que parezca escrita a mano
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.organicVariation}
            onChange={(e) => onChangeSettings({ ...settings, organicVariation: e.target.checked })}
          />
        </div>

        <div className="toggle-row">
          <div>
            <strong>Usar corazón prolijo automático (♥)</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Si lo desactivás, usa el corazón que dibujaste vos
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.replaceHeart}
            onChange={(e) => onChangeSettings({ ...settings, replaceHeart: e.target.checked })}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div className="control-group">
            <div className="control-label">
              <span>Espaciado entre letras</span>
              <span className="val">{Math.round(((settings.side - 10) / 80) * 100)} %</span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              step={2}
              value={settings.side}
              onChange={(e) => onChangeSettings({ ...settings, side: parseInt(e.target.value, 10) })}
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>Ancho del espacio</span>
              <span className="val">{Math.round(((settings.spaceWidth - 180) / 340) * 100)} %</span>
            </div>
            <input
              type="range"
              min={180}
              max={520}
              step={10}
              value={settings.spaceWidth}
              onChange={(e) =>
                onChangeSettings({ ...settings, spaceWidth: parseInt(e.target.value, 10) })
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>Suavizado del trazo</span>
              <span className="val">{Math.round(((settings.smoothing - 0.35) / 1.1) * 100)} %</span>
            </div>
            <input
              type="range"
              min={0.35}
              max={1.45}
              step={0.05}
              value={settings.smoothing}
              onChange={(e) =>
                onChangeSettings({ ...settings, smoothing: parseFloat(e.target.value) })
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>Grosor de la letra</span>
            </div>
            <div className="segmented" style={{ width: 'fit-content' }}>
              {[
                [-1, 'Más fino'],
                [0, 'Original'],
                [1, 'Más grueso'],
              ].map(([v, label]) => (
                <button
                  key={String(v)}
                  type="button"
                  className={settings.thickness === v ? 'active' : ''}
                  onClick={() => onChangeSettings({ ...settings, thickness: v as number })}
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
