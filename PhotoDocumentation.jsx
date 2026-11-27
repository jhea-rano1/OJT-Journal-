import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import CorrectionRequestModal from '../components/CorrectionRequestModal';
import StatusBadge from '../components/StatusBadge';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import {
  canEditRecord,
  canRequestCorrection,
  formatStatus,
} from '../utils/recordStatus';
import useDebounce from '../hooks/useDebounce';
import { formatBytes, formatDate, todayISO } from '../utils/format';

const emptyForm = {
  caption: '',
  description: '',
  activity_date: todayISO(),
};

export default function PhotoDocumentation() {
  const notify = useNotify();
  const { user } = useAuth();
  const recordsLocked = user?.completion_status === 'completed';
  const fileRef = useRef(null);
  const formRef = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [filters, setFilters] = useState({ search: '', from: '', to: '' });
  const debouncedSearch = useDebounce(filters.search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);

  function loadPhotos() {
    setLoading(true);
    setError('');
    return api
      .get('/photos', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then(setPhotos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/photos', { search: debouncedSearch, from: filters.from, to: filters.to })
      .then((data) => {
        if (active) setPhotos(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, filters.from, filters.to]);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function scrollToForm() {
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function openForm() {
    if (recordsLocked) return;
    setEditingId(null);
    setForm({ ...emptyForm, activity_date: todayISO() });
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function openEdit(photo) {
    setEditingId(photo.id);
    setForm({
      caption: photo.caption || '',
      description: photo.description || '',
      activity_date: photo.activity_date,
    });
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
    setFormOpen(true);
    setError('');
    scrollToForm();
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleFile(event) {
    const chosen = event.target.files[0] || null;
    setFile(chosen);
    if (chosen && chosen.size > 5 * 1024 * 1024) {
      setError('The selected photo is larger than 5 MB.');
    } else {
      setError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!editingId && !file) {
      setError('Please choose a photo to upload.');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setError('The selected photo is larger than 5 MB.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const data = new FormData();
      if (file) data.append('photo', file);
      data.append('caption', form.caption);
      data.append('description', form.description);
      data.append('activity_date', form.activity_date);

      if (editingId) {
        await api.putUpload(`/photos/${editingId}`, data);
        notify.success('Photo information updated successfully.');
      } else {
        await api.upload('/photos', data);
        notify.success('Photo uploaded successfully.');
      }

      closeForm();
      await loadPhotos();
    } catch (err) {
      setError(err.message);
      notify.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitRecord(photo) {
    setSubmittingId(photo.id);
    try {
      await api.post(`/workflow/photo/${photo.id}/submit`, {});
      notify.success('Photo documentation submitted for review.');
      await loadPhotos();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleDelete(reason) {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/photos/${deleteTarget.id}`, { reason });
      notify.success('Photo deleted successfully.');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      await loadPhotos();
    } catch (err) {
      notify.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <div>
      <PageHeader
        title="Photo Documentation"
        subtitle="Upload photos of actual OJT activities with captions, descriptions, and activity dates."
      >
        {!recordsLocked && (
          <button type="button" className="btn btn-primary" onClick={openForm}>Upload Photo</button>
        )}
      </PageHeader>

      {recordsLocked && (
        <div className="alert alert-info">
          Your OJT completion is authorized. Records can only be changed through an approved correction request.
        </div>
      )}

      <div className="card toolbar no-print">
        <label className="field">
          <span>Search photos</span>
          <input
            name="search"
            value={filters.search}
            onChange={updateFilter}
            placeholder="Search captions or descriptions..."
          />
        </label>
        <label className="field">
          <span>From date</span>
          <input type="date" name="from" value={filters.from} onChange={updateFilter} />
        </label>
        <label className="field">
          <span>To date</span>
          <input type="date" name="to" value={filters.to} onChange={updateFilter} />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setFilters({ search: '', from: '', to: '' })}
        >
          Clear
        </button>
      </div>

      {formOpen && (
        <form className="card" ref={formRef} onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <h2>{editingId ? 'Edit Photo Information' : 'Upload Activity Photo'}</h2>
              <p>
                {editingId
                  ? 'Update the caption, description, or activity date. You may also replace the image.'
                  : 'Accepted formats: JPG, PNG, WEBP, GIF. Maximum size: 5 MB.'}
              </p>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-grid">
            <label className="field">
              <span>Activity Date *</span>
              <input type="date" name="activity_date" value={form.activity_date} onChange={handleChange} required />
            </label>
            <label className="field">
              <span>{editingId ? 'Replace Photo (optional)' : 'Photo File *'}</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFile}
                required={!editingId}
              />
            </label>
            <label className="field full">
              <span>Caption *</span>
              <input name="caption" value={form.caption} onChange={handleChange} required />
            </label>
            <label className="field full">
              <span>Description</span>
              <textarea name="description" rows="3" value={form.description} onChange={handleChange} />
            </label>
            {preview && (
              <div className="field full">
                <span>Preview</span>
                <img src={preview} alt="Selected upload preview" className="upload-preview" />
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (editingId ? 'Saving...' : 'Uploading...') : editingId ? 'Save Changes' : 'Save Photo'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader label="Loading photo gallery..." />
      ) : error && photos.length === 0 ? (
        <div className="card"><EmptyState title="Unable to load photos" message={error} /></div>
      ) : photos.length === 0 ? (
        <div className="card">
          <EmptyState title="No photos uploaded yet" message="Upload documentation of your OJT activities." />
        </div>
      ) : (
        <div className="gallery">
          {photos.map((photo) => (
            <article className="gallery-card" key={photo.id}>
              <img src={photo.file_path} alt={photo.caption} />
              <div className="gallery-body">
                <div className="reflection-meta">
                  <span className="date-pill">{formatDate(photo.activity_date)}</span>
                  <StatusBadge status={photo.status}>{formatStatus(photo.status)}</StatusBadge>
                </div>
                <h3>{photo.caption}</h3>
                {photo.description && <p>{photo.description}</p>}
                <div className="actions">
                  <button type="button" className="btn btn-small btn-secondary" onClick={() => setSelected(photo)}>View</button>
                  {canEditRecord(user, photo) && (
                    <>
                      <button type="button" className="btn btn-small btn-secondary" onClick={() => openEdit(photo)}>Edit</button>
                      <button
                        type="button"
                        className="btn btn-small btn-secondary"
                        onClick={() => handleSubmitRecord(photo)}
                        disabled={submittingId === photo.id}
                      >
                        {submittingId === photo.id ? 'Submitting...' : 'Submit'}
                      </button>
                      <button type="button" className="btn btn-small btn-danger" onClick={() => setDeleteTarget(photo)}>Delete</button>
                    </>
                  )}
                  {canRequestCorrection(user, photo) && (
                    <button type="button" className="btn btn-small btn-secondary" onClick={() => setCorrectionTarget(photo)}>
                      Request correction
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <Modal title={selected.caption} onClose={() => setSelected(null)} wide>
          <img src={selected.file_path} alt={selected.caption} className="modal-photo" />
          <div className="detail-grid">
            <div><dt>Activity Date</dt><dd>{formatDate(selected.activity_date)}</dd></div>
            <div><dt>Uploaded</dt><dd>{formatDate(selected.uploaded_at)}</dd></div>
            <div><dt>Original File</dt><dd>{selected.original_name || '—'}</dd></div>
            <div><dt>File Size</dt><dd>{formatBytes(selected.file_size)}</dd></div>
          </div>
          {selected.description && <p className="multiline">{selected.description}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            {canEditRecord(user, selected) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSelected(null);
                  openEdit(selected);
                }}
              >
                Edit Photo
              </button>
            )}
            {canRequestCorrection(user, selected) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setCorrectionTarget(selected);
                  setSelected(null);
                }}
              >
                Request Correction
              </button>
            )}
            {canEditRecord(user, selected) && (
              <button type="button" className="btn btn-danger" onClick={() => setDeleteTarget(selected)}>Delete Photo</button>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete photo?"
        message={deleteTarget ? `This will permanently delete the photo "${deleteTarget.caption}" and its uploaded file.` : ''}
        busy={deleting}
        withReason
        reasonLabel="Reason for deletion"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {correctionTarget && (
        <CorrectionRequestModal
          recordType="photo"
          recordId={correctionTarget.id}
          onClose={() => setCorrectionTarget(null)}
          onSuccess={() => setCorrectionTarget(null)}
        />
      )}
    </div>
  );
}