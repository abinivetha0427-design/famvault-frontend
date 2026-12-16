import { AlertTriangle, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { Spinner } from './Spinner';

/**
 * Confirmation dialog used before deleting documents and removing members.
 * `tone` is "danger" for destructive actions or "primary" for everything else.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  const Icon = tone === 'danger' ? Trash2 : AlertTriangle;

  const handleCancel = () => {
    if (busy) return;
    onCancel?.();
  };

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={title}
      size="sm"
      hideCloseButton={busy}
      footer={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleCancel}
            disabled={busy}
            data-autofocus
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <Spinner size={16} /> : <Icon size={16} aria-hidden="true" />}
            {busy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-dialog">
        <span className={`confirm-dialog__icon confirm-dialog__icon--${tone}`} aria-hidden="true">
          <Icon size={22} />
        </span>
        <div className="confirm-dialog__content">
          <p className="confirm-dialog__message">{message}</p>
          {children}
        </div>
      </div>
    </Modal>
  );
}
