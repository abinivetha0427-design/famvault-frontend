import { useId } from 'react';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { avatarTone, getInitials } from '../utils/format';
import RoleBadge from './RoleBadge';

/**
 * Checklist of family members used for "Selected members only" visibility.
 * The uploader / owner is excluded (they always have access) and the note
 * explains that Admins always see selected documents.
 */
export default function MemberChecklist({
  members,
  selectedUserIds = [],
  onChange,
  excludeUserIds = [],
  disabled = false,
  legend = 'Choose who can see it',
  hint,
}) {
  const idPrefix = useId();
  const excluded = new Set(excludeUserIds.map(Number));
  const selected = new Set(selectedUserIds.map(Number));
  const candidates = members.filter((member) => !excluded.has(Number(member.userId)));

  const toggle = (userId) => {
    const numeric = Number(userId);
    const next = new Set(selected);
    if (next.has(numeric)) next.delete(numeric);
    else next.add(numeric);
    onChange(Array.from(next));
  };

  return (
    <fieldset className="checklist" disabled={disabled}>
      <legend className="checklist__legend">{legend}</legend>
      <div className="checklist__header">
        <span className="checklist__count" aria-live="polite">
          <UserCheck size={14} aria-hidden="true" />
          {selected.size} selected
        </span>
      </div>

      <p className="checklist__note">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>
          The Admin always sees a selected document automatically. You always have access to
          your own documents.
        </span>
      </p>

      {hint ? <p className="checklist__hint">{hint}</p> : null}

      {candidates.length === 0 ? (
        <p className="checklist__empty">
          No other members are in this family yet. Add members on the Members page first.
        </p>
      ) : (
        <ul className="checklist__list">
          {candidates.map((member) => {
            const userId = Number(member.userId);
            const checked = selected.has(userId);
            const inputId = `${idPrefix}-${userId}`;
            return (
              <li key={member.memberId ?? userId}>
                <label
                  htmlFor={inputId}
                  className={`checklist__item ${checked ? 'is-checked' : ''}`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    className="checklist__checkbox"
                    checked={checked}
                    onChange={() => toggle(userId)}
                    disabled={disabled}
                  />
                  <span className={`avatar avatar--sm avatar--${avatarTone(member.name)}`} aria-hidden="true">
                    {getInitials(member.name)}
                  </span>
                  <span className="checklist__person">
                    <span className="checklist__name">{member.name}</span>
                    <span className="checklist__meta">{member.relationType}</span>
                  </span>
                  <RoleBadge role={member.role} showHint={false} />
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
