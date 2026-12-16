import { CalendarCheck, CalendarClock, CalendarOff, CalendarX } from 'lucide-react';
import { getExpiryInfo } from '../utils/expiry';

const TONE_ICONS = {
  danger: CalendarX,
  warning: CalendarClock,
  success: CalendarCheck,
  none: CalendarOff,
};

/**
 * Expiry status chip.
 *  - full=false (cards): "Expired" / "Expiring soon" / "Valid" / "No expiry"
 *  - full=true  (details): "Expired 12 days ago" / "Expires in 9 days" / ...
 */
export default function ExpiryChip({ expiryDate, full = false, className = '' }) {
  const info = getExpiryInfo(expiryDate);
  const Icon = TONE_ICONS[info.tone] || CalendarOff;
  const text = full ? info.label : info.shortLabel;

  return (
    <span
      className={`badge expiry-chip expiry-chip--${info.tone} ${className}`.trim()}
      title={info.label}
    >
      <Icon size={12} aria-hidden="true" />
      {text}
    </span>
  );
}
