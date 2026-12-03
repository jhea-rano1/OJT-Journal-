export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLongDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function formatHours(value) {
  return Number(value || 0).toFixed(2);
}

export function formatTime(value) {
  if (!value) return '—';
  const [hourText, minuteText] = String(value).split(':');
  const hour = Number(hourText);
  if (Number.isNaN(hour)) return value;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minuteText} ${suffix}`;
}

export function truncate(value, length = 70) {
  if (!value) return '—';
  const text = String(value);
  return text.length > length ? `${text.slice(0, length)}...` : text;
}

export function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function calculateHours(timeIn, timeOut) {
  if (!timeIn || !timeOut) return 0;
  const [inHour, inMinute] = timeIn.split(':').map(Number);
  const [outHour, outMinute] = timeOut.split(':').map(Number);
  if ([inHour, inMinute, outHour, outMinute].some(Number.isNaN)) return 0;
  const minutes = outHour * 60 + outMinute - (inHour * 60 + inMinute);
  if (minutes <= 0) return 0;
  return Math.round((minutes / 60) * 100) / 100;
}
