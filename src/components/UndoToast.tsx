import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { Undo2, X } from 'lucide-react';
import { useI18n } from '../i18n';

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  /** Se reinicia el tiempo de espera cuando cambia (un aviso nuevo). */
  toastKey: number;
  timeoutMs?: number;
}

/**
 * Aviso con botón Deshacer que se cierra solo. Mientras el mouse está encima o el foco está
 * dentro (por ejemplo, alguien llegó con Tab), el tiempo se detiene para que dé tiempo a usarlo.
 * Se ve por encima de las ventanas abiertas y sigue funcionando con ellas: no queda inerte y
 * sus botones entran en el recorrido con Tab de la ventana.
 */
export function UndoToast({ message, onUndo, onDismiss, toastKey, timeoutMs = 9000 }: UndoToastProps) {
  const { t } = useI18n();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remainingRef = useRef(timeoutMs);

  // Un aviso nuevo empieza con el tiempo completo
  useEffect(() => {
    remainingRef.current = timeoutMs;
  }, [toastKey, timeoutMs]);

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(onDismiss, Math.max(0, remainingRef.current));
    return () => {
      clearTimeout(timer);
      remainingRef.current -= Date.now() - startedAt;
    };
  }, [toastKey, timeoutMs, onDismiss, paused]);

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <div
      className="toast"
      data-modal-keep=""
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
    >
      <span>{message}</span>
      <button type="button" className="btn btn-sm btn-toast" onClick={onUndo}>
        <Undo2 size={15} aria-hidden="true" /> {t.undo.action}
      </button>
      <button
        type="button"
        className="toast-close"
        onClick={onDismiss}
        aria-label={t.undo.dismiss}
        title={t.undo.dismiss}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
