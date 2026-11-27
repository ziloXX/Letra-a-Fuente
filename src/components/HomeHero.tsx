import { Camera, Download, PenTool, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';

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
  const plantillaUrl = `${import.meta.env.BASE_URL}plantilla.pdf`;

  return (
    <div className="hero-wrapper">
      <section className="hero-banner">
        <span className="hero-eyebrow">
          <Sparkles size={14} /> Tu letra real, natural y sin repeticiones
        </span>
        <h2 className="hero-title">Convertí tu letra a mano en una fuente para usar donde quieras.</h2>
        <p className="hero-lead">
          Imprimí la plantilla y sacale dos fotos con el celular, o dibujá cada letra directo con el
          dedo, lápiz táctil o mouse. Gratis, rápido y sin crear cuenta.
        </p>

        <div className="hero-actions">
          {filledCount > 0 ? (
            <button type="button" className="btn btn-primary" onClick={onOpenStudio}>
              <Sparkles size={18} />
              Ir a probar tu fuente ({filledCount} letras)
            </button>
          ) : (
            <button type="button" className="btn btn-accent" onClick={onStartDraw}>
              <PenTool size={18} />
              Dibujar sin impresora
            </button>
          )}

          <button type="button" className="btn btn-secondary" onClick={onLoadDemo}>
            <Wand2 size={18} />
            Probar con letra de muestra
          </button>
        </div>
      </section>

      <section className="mode-grid">
        <article className="mode-card">
          <div>
            <div className="mode-icon">
              <Camera size={24} />
            </div>
            <h2>Tengo impresora (2 fotos)</h2>
            <p>
              Descargá la hoja para imprimir, completala con birome o fibra oscura y sacale una foto
              de frente a cada página. Nosotros enderezamos la foto y recortamos cada letra.
            </p>
          </div>
          <div className="mode-footer">
            <button type="button" className="btn btn-primary" onClick={onStartPhotos}>
              <Camera size={17} />
              Subir o sacar fotos
            </button>
            <a className="btn btn-secondary" href={plantillaUrl} download="plantilla.pdf">
              <Download size={17} />
              Bajar plantilla
            </a>
          </div>
        </article>

        <article className="mode-card">
          <div>
            <div className="mode-icon" style={{ background: '#faeae5', color: '#c84b31' }}>
              <PenTool size={24} />
            </div>
            <h2>Sin impresora (dedo o lápiz)</h2>
            <p>
              Dibujá letra por letra directo en pantalla, con guías de renglón y trazo suave. Apenas
              terminás las minúsculas ya podés probar frases completas.
            </p>
          </div>
          <div className="mode-footer">
            <button type="button" className="btn btn-accent" onClick={onStartDraw}>
              <PenTool size={17} />
              Empezar a dibujar
            </button>
          </div>
        </article>
      </section>

      <section className="features-strip">
        <div className="feature-pill">
          <Sparkles size={18} color="#c84b31" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>No se ve repetida</strong>
            Cada minúscula tiene dos versiones distintas, así en palabras como <em>lluvia</em>,{' '}
            <em>perro</em> o <em>acceso</em> tu letra se ve natural de verdad.
          </div>
        </div>
        <div className="feature-pill">
          <PenTool size={18} color="#1b2a5b" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Corregí cualquier letra</strong>
            ¿Una <code>g</code> o una <code>ñ</code> salió rara en la foto? Tocala en la grilla y
            volvé a dibujarla en segundos.
          </div>
        </div>
        <div className="feature-pill">
          <ShieldCheck size={18} color="#1f7a4d" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Privado y se guarda solo</strong>
            Tus fotos y tu letra quedan solo en tu dispositivo, y tu avance se guarda
            automáticamente para seguir después.
          </div>
        </div>
      </section>
    </div>
  );
}
