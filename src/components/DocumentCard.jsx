import { Link } from 'react-router-dom';
import { CalendarDays, Download, Eye, Hash, Trash2, UserRound } from 'lucide-react';
import { formatBytes, formatDate } from '../utils/format';
import { getVisibilityLevel, isOwner } from '../utils/permissions';
import CategoryBadge from './CategoryBadge';
import ExpiryChip from './ExpiryChip';
import FileTypeTile from './FileTypeTile';
import VisibilityBadge from './VisibilityBadge';
import { Spinner } from './Spinner';

/**
 * Document card used on the Documents page: shows every important field,
 * a colour-coded expiry chip, a visibility badge and the allowed actions.
 */
export default function DocumentCard({
  doc,
  familyId,
  userId,
  canDelete = false,
  downloading = false,
  onDownload,
  onDelete,
}) {
  const detailsPath = `/family/${familyId}/documents/${doc.id}`;
  const owner = isOwner(doc, userId);
  const level = getVisibilityLevel(doc);

  return (
    <article className="doc-card">
      <div className="doc-card__top">
        <FileTypeTile fileType={doc.fileType} fileName={doc.originalFileName} size="md" />
        <div className="doc-card__heading">
          <h3 className="doc-card__title">
            <Link to={detailsPath} className="doc-card__title-link">
              {doc.title}
            </Link>
          </h3>
          <div className="doc-card__tags">
            <CategoryBadge name={doc.categoryName} />
            <VisibilityBadge level={level} />
          </div>
        </div>
      </div>

      <dl className="doc-card__meta">
        <div className="doc-card__meta-item">
          <dt>
            <UserRound size={14} aria-hidden="true" />
            Owner
          </dt>
          <dd>
            {doc.ownerName}
            {owner ? <span className="you-tag">You</span> : null}
          </dd>
        </div>
        <div className="doc-card__meta-item">
          <dt>
            <Hash size={14} aria-hidden="true" />
            Document no.
          </dt>
          <dd>{doc.documentNumber || <span className="muted">—</span>}</dd>
        </div>
        <div className="doc-card__meta-item">
          <dt>
            <CalendarDays size={14} aria-hidden="true" />
            Expiry
          </dt>
          <dd className="doc-card__expiry">
            {doc.expiryDate ? (
              <>
                <span>{formatDate(doc.expiryDate)}</span>
                <ExpiryChip expiryDate={doc.expiryDate} />
              </>
            ) : (
              <ExpiryChip expiryDate={null} />
            )}
          </dd>
        </div>
        <div className="doc-card__meta-item">
          <dt>
            <CalendarDays size={14} aria-hidden="true" />
            Uploaded
          </dt>
          <dd>{formatDate(doc.uploadedAt)}</dd>
        </div>
      </dl>

      <div className="doc-card__footer">
        <p className="doc-card__file" title={doc.originalFileName}>
          <span className="doc-card__file-name">{doc.originalFileName}</span>
          <span className="doc-card__file-size">{formatBytes(doc.fileSize)}</span>
        </p>
        <div className="doc-card__actions">
          <Link to={detailsPath} className="btn btn--secondary btn--sm">
            <Eye size={15} aria-hidden="true" />
            View details
          </Link>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onDownload(doc)}
            disabled={downloading}
            aria-label={`Download ${doc.title}`}
          >
            {downloading ? <Spinner size={15} /> : <Download size={15} aria-hidden="true" />}
            {downloading ? 'Downloading…' : 'Download'}
          </button>
          {canDelete ? (
            <button
              type="button"
              className="btn btn--danger-ghost btn--sm"
              onClick={() => onDelete(doc)}
              aria-label={`Delete ${doc.title}`}
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
