import { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useI18n } from '../i18n';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n();
  const titleId = useId();
  const bodyId = useId();

  return (
    <Modal
      onClose={onCancel}
      role="alertdialog"
      labelledBy={titleId}
      describedBy={bodyId}
      panelClassName="modal-card confirm-card"
    >
      <div className="confirm-head">
        <AlertTriangle size={22} aria-hidden="true" />
        <h2 id={titleId}>{title}</h2>
      </div>
      <p id={bodyId} className="confirm-body">
        {body}
      </p>
      <div className="confirm-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          {t.confirm.cancel}
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
