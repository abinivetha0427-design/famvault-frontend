/** Formatting helpers: dates, times, file sizes, initials. */

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Parses what the backend sends:
 *  - "2030-05-20"                      (LocalDate)
 *  - "2026-12-15T18:03:27.123"         (LocalDateTime, no zone -> local time)
 *  - "2026-12-15T18:03:27.123Z" / ISO with offset
 * Returns null when the value is empty or invalid.
 */
export function parseApiDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const text = String(value).trim();

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (dateOnly) {
    const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // LocalDateTime without a timezone suffix: treat it as local time.
  const localDateTime =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/.exec(text);
  if (localDateTime) {
    const fraction = localDateTime[7] ? Number(`0.${localDateTime[7]}`) * 1000 : 0;
    const date = new Date(
      Number(localDateTime[1]),
      Number(localDateTime[2]) - 1,
      Number(localDateTime[3]),
      Number(localDateTime[4]),
      Number(localDateTime[5]),
      Number(localDateTime[6] || 0),
      Math.round(fraction)
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function pad2(number) {
  return String(number).padStart(2, '0');
}

/** "2030-05-20" -> "20 May 2030" */
export function formatDate(value, fallback = '—') {
  const date = parseApiDate(value);
  if (!date) return fallback;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** "2026-12-15T18:03:27" -> "6:03 PM" */
export function formatTime(value, fallback = '—') {
  const date = parseApiDate(value);
  if (!date) return fallback;
  let hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${suffix}`;
}

/** "2026-12-15T18:03:27" -> "15 Dec 2026, 6:03 PM" */
export function formatDateTime(value, fallback = '—') {
  const date = parseApiDate(value);
  if (!date) return fallback;
  return `${formatDate(date)}, ${formatTime(date)}`;
}

/** "5 minutes ago", "2 hours ago", "yesterday"... used for tooltips. */
export function formatRelativeTime(value, now = new Date()) {
  const date = parseApiDate(value);
  if (!date) return '';
  const diffMs = now.getTime() - date.getTime();
  const isFuture = diffMs < 0;
  const seconds = Math.floor(Math.abs(diffMs) / 1000);

  const wrap = (text) => (isFuture ? `in ${text}` : `${text} ago`);

  if (seconds < 10) return isFuture ? 'in a moment' : 'just now';
  if (seconds < 60) return wrap(`${seconds} second${seconds === 1 ? '' : 's'}`);
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return wrap(`${minutes} minute${minutes === 1 ? '' : 's'}`);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return wrap(`${hours} hour${hours === 1 ? '' : 's'}`);
  const days = Math.floor(hours / 24);
  if (days === 1) return isFuture ? 'tomorrow' : 'yesterday';
  if (days < 7) return wrap(`${days} days`);
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return wrap(`${weeks} week${weeks === 1 ? '' : 's'}`);
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return wrap(`${months} month${months === 1 ? '' : 's'}`);
  }
  const years = Math.floor(days / 365);
  return wrap(`${years} year${years === 1 ? '' : 's'}`);
}

/** 2048 -> "2 KB", 734003 -> "716.8 KB", 3145728 -> "3 MB" */
export function formatBytes(bytes) {
  const value = Number(bytes);
  if (bytes === null || bytes === undefined || Number.isNaN(value)) return '—';
  if (value <= 0) return '0 KB';
  if (value < 10 * 1024) return '0.1 KB';

  const trim = (text) => text.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');

  if (value < 1024 * 1024) {
    return `${trim((value / 1024).toFixed(1))} KB`;
  }
  return `${trim((value / (1024 * 1024)).toFixed(2))} MB`;
}

/** "Priya Sharma" -> "PS" */
export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_TONES = ['teal', 'indigo', 'amber', 'rose', 'emerald', 'sky'];

/** Stable avatar colour class for a name. */
export function avatarTone(name) {
  const text = String(name || '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

/** "PDF document" for application/pdf, etc. */
export function humanFileType(fileType) {
  switch (String(fileType || '').toLowerCase()) {
    case 'application/pdf':
      return 'PDF document';
    case 'image/jpeg':
    case 'image/jpg':
      return 'JPEG image';
    case 'image/png':
      return 'PNG image';
    default:
      return fileType || 'Unknown type';
  }
}

/** Returns 'pdf' or 'image' for a file type / file name. */
export function fileKind(fileType, fileName = '') {
  const type = String(fileType || '').toLowerCase();
  if (type === 'application/pdf') return 'pdf';
  if (type.startsWith('image/')) return 'image';
  const extension = String(fileName).toLowerCase().split('.').pop();
  if (extension === 'pdf') return 'pdf';
  if (['jpg', 'jpeg', 'png'].includes(extension)) return 'image';
  return 'file';
}

/** Uppercase extension without the dot ("passport.PDF" -> "PDF"). */
export function fileExtensionLabel(fileName = '', fallback = 'FILE') {
  const parts = String(fileName).split('.');
  if (parts.length < 2) return fallback;
  const ext = parts.pop().toUpperCase();
  return ext === 'JPEG' ? 'JPG' : ext;
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Days between two Date objects (calendar days). */
export function calendarDayDiff(later, earlier) {
  const a = new Date(later.getFullYear(), later.getMonth(), later.getDate());
  const b = new Date(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  return Math.round((a - b) / DAY_MS);
}
