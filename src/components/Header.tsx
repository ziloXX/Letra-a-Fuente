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
  /** Todas las letras guardadas, también las de plantillas de otro idioma (las muestra la grilla). */
  totalCellCount?: number;
  canReset: boolean;
  onResetProject: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  fontName,
  onChangeFontName,
  filledCount,
  totalCellCount = filledCount,
  canReset,
  onResetProject,
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const total = getTemplateLayout(locale).allCells.length;
  const ready = filledCount >= 20;

  const tabs: Array<{ id: AppTab; icon: typeof Home; label: string }> = [
    { id: 'home', icon: Home, label: t.header.tabs.home },
    { id: 'capture', icon: PenTool, label: t.header.tabs.capture },
    { id: 'grid', icon: Grid3X3, label: t.header.tabs.grid(totalCellCount) },
    { id: 'studio', icon: Sparkles, label: t.header.tabs.studio },
  ];

  return (
    <header className="app-header">
      <h1 className="sr-only">Letra a Fuente</h1>
      <div className="header-inner">
        <button
          type="button"
          className="brand-group"
          onClick={() => onSelectTab('home')}
          aria-label={t.header.homeAria}
        >
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="brand-logo" />
          <span className="brand-text">
            <span className="brand-title">Letra a Fuente</span>
            <span className="brand-subtitle">{t.header.subtitle}</span>
          </span>
        </button>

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

          <div className="progress-pill" title={t.header.progressTitle} aria-live="polite">
            <span className={`progress-dot ${ready ? 'ready' : ''}`} aria-hidden="true" />
            <span>{t.header.lettersCount(filledCount, total)}</span>
          </div>

          <label className="lang-picker" title={t.header.languageAria}>
            <Globe size={15} aria-hidden="true" />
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

          {canReset && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onResetProject}
              title={t.header.clearTitle}
              aria-label={t.header.clear}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span className="hide-mobile">{t.header.clear}</span>
            </button>
          )}
        </div>
      </div>

      <nav className="nav-tabs" aria-label={t.header.navAria}>
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            className={`nav-tab ${activeTab === id ? 'active' : ''}`}
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => onSelectTab(id)}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
