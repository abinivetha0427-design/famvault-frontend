/** Loading placeholders with a gentle shimmer. */

export function Skeleton({ width, height = 14, radius = 8, className = '' }) {
  return (
    <span
      className={`skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function DocumentCardSkeleton() {
  return (
    <article className="doc-card doc-card--skeleton" aria-hidden="true">
      <div className="doc-card__top">
        <Skeleton width={48} height={48} radius={13} />
        <div className="doc-card__skeleton-lines">
          <Skeleton width="68%" height={18} />
          <Skeleton width="46%" height={14} />
        </div>
      </div>
      <div className="doc-card__skeleton-meta">
        <Skeleton width="55%" height={13} />
        <Skeleton width="42%" height={13} />
        <Skeleton width="62%" height={13} />
        <Skeleton width="38%" height={13} />
      </div>
      <div className="doc-card__skeleton-footer">
        <Skeleton width="50%" height={13} />
        <Skeleton width={200} height={34} radius={10} />
      </div>
    </article>
  );
}

export function DocumentGridSkeleton({ count = 6 }) {
  return (
    <div className="doc-grid" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading documents…</span>
      {Array.from({ length: count }, (_, index) => (
        <DocumentCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function MemberCardSkeleton() {
  return (
    <div className="member-card member-card--skeleton" aria-hidden="true">
      <Skeleton width={46} height={46} radius={14} />
      <div className="member-card__skeleton-lines">
        <Skeleton width="45%" height={16} />
        <Skeleton width="65%" height={13} />
        <Skeleton width="35%" height={13} />
      </div>
    </div>
  );
}

export function MemberListSkeleton({ count = 4 }) {
  return (
    <div className="member-list" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading family members…</span>
      {Array.from({ length: count }, (_, index) => (
        <MemberCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ActivityTableSkeleton({ rows = 6 }) {
  return (
    <>
      {Array.from({ length: rows }, (_, index) => (
        <tr className="skeleton-row" key={index} aria-hidden="true">
          <td>
            <Skeleton width={120} height={14} />
          </td>
          <td>
            <Skeleton width={110} height={14} />
          </td>
          <td>
            <Skeleton width={96} height={24} radius={999} />
          </td>
          <td>
            <Skeleton width="75%" height={14} />
          </td>
        </tr>
      ))}
    </>
  );
}
