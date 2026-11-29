import { Globe, Grid3X3, Home, PenTool, RotateCcw, Sparkles } from 'lucide-react';
import { getTemplateLayout } from '../core/layout';
import { LOCALE_OPTIONS, useI18n, type Locale } from '../i18n';

export type AppTab = 'home' | 'capture' | 'grid' | 'studio';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  fontName: string;
  onChangeFontName: (name: string) => void;
  filledCount: number;
  onResetProject: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  fontName,
  onChangeFontName,
  filledCount,
  onResetProject,
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const total = getTemplateLayout(locale).allCells.length;
  const ready = filledCount >= 20;

  return (
    <header className="app-header">
      <div className="header-inner">
        <div
          className="brand-group"
          role="button"
          tabIndex={0}
          onClick={() => onSelectTab('home')}
          onKeyDown={(e) => e.key === 'Enter' && onSelectTab('home')}
          style={{ cursor: 'pointer' }}
        >
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="brand-logo" />
          <div>
            <h1 className="brand-title">Letra a Fuente</h1>
            <p className="brand-subtitle">{t.header.subtitle}</p>
          </div>
        </div>

        <div className="header-controls">
          <label className="font-name-field" title={t.header.fontTitle}>
            <span>{t.header.fontLabel}</span>
            <input
              type="text"
              value={fontName}
              maxLength={28}
              onChange={(e) => onChangeFontName(e.target.value)}
              placeholder={t.defaults.fontName}
              aria-label={t.header.fontAria}
            />
          </label>

          <div className="progress-pill" title={t.header.progressTitle}>
            <span className={`progress-dot ${ready ? 'ready' : ''}`} />
            <span>{t.header.lettersCount(filledCount, total)}</span>
          </div>

          <label className="lang-picker" title={t.header.languageAria}>
            <Globe size={15} />
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              aria-label={t.header.languageAria}
            >
              {LOCALE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeName}
                </option>
              ))}
            </select>
          </label>

          {filledCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onResetProject}
              title={t.header.clearTitle}
            >
              <RotateCcw size={15} />
              <span className="hide-mobile">{t.header.clear}</span>
            </button>
          )}
        </div>
      </div>

      <nav className="nav-tabs" aria-label={t.header.navAria}>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => onSelectTab('home')}
        >
          <Home size={16} />
          {t.header.tabs.home}
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'capture' ? 'active' : ''}`}
          onClick={() => onSelectTab('capture')}
        >
          <PenTool size={16} />
          {t.header.tabs.capture}
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'grid' ? 'active' : ''}`}
          onClick={() => onSelectTab('grid')}
        >
          <Grid3X3 size={16} />
          {t.header.tabs.grid(filledCount)}
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'studio' ? 'active' : ''}`}
          onClick={() => onSelectTab('studio')}
        >
          <Sparkles size={16} />
          {t.header.tabs.studio}
        </button>
      </nav>
    </header>
  );
}
