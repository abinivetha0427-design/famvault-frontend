/**
 * Form field wrapper: label + control + error/hint text.
 * Children can be a render function that receives accessibility props:
 *   ({ describedBy, invalid, errorId }) => <input ... />
 */
export default function Field({
  id,
  label,
  error,
  hint,
  optional = false,
  className = '',
  children,
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`.trim()}>
      <label htmlFor={id} className="field-label">
        <span>{label}</span>
        {optional ? <span className="field-optional">Optional</span> : null}
      </label>

      {typeof children === 'function'
        ? children({ describedBy, invalid: Boolean(error), errorId: `${id}-error` })
        : children}

      {error ? (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
