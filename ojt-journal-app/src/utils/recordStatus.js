export const recordTypeLabels = {
  attendance: 'Attendance / DTR',
  journal: 'Daily OJT Journal',
  weekly_report: 'Weekly Accomplishment Report',
  reflection: 'Learning Reflection',
  photo: 'Photo Documentation',
};

export function formatStatus(status) {
  if (status === 'submitted') return 'Submitted';
  if (status === 'approved') return 'Approved';
  return 'Draft';
}

export function canEditRecord(user, record) {
  return user?.role === 'student' && record?.status === 'draft';
}

export function canSubmitRecord(user, record) {
  return user?.role === 'student' && record?.status === 'draft';
}

export function canRequestCorrection(user, record) {
  return (
    user?.role === 'student' &&
    ['submitted', 'approved'].includes(record?.status)
  );
}
