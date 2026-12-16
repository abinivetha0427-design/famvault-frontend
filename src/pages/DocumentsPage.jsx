import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Eye,
  Files,
  FolderOpen,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  UploadCloud,
} from 'lucide-react';
import { api, downloadDocument } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import DocumentCard from '../components/DocumentCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Field from '../components/Field';
import { DocumentGridSkeleton, Skeleton } from '../components/Skeleton';
import { summarizeExpiry } from '../utils/expiry';
import { canDeleteDocument, canUpload } from '../utils/permissions';
import { validateSearchFilters } from '../utils/validators';

const EMPTY_FILTERS = {
  keyword: '',
  categoryId: '',
  ownerId: '',
  expiryFrom: '',
  expiryTo: '',
  expiringInDays: '',
  expiredOnly: false,
};

const KEYWORD_DEBOUNCE_MS = 400;

/** Builds the /search query object from the applied filters (filled ones only). */
function buildSearchParams(filters) {
  const params = {};
  const keyword = filters.keyword.trim();
  if (keyword) params.keyword = keyword;
  if (filters.categoryId !== '') params.categoryId = Number(filters.categoryId);
  if (filters.ownerId !== '') params.ownerId = Number(filters.ownerId);
  if (filters.expiryFrom) params.expiryFrom = filters.expiryFrom;
  if (filters.expiryTo) params.expiryTo = filters.expiryTo;
  if (filters.expiringInDays !== '' && filters.expiringInDays !== null && filters.expiringInDays !== undefined) {
    const days = Number(filters.expiringInDays);
    if (Number.isFinite(days) && days >= 0) params.expiringInDays = Math.trunc(days);
  }
  if (filters.expiredOnly) params.expiredOnly = true;
  return params;
}

