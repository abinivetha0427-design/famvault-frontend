/**
 * FamVault API client.
 *
 * Every call to the Spring Boot backend goes through this file.
 *  - The acting person is identified by the `X-User-Id` header (no login).
 *  - Backend errors look like { "status": 403, "error": "message" }; they are
 *    turned into an ApiError whose `message` is that backend "error" text.
 *  - 204 No Content responses resolve to null.
 *  - Downloads are fetched as blobs (so the header can be sent) and saved with
 *    the filename from Content-Disposition (falling back to the document name).
 */

const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export const NETWORK_ERROR_MESSAGE =
  'Cannot reach the server. Is the Spring Boot app running on port 8080?';

const SESSION_STORAGE_KEY = 'famvault.session';

/** The userId sent as X-User-Id. Kept in sync by SessionContext. */
let actingUserId = null;

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

/** Called by SessionContext whenever the acting person changes. */
export function setActingUserId(userId) {
  const numeric = Number(userId);
  actingUserId = userId === null || userId === undefined || !Number.isFinite(numeric) ? null : numeric;
}

/** Fallback: if nobody called setActingUserId yet, read the stored session. */
function getActingUserId() {
  if (actingUserId !== null) return actingUserId;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const numeric = Number(parsed?.userId);
    return Number.isFinite(numeric) ? numeric : null;
  } catch {
    return null;
  }
}

function buildUrl(path, query) {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;

  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    // Send only filled filters. `false` and empty strings are skipped on purpose.
    if (value === undefined || value === null || value === '' || value === false) return;
    params.append(key, String(value));
  });

  const queryString = params.toString();
  return queryString ? `${url}?${queryString}` : url;
}

const STATUS_FALLBACKS = {
  400: 'The request was not valid.',
  403: "You don't have permission to do that.",
  404: 'Not found.',
  500: 'Something went wrong on the server.',
};

/** Reads an error response and turns it into an ApiError with a friendly message. */
async function toApiError(response) {
  let payload = null;
  try {
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { error: text };
      }
    }
  } catch {
    payload = null;
  }

  let message = '';
  if (payload && typeof payload === 'object') {
    const candidate = payload.error || payload.message || payload.detail || '';
    if (typeof candidate === 'string') message = candidate.trim();
  }

  // Spring's default error body says "Internal Server Error", which is not useful.
  if (response.status >= 500 && (!message || /^internal server error$/i.test(message))) {
    message = STATUS_FALLBACKS[500];
  }
  if (!message) {
    message = STATUS_FALLBACKS[response.status] || `Request failed with status ${response.status}.`;
  }

  return new ApiError(message, response.status, payload);
}

/**
 * Central request helper.
 *
 * @param {string} path  API path, e.g. "/api/families/1/documents"
 * @param {object} options
 * @param {string} [options.method]
 * @param {object|FormData} [options.body]  Plain objects are sent as JSON.
 * @param {object} [options.query]          Query parameters (empty values skipped).
 * @param {boolean} [options.auth=true]     Send the X-User-Id header?
 * @param {AbortSignal} [options.signal]
 */
async function request(path, { method = 'GET', body, query, auth = true, signal } = {}) {
  const headers = new Headers();

  if (auth) {
    const userId = getActingUserId();
    if (userId !== null) headers.set('X-User-Id', String(userId));
  }

  let requestBody;
  if (body instanceof FormData) {
    // Never set Content-Type for FormData: the browser adds the multipart boundary.
    requestBody = body;
  } else if (body !== undefined && body !== null) {
    headers.set('Content-Type', 'application/json');
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  }

  if (response.status === 204 || response.status === 205) return null;

  if (!response.ok) throw await toApiError(response);

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  const text = await response.text();
  return text || null;
}

