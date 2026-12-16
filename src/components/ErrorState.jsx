import { AlertTriangle, RotateCw } from 'lucide-react';

/** Inline error panel with an optional retry button. */
export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  children,
  compact = false,
}) {
  return (
    <div className={`error-state ${compact ? 'error-state--compact' : ''}`.trim()} role="alert">
      <span className="error-state__icon" aria-hidden="true">
        <AlertTriangle size={compact ? 20 : 26} />
      </span>
      <div className="error-state__body">
        <h3 className="error-state__title">{title}</h3>
        {message ? <p className="error-state__message">{message}</p> : null}
        {children ? <div className="error-state__extra">{children}</div> : null}
        {onRetry ? (
          <div className="error-state__actions">
            <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
              <RotateCw size={15} aria-hidden="true" />
              {retryLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
