import { useEffect, useRef, type ReactNode } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Marca para avisos que se muestran por encima de cualquier ventana (como «Deshacer»):
 * no quedan inertes y sus botones entran en el recorrido con Tab de la ventana abierta.
 */
const KEEP_ABOVE_MODAL_ATTR = 'data-modal-keep';

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true' && !el.closest('[inert]'),
  );
}

/** Botones de los avisos que están por encima de la ventana, fuera de ella. */
function focusableAbove(panel: HTMLElement): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(`[${KEEP_ABOVE_MODAL_ATTR}]`))
    .filter((el) => !panel.contains(el) && !el.contains(panel))
    .flatMap(focusableIn);
}

/**
 * Deja inerte todo lo que está fuera de la ventana (no se puede tocar, enfocar ni leer con
 * lector de pantalla) y frena el desplazamiento de la página de fondo. Devuelve cómo deshacerlo.
 * Marca a los hermanos de cada antepasado de la ventana, nunca a la ventana ni a quien la contiene,
 * ni a los avisos que se muestran por encima de ella.
 */
function isolateBackground(modalRoot: HTMLElement): () => void {
  const touched: HTMLElement[] = [];
  let node: HTMLElement | null = modalRoot;
  while (node && node !== document.body && node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.hasAttribute('inert') || sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE') continue;
      if (sibling.hasAttribute(KEEP_ABOVE_MODAL_ATTR)) continue;
      sibling.setAttribute('inert', '');
      touched.push(sibling);
    }
    node = node.parentElement;
  }

  const body = document.body;
  const prevOverflow = body.style.overflow;
  body.style.overflow = 'hidden';

  return () => {
    for (const el of touched) el.removeAttribute('inert');
    body.style.overflow = prevOverflow;
  };
}

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  label?: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  backdropClassName?: string;
  panelClassName?: string;
  closeOnBackdrop?: boolean;
}

/**
 * Ventana modal accesible: el panel lleva el rol de diálogo, el foco entra al abrir,
 * Tab y Mayús+Tab quedan dentro (más el aviso Deshacer si está a la vista), Escape cierra
 * y el foco vuelve al botón que la abrió.
 */
export function Modal({
  onClose,
  children,
  labelledBy,
  label,
  describedBy,
  role = 'dialog',
  backdropClassName = 'modal-backdrop',
  panelClassName = 'modal-card',
  closeOnBackdrop = true,
}: ModalProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !backdrop) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const restoreBackground = isolateBackground(backdrop);
    (focusableIn(panel)[0] ?? panel).focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      // El recorrido pasa por la ventana y por los avisos visibles encima de ella (Deshacer)
      const items = [...focusableIn(panel), ...focusableAbove(panel)];
      e.preventDefault();
      if (items.length === 0) {
        panel.focus();
        return;
      }
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next =
        at === -1
          ? e.shiftKey
            ? items.length - 1
            : 0
          : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      restoreBackground();
      if (opener && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <div
      ref={backdropRef}
      className={backdropClassName}
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onCloseRef.current();
      }}
    >
      <div
        ref={panelRef}
        className={panelClassName}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        aria-describedby={describedBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
