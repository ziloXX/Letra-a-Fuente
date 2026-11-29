import { Camera, Download, PenTool, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import { useI18n } from '../i18n';

interface HomeHeroProps {
  filledCount: number;
  onStartPhotos: () => void;
  onStartDraw: () => void;
  onLoadDemo: () => void;
  onOpenStudio: () => void;
}

export function HomeHero({
  filledCount,
  onStartPhotos,
  onStartDraw,
  onLoadDemo,
  onOpenStudio,
}: HomeHeroProps) {
  const { locale, t } = useI18n();
  const plantillaUrl = `${import.meta.env.BASE_URL}templates/template-${locale}.pdf`;

  return (
    <div className="hero-wrapper">
      <section className="hero-banner">
        <span className="hero-eyebrow">
          <Sparkles size={14} /> {t.home.eyebrow}
        </span>
        <h2 className="hero-title">{t.home.title}</h2>
        <p className="hero-lead">{t.home.lead}</p>

        <div className="hero-actions">
          {filledCount > 0 ? (
            <button type="button" className="btn btn-primary" onClick={onOpenStudio}>
              <Sparkles size={18} />
              {t.home.openStudio(filledCount)}
            </button>
          ) : (
            <button type="button" className="btn btn-accent" onClick={onStartDraw}>
              <PenTool size={18} />
              {t.home.drawNoPrinter}
            </button>
          )}

          <button type="button" className="btn btn-secondary" onClick={onLoadDemo}>
            <Wand2 size={18} />
            {t.home.trySample}
          </button>
        </div>
      </section>

      <section className="mode-grid">
        <article className="mode-card">
          <div>
            <div className="mode-icon">
              <Camera size={24} />
            </div>
            <h2>{t.home.printerCard.title}</h2>
            <p>{t.home.printerCard.body}</p>
          </div>
          <div className="mode-footer">
            <button type="button" className="btn btn-primary" onClick={onStartPhotos}>
              <Camera size={17} />
              {t.home.printerCard.uploadBtn}
            </button>
            <a className="btn btn-secondary" href={plantillaUrl} download={t.defaults.templateFileName}>
              <Download size={17} />
              {t.home.printerCard.downloadBtn}
            </a>
          </div>
        </article>

        <article className="mode-card">
          <div>
            <div className="mode-icon" style={{ background: '#faeae5', color: '#c84b31' }}>
              <PenTool size={24} />
            </div>
            <h2>{t.home.drawCard.title}</h2>
            <p>{t.home.drawCard.body}</p>
          </div>
          <div className="mode-footer">
            <button type="button" className="btn btn-accent" onClick={onStartDraw}>
              <PenTool size={17} />
              {t.home.drawCard.startBtn}
            </button>
          </div>
        </article>
      </section>

      <section className="features-strip">
        <div className="feature-pill">
          <Sparkles size={18} color="#c84b31" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{t.home.features.noRepeatTitle}</strong>
            {t.home.features.noRepeatBefore}
            <em>{t.home.features.noRepeatWords[0]}</em>
            {t.home.features.noRepeatMiddle1}
            <em>{t.home.features.noRepeatWords[1]}</em>
            {t.home.features.noRepeatMiddle2}
            <em>{t.home.features.noRepeatWords[2]}</em>
            {t.home.features.noRepeatAfter}
          </div>
        </div>
        <div className="feature-pill">
          <PenTool size={18} color="#1b2a5b" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{t.home.features.fixAnyTitle}</strong>
            {t.home.features.fixAnyBefore}
            <code>{t.home.features.fixAnyChars[0]}</code>
            {t.home.features.fixAnyMiddle}
            <code>{t.home.features.fixAnyChars[1]}</code>
            {t.home.features.fixAnyAfter}
          </div>
        </div>
        <div className="feature-pill">
          <ShieldCheck size={18} color="#1f7a4d" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{t.home.features.privateTitle}</strong>
            {t.home.features.privateBody}
          </div>
        </div>
      </section>
    </div>
  );
}
