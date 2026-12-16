import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, History, Info, RotateCw, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import ActionBadge from '../components/ActionBadge';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Field from '../components/Field';
import { ActivityTableSkeleton } from '../components/Skeleton';
import { avatarTone, formatDate, formatRelativeTime, formatTime, getInitials } from '../utils/format';
import { canViewActivity, roleLabel } from '../utils/permissions';

const ACTION_OPTIONS = [
  { value: 'UPLOAD', label: 'Upload' },
  { value: 'VIEW', label: 'View' },
  { value: 'DOWNLOAD', label: 'Download' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'ACCESS_CHANGED', label: 'Access changed' },
];

/* ------------------------------------------------------------------ */
/* Admin-only log                                                     */
/* ------------------------------------------------------------------ */

function ActivityLog() {
  const { session, members } = useSession();
  const toast = useToast();

  const familyId = session.familyId;
  const userId = session.userId;

  const [action, setAction] = useState('');
  const [personId, setPersonId] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    api
      .getActivity(familyId, { action, userId: personId }, { signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setLogs(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        const message = err?.message || 'Could not load the activity log.';
        setError(message);
        setLoading(false);
        toast.error(message);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [familyId, action, personId, reloadKey, toast]);

  const filtersActive = Boolean(action || personId);

  const clearFilters = () => {
    setAction('');
    setPersonId('');
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Security</p>
          <h1 className="page-title">Activity log</h1>
          <p className="page-lead">
            A trail of everything that happened in this family vault, newest first.
          </p>
        </div>
        <div className="page-head__aside">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
          >
            <RotateCw size={16} className={loading ? 'spin' : undefined} aria-hidden="true" />
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </header>

      <div className="notice notice--info">
        <Info size={18} aria-hidden="true" />
        <span>
          Only successful actions are recorded. Failed attempts (for example, a blocked upload or
          a denied delete) never appear here.
        </span>
      </div>

      <section className="panel filters-panel filters-panel--compact" aria-labelledby="activity-filters-title">
        <div className="filters-panel__head">
          <h2 id="activity-filters-title" className="filters-panel__title">
            <History size={17} aria-hidden="true" />
            Filter the log
          </h2>
        </div>

        <div className="activity-filters">
          <Field id="activity-action" label="Action">
            {(a) => (
              <select
                id="activity-action"
                className="select"
                value={action}
                onChange={(event) => setAction(event.target.value)}
                aria-describedby={a.describedBy}
              >
                <option value="">All actions</option>
                {ACTION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field id="activity-person" label="Person">
            {(a) => (
              <select
                id="activity-person"
                className="select"
                value={personId}
                onChange={(event) => setPersonId(event.target.value)}
                aria-describedby={a.describedBy}
              >
                <option value="">All people</option>
                {members.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.name}
                    {Number(member.userId) === Number(userId) ? ' (You)' : ''} ·{' '}
                    {member.relationType}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <div className="activity-filters__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={clearFilters}
              disabled={!filtersActive}
            >
              Clear filters
            </button>
          </div>
        </div>
      </section>

      <section className="panel activity-panel" aria-label="Activity entries">
        <div className="results__head">
          <h2 className="results__title">{filtersActive ? 'Filtered activity' : 'All activity'}</h2>
          {!loading && !error ? (
            <span className="results__count">
              {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
              {filtersActive ? ' match your filters' : ''}
            </span>
          ) : null}
        </div>

        {loading ? (
          <div className="table-wrap">
            <table className="activity-table">
              <caption className="sr-only">Loading activity…</caption>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Person</th>
                  <th scope="col">Action</th>
                  <th scope="col">Document</th>
                </tr>
              </thead>
              <tbody>
                <ActivityTableSkeleton rows={6} />
              </tbody>
            </table>
          </div>
        ) : error ? (
          <ErrorState
            title="Couldn't load the activity log"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        ) : logs.length === 0 ? (
          filtersActive ? (
            <EmptyState
              icon={History}
              title="No activity matches these filters"
              message="Try picking a different person or action, or clear the filters to see the whole log."
              action={
                <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={History}
              title="No activity yet"
              message="Uploads, views, downloads, deletions and access changes will be recorded here as family members use the vault."
            />
          )
        ) : (
          <div className="table-wrap">
            <table className="activity-table">
              <caption className="sr-only">
                Family activity log, newest first. Times show a relative hint on hover.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Person</th>
                  <th scope="col">Action</th>
                  <th scope="col">Document</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td data-label="Time">
                      <time
                        className="time-cell"
                        dateTime={log.createdAt}
                        title={formatRelativeTime(log.createdAt)}
                      >
                        <span className="time-cell__date">{formatDate(log.createdAt)}</span>
                        <span className="time-cell__time">{formatTime(log.createdAt)}</span>
                      </time>
                    </td>
                    <td data-label="Person">
                      <span className="person-cell">
                        <span
                          className={`avatar avatar--sm avatar--${avatarTone(log.userName)}`}
                          aria-hidden="true"
                        >
                          {getInitials(log.userName)}
                        </span>
                        <span className="person-cell__name">
                          {log.userName || 'Unknown'}
                          {Number(log.userId) === Number(userId) ? (
                            <span className="you-tag">You</span>
                          ) : null}
                        </span>
                      </span>
                    </td>
                    <td data-label="Action">
                      <ActionBadge action={log.action} />
                    </td>
                    <td data-label="Document">
                      <span className="doc-cell">
                        <strong>{log.documentTitle}</strong>
                        <span>Document #{log.documentId}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page guard                                                         */
/* ------------------------------------------------------------------ */

export default function ActivityPage() {
  const { session, actingMember } = useSession();
  const role = actingMember?.role;

  if (!canViewActivity(role)) {
    return (
      <div className="page">
        <div className="message-screen">
          <span className="message-screen__icon message-screen__icon--amber" aria-hidden="true">
            <ShieldCheck size={30} />
          </span>
          <h1 className="message-screen__title">Admins only</h1>
          <p className="message-screen__text">
            The activity log shows who uploaded, viewed, downloaded, deleted or changed access
            for every document, so only Admins can open it.
          </p>
          <p className="message-screen__text">
            You're acting as <strong>{roleLabel(role)}</strong>. Switch <em>Acting as</em> to an
            Admin to see the log.
          </p>
          <div className="message-screen__actions">
            <Link to={`/family/${session.familyId}/documents`} className="btn btn--primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to documents
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ActivityLog />;
}