/** Reads the filename out of a Content-Disposition header. */
export function parseFilenameFromDisposition(headerValue) {
  if (!headerValue) return null;

  // RFC 5987 form: filename*=UTF-8''My%20File.pdf  (preferred, supports unicode)
  const extended = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(headerValue);
  if (extended) {
    const charset = (extended[1] || 'utf-8').trim().toLowerCase();
    const rawValue = extended[2].trim().replace(/^"|"$/g, '');
    try {
      return charset === 'utf-8' || charset === 'utf8'
        ? decodeURIComponent(rawValue)
        : rawValue;
    } catch {
      return rawValue;
    }
  }

  // Quoted form: filename="My File.pdf"
  const quoted = /filename\s*=\s*"((?:[^"\\]|\\.)*)"/i.exec(headerValue);
  let raw = quoted ? quoted[1] : null;

  // Unquoted form: filename=MyFile.pdf
  if (raw === null) {
    const plain = /filename\s*=\s*([^;]+)/i.exec(headerValue);
    raw = plain ? plain[1].trim() : null;
  }
  if (!raw) return null;

  raw = raw.replace(/\\(.)/g, '$1').trim();

  // RFC 2047 encoded word: =?UTF-8?Q?Passport=20scan.pdf?= or =?UTF-8?B?...?=
  const encodedWord = /^=\?([^?]+)\?([bqBQ])\?([^?]*)\?=$/.exec(raw);
  if (encodedWord) {
    try {
      const [, charset, encoding, data] = encodedWord;
      if (encoding.toUpperCase() === 'B') {
        const binary = atob(data);
        const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
        return new TextDecoder(charset).decode(bytes);
      }
      const bytes = [];
      for (let i = 0; i < data.length; i += 1) {
        const ch = data[i];
        if (ch === '_') {
          bytes.push(32);
        } else if (ch === '=' && i + 2 < data.length) {
          bytes.push(parseInt(data.slice(i + 1, i + 3), 16));
          i += 2;
        } else {
          bytes.push(ch.charCodeAt(0));
        }
      }
      return new TextDecoder(charset).decode(new Uint8Array(bytes));
    } catch {
      return raw;
    }
  }

  return raw;
}

/** Saves a Blob through a temporary object URL. */
function triggerBrowserDownload(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename || 'download';
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing the URL.
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
}

/**
 * Downloads a document as a blob (an <a href> cannot send X-User-Id).
 * Returns the filename that was used to save the file.
 */
export async function downloadDocument(documentId, fallbackFileName) {
  const headers = new Headers();
  const userId = getActingUserId();
  if (userId !== null) headers.set('X-User-Id', String(userId));

  let response;
  try {
    response = await fetch(buildUrl(`/api/documents/${documentId}/download`), {
      method: 'GET',
      headers,
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  }

  if (!response.ok) {
    // A 500 during download means the stored file could not be decrypted/read.
    if (response.status === 500) {
      throw new ApiError(
        'Could not download the file: the stored file failed to decrypt or is damaged on the server.',
        500
      );
    }
    throw await toApiError(response);
  }

  const blob = await response.blob();
  const headerName = parseFilenameFromDisposition(response.headers.get('content-disposition'));
  const filename = headerName || fallbackFileName || `document-${documentId}`;
  triggerBrowserDownload(blob, filename);
  return filename;
}

/* ------------------------------------------------------------------ */
/* API functions                                                       */
/* ------------------------------------------------------------------ */

export const api = {
  // Families & members
  createFamily: (payload) =>
    request('/api/families', { method: 'POST', body: payload, auth: false }),

  getFamily: (familyId, { signal } = {}) =>
    request(`/api/families/${familyId}`, { signal }),

  getMembers: (familyId, { signal } = {}) =>
    request(`/api/families/${familyId}/members`, { signal }),

  addMember: (familyId, payload) =>
    request(`/api/families/${familyId}/members`, { method: 'POST', body: payload }),

  updateMember: (familyId, memberId, payload) =>
    request(`/api/families/${familyId}/members/${memberId}`, { method: 'PUT', body: payload }),

  removeMember: (familyId, memberId) =>
    request(`/api/families/${familyId}/members/${memberId}`, { method: 'DELETE' }),

  // Categories
  getCategories: ({ signal } = {}) => request('/api/categories', { signal }),

  // Documents
  listDocuments: (familyId, { signal } = {}) =>
    request(`/api/families/${familyId}/documents`, { signal }),

  searchDocuments: (familyId, filters, { signal } = {}) =>
    request(`/api/families/${familyId}/documents/search`, { query: filters, signal }),

  uploadDocument: (familyId, formData) =>
    request(`/api/families/${familyId}/documents`, { method: 'POST', body: formData }),

  getDocument: (documentId, { signal } = {}) =>
    request(`/api/documents/${documentId}`, { signal }),

  updateVisibility: (documentId, payload) =>
    request(`/api/documents/${documentId}/visibility`, { method: 'PUT', body: payload }),

  getAccess: (documentId, { signal } = {}) =>
    request(`/api/documents/${documentId}/access`, { signal }),

  deleteDocument: (documentId) =>
    request(`/api/documents/${documentId}`, { method: 'DELETE' }),

  // Activity log (Admin only)
  getActivity: (familyId, { action, userId } = {}, { signal } = {}) =>
    request(`/api/families/${familyId}/activity`, { query: { action, userId }, signal }),
};

export default api;
