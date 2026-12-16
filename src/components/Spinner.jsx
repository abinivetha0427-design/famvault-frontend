import { Loader2 } from 'lucide-react';
import { BrandMark } from './Brand';

/** Small inline loading spinner. Pass `label` to expose it to screen readers. */
export function Spinner({ size = 18, label, className = '' }) {
  return (
    <span className={`spinner ${className}`.trim()}>
      <Loader2 size={size} className="spin" aria-hidden="true" />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

/** Full-screen loading splash (used while a remembered session is verified). */
export function FullPageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <BrandMark size={56} />
      <Spinner size={24} />
      <p>{label}</p>
    </div>
  );
}

export default Spinner;
