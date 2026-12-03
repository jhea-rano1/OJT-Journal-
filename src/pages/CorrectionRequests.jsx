import { useCallback, useEffect, useState } from 'react';
import { Check, MessageSquare, X } from 'lucide-react';
import { api } from '../services/api';
import PageHeader from '../components/PageHeader';
import Loader, { EmptyState } from '../components/Loader';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useNotify } from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { recordTypeLabels } from '../utils/recordStatus';
import { formatDate } from '../utils/format';

function requestTone(status) {
  if (status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'pending';
}

export default function CorrectionRequests() {
  const { user } = useAuth();
  const notify = useNotify();
  const canReview = ['admin', 'supervisor'].includes(user?.role);
  const [requests, setRequests] = useState([]);
  const [submittedRecords, setSubmittedRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [recordTarget, setRecordTarget] = useState(null);
  const [recordComment, setRecordComment] = useState('');
  const [recordError, setRecordError] = useState('');
  const [reviewingRecord, setReviewingRecord] = useState(false);

  const loadRequests = useCallback(() => {
    setLoading(true);
    setError('');
    const jobs = [api.get('/corrections')];
    if (canReview) jobs.push(api.get('/workflow/submitted'));

    return Promise.all(jobs)
      .then(([correctionRequests, submitted]) => {
        setRequests(correctionRequests);
        setSubmittedRecords(submitted || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [canReview]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function openReview(request) {
    setSelected(request);
    setReviewComment('');
    setReviewError('');
  }

  function openRecordReview(record) {
    setRecordTarget(record);
    setRecordComment('');
    setRecordError('');
  }

  async function handleRecordReview(reviewStatus) {
    if (!recordTarget) return;
    setReviewingRecord(true);
    setRecordError('');

    try {
      await api.put(`/workflow/${recordTarget.record_type}/${recordTarget.id}/review`, {
        review_status: reviewStatus,
        review_comment: recordComment.trim(),
      });
      notify.success(
        reviewStatus === 'approved'
          ? 'Record approved. It is now read-only for the student.'
          : 'Record returned to draft for revision.'
      );
      setRecordTarget(null);
      await loadRequests();
    } catch (err) {
      setRecordError(err.message);
    } finally {
      setReviewingRecord(false);
    }
  }

  async function handleReview(status) {
    if (!selected) return;
    setReviewing(true);
    setReviewError('');

    try {
      await api.put(`/corrections/${selected.id}/review`, {
        request_status: status,
        review_comment: reviewComment.trim(),
      });
      notify.success(
        status === 'approved'
          ? 'Correction approved. The record is now editable by the student.'
          : 'Correction request rejected.'
      );
      setSelected(null);
      await loadRequests();
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setReviewing(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Correction Requests"
        subtitle={
          canReview
            ? 'Review student requests for changes to submitted or approved OJT records.'
            : 'Track requests for corrections to your submitted or approved OJT records.'
        }
      />

      {canReview && !loading && (
        <section className="card">
          <div className="card-heading">
            <div>
              <span className="panel-kicker">Record review</span>
              <h2>Submitted records awaiting approval</h2>
              <p>{submittedRecords.length} submitted record{submittedRecords.length === 1 ? '' : 's'}.</p>
            </div>
          </div>

          {submittedRecords.length === 0 ? (
            <EmptyState
              title="No submitted records"
              message="Records submitted by your assigned students will appear here for approval."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Submitted</th>
                    <th>Student</th>
                    <th>Record</th>
                    <th>Date</th>
                    <th>Summary</th>
                    <th>Status</th>
                    <th className="no-print">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {submittedRecords.map((record) => (
                    <tr key={`${record.record_type}-${record.id}`}>
                      <td className="nowrap">{formatDate(record.submitted_at)}</td>
                      <td>
                        <strong>{record.student_name}</strong>
                        <div className="table-subtext">{record.student_number}</div>
                      </td>
                      <td className="nowrap">{recordTypeLabels[record.record_type] || record.record_type}</td>
                      <td className="nowrap">{formatDate(record.record_date)}</td>
                      <td>{record.summary}</td>
                      <td><StatusBadge status="submitted">Submitted</StatusBadge></td>
                      <td className="no-print">
                        <div className="actions">
                          <button type="button" className="btn btn-small btn-secondary" onClick={() => openRecordReview(record)}>
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {loading ? (
        <Loader label="Loading correction requests..." />
      ) : error ? (
        <div className="card"><EmptyState title="Unable to load requests" message={error} /></div>
      ) : requests.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No correction requests"
            message={
              canReview
                ? 'Submitted correction requests from your assigned students will appear here.'
                : 'You have not requested any corrections.'
            }
          />
        </div>
      ) : (
        <section className="card">
          <div className="card-heading">
            <div>
              <span className="panel-kicker">Review queue</span>
              <h2>Correction requests</h2>
              <p>{requests.length} request{requests.length === 1 ? '' : 's'} found.</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Requested</th>
                  {canReview && <th>Student</th>}
                  <th>Record</th>
                  <th>Reason</th>
                  <th>Requested Changes</th>
                  <th>Status</th>
                  {canReview && <th className="no-print">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td className="nowrap">{formatDate(request.created_at)}</td>
                    {canReview && (
                      <td>
                        <strong>{request.student_name}</strong>
                        <div className="table-subtext">{request.student_number}</div>
                      </td>
                    )}
                    <td className="nowrap">
                      {recordTypeLabels[request.record_type] || request.record_type}
                      <div className="table-subtext">Record #{request.record_id}</div>
                    </td>
                    <td>{request.reason}</td>
                    <td>{request.requested_changes}</td>
                    <td>
                      <StatusBadge status={requestTone(request.request_status)}>
                        {request.request_status.charAt(0).toUpperCase() + request.request_status.slice(1)}
                      </StatusBadge>
                    </td>
                    {canReview && (
                      <td className="no-print">
                        <div className="actions">
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => openReview(request)}
                          >
                            Review
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selected && (
        <Modal title="Review Correction Request" onClose={() => setSelected(null)} wide>
          <div className="correction-context">
            <span>{recordTypeLabels[selected.record_type] || selected.record_type}</span>
            <strong>Record #{selected.record_id}</strong>
            <small>Requested by {selected.student_name} ({selected.student_number})</small>
          </div>

          <div className="detail-stack">
            <div><span>Reason for Correction</span><p>{selected.reason}</p></div>
            <div><span>Requested Changes</span><p>{selected.requested_changes}</p></div>
          </div>

          {reviewError && <div className="alert alert-error">{reviewError}</div>}

          {selected.request_status === 'pending' ? (
            <>
              <label className="field" style={{ marginTop: '16px' }}>
                <span>Review Comment</span>
                <textarea
                  rows="3"
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                  placeholder="Add a note for the student. Required if rejecting the request."
                  className="form-input"
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)} disabled={reviewing}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleReview('rejected')}
                  disabled={reviewing || !reviewComment.trim()}
                >
                  <X size={15} strokeWidth={1.9} />
                  Reject
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleReview('approved')}
                  disabled={reviewing}
                >
                  <Check size={15} strokeWidth={1.9} />
                  Approve Correction
                </button>
              </div>
            </>
          ) : (
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            </div>
          )}
        </Modal>
      )}

      {recordTarget && (
        <Modal title="Review Submitted Record" onClose={() => setRecordTarget(null)} wide>
          <div className="correction-context">
            <span>{recordTypeLabels[recordTarget.record_type] || recordTarget.record_type}</span>
            <strong>Record #{recordTarget.id}</strong>
            <small>{recordTarget.student_name} ({recordTarget.student_number})</small>
          </div>

          <div className="detail-stack">
            <div><span>Record Date</span><p>{formatDate(recordTarget.record_date)}</p></div>
            <div><span>Summary</span><p>{recordTarget.summary}</p></div>
          </div>

          {recordError && <div className="alert alert-error">{recordError}</div>}

          <label className="field" style={{ marginTop: '16px' }}>
            <span>Review Comment</span>
            <textarea
              rows="3"
              value={recordComment}
              onChange={(event) => setRecordComment(event.target.value)}
              placeholder="Add a note for the student. Required when returning a record."
              className="form-input"
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setRecordTarget(null)} disabled={reviewingRecord}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => handleRecordReview('draft')}
              disabled={reviewingRecord || !recordComment.trim()}
            >
              Return to Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleRecordReview('approved')}
              disabled={reviewingRecord}
            >
              <Check size={15} strokeWidth={1.9} />
              Approve Record
            </button>
          </div>
        </Modal>
      )}

      <div className="correction-help">
        <MessageSquare size={15} strokeWidth={1.8} />
        Approved corrections unlock the record for student revision. Rejected requests keep the record unchanged.
      </div>
    </div>
  );
}
