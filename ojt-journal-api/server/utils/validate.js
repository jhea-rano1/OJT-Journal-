const ApiError = require('./ApiError');

function text(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function requireFields(body, fields) {
  const missing = fields.filter(([key]) => !text(body[key]));
  if (missing.length > 0) {
    const label = missing[0][1];
    throw new ApiError(`${label} is required.`, 400);
  }
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function requireDate(value, label) {
  const date = text(value);
  if (!date) throw new ApiError(`${label} is required.`, 400);
  if (!isDate(date)) throw new ApiError(`${label} must be a valid date (YYYY-MM-DD).`, 400);
  return date;
}

function optionalDate(value, label) {
  const date = text(value);
  if (!date) return null;
  if (!isDate(date)) throw new ApiError(`${label} must be a valid date (YYYY-MM-DD).`, 400);
  return date;
}

function isTime(value) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(':').map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

function requireTime(value, label) {
  const time = text(value);
  if (!time) throw new ApiError(`${label} is required.`, 400);
  if (!isTime(time)) throw new ApiError(`${label} must be a valid time (HH:MM).`, 400);
  return time;
}

function calculateHours(timeIn, timeOut) {
  const [inHour, inMinute] = timeIn.split(':').map(Number);
  const [outHour, outMinute] = timeOut.split(':').map(Number);
  const start = inHour * 60 + inMinute;
  const end = outHour * 60 + outMinute;
  if (end <= start) {
    throw new ApiError('Time out must be later than time in. Overnight attendance is not supported.', 400);
  }
  return Math.round(((end - start) / 60) * 100) / 100;
}

function dateValue(value, label) {
  const date = text(value);
  if (!date) return null;
  if (!isDate(date)) throw new ApiError(`${label} must be a valid date (YYYY-MM-DD).`, 400);
  return date;
}

function numberValue(value, label, { min = 0, max = Number.MAX_SAFE_INTEGER, required = false } = {}) {
  if (value === undefined || value === null || text(value) === '') {
    if (required) throw new ApiError(`${label} is required.`, 400);
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new ApiError(`${label} must be a number.`, 400);
  if (parsed < min || parsed > max) {
    throw new ApiError(`${label} must be between ${min} and ${max}.`, 400);
  }
  return parsed;
}

function emailValue(value, label) {
  const email = text(value);
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(`${label} must be a valid email address.`, 400);
  }
  return email;
}

function requireEmail(value, label) {
  const email = text(value);
  if (!email) throw new ApiError(`${label} is required.`, 400);
  return emailValue(email, label);
}

function dateRange(from, to, label = 'Date filters') {
  const start = dateValue(from, `${label} start`);
  const end = dateValue(to, `${label} end`);
  if (start && end && start > end) {
    throw new ApiError(`${label}: the start date cannot be after the end date.`, 400);
  }
  return { from: start, to: end };
}

module.exports = {
  text,
  requireFields,
  isDate,
  requireDate,
  optionalDate,
  requireTime,
  calculateHours,
  dateValue,
  numberValue,
  emailValue,
  requireEmail,
  dateRange,
};
