import { Tag } from 'lucide-react';

const CATEGORY_TONES = {
  identity: 'teal',
  education: 'indigo',
  property: 'amber',
  vehicle: 'sky',
  insurance: 'violet',
  medical: 'rose',
  finance: 'emerald',
  other: 'slate',
};

/** Category pill with a fixed colour per category name. */
export default function CategoryBadge({ name, className = '' }) {
  const label = name || 'Other';
  const tone = CATEGORY_TONES[label.toLowerCase()] || 'slate';
  return (
    <span
      className={`badge category-badge category-badge--${tone} ${className}`.trim()}
      title={`Category: ${label}`}
    >
      <Tag size={11} aria-hidden="true" />
      {label}
    </span>
  );
}
