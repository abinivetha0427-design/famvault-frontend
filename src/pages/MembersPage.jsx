import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Info,
  Mail,
  Pencil,
  RotateCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import Field from '../components/Field';
import { MemberListSkeleton } from '../components/Skeleton';
import { Spinner } from '../components/Spinner';
import RoleBadge from '../components/RoleBadge';
import { avatarTone, getInitials } from '../utils/format';
import { canManageMembers, roleLabel } from '../utils/permissions';
import {
  RELATION_SUGGESTIONS,
  validateAddMember,
  validateMemberEdit,
} from '../utils/validators';

const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Admin', description: 'Manage members, upload, change access, see the activity log' },
  { value: 'MEMBER', label: 'Member', description: 'Upload documents and manage their own' },
  { value: 'VIEWER', label: 'Viewer', description: 'View and download only' },
];

/* ------------------------------------------------------------------ */
/* Add member form (Admin only)                                       */
/* ------------------------------------------------------------------ */

function AddMemberForm() {
  const { session, refreshMembers } = useSession();
  const toast = useToast();

  const [values, setValues] = useState({ name: '', email: '', relationType: '', role: 'MEMBER' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const prefix = 'add-member';

  const update = (field) => (event) => {
    const { value } = event.target;
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateAddMember(values);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = ['name', 'email', 'relationType', 'role'].find((field) => nextErrors[field]);
      document.getElementById(`${prefix}-${firstInvalid}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.addMember(session.familyId, {
        name: values.name.trim(),
        email: values.email.trim(),
        relationType: values.relationType.trim(),
        role: values.role,
      });
      await refreshMembers();
      toast.success(`${created.name} was added as ${roleLabel(created.role)}.`);
      setValues({ name: '', email: '', relationType: '', role: 'MEMBER' });
      setErrors({});
      setFormError('');
    } catch (error) {
      const message = error?.message || 'Could not add this member.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="add-member">
      <div className="add-member__head">
        <span className="add-member__icon" aria-hidden="true">
          <UserPlus size={19} />
        </span>
        <div>
          <h2 className="panel__title">Add a member</h2>
          <p className="panel__subtitle">They can open the family with the Family ID and their User ID.</p>
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <Field id={`${prefix}-name`} label="Name" error={errors.name}>
          {(a) => (
            <input
              id={`${prefix}-name`}
              className="input"
              type="text"
              placeholder="e.g. Rohan Sharma"
              value={values.name}
              onChange={update('name')}
              maxLength={80}
              autoComplete="off"
              disabled={submitting}
              aria-invalid={a.invalid || undefined}
              aria-describedby={a.describedBy}
            />
          )}
        </Field>

        <Field id={`${prefix}-email`} label="Email" error={errors.email}>
          {(a) => (
            <input
              id={`${prefix}-email`}
              className="input"
              type="email"
              placeholder="rohan@example.com"
              value={values.email}
              onChange={update('email')}
              maxLength={120}
              autoComplete="off"
              disabled={submitting}
              aria-invalid={a.invalid || undefined}
              aria-describedby={a.describedBy}
            />
          )}
        </Field>

        <div className="form-row">
          <Field
            id={`${prefix}-relationType`}
            label="Relation"
            error={errors.relationType}
            hint="Pick a suggestion or type your own."
          >
            {(a) => (
              <input
                id={`${prefix}-relationType`}
                className="input"
                type="text"
                list="relation-suggestions"
                placeholder="e.g. Father"
                value={values.relationType}
                onChange={update('relationType')}
                maxLength={40}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              />
            )}
          </Field>

          <Field id={`${prefix}-role`} label="Role" error={errors.role}>
            {(a) => (
              <select
                id={`${prefix}-role`}
                className="select"
                value={values.role}
                onChange={update('role')}
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              >
                {ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <p className="role-hint">
          {ROLE_OPTIONS.find((option) => option.value === values.role)?.description}
        </p>

        {formError ? (
          <div className="form-alert" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? <Spinner size={16} /> : <UserPlus size={16} aria-hidden="true" />}
          {submitting ? 'Adding member…' : 'Add member'}
        </button>
      </form>

      <div className="role-guide">
        <p className="role-guide__title">
          <ShieldCheck size={15} aria-hidden="true" />
          What each role can do
        </p>
        <ul>
          {ROLE_OPTIONS.map((option) => (
            <li key={option.value}>
              <RoleBadge role={option.value} showHint={false} />
              <span>{option.description}.</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Member card with inline edit                                       */
/* ------------------------------------------------------------------ */

function MemberCard({ member, isSelf, canManage, onRemove }) {
  const { family, refreshMembers } = useSession();
  const toast = useToast();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ relationType: member.relationType, role: member.role });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Keep the draft in sync when this member changes while not editing.
  useEffect(() => {
    if (!editing) {
      setDraft({ relationType: member.relationType, role: member.role });
      setErrors({});
    }
  }, [editing, member.relationType, member.role]);

  const startEdit = () => {
    setDraft({ relationType: member.relationType, role: member.role });
    setErrors({});
    setEditing(true);
  };

  const cancelEdit = () => {
    if (saving) return;
    setEditing(false);
    setErrors({});
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;

    const nextErrors = validateMemberEdit(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const updated = await api.updateMember(family.id, member.memberId, {
        relationType: draft.relationType.trim(),
        role: draft.role,
      });
      await refreshMembers();
      toast.success(`${updated.name} is now ${roleLabel(updated.role)} · ${updated.relationType}.`);
      setEditing(false);
    } catch (error) {
      toast.error(error?.message || 'Could not update this member.');
    } finally {
      setSaving(false);
    }
  };

  const editPrefix = `edit-member-${member.memberId}`;

  return (
    <article className={`member-card ${isSelf ? 'is-self' : ''}`}>
      <span className={`avatar avatar--lg avatar--${avatarTone(member.name)}`} aria-hidden="true">
        {getInitials(member.name)}
      </span>

      <div className="member-card__body">
        <div className="member-card__top">
          <div className="member-card__name-row">
            <h3 className="member-card__name">{member.name}</h3>
            {isSelf ? <span className="you-tag">You</span> : null}
          </div>
          <RoleBadge role={member.role} />
        </div>

        {editing ? (
          <form className="member-edit" onSubmit={handleSave} noValidate>
            <div className="form-row">
              <Field id={`${editPrefix}-relation`} label="Relation" error={errors.relationType}>
                {(a) => (
                  <input
                    id={`${editPrefix}-relation`}
                    className="input input--sm"
                    type="text"
                    list="relation-suggestions"
                    value={draft.relationType}
                    onChange={(event) =>
                      setDraft((previous) => ({ ...previous, relationType: event.target.value }))
                    }
                    maxLength={40}
                    autoComplete="off"
                    disabled={saving}
                    aria-invalid={a.invalid || undefined}
                    aria-describedby={a.describedBy}
                  />
                )}
              </Field>

              <Field id={`${editPrefix}-role`} label="Role" error={errors.role}>
                {(a) => (
                  <select
                    id={`${editPrefix}-role`}
                    className="select select--sm"
                    value={draft.role}
                    onChange={(event) =>
                      setDraft((previous) => ({ ...previous, role: event.target.value }))
                    }
                    disabled={saving}
                    aria-invalid={a.invalid || undefined}
                    aria-describedby={a.describedBy}
                  >
                    {ROLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>

            <div className="member-edit__actions">
              <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
                {saving ? <Spinner size={15} /> : <Check size={15} aria-hidden="true" />}
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={cancelEdit}
                disabled={saving}
              >
                <X size={15} aria-hidden="true" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p className="member-card__meta">
              <Mail size={14} aria-hidden="true" />
              <a href={`mailto:${member.email}`} className="member-card__email">
                {member.email}
              </a>
            </p>

            <div className="member-card__tags">
              <span className="relation-chip">
                <Users size={13} aria-hidden="true" />
                {member.relationType}
              </span>
              <span className="member-card__ids">
                Member #{member.memberId} · User #{member.userId}
              </span>
            </div>

            {canManage ? (
              <div className="member-card__actions">
                <button type="button" className="btn btn--secondary btn--sm" onClick={startEdit}>
                  <Pencil size={14} aria-hidden="true" />
                  Edit relation &amp; role
                </button>
                <button
                  type="button"
                  className="btn btn--danger-ghost btn--sm"
                  onClick={() => onRemove(member)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Members page                                                       */
/* ------------------------------------------------------------------ */

export default function MembersPage() {
  const {
    session,
    members,
    actingMember,
    refreshMembers,
    leaveFamily,
  } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const [refreshing, setRefreshing] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const role = actingMember?.role;
  const canManage = canManageMembers(role);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshMembers();
    } catch (error) {
      toast.error(error?.message || 'Could not reload the members.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget || removeBusy) return;
    setRemoveBusy(true);
    const target = removeTarget;
    const removingSelf = Number(target.userId) === Number(session.userId);

    try {
      await api.removeMember(session.familyId, target.memberId);
      setRemoveTarget(null);

      if (removingSelf) {
        toast.info(
          `You removed yourself (${target.name}) from the family. Open the family as another member to continue.`
        );
        leaveFamily();
        navigate('/');
        return;
      }

      toast.success(`${target.name} was removed from the family.`);
      try {
        await refreshMembers();
      } catch (refreshError) {
        toast.error(refreshError?.message || 'Member removed, but the list could not be reloaded.');
      }
    } catch (error) {
      toast.error(error?.message || 'Could not remove this member.');
      setRemoveTarget(null);
    } finally {
      setRemoveBusy(false);
    }
  };

  return (
    <div className="page">
      <datalist id="relation-suggestions">
        {RELATION_SUGGESTIONS.map((relation) => (
          <option key={relation} value={relation} />
        ))}
      </datalist>

      <header className="page-head">
        <div>
          <p className="page-eyebrow">Family</p>
          <h1 className="page-title">Members</h1>
          <p className="page-lead">
            {canManage
              ? 'Add people to your family vault and decide what each person can do.'
              : 'The people who share this family vault. Only an Admin can add, edit or remove members.'}
          </p>
        </div>
        <div className="page-head__aside">
          <span className="count-pill">
            <Users size={15} aria-hidden="true" />
            {members.length} {members.length === 1 ? 'member' : 'members'}
          </span>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RotateCw size={15} className={refreshing ? 'spin' : undefined} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </header>

      {!canManage ? (
        <div className="notice notice--info">
          <Info size={18} aria-hidden="true" />
          <span>
            You're acting as <strong>{roleLabel(role)}</strong>. Adding, editing and removing
            members is limited to Admins — switch <em>Acting as</em> to an Admin to make changes.
          </span>
        </div>
      ) : null}

      <div className={`members-layout ${canManage ? '' : 'members-layout--single'}`}>
        {canManage ? (
          <aside className="panel add-member-panel" aria-label="Add a member">
            <AddMemberForm />
          </aside>
        ) : null}

        <section className="members-main" aria-label="Family members">
          {refreshing ? (
            <MemberListSkeleton count={Math.max(2, members.length)} />
          ) : (
            <div className="member-list">
              {members.map((member) => (
                <MemberCard
                  key={member.memberId}
                  member={member}
                  isSelf={Number(member.userId) === Number(session.userId)}
                  canManage={canManage}
                  onRemove={setRemoveTarget}
                />
              ))}
            </div>
          )}

          {!refreshing && members.length === 0 ? (
            <p className="muted">No members to show yet.</p>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove this member?"
        tone="danger"
        confirmLabel="Remove member"
        busy={removeBusy}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        message={
          removeTarget ? (
            <>
              <strong>{removeTarget.name}</strong> will lose access to this family vault. Their
              documents stay in the vault. The last Admin cannot be removed.
            </>
          ) : (
            ''
          )
        }
      />
    </div>
  );
}