export default function DocumentsPage() {
  const { session, family, actingMember, members } = useSession();
  const toast = useToast();

  const familyId = session.familyId;
  const userId = session.userId;
  const role = actingMember?.role;
  const canUploadDocs = canUpload(role);

  /* ---------------- categories ---------------- */
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(null);
  const [categoriesReloadKey, setCategoriesReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setCategoriesLoading(true);
    setCategoriesError(null);
    api
      .getCategories({ signal: controller.signal })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setCategories([...list].sort((a, b) => a.name.localeCompare(b.name)));
        setCategoriesLoading(false);
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setCategoriesError(error?.message || 'Could not load categories.');
        setCategoriesLoading(false);
      });
    return () => controller.abort();
  }, [categoriesReloadKey]);

  /* ---------------- all visible documents (summary strip) ---------------- */
  const [allDocs, setAllDocs] = useState([]);
  const [allLoading, setAllLoading] = useState(true);
  const [allError, setAllError] = useState(null);
  const [allReloadKey, setAllReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setAllLoading(true);
    setAllError(null);
    api
      .listDocuments(familyId, { signal: controller.signal })
      .then((data) => {
        setAllDocs(Array.isArray(data) ? data : []);
        setAllLoading(false);
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setAllError(error?.message || 'Could not load the summary.');
        setAllLoading(false);
      });
    return () => controller.abort();
  }, [familyId, allReloadKey]);

  const summary = useMemo(() => summarizeExpiry(allDocs), [allDocs]);

  /* ---------------- filters ---------------- */
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [filterErrors, setFilterErrors] = useState({});

  const appliedParams = useMemo(() => buildSearchParams(applied), [applied]);
  const appliedActive = Object.keys(appliedParams).length > 0;
  const filtersDirty = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(applied),
    [filters, applied]
  );

  const handleFilterChange = (field, value) => {
    const draft = { ...filters, [field]: value };
    const patch = { [field]: value };

    // "Expired only" and "Expiring in X days" are mutually exclusive.
    if (field === 'expiredOnly' && value === true) {
      draft.expiringInDays = '';
      patch.expiringInDays = '';
    }
    if (field === 'expiringInDays' && value !== '') {
      draft.expiredOnly = false;
      patch.expiredOnly = false;
    }

    setFilters(draft);

    if (field === 'keyword') {
      // Debounced below; clearing the box applies straight away.
      if (value.trim() === '') {
        setApplied((previous) => (previous.keyword ? { ...previous, keyword: '' } : previous));
      }
      return;
    }

    const errors = validateSearchFilters(draft);
    setFilterErrors((previous) => {
      const next = { ...previous };
      delete next.expiryFrom;
      delete next.expiryTo;
      delete next.expiringInDays;
      Object.assign(next, errors);
      return next;
    });

    // Only apply values that pass client-side checks. The backend still checks too.
    if (Object.keys(errors).length === 0) {
      setApplied((previous) => ({ ...previous, ...patch }));
    }
  };

  // Debounce keyword typing (about 400 ms).
  useEffect(() => {
    const keyword = filters.keyword.trim();
    if (keyword === applied.keyword) return undefined;
    const timer = window.setTimeout(() => {
      setApplied((previous) => ({ ...previous, keyword }));
    }, KEYWORD_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [filters.keyword, applied.keyword]);

  /* ---------------- filtered list ---------------- */
  const [docs, setDocs] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [listReloadKey, setListReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setListLoading(true);
    setListError(null);

    const request = appliedActive
      ? api.searchDocuments(familyId, appliedParams, { signal: controller.signal })
      : api.listDocuments(familyId, { signal: controller.signal });

    request
      .then((data) => {
        if (!active) return;
        setDocs(Array.isArray(data) ? data : []);
        setListLoading(false);
      })
      .catch((error) => {
        if (!active || error?.name === 'AbortError') return;
        const message = error?.message || 'Could not load documents.';
        setListError(message);
        setListLoading(false);
        toast.error(message);
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, appliedParams, listReloadKey]);

  const handleSearch = (event) => {
    event?.preventDefault();
    const draft = { ...filters, keyword: filters.keyword.trim() };
    const errors = validateSearchFilters(draft);
    setFilterErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstInvalid = ['expiryFrom', 'expiryTo', 'expiringInDays'].find((field) => errors[field]);
      document.getElementById(`filter-${firstInvalid}`)?.focus();
      return;
    }
    setFilters(draft);
    setApplied(draft);
    setListReloadKey((key) => key + 1);
  };

  const handleReset = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setFilterErrors({});
    setListReloadKey((key) => key + 1);
  }, []);

  /* ---------------- summary strip quick filters ---------------- */
  const expiredFilterActive = Boolean(applied.expiredOnly);
  const expiringFilterActive =
    applied.expiringInDays !== '' && String(applied.expiringInDays) === '30';

  const toggleExpiredFilter = () => {
    const turningOff = expiredFilterActive && applied.expiringInDays === '';
    const nextValue = turningOff ? false : true;
    const nextExpiring = '';
    setFilterErrors({});
    setFilters((previous) => ({ ...previous, expiredOnly: nextValue, expiringInDays: nextExpiring }));
    setApplied((previous) => ({ ...previous, expiredOnly: nextValue, expiringInDays: nextExpiring }));
    if (turningOff) setListReloadKey((key) => key + 1);
  };

  const toggleExpiringFilter = () => {
    const turningOff = expiringFilterActive && !applied.expiredOnly;
    const nextExpiring = turningOff ? '' : '30';
    const nextExpiredOnly = false;
    setFilterErrors({});
    setFilters((previous) => ({ ...previous, expiringInDays: nextExpiring, expiredOnly: nextExpiredOnly }));
    setApplied((previous) => ({ ...previous, expiringInDays: nextExpiring, expiredOnly: nextExpiredOnly }));
    if (turningOff) setListReloadKey((key) => key + 1);
  };

  /* ---------------- row actions ---------------- */
  const [downloadingId, setDownloadingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleDownload = async (doc) => {
    if (downloadingId !== null) return;
    setDownloadingId(doc.id);
    try {
      const filename = await downloadDocument(doc.id, doc.originalFileName);
      toast.success(`Downloaded "${filename}"`);
    } catch (error) {
      toast.error(error?.message || 'Could not download this document.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.deleteDocument(deleteTarget.id);
      toast.success(`"${deleteTarget.title}" was deleted.`);
      setDeleteTarget(null);
      setListReloadKey((key) => key + 1);
      setAllReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(error?.message || 'Could not delete this document.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  /* ---------------- render helpers ---------------- */
  const summaryValue = (value) => {
    if (allLoading) return <Skeleton width={38} height={26} radius={8} />;
    if (allError) return <span className="stat-card__value">—</span>;
    return <span className="stat-card__value">{value}</span>;
  };

  const renderResults = () => {
    if (listLoading) return <DocumentGridSkeleton count={6} />;

    if (listError) {
      return (
        <ErrorState
          title="Couldn't load documents"
          message={listError}
          onRetry={() => setListReloadKey((key) => key + 1)}
        />
      );
    }

    if (docs.length === 0) {
      if (appliedActive) {
        return (
          <EmptyState
            icon={SearchX}
            title="No documents match your filters"
            message="Try a different keyword, widen the expiry range or clear a filter to see more documents."
            action={
              <button type="button" className="btn btn--secondary" onClick={handleReset}>
                <RotateCcw size={16} aria-hidden="true" />
                Clear all filters
              </button>
            }
          />
        );
      }

      return (
        <EmptyState
          icon={FolderOpen}
          title="No documents yet"
          message={
            canUploadDocs
              ? 'Your family vault is empty. Upload the first document — a passport, insurance policy, marksheet or certificate.'
              : 'Nothing has been shared with you yet. Documents marked "Everyone" (or shared with you) will appear here.'
          }
          action={
            canUploadDocs ? (
              <Link to={`/family/${familyId}/documents/upload`} className="btn btn--primary">
                <UploadCloud size={17} aria-hidden="true" />
                Upload your first document
              </Link>
            ) : null
          }
        />
      );
    }

    return (
      <div className="doc-grid">
        {docs.map((doc) => (
          <DocumentCard
            key={doc.id}
            doc={doc}
            familyId={familyId}
            userId={userId}
            canDelete={canDeleteDocument(doc, role, userId)}
            downloading={downloadingId === doc.id}
            onDownload={handleDownload}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Vault</p>
          <h1 className="page-title">Documents</h1>
          <p className="page-lead">
            Everything shared with you in <strong>{family?.name || 'your family'}</strong>, in one
            organised place.
          </p>
        </div>
        <div className="page-head__aside">
          {canUploadDocs ? (
            <Link to={`/family/${familyId}/documents/upload`} className="btn btn--primary">
              <UploadCloud size={17} aria-hidden="true" />
              Upload document
            </Link>
          ) : (
            <span className="viewer-pill">
              <Eye size={15} aria-hidden="true" />
              View &amp; download only
            </span>
          )}
        </div>
      </header>

      <section className="summary-strip" aria-label="Document summary">
        <div className="stat-card stat-card--total">
          <span className="stat-card__icon" aria-hidden="true">
            <Files size={20} />
          </span>
          <div className="stat-card__body">
            <span className="stat-card__label">Total documents</span>
            {summaryValue(summary.total)}
            <span className="stat-card__hint">Visible to you</span>
          </div>
        </div>

        <button
          type="button"
          className={`stat-card stat-card--expired stat-card--action ${expiredFilterActive ? 'is-active' : ''}`}
          onClick={toggleExpiredFilter}
          aria-pressed={expiredFilterActive}
          title={
            expiredFilterActive
              ? 'Expired filter is on — click to clear it'
              : 'Click to show only expired documents'
          }
        >
          <span className="stat-card__icon" aria-hidden="true">
            <CalendarX size={20} />
          </span>
          <span className="stat-card__body">
            <span className="stat-card__label">Expired</span>
            {summaryValue(summary.expired)}
            <span className="stat-card__hint">
              {expiredFilterActive ? 'Filter on · click to clear' : 'Click to filter'}
            </span>
          </span>
        </button>

        <button
          type="button"
          className={`stat-card stat-card--expiring stat-card--action ${expiringFilterActive ? 'is-active' : ''}`}
          onClick={toggleExpiringFilter}
          aria-pressed={expiringFilterActive}
          title={
            expiringFilterActive
              ? 'Expiring filter is on — click to clear it'
              : 'Click to show documents expiring within the next 30 days'
          }
        >
          <span className="stat-card__icon" aria-hidden="true">
            <CalendarClock size={20} />
          </span>
          <span className="stat-card__body">
            <span className="stat-card__label">Expiring in 30 days</span>
            {summaryValue(summary.expiring)}
            <span className="stat-card__hint">
              {expiringFilterActive ? 'Filter on · click to clear' : 'Click to filter'}
            </span>
          </span>
        </button>

        <div className="stat-card stat-card--valid">
          <span className="stat-card__icon" aria-hidden="true">
            <CalendarCheck size={20} />
          </span>
          <div className="stat-card__body">
            <span className="stat-card__label">Valid</span>
            {summaryValue(summary.valid)}
            <span className="stat-card__hint">Valid or no expiry date</span>
          </div>
        </div>
      </section>

      {allError ? (
        <div className="notice notice--error" role="alert">
          <span>Summary counts are unavailable: {allError}</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setAllReloadKey((key) => key + 1)}
          >
            Retry summary
          </button>
        </div>
      ) : null}

      <section className="filters-panel" aria-labelledby="filters-title">
        <form onSubmit={handleSearch} noValidate>
          <div className="filters-panel__head">
            <h2 id="filters-title" className="filters-panel__title">
              <SlidersHorizontal size={17} aria-hidden="true" />
              Search &amp; filter
            </h2>
            <p className="filters-panel__hint">
              Filters combine. The list updates as you pick options; keyword search starts when
              you pause typing.
            </p>
          </div>

          <div className="filters-grid">
            <Field id="filter-keyword" label="Keyword" className="filters-grid__keyword">
              {(a) => (
                <div className="input-with-icon">
                  <Search size={16} className="input-with-icon__icon" aria-hidden="true" />
                  <input
                    id="filter-keyword"
                    className="input"
                    type="search"
                    placeholder="Search by title, e.g. passport"
                    value={filters.keyword}
                    onChange={(event) => handleFilterChange('keyword', event.target.value)}
                    maxLength={100}
                    autoComplete="off"
                    aria-describedby={a.describedBy}
                  />
                </div>
              )}
            </Field>

            <Field id="filter-category" label="Category">
              {(a) => (
                <select
                  id="filter-category"
                  className="select"
                  value={filters.categoryId}
                  onChange={(event) => handleFilterChange('categoryId', event.target.value)}
                  disabled={categoriesLoading && categories.length === 0}
                  aria-describedby={a.describedBy}
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>

            <Field id="filter-owner" label="Owner">
              {(a) => (
                <select
                  id="filter-owner"
                  className="select"
                  value={filters.ownerId}
                  onChange={(event) => handleFilterChange('ownerId', event.target.value)}
                  aria-describedby={a.describedBy}
                >
                  <option value="">All owners</option>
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

            <Field id="filter-expiring" label="Expiring in (days)" error={filterErrors.expiringInDays}>
              {(a) => (
                <input
                  id="filter-expiring"
                  className="input"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="e.g. 30"
                  value={filters.expiringInDays}
                  onChange={(event) => handleFilterChange('expiringInDays', event.target.value)}
                  disabled={filters.expiredOnly}
                  aria-invalid={a.invalid || undefined}
                  aria-describedby={a.describedBy}
                />
              )}
            </Field>

            <Field id="filter-expiryFrom" label="Expiry from" error={filterErrors.expiryFrom}>
              {(a) => (
                <input
                  id="filter-expiryFrom"
                  className="input"
                  type="date"
                  value={filters.expiryFrom}
                  onChange={(event) => handleFilterChange('expiryFrom', event.target.value)}
                  aria-invalid={a.invalid || undefined}
                  aria-describedby={a.describedBy}
                />
              )}
            </Field>

            <Field id="filter-expiryTo" label="Expiry to" error={filterErrors.expiryTo}>
              {(a) => (
                <input
                  id="filter-expiryTo"
                  className="input"
                  type="date"
                  value={filters.expiryTo}
                  onChange={(event) => handleFilterChange('expiryTo', event.target.value)}
                  aria-invalid={a.invalid || undefined}
                  aria-describedby={a.describedBy}
                />
              )}
            </Field>

            <div className="filters-grid__check">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={filters.expiredOnly}
                  onChange={(event) => handleFilterChange('expiredOnly', event.target.checked)}
                />
                <span>Expired only</span>
              </label>
              {filters.expiredOnly ? (
                <span className="filters-grid__check-hint">
                  Clear this to use &ldquo;Expiring in&rdquo; days.
                </span>
              ) : null}
            </div>

            <div className="filters-actions">
              <button type="submit" className="btn btn--primary">
                <Search size={16} aria-hidden="true" />
                Search
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={handleReset}
                disabled={!appliedActive && !filtersDirty}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {categoriesError ? (
            <div className="notice notice--error filters-panel__notice" role="alert">
              <span>Categories could not be loaded: {categoriesError}</span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setCategoriesReloadKey((key) => key + 1)}
              >
                Retry
              </button>
            </div>
          ) : null}
        </form>
      </section>

      <section className="results" aria-labelledby="results-title" aria-busy={listLoading}>
        <div className="results__head">
          <h2 id="results-title" className="results__title">
            {appliedActive ? 'Search results' : 'All documents'}
          </h2>
          {!listLoading && !listError ? (
            <span className="results__count">
              {appliedActive
                ? `${docs.length} of ${summary.total} visible ${summary.total === 1 ? 'document' : 'documents'} match`
                : `${docs.length} ${docs.length === 1 ? 'document' : 'documents'}`}
            </span>
          ) : null}
        </div>

        {renderResults()}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this document?"
        tone="danger"
        confirmLabel="Delete document"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        message={
          deleteTarget ? (
            <>
              <strong>{deleteTarget.title}</strong> will be permanently removed from the family
              vault, along with the stored file. This cannot be undone.
            </>
          ) : (
            ''
          )
        }
      />
    </div>
  );
}

/* Exported for tests or future pages that need the same helper. */
export { buildSearchParams, EMPTY_FILTERS };
