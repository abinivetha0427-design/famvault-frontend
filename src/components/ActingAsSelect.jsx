import { ChevronDown } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { roleLabel } from '../utils/permissions';
import RoleBadge from './RoleBadge';

/**
 * "Acting as" switcher. This demo has no login: picking a member here changes
 * session.userId and the current page re-fetches everything as that person.
 */
export default function ActingAsSelect() {
  const { members, session, switchUser, actingMember } = useSession();

  if (!session) return null;

  return (
    <div className="acting-as">
      <div className="acting-as__row">
        <label htmlFor="acting-as-select" className="acting-as__label">
          Acting as
        </label>
        <div className="acting-as__control">
          <select
            id="acting-as-select"
            className="acting-as__select"
            value={session.userId}
            onChange={(event) => switchUser(Number(event.target.value))}
            aria-describedby="acting-as-note"
          >
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.name} · {member.relationType} · {roleLabel(member.role)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="acting-as__chevron" aria-hidden="true" />
        </div>
        {actingMember ? <RoleBadge role={actingMember.role} /> : null}
      </div>
      <p id="acting-as-note" className="acting-as__note">
        Demo mode: no login. Pick who you are.
      </p>
    </div>
  );
}
