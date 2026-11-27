import { useState } from 'react';
import { api } from '../services/api';
import Modal from './Modal';
import { useNotify } from './Notification';
import { recordTypeLabels } from '../utils/recordStatus';

export default function CorrectionRequestModal({ recordType, recordId, onClose, onSuccess }) {
  const notify = useNotify();
  const [reason, setReason] = useState('');
  const [requestedChanges, setRequestedChanges] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      await api.post('/corrections', {
        record_type: recordType,
        record_id: recordId,
        reason: reason.trim(),
        requested_changes: requestedChanges.trim(),
      });
      notify.success('Correction request submitted for review.');
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Request Correction" onClose={onClose}>
      <div className="correction-context">
        <span>{recordTypeLabels[recordType] || recordType}</span>
        <strong>Record #{recordId}</strong>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field full">
            <span>Reason for Correction *</span>
            <textarea
              rows="3"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why this record needs to be changed."
              required
            />
          </label>
          <label className="field full">
            <span>Requested Changes *</span>
            <textarea
              rows="4"
              value={requestedChanges}
              onChange={(event) => setRequestedChanges(event.target.value)}
              placeholder="Describe the changes that should be made."
              required
            />
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
