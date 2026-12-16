import { Globe, Lock, Users } from 'lucide-react';
import { VISIBILITY_TEXT } from '../utils/permissions';

const VISIBILITY_ICONS = { EVERYONE: Globe, SELECTED: Users, PRIVATE: Lock };

/** Visibility pill: Everyone (globe), Selected (users), Private (lock). */
export default function VisibilityBadge({ level = 'EVERYONE', className = '' }) {
  const key = VISIBILITY_TEXT[level] ? level : 'EVERYONE';
  const Icon = VISIBILITY_ICONS[key];
  const meta = VISIBILITY_TEXT[key];
  return (
    <span
      className={`badge visibility-badge visibility-badge--${key.toLowerCase()} ${className}`.trim()}
      title={meta.description}
    >
      <Icon size={12} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
