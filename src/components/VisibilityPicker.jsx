import { useId } from 'react';
import { Globe, Lock, Users } from 'lucide-react';

const OPTIONS = [
  {
    value: 'EVERYONE',
    icon: Globe,
    title: 'Everyone in the family',
    description: 'Every member of the family can view and download this document.',
  },
  {
    value: 'SELECTED',
    icon: Users,
    title: 'Selected members only',
    description:
      'Like a WhatsApp status for documents: choose exactly who can see it. You and the Admins always have access.',
  },
  {
    value: 'PRIVATE',
    icon: Lock,
    title: 'Only me (private locker)',
    description: 'Only you can see this document. Not even an Admin can open it.',
  },
];

/**
 * Three radio cards for choosing visibility.
 * `disablePrivate` is used for an Admin who is not the owner (only the owner
 * can make a document private).
 */
export default function VisibilityPicker({
  value,
  onChange,
  name = 'visibility',
  disablePrivate = false,
  privateBlockedMessage = 'Only the owner can make this document private.',
  disabled = false,
  legend = 'Who can see this document?',
  showLegend = true,
}) {
  const groupId = useId();

  return (
    <fieldset className="visibility-picker" disabled={disabled}>
      {showLegend ? <legend className="field-label">{legend}</legend> : null}
      <div className="visibility-picker__grid">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const blocked = option.value === 'PRIVATE' && disablePrivate;
          const selected = value === option.value;
          const inputId = `${groupId}-${option.value}`;
          const isDisabled = disabled || blocked;

          return (
            <label
              key={option.value}
              htmlFor={inputId}
              className={[
                'visibility-option',
                selected ? 'is-selected' : '',
                isDisabled ? 'is-disabled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              title={blocked ? privateBlockedMessage : undefined}
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                disabled={isDisabled}
                className="visibility-option__input"
              />
              <span className="visibility-option__icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span className="visibility-option__text">
                <span className="visibility-option__title">{option.title}</span>
                <span className="visibility-option__desc">
                  {blocked ? privateBlockedMessage : option.description}
                </span>
              </span>
              <span className="visibility-option__radio" aria-hidden="true" />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
