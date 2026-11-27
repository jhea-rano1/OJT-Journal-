import { useEffect, useState } from 'react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title = 'Delete record',
  message = 'Are you sure you want to delete this record? This action cannot be undone.',
  confirmLabel = 'Delete',
  busy = false,
  withReason = false,
  reasonLabel = 'Reason for deletion',
  reasonPlaceholder = 'Explain why this record should be deleted.',
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!open) return null;

  return (
    <Modal title={title} onClose={onCancel}>
      <p className="confirm-message">{message}</p>

      {withReason && (
        <label className="field confirm-reason">
          <span>{reasonLabel} *</span>
          <textarea
            rows="3"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={reasonPlaceholder}
          />
        </label>
      )}

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onConfirm(reason.trim())}
          disabled={busy || (withReason && !reason.trim())}
        >
          {busy ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
