import { FileText } from 'lucide-react';

export default function Loader({ label = 'Loading records...' }) {
  return (
    <div className="loader">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, message }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <FileText size={19} strokeWidth={1.8} />
      </span>
      <h3>{title || 'No records yet'}</h3>
      {message && <p>{message}</p>}
    </div>
  );
}
