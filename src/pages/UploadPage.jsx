import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Globe,
  Lock,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import { api } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import ErrorState from '../components/ErrorState';
import Field from '../components/Field';
import FileDropZone from '../components/FileDropZone';
import MemberChecklist from '../components/MemberChecklist';
import { Spinner } from '../components/Spinner';
import VisibilityPicker from '../components/VisibilityPicker';
import { canUpload } from '../utils/permissions';
import { validateFile, validateUploadForm } from '../utils/validators';

const INITIAL_VALUES = {
  file: null,
  title: '',
  categoryId: '',
  documentNumber: '',
  expiryDate: '',
  visibility: 'EVERYONE',
};

export default function UploadPage() {
  const { session, family, actingMember, members } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const familyId = session.familyId;
  const userId = session.userId;
  const role = actingMember?.role;
  const allowed = canUpload(role);

  const [values, setValues] = useState(INITIAL_VALUES);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /* ---------------- categories ---------------- */
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(null);
  const [categoriesReloadKey, setCategoriesReloadKey] = useState(0);

  useEffect(() => {
    if (!allowed) return undefined;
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
  }, [allowed, categoriesReloadKey]);

  /* ---------------- viewers cannot upload ---------------- */
  if (!allowed) {
    return (
      <div className="page">
        <div className="message-screen">
          <span className="message-screen__icon message-screen__icon--amber" aria-hidden="true">
            <Eye size={30} />
          </span>
          <h1 className="message-screen__title">Viewers can't upload documents</h1>
          <p className="message-screen__text">
            You're acting as a <strong>Viewer</strong>, so you can view and download documents
            only. Switch <em>Acting as</em> to an Admin or Member if you'd like to upload
            something.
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

  /* ---------------- handlers ---------------- */
  const clearFieldError = (field) => {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const updateField = (field) => (event) => {
    const { value } = event.target;
    setValues((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
  };

  const handleFileSelect = (pickedFile, meta = {}) => {
    if (meta.multiple) {
      toast.info('Only one file can be uploaded at a time — using the first file you selected.');
    }
    const fileError = validateFile(pickedFile);
    if (fileError) {
      setValues((previous) => ({ ...previous, file: null }));
      setErrors((previous) => ({ ...previous, file: fileError }));
      setFormError('');
      return;
    }
    setValues((previous) => ({ ...previous, file: pickedFile }));
    clearFieldError('file');
  };

  const handleClearFile = () => {
    setValues((previous) => ({ ...previous, file: null }));
    clearFieldError('file');
  };

  const handleVisibilityChange = (nextVisibility) => {
    setValues((previous) => ({ ...previous, visibility: nextVisibility }));
    clearFieldError('visibility');
  };

  const focusFirstInvalid = (field) => {
    if (field === 'file') {
      document.querySelector('[data-testid="file-dropzone"] input[type="file"]')?.focus();
      document.querySelector('[data-testid="file-dropzone"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const element = document.getElementById(`upload-${field}`);
    element?.focus();
    element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateUploadForm(values);
    setErrors(nextErrors);
    setFormError('');

    const order = ['file', 'title', 'categoryId', 'documentNumber', 'expiryDate', 'visibility'];
    const firstInvalid = order.find((field) => nextErrors[field]);
    if (firstInvalid) {
      focusFirstInvalid(firstInvalid);
      return;
    }

    // Build the multipart body exactly as the backend expects.
    const formData = new FormData();
    formData.append('file', values.file);
    formData.append('title', values.title.trim());
    formData.append('categoryId', String(values.categoryId));
    const documentNumber = values.documentNumber.trim();
    if (documentNumber) formData.append('documentNumber', documentNumber);
    if (values.expiryDate) formData.append('expiryDate', values.expiryDate); // yyyy-MM-dd
    formData.append('visibility', values.visibility);

    if (values.visibility === 'SELECTED') {
      selectedUserIds
        .map(Number)
        .filter((id) => id !== Number(userId))
        .forEach((id) => formData.append('allowedUserIds', String(id)));
    }

    setSubmitting(true);
    try {
      // No Content-Type header here on purpose: the browser sets the multipart boundary.
      const created = await api.uploadDocument(familyId, formData);
      toast.success(`Uploaded "${created.title}"`);
      navigate(`/family/${familyId}/documents/${created.id}`);
    } catch (error) {
      const message = error?.message || 'Could not upload this document.';
      setFormError(message);
      toast.error(message);
      setSubmitting(false);
    }
  };

  const categoriesUnavailable = Boolean(categoriesError) && categories.length === 0;

  return (
    <div className="page">
      <Link to={`/family/${familyId}/documents`} className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to documents
      </Link>

      <header className="page-head">
        <div>
          <p className="page-eyebrow">Vault</p>
          <h1 className="page-title">Upload a document</h1>
          <p className="page-lead">
            Add a file to <strong>{family?.name || 'your family'}</strong> and choose exactly who
            can see it.
          </p>
        </div>
      </header>

      <div className="upload-layout">
        <div className="upload-layout__main">
          {categoriesUnavailable ? (
            <div className="panel">
              <ErrorState
                title="Categories could not be loaded"
                message={categoriesError}
                onRetry={() => setCategoriesReloadKey((key) => key + 1)}
              />
            </div>
          ) : (
            <form className="panel upload-form" onSubmit={handleSubmit} noValidate>
              {/* 1. File */}
              <section className="form-section" aria-labelledby="upload-file-heading">
                <h2 id="upload-file-heading" className="form-section__title">
                  <span className="step-badge" aria-hidden="true">1</span>
                  Choose the file
                </h2>
                <FileDropZone
                  file={values.file}
                  error={errors.file}
                  onFileSelect={handleFileSelect}
                  onClear={handleClearFile}
                  disabled={submitting}
                />
              </section>

              {/* 2. Details */}
              <section className="form-section" aria-labelledby="upload-details-heading">
                <h2 id="upload-details-heading" className="form-section__title">
                  <span className="step-badge" aria-hidden="true">2</span>
                  Document details
                </h2>

                <div className="form-grid">
                  <Field
                    id="upload-title"
                    label="Title"
                    error={errors.title}
                    className="form-grid__wide"
                  >
                    {(a) => (
                      <input
                        id="upload-title"
                        className="input"
                        type="text"
                        placeholder="e.g. Priya's Passport"
                        value={values.title}
                        onChange={updateField('title')}
                        maxLength={120}
                        autoComplete="off"
                        disabled={submitting}
                        aria-invalid={a.invalid || undefined}
                        aria-describedby={a.describedBy}
                      />
                    )}
                  </Field>

                  <Field id="upload-categoryId" label="Category" error={errors.categoryId}>
                    {(a) => (
                      <select
                        id="upload-categoryId"
                        className="select"
                        value={values.categoryId}
                        onChange={updateField('categoryId')}
                        disabled={submitting || categoriesLoading}
                        aria-invalid={a.invalid || undefined}
                        aria-describedby={a.describedBy}
                      >
                        <option value="">
                          {categoriesLoading ? 'Loading categories…' : 'Select a category'}
                        </option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>

                  <Field
                    id="upload-documentNumber"
                    label="Document number"
                    optional
                    error={errors.documentNumber}
                  >
                    {(a) => (
                      <input
                        id="upload-documentNumber"
                        className="input"
                        type="text"
                        placeholder="e.g. Z1234567"
                        value={values.documentNumber}
                        onChange={updateField('documentNumber')}
                        maxLength={80}
                        autoComplete="off"
                        disabled={submitting}
                        aria-invalid={a.invalid || undefined}
                        aria-describedby={a.describedBy}
                      />
                    )}
                  </Field>

                  <Field
                    id="upload-expiryDate"
                    label="Expiry date"
                    optional
                    error={errors.expiryDate}
                    hint="Leave empty if this document never expires."
                  >
                    {(a) => (
                      <input
                        id="upload-expiryDate"
                        className="input"
                        type="date"
                        value={values.expiryDate}
                        onChange={updateField('expiryDate')}
                        disabled={submitting}
                        aria-invalid={a.invalid || undefined}
                        aria-describedby={a.describedBy}
                      />
                    )}
                  </Field>
                </div>
              </section>

              {/* 3. Visibility */}
              <section className="form-section" aria-labelledby="upload-visibility-heading">
                <h2 id="upload-visibility-heading" className="form-section__title">
                  <span className="step-badge" aria-hidden="true">3</span>
                  Who can see it?
                </h2>

                <VisibilityPicker
                  value={values.visibility}
                  onChange={handleVisibilityChange}
                  name="upload-visibility"
                  disabled={submitting}
                  showLegend={false}
                />

                {values.visibility === 'SELECTED' ? (
                  <div className="selected-panel">
                    <MemberChecklist
                      members={members}
                      selectedUserIds={selectedUserIds}
                      onChange={setSelectedUserIds}
                      excludeUserIds={[userId]}
                      disabled={submitting}
                    />
                    {selectedUserIds.length === 0 ? (
                      <div className="notice notice--warning" role="status">
                        <AlertCircle size={17} aria-hidden="true" />
                        <span>
                          No one is selected yet — <strong>only you and the Admin will see it.</strong>{' '}
                          Tick at least one member above to share it with them.
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>

              {formError ? (
                <div className="form-alert" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="upload-form__submit">
                <Link to={`/family/${familyId}/documents`} className="btn btn--ghost">
                  Cancel
                </Link>
                <button
                  type="submit"
                  className="btn btn--primary btn--lg"
                  disabled={submitting || categoriesLoading}
                >
                  {submitting ? <Spinner size={17} /> : <UploadCloud size={18} aria-hidden="true" />}
                  {submitting ? 'Encrypting & uploading…' : 'Upload document'}
                </button>
              </div>

              {submitting ? (
                <p className="upload-progress" role="status">
                  <Spinner size={15} />
                  Uploading securely — the file is encrypted by the server. Please keep this page
                  open.
                </p>
              ) : null}
            </form>
          )}
        </div>

        <aside className="upload-aside" aria-label="Upload help">
          <div className="panel aside-card">
            <h2 className="panel__title">
              <ShieldCheck size={18} aria-hidden="true" />
              Before you upload
            </h2>
            <ul className="check-list">
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>JPG, PNG or PDF files only — other types are blocked.</span>
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Maximum file size is 5 MB.</span>
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>The backend encrypts the file before storing it on disk.</span>
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>You can change who sees a document later from its details page.</span>
              </li>
            </ul>
          </div>

          <div className="panel aside-card">
            <h2 className="panel__title">
              <Users size={18} aria-hidden="true" />
              Visibility at a glance
            </h2>
            <ul className="legend-list">
              <li>
                <span className="legend-list__icon legend-list__icon--everyone" aria-hidden="true">
                  <Globe size={15} />
                </span>
                <div>
                  <strong>Everyone</strong>
                  <span>All family members can view and download it.</span>
                </div>
              </li>
              <li>
                <span className="legend-list__icon legend-list__icon--selected" aria-hidden="true">
                  <Users size={15} />
                </span>
                <div>
                  <strong>Selected members</strong>
                  <span>You, the Admins and the members you tick.</span>
                </div>
              </li>
              <li>
                <span className="legend-list__icon legend-list__icon--private" aria-hidden="true">
                  <Lock size={15} />
                </span>
                <div>
                  <strong>Only me (private locker)</strong>
                  <span>Only you can see it. Admins cannot open it.</span>
                </div>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
