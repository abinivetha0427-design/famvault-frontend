/** Client-side validation rules (the backend still validates everything too). */

export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
export const ALLOWED_ACCEPT =
  '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, same as the backend

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DIGITS_REGEX = /^\d+$/;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const RELATION_SUGGESTIONS = [
  'Father',
  'Mother',
  'Son',
  'Daughter',
  'Spouse',
  'Grandfather',
  'Grandmother',
  'Brother',
  'Sister',
  'Uncle',
  'Aunt',
];

export function isBlank(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

export function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || '').trim());
}

/** Positive whole number passed as a string ("12") or number. */
export function isPositiveId(value) {
  const text = String(value ?? '').trim();
  if (!DIGITS_REGEX.test(text)) return false;
  const numeric = Number(text);
  return Number.isSafeInteger(numeric) && numeric > 0;
}

/** True when value is a real calendar date written as yyyy-MM-dd. */
export function isDateOnlyString(value) {
  if (!value) return false;
  const match = DATE_ONLY_REGEX.exec(String(value));
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function getFileExtension(fileName = '') {
  const name = String(fileName);
  const dot = name.lastIndexOf('.');
  if (dot < 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toLowerCase();
}

/**
 * Checks a chosen file before uploading. Returns an error message or null.
 * Rules mirror the backend: jpg/jpeg/png/pdf only, not empty, max 5 MB.
 */
export function validateFile(file) {
  if (!file) return 'Please choose a file to upload.';
  const extension = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return 'Only JPG, PNG and PDF files are allowed.';
  }
  if (file.size === 0) return 'The selected file is empty.';
  if (file.size > MAX_FILE_SIZE) return 'File is too large. Maximum size is 5 MB.';
  return null;
}

/** --- Form validators: each returns an object of { field: message }. --- */

export function validateCreateFamily(values) {
  const errors = {};
  if (isBlank(values.familyName)) errors.familyName = 'Family name is required.';
  else if (values.familyName.trim().length > 80) errors.familyName = 'Family name must be 80 characters or fewer.';

  if (isBlank(values.name)) errors.name = 'Your name is required.';
  else if (values.name.trim().length > 80) errors.name = 'Name must be 80 characters or fewer.';

  if (isBlank(values.email)) errors.email = 'Your email is required.';
  else if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address, like priya@example.com.';
  return errors;
}

export function validateOpenFamily(values) {
  const errors = {};
  if (isBlank(values.familyId)) errors.familyId = 'Family ID is required.';
  else if (!isPositiveId(values.familyId)) errors.familyId = 'Family ID must be a positive number.';

  if (isBlank(values.userId)) errors.userId = 'User ID is required.';
  else if (!isPositiveId(values.userId)) errors.userId = 'User ID must be a positive number.';
  return errors;
}

export function validateAddMember(values) {
  const errors = {};
  if (isBlank(values.name)) errors.name = 'Name is required.';
  else if (values.name.trim().length > 80) errors.name = 'Name must be 80 characters or fewer.';

  if (isBlank(values.email)) errors.email = 'Email is required.';
  else if (!isValidEmail(values.email)) errors.email = 'Enter a valid email address.';

  if (isBlank(values.relationType)) errors.relationType = 'Relation is required.';
  else if (values.relationType.trim().length > 40) errors.relationType = 'Relation must be 40 characters or fewer.';

  if (!['ADMIN', 'MEMBER', 'VIEWER'].includes(values.role)) errors.role = 'Choose a role.';
  return errors;
}

export function validateMemberEdit(values) {
  const errors = {};
  if (isBlank(values.relationType)) errors.relationType = 'Relation is required.';
  else if (values.relationType.trim().length > 40) errors.relationType = 'Relation must be 40 characters or fewer.';
  if (!['ADMIN', 'MEMBER', 'VIEWER'].includes(values.role)) errors.role = 'Choose a role.';
  return errors;
}

export function validateUploadForm(values) {
  const errors = {};
  const fileError = validateFile(values.file);
  if (fileError) errors.file = fileError;

  if (isBlank(values.title)) errors.title = 'Title is required.';
  else if (values.title.trim().length > 120) errors.title = 'Title must be 120 characters or fewer.';

  if (isBlank(values.categoryId)) errors.categoryId = 'Please choose a category.';

  if (values.documentNumber && values.documentNumber.trim().length > 80) {
    errors.documentNumber = 'Document number must be 80 characters or fewer.';
  }

  if (values.expiryDate && !isDateOnlyString(values.expiryDate)) {
    errors.expiryDate = 'Enter the expiry date as a valid date (yyyy-MM-dd).';
  }

  if (!['EVERYONE', 'SELECTED', 'PRIVATE'].includes(values.visibility)) {
    errors.visibility = 'Choose who can see this document.';
  }
  return errors;
}

export function validateSearchFilters(values) {
  const errors = {};
  if (values.expiringInDays !== '' && values.expiringInDays !== null && values.expiringInDays !== undefined) {
    const days = Number(values.expiringInDays);
    if (!Number.isFinite(days) || !Number.isInteger(days)) {
      errors.expiringInDays = 'Enter a whole number of days.';
    } else if (days < 0) {
      errors.expiringInDays = 'Expiring days cannot be negative.';
    }
  }
  if (values.expiryFrom && !isDateOnlyString(values.expiryFrom)) {
    errors.expiryFrom = 'Enter a valid start date.';
  }
  if (values.expiryTo && !isDateOnlyString(values.expiryTo)) {
    errors.expiryTo = 'Enter a valid end date.';
  }
  if (!errors.expiryFrom && !errors.expiryTo && values.expiryFrom && values.expiryTo && values.expiryFrom > values.expiryTo) {
    errors.expiryTo = 'The "to" date must be on or after the "from" date.';
  }
  return errors;
}
