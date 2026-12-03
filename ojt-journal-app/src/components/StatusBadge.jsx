const variants = {
  completed: 'success',
  approved: 'success',
  submitted: 'info',
  pending: 'warning',
  warning: 'warning',
  draft: 'neutral',
  'in progress': 'info',
  'in-progress': 'info',
  overdue: 'error',
  rejected: 'error',
  error: 'error',
};

export default function StatusBadge({ status = 'pending', tone, children }) {
  const key = String(status).toLowerCase();
  const variant = tone || variants[key] || 'neutral';

  return (
    <span className={`status-badge status-badge-${variant}`}>
      {children || status}
    </span>
  );
}
