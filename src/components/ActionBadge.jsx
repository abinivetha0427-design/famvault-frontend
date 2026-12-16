import { Download, Eye, KeyRound, Trash2, UploadCloud } from 'lucide-react';

const ACTION_META = {
  UPLOAD: { label: 'UPLOAD', icon: UploadCloud },
  VIEW: { label: 'VIEW', icon: Eye },
  DOWNLOAD: { label: 'DOWNLOAD', icon: Download },
  DELETE: { label: 'DELETE', icon: Trash2 },
  ACCESS_CHANGED: { label: 'ACCESS_CHANGED', icon: KeyRound },
};

/** Colour-coded activity action badge. */
export default function ActionBadge({ action, className = '' }) {
  const meta = ACTION_META[action] || { label: action || 'UNKNOWN', icon: Eye };
  const Icon = meta.icon;
  const key = ACTION_META[action] ? action.toLowerCase() : 'unknown';
  return (
    <span className={`badge action-badge action-badge--${key} ${className}`.trim()}>
      <Icon size={12} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
