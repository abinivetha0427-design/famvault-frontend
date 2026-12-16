import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileQuestion,
  Globe,
  Info,
  KeyRound,
  Lock,
  Pencil,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { api, downloadDocument } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import CategoryBadge from '../components/CategoryBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorState from '../components/ErrorState';
import ExpiryChip from '../components/ExpiryChip';
import FileTypeTile from '../components/FileTypeTile';
import MemberChecklist from '../components/MemberChecklist';
import Modal from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import { Spinner } from '../components/Spinner';
import VisibilityBadge from '../components/VisibilityBadge';
import VisibilityPicker from '../components/VisibilityPicker';
import {
  formatBytes,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  humanFileType,
} from '../utils/format';
import {
  VISIBILITY_TEXT,
  canDeleteDocument,
  canMakePrivate,
  canManageAccess,
  getVisibilityLevel,
  isOwner,
} from '../utils/permissions';

/* ------------------------------------------------------------------ */
/* Who can see this — summary panel                                   */
/* ------------------------------------------------------------------ */

function AccessSummary({ access, doc, members, owner }) {
  const level = VISIBILITY_TEXT[access.visibility] ? access.visibility : 'EVERYONE';
  const meta = VISIBILITY_TEXT[level];
  const Icon = level === 'PRIVATE' ? Lock : level === 'SELECTED' ? Users : Globe;

  const ownerId = Number(doc.ownerId);
  const allowedIds = Array.from(
    new Set((access.allowedUserIds || []).map(Number).filter((id) => id !== ownerId))
  );

  return (
    <div className="access-summary">
      <div className={`access-summary__level access-summary__level--${level.toLowerCase()}`}>
        <span className="access-summary__icon" aria-hidden="true">
          <Icon size={20} />
        </span>
        <div>
          <strong>{meta.title}</strong>
          <p>{meta.description}</p>
        </div>
      </div>

      {level === 'EVERYONE' ? (
        <p className="access-summary__hint">
          All {members.length} {members.length === 1 ? 'member' : 'members'} of the family can
          open this document.
        </p>
      ) : null}

      {level === 'PRIVATE' ? (
        <p className="access-summary__hint">
          This document lives in the private locker. Nobody else — not even an Admin — can see
          it.
        </p>
      ) : null}

      {level === 'SELECTED' ? (
        <div className="access-summary__members">
          <span className="access-summary__label">Chosen members</span>
          {allowedIds.length === 0 ? (
            <p className="access-summary__empty">
              No extra members chosen yet — only the owner and Admins can see this document.
            </p>
          ) : (
            <ul className="member-chips">
              {allowedIds.map((id) => {
                const member = members.find((item) => Number(item.userId) === id);
                return (
                  <li key={id} className="member-chip">
                    <Users size={13} aria-hidden="true" />
                    {member ? (
                      <>
                        {member.name} <span>· {member.relationType}</span>
                      </>
                    ) : (
                      <>Former member · User #{id}</>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="access-summary__hint">
            The owner and Admins can always see selected documents.
          </p>
        </div>
      ) : null}

      {!owner ? (
        <p className="access-note">
          <Lock size={14} aria-hidden="true" />
          Only the owner can make this document private.
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Change access modal                                                */
/* ------------------------------------------------------------------ */

function AccessModal({ open, onClose, doc, members, owner, access, onSaved }) {
  const toast = useToast();

  const [visibility, setVisibility] = useState('EVERYONE');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Re-initialise the form from the current access every time the modal opens.
  useEffect(() => {
    if (!open) return;
    const ownerId = Number(doc.ownerId);
    const current = access?.visibility || getVisibilityLevel(doc);
    const canPrivate = canMakePrivate(doc, ownerId);
    setVisibility(current === 'PRIVATE' && !canPrivate ? 'EVERYONE' : current);
    setSelectedUserIds(
      (access?.allowedUserIds || []).map(Number).filter((id) => id !== ownerId)
    );
    setFormError('');
    setSaving(false);
  }, [open, access, doc]);

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setFormError('');

    try {
      const ownerId = Number(doc.ownerId);
      const payload = {
        visibility,
        allowedUserIds:
          visibility === 'SELECTED'
            ? Array.from(new Set(selectedUserIds.map(Number))).filter((id) => id !== ownerId)
            : [],
      };
      const updated = await api.updateVisibility(doc.id, payload);
      toast.success('Who can see this document was updated.');
      onSaved(updated);
    } catch (error) {
      const message = error?.message || 'Could not update who can see this document.';
      setFormError(message);
      toast.error(message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Change access"
      size="lg"
      hideCloseButton={saving}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={handleClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn--primary" onClick={handleSave} disabled={saving}>
            {saving ? <Spinner size={16} /> : <Check size={16} aria-hidden="true" />}
            {saving ? 'Saving…' : 'Save access'}
          </button>
        </>
      }
    >
      <div className="access-modal">
        <div className="access-modal__doc">
          <FileTypeTile fileType={doc.fileType} fileName={doc.originalFileName} size="sm" />
          <div>
            <strong>{doc.title}</strong>
            <span>
              Owned by {doc.ownerName}
              {owner ? ' (you)' : ''}
            </span>
          </div>
        </div>

        <VisibilityPicker
          value={visibility}
          onChange={(next) => {
            setVisibility(next);
            setFormError('');
          }}
          name="access-visibility"
          legend="Who can see this document?"
          disablePrivate={!owner}
          privateBlockedMessage="Only the owner can make this document private."
          disabled={saving}
        />

        {!owner ? (
          <p className="access-note">
            <Lock size={14} aria-hidden="true" />
            You're changing access as an Admin. Only the owner ({doc.ownerName}) can switch this
            document to Private.
          </p>
        ) : null}

        {visibility === 'SELECTED' ? (
          <div className="selected-panel">
            <MemberChecklist
              members={members}
              selectedUserIds={selectedUserIds}
              onChange={setSelectedUserIds}
              excludeUserIds={[doc.ownerId]}
              disabled={saving}
              legend="Chosen members"
            />
            {selectedUserIds.length === 0 ? (
              <div className="notice notice--warning" role="status">
                <AlertCircle size={17} aria-hidden="true" />
                <span>
                  No members are chosen — only the owner and Admins will be able to see this
                  document.
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {formError ? (
          <div className="form-alert" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function DocumentDetailsPage() {
  const { docId } = useParams();
  const { session, family, actingMember, members } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const familyId = session.familyId;
  const userId = session.userId;
  const role = actingMember?.role;

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [access, setAccess] = useState(null);
  const [accessLoading, setAccessLoading] = useState(false);
  const [accessError, setAccessError] = useState(null);
  const [accessReloadKey, setAccessReloadKey] = useState(0);

  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  /* Fetch the document. This also records a VIEW in the activity log. */
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setDoc(null);

    api
      .getDocument(docId)
      .then((data) => {
        if (!active) return;
        setDoc(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError({
          status: err?.status || 0,
          message: err?.message || 'Could not load this document.',
        });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [docId, reloadKey]);

  const owner = isOwner(doc, userId);
  const canManage = canManageAccess(doc, role, userId);
  const canDelete = canDeleteDocument(doc, role, userId);
  const level = getVisibilityLevel(doc);

  /* Fetch "who can see this" for the owner or an Admin. */
  useEffect(() => {
    if (!doc || !canManage) {
      setAccess(null);
      setAccessError(null);
      setAccessLoading(false);
      return undefined;
    }

    let active = true;
    setAccessLoading(true);
    setAccessError(null);

    api
      .getAccess(doc.id)
      .then((data) => {
        if (!active) return;
        setAccess(data);
        setAccessLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setAccessError(err?.message || 'Could not load who can see this document.');
        setAccessLoading(false);
      });

    return () => {
      active = false;
    };
  }, [doc?.id, canManage, accessReloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownload = async () => {
    if (!doc || downloading) return;
    setDownloading(true);
    try {
      const filename = await downloadDocument(doc.id, doc.originalFileName);
      toast.success(`Downloaded "${filename}"`);
    } catch (err) {
      toast.error(err?.message || 'Could not download this document.');
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!doc || deleting) return;
    setDeleting(true);
    try {
      await api.deleteDocument(doc.id);
      toast.success(`"${doc.title}" was deleted.`);
      setDeleteOpen(false);
      navigate(`/family/${familyId}/documents`, { replace: true });
    } catch (err) {
      toast.error(err?.message || 'Could not delete this document.');
      setDeleteOpen(false);
      setDeleting(false);
    }
  };

  const handleAccessSaved = (updatedDoc) => {
    setAccessModalOpen(false);
    setDoc(updatedDoc);
    setAccessReloadKey((key) => key + 1);
  };

  /* ---------------- loading ---------------- */
  if (loading) {
    return (
      <div className="page" aria-busy="true">
        <div className="details-skeleton" role="status" aria-live="polite">
          <span className="sr-only">Loading document…</span>
          <Skeleton width={130} height={16} />
          <div className="details-skeleton__head">
            <Skeleton width={64} height={64} radius={18} />
            <div className="details-skeleton__titles">
              <Skeleton width="55%" height={30} />
              <Skeleton width="40%" height={20} />
            </div>
          </div>
          <div className="panel">
            <div className="details-skeleton__grid">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="details-skeleton__cell">
                  <Skeleton width="35%" height={12} />
                  <Skeleton width="70%" height={17} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- friendly 404 / 403 / error screens ---------------- */
  if (error) {
    if (error.status === 404) {
      return (
        <div className="page">
          <div className="message-screen">
            <span className="message-screen__icon message-screen__icon--teal" aria-hidden="true">
              <FileQuestion size={30} />
            </span>
            <h1 className="message-screen__title">Document not found</h1>
            <p className="message-screen__text message-screen__text--strong">
              Document not found or you don't have access.
            </p>
            <p className="message-screen__text">
              It may have been deleted, or it may be private or shared with selected members
              only. If someone shared it with you, ask them to add you to the selected members.
            </p>
            <div className="message-screen__actions">
              <Link to={`/family/${familyId}/documents`} className="btn btn--primary">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to documents
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (error.status === 403) {
      return (
        <div className="page">
          <div className="message-screen">
            <span className="message-screen__icon message-screen__icon--amber" aria-hidden="true">
              <ShieldAlert size={30} />
            </span>
            <h1 className="message-screen__title">You don't have permission to view this</h1>
            <p className="message-screen__text message-screen__text--strong">{error.message}</p>
            <p className="message-screen__text">
              Switch <em>Acting as</em> to the document's owner or an Admin, then try again.
            </p>
            <div className="message-screen__actions">
              <Link to={`/family/${familyId}/documents`} className="btn btn--primary">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to documents
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="page">
        <Link to={`/family/${familyId}/documents`} className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to documents
        </Link>
        <ErrorState
          title="Couldn't load this document"
          message={error.message}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  if (!doc) return null;

  return (
    <div className="page">
      <Link to={`/family/${familyId}/documents`} className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to documents
      </Link>

      <header className="details-head">
        <div className="details-head__main">
          <FileTypeTile fileType={doc.fileType} fileName={doc.originalFileName} size="lg" />
          <div className="details-head__titles">
            <p className="page-eyebrow">
              {family?.name || 'Family'} · Document #{doc.id}
            </p>
            <h1 className="page-title details-head__title">{doc.title}</h1>
            <div className="details-head__badges">
              <CategoryBadge name={doc.categoryName} />
              <VisibilityBadge level={level} />
              <ExpiryChip expiryDate={doc.expiryDate} full />
            </div>
          </div>
        </div>

        <div className="details-head__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleDownload}
            disabled={downloading}
          >
            {downloading ? <Spinner size={16} /> : <Download size={17} aria-hidden="true" />}
            {downloading ? 'Downloading…' : 'Download'}
          </button>
          {canDelete ? (
            <button
              type="button"
              className="btn btn--danger-ghost"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </button>
          ) : null}
        </div>
      </header>

      <div className={`details-layout ${canManage ? '' : 'details-layout--single'}`}>
        <section className="panel details-panel" aria-labelledby="details-info-title">
          <h2 id="details-info-title" className="panel__title">
            Document information
          </h2>

          <dl className="details-grid">
            <div className="details-grid__item">
              <dt>Title</dt>
              <dd>{doc.title}</dd>
            </div>
            <div className="details-grid__item">
              <dt>Category</dt>
              <dd>
                <CategoryBadge name={doc.categoryName} />
              </dd>
            </div>
            <div className="details-grid__item">
              <dt>Document number</dt>
              <dd>{doc.documentNumber || <span className="muted">Not provided</span>}</dd>
            </div>
            <div className="details-grid__item">
              <dt>Uploaded by (owner)</dt>
              <dd>
                {doc.ownerName}
                {owner ? <span className="you-tag">You</span> : null}
              </dd>
            </div>
            <div className="details-grid__item">
              <dt>Uploaded at</dt>
              <dd>
                {formatDateTime(doc.uploadedAt)}
                <span className="details-sub">{formatRelativeTime(doc.uploadedAt)}</span>
              </dd>
            </div>
            <div className="details-grid__item">
              <dt>Expiry date</dt>
              <dd>
                {doc.expiryDate ? formatDate(doc.expiryDate) : <span className="muted">No expiry date</span>}
                <ExpiryChip expiryDate={doc.expiryDate} full />
              </dd>
            </div>
            <div className="details-grid__item">
              <dt>File name</dt>
              <dd className="break-all">{doc.originalFileName}</dd>
            </div>
            <div className="details-grid__item">
              <dt>File type</dt>
              <dd>{humanFileType(doc.fileType)}</dd>
            </div>
            <div className="details-grid__item">
              <dt>File size</dt>
              <dd>{formatBytes(doc.fileSize)}</dd>
            </div>
            <div className="details-grid__item">
              <dt>Visibility</dt>
              <dd>
                <VisibilityBadge level={level} />
                <span className="details-sub">{VISIBILITY_TEXT[level].description}</span>
              </dd>
            </div>
          </dl>

          <p className="details-footnote">
            <Info size={15} aria-hidden="true" />
            <span>
              Opening this page is recorded as a <strong>VIEW</strong> in the family activity
              log.
            </span>
          </p>
        </section>

        {canManage ? (
          <section className="panel access-panel" aria-labelledby="access-title">
            <div className="access-panel__head">
              <h2 id="access-title" className="panel__title">
                <KeyRound size={18} aria-hidden="true" />
                Who can see this
              </h2>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setAccessModalOpen(true)}
                disabled={accessLoading || Boolean(accessError) || !access}
              >
                <Pencil size={14} aria-hidden="true" />
                Change access
              </button>
            </div>

            {accessLoading ? (
              <div className="access-loading" role="status">
                <Spinner size={18} />
                Loading who can see this…
              </div>
            ) : accessError ? (
              <ErrorState
                compact
                title="Couldn't load access"
                message={accessError}
                onRetry={() => setAccessReloadKey((key) => key + 1)}
              />
            ) : access ? (
              <AccessSummary access={access} doc={doc} members={members} owner={owner} />
            ) : null}
          </section>
        ) : null}
      </div>

      <AccessModal
        open={accessModalOpen}
        onClose={() => setAccessModalOpen(false)}
        doc={doc}
        members={members}
        owner={owner}
        access={access}
        onSaved={handleAccessSaved}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this document?"
        tone="danger"
        confirmLabel="Delete document"
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        message={
          <>
            <strong>{doc.title}</strong> will be permanently removed from the family vault, along
            with the stored file. This cannot be undone.
          </>
        }
      />
    </div>
  );
}
