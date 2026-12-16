/** Expiry status helpers shared by chips, cards, the summary strip and filters. */

import { parseApiDate, calendarDayDiff } from './format';

export const EXPIRING_SOON_DAYS = 30;

/**
 * Returns everything the UI needs to describe a document's expiry.
 *  status: 'expired' | 'expiring' | 'valid' | 'none'
 *  tone:   CSS tone used by ExpiryChip ('danger' | 'warning' | 'success' | 'none')
 */
export function getExpiryInfo(expiryDate, today = new Date()) {
  const target = parseApiDate(expiryDate);

  if (!target) {
    return {
      status: 'none',
      tone: 'none',
      shortLabel: 'No expiry',
      label: 'No expiry date',
      daysLeft: null,
      description: 'This document has no expiry date.',
    };
  }

  const daysLeft = calendarDayDiff(target, today);

  if (daysLeft < 0) {
    const overdue = Math.abs(daysLeft);
    return {
      status: 'expired',
      tone: 'danger',
      shortLabel: 'Expired',
      label: overdue === 1 ? 'Expired yesterday' : `Expired ${overdue} days ago`,
      daysLeft,
      description: 'This document has expired.',
    };
  }

  if (daysLeft === 0) {
    return {
      status: 'expiring',
      tone: 'warning',
      shortLabel: 'Expires today',
      label: 'Expires today',
      daysLeft,
      description: 'This document expires today.',
    };
  }

  if (daysLeft <= EXPIRING_SOON_DAYS) {
    return {
      status: 'expiring',
      tone: 'warning',
      shortLabel: 'Expiring soon',
      label: daysLeft === 1 ? 'Expires in 1 day' : `Expires in ${daysLeft} days`,
      daysLeft,
      description: `This document expires within ${EXPIRING_SOON_DAYS} days.`,
    };
  }

  return {
    status: 'valid',
    tone: 'success',
    shortLabel: 'Valid',
    label: `Valid · ${daysLeft} days left`,
    daysLeft,
    description: 'This document is valid.',
  };
}

/**
 * Counts for the summary strip, computed in the browser from the full list of
 * documents this person is allowed to see. Documents without an expiry date
 * count as valid (they never expire).
 */
export function summarizeExpiry(documents = []) {
  const summary = { total: documents.length, expired: 0, expiring: 0, valid: 0 };

  documents.forEach((doc) => {
    const { status } = getExpiryInfo(doc.expiryDate);
    if (status === 'expired') summary.expired += 1;
    else if (status === 'expiring') summary.expiring += 1;
    else summary.valid += 1;
  });

  return summary;
}
