export const recordTypeLabels = {
  journal: 'Daily Journal', journals: 'Daily Journal', attendance: 'Attendance',
  weekly_report: 'Weekly Report', reflection: 'Learning Reflection',
  photo: 'Photo Documentation', evaluation: 'Supervisor Evaluation',
};

export function formatStatus(status) {
  if (!status) return 'Draft';
  return String(status).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export const statusOptions = ['draft', 'submitted', 'approved', 'rejected', 'pending', 'completed'];

export function canEditRecord(user, record) {
  if (!user || user.role === 'admin') return false;
  return !record?.status || ['draft', 'rejected', 'pending'].includes(record.status);
}

export function canRequestCorrection(user, record) {
  if (!user || user.role === 'admin') return false;
  return ['approved', 'completed', 'submitted'].includes(record?.status);
}
