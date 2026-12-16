import { Eye, ShieldCheck, User } from 'lucide-react';
import { roleLabel } from '../utils/permissions';

const ROLE_META = {
  ADMIN: {
    icon: ShieldCheck,
    className: 'role-badge--admin',
    hint: 'Admin: manages members, uploads documents, sees the activity log and can manage access.',
  },
  MEMBER: {
    icon: User,
    className: 'role-badge--member',
    hint: 'Member: can upload documents and manage the ones they own.',
  },
  VIEWER: {
    icon: Eye,
    className: 'role-badge--viewer',
    hint: 'Viewer: can view and download documents only.',
  },
};

/** Colour-coded role pill: Admin (violet), Member (teal), Viewer (slate). */
export default function RoleBadge({ role, className = '', showHint = true }) {
  const meta = ROLE_META[role] || ROLE_META.MEMBER;
  const Icon = meta.icon;
  return (
    <span
      className={`badge role-badge ${meta.className} ${className}`.trim()}
      title={showHint ? meta.hint : undefined}
    >
      <Icon size={12} aria-hidden="true" />
      {roleLabel(role)}
    </span>
  );
}
