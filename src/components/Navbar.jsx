import { Link, useLocation } from 'react-router-dom';
import { Files, History, LogOut, UploadCloud, Users } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { canUpload, canViewActivity } from '../utils/permissions';
import Brand from './Brand';
import ActingAsSelect from './ActingAsSelect';

/**
 * Top bar (brand, family name, "Acting as", Switch family) and the family tab
 * navigation. Upload is hidden for Viewers and Activity is shown to Admins only.
 */
export default function Navbar() {
  const { family, members, session, actingMember, leaveFamily } = useSession();
  const location = useLocation();

  if (!session) return null;

  const base = `/family/${session.familyId}`;
  const role = actingMember?.role;

  const tabs = [
    { key: 'documents', to: `${base}/documents`, label: 'Documents', icon: Files },
    canUpload(role) && {
      key: 'upload',
      to: `${base}/documents/upload`,
      label: 'Upload',
      icon: UploadCloud,
    },
    { key: 'members', to: `${base}/members`, label: 'Members', icon: Users },
    canViewActivity(role) && {
      key: 'activity',
      to: `${base}/activity`,
      label: 'Activity',
      icon: History,
    },
  ].filter(Boolean);

  const isActive = (key) => {
    const path = location.pathname;
    if (key === 'documents') {
      return (
        path === `${base}/documents` ||
        (path.startsWith(`${base}/documents/`) && !path.startsWith(`${base}/documents/upload`))
      );
    }
    if (key === 'upload') return path.startsWith(`${base}/documents/upload`);
    return path === `${base}/${key}` || path.startsWith(`${base}/${key}/`);
  };

  return (
    <header className="app-header">
      <div className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="topbar__brand" aria-label="FamVault home">
            <Brand subtitle="Family Document Locker" />
          </Link>

          <div className="topbar__family">
            <span className="topbar__family-label">Family</span>
            <span className="topbar__family-name" title={family?.name || ''}>
              {family?.name || '—'}
            </span>
            <span className="topbar__family-meta">
              <Users size={13} aria-hidden="true" />
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          </div>

          <div className="topbar__acting">
            <ActingAsSelect />
          </div>

          <Link
            to="/"
            className="btn btn--topbar topbar__switch"
            onClick={leaveFamily}
          >
            <LogOut size={15} aria-hidden="true" />
            Switch family
          </Link>
        </div>
      </div>

      <nav className="tabs" aria-label="Family sections">
        <div className="tabs__inner">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.key);
            return (
              <Link
                key={tab.key}
                to={tab.to}
                className={`tab ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
