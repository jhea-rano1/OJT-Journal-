export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(typeof value === 'string' && value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
export function formatHours(value) {
  const number = Number(value) || 0;
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}
export function formatTime(value) {
  if (!value) return '—';
  const [hour, minute] = String(value).split(':').map(Number);
  if (Number.isNaN(hour)) return String(value);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${String(minute || 0).padStart(2, '0')} ${suffix}`;
}
export function calculateHours(timeIn, timeOut) {
  if (!timeIn || !timeOut) return 0;
  const [inHour, inMinute] = timeIn.split(':').map(Number);
  const [outHour, outMinute] = timeOut.split(':').map(Number);
  const total = (outHour * 60 + outMinute - inHour * 60 - inMinute) / 60;
  return total > 0 ? Number(total.toFixed(2)) : 0;
}
export function truncate(value, length = 80) {
  const text = value == null ? '' : String(value);
  return text.length > length ? `${text.slice(0, length).trim()}...` : text;
}
export function todayISO() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}
export function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}
