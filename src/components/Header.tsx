import { Grid3X3, Home, PenTool, RotateCcw, Sparkles } from 'lucide-react';
import { ALL_CELLS } from '../core/layout';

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
  const total = ALL_CELLS.length;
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
            <p className="brand-subtitle">Tu letra a mano, lista para usar</p>
          </div>
        </div>

        <div className="header-controls">
          <label className="font-name-field" title="Nombre de tu fuente">
            <span>Fuente</span>
            <input
              type="text"
              value={fontName}
              maxLength={28}
              onChange={(e) => onChangeFontName(e.target.value)}
              placeholder="MiLetra"
              aria-label="Nombre de la fuente"
            />
          </label>

          <div className="progress-pill" title="Letras completadas">
            <span className={`progress-dot ${ready ? 'ready' : ''}`} />
            <span>
              {filledCount} / {total} letras
            </span>
          </div>

          {filledCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onResetProject}
              title="Empezar de cero"
            >
              <RotateCcw size={15} />
              <span className="hide-mobile">Limpiar</span>
            </button>
          )}
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Pasos principales">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => onSelectTab('home')}
        >
          <Home size={16} />
          Inicio
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'capture' ? 'active' : ''}`}
          onClick={() => onSelectTab('capture')}
        >
          <PenTool size={16} />
          Capturar o Dibujar
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'grid' ? 'active' : ''}`}
          onClick={() => onSelectTab('grid')}
        >
          <Grid3X3 size={16} />
          Grilla ({filledCount})
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'studio' ? 'active' : ''}`}
          onClick={() => onSelectTab('studio')}
        >
          <Sparkles size={16} />
          Probar y Descargar
        </button>
      </nav>
    </header>
  );
}
