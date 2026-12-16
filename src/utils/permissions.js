/**
 * UI permission rules. The backend enforces everything; these helpers only decide
 * what the interface shows, hides or disables for the acting person.
 */

export const ROLE_LABELS = {
  ADMIN: 'Admin',
  MEMBER: 'Member',
  VIEWER: 'Viewer',
};

export function roleLabel(role) {
  return ROLE_LABELS[role] || role || 'Member';
}

export function isAdmin(role) {
  return role === 'ADMIN';
}

/** Admin and Member can upload; Viewer cannot. */
export function canUpload(role) {
  return role === 'ADMIN' || role === 'MEMBER';
}

export function canManageMembers(role) {
  return role === 'ADMIN';
}

export function canViewActivity(role) {
  return role === 'ADMIN';
}

export function isOwner(document, userId) {
  if (!document || userId === null || userId === undefined) return false;
  return Number(document.ownerId) === Number(userId);
}

/** Admin deletes any visible document; Member only their own; Viewer never. */
export function canDeleteDocument(document, role, userId) {
  if (!document) return false;
  if (role === 'ADMIN') return true;
  if (role === 'MEMBER') return isOwner(document, userId);
  return false;
}

/** Only the owner or an Admin can see/change who has access. */
export function canManageAccess(document, role, userId) {
  if (!document) return false;
  return isOwner(document, userId) || role === 'ADMIN';
}

/** Only the owner can make a document private. */
export function canMakePrivate(document, userId) {
  return isOwner(document, userId);
}

/** Derives EVERYONE | SELECTED | PRIVATE from a DocumentResponse. */
export function getVisibilityLevel(document) {
  if (!document) return 'EVERYONE';
  if (document.privateDocument) return 'PRIVATE';
  if (document.selectedOnly) return 'SELECTED';
  return 'EVERYONE';
}

export const VISIBILITY_LEVELS = ['EVERYONE', 'SELECTED', 'PRIVATE'];

export const VISIBILITY_TEXT = {
  EVERYONE: {
    label: 'Everyone',
    title: 'Everyone in the family',
    description: 'Every member of the family can view and download this document.',
  },
  SELECTED: {
    label: 'Selected',
    title: 'Selected members only',
    description:
      'Only the owner, Admins and the chosen members can see this document.',
  },
  PRIVATE: {
    label: 'Private',
    title: 'Only me (private locker)',
    description: 'Only the owner can see this document. Not even an Admin can open it.',
  },
};
