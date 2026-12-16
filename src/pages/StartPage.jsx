import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  FileText,
  FolderLock,
  Globe,
  History,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api';
import { useSession } from '../context/SessionContext';
import { useToast } from '../components/Toast';
import Brand, { BrandMark } from '../components/Brand';
import Field from '../components/Field';
import { Spinner } from '../components/Spinner';
import { roleLabel } from '../utils/permissions';
import { validateCreateFamily, validateOpenFamily } from '../utils/validators';

/* ------------------------------------------------------------------ */
/* Create a family                                                    */
/* ------------------------------------------------------------------ */

function CreateFamilyCard() {
  const { openFamily } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const [values, setValues] = useState({ familyName: '', name: '', email: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const prefix = 'create-family';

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

    const nextErrors = validateCreateFamily(values);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = ['familyName', 'name', 'email'].find((field) => nextErrors[field]);
      document.getElementById(`${prefix}-${firstInvalid}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createFamily({
        familyName: values.familyName.trim(),
        name: values.name.trim(),
        email: values.email.trim(),
      });

      // Verify the new family and become its Admin.
      await openFamily(created.id, created.createdByUserId, { familyName: created.name });
      toast.success(`"${created.name}" is ready. You are the family Admin.`);
      navigate(`/family/${created.id}/documents`);
    } catch (error) {
      const message = error?.message || 'Could not create the family.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="start-card" aria-labelledby="create-card-title">
      <div className="start-card__head">
        <span className="start-card__icon start-card__icon--teal" aria-hidden="true">
          <Plus size={21} />
        </span>
        <div>
          <h2 id="create-card-title" className="start-card__title">
            Create a family
          </h2>
          <p className="start-card__subtitle">
            Start a brand-new vault. You become the first Admin.
          </p>
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <Field id={`${prefix}-familyName`} label="Family name" error={errors.familyName}>
          {(a) => (
            <input
              id={`${prefix}-familyName`}
              className="input"
              type="text"
              placeholder="e.g. Sharma Family"
              value={values.familyName}
              onChange={update('familyName')}
              maxLength={80}
              autoComplete="off"
              disabled={submitting}
              aria-invalid={a.invalid || undefined}
              aria-describedby={a.describedBy}
            />
          )}
        </Field>

        <div className="form-row">
          <Field id={`${prefix}-name`} label="Your name" error={errors.name}>
            {(a) => (
              <input
                id={`${prefix}-name`}
                className="input"
                type="text"
                placeholder="e.g. Priya Sharma"
                value={values.name}
                onChange={update('name')}
                maxLength={80}
                autoComplete="name"
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              />
            )}
          </Field>

          <Field id={`${prefix}-email`} label="Your email" error={errors.email}>
            {(a) => (
              <input
                id={`${prefix}-email`}
                className="input"
                type="email"
                placeholder="priya@example.com"
                value={values.email}
                onChange={update('email')}
                maxLength={120}
                autoComplete="email"
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              />
            )}
          </Field>
        </div>

        {formError ? (
          <div className="form-alert" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? <Spinner size={17} /> : <Plus size={17} aria-hidden="true" />}
          {submitting ? 'Creating your vault…' : 'Create family'}
        </button>

        <p className="form-footnote">
          We save this family to <strong>Recent families</strong> on this device so you can come
          back with one click.
        </p>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Open an existing family                                            */
/* ------------------------------------------------------------------ */

function OpenFamilyCard() {
  const { openFamily } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const [values, setValues] = useState({ familyId: '', userId: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const prefix = 'open-family';

  const update = (field) => (event) => {
    // IDs are numbers only.
    const value = event.target.value.replace(/[^\d]/g, '');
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

    const nextErrors = validateOpenFamily(values);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = ['familyId', 'userId'].find((field) => nextErrors[field]);
      document.getElementById(`${prefix}-${firstInvalid}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const family = await openFamily(values.familyId, values.userId);
      toast.success(`Opened ${family.name}`);
      navigate(`/family/${family.id}/documents`);
    } catch (error) {
      const message = error?.message || 'Could not open that family.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="start-card" aria-labelledby="open-card-title">
      <div className="start-card__head">
        <span className="start-card__icon start-card__icon--amber" aria-hidden="true">
          <KeyRound size={20} />
        </span>
        <div>
          <h2 id="open-card-title" className="start-card__title">
            Open an existing family
          </h2>
          <p className="start-card__subtitle">
            Enter the Family ID and your User ID to step back inside.
          </p>
        </div>
      </div>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <Field
            id={`${prefix}-familyId`}
            label="Family ID"
            error={errors.familyId}
            hint="Shown when the family is created."
          >
            {(a) => (
              <input
                id={`${prefix}-familyId`}
                className="input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="e.g. 12"
                value={values.familyId}
                onChange={update('familyId')}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              />
            )}
          </Field>

          <Field
            id={`${prefix}-userId`}
            label="Your User ID"
            error={errors.userId}
            hint="Your personal ID in that family."
          >
            {(a) => (
              <input
                id={`${prefix}-userId`}
                className="input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="e.g. 5"
                value={values.userId}
                onChange={update('userId')}
                autoComplete="off"
                disabled={submitting}
                aria-invalid={a.invalid || undefined}
                aria-describedby={a.describedBy}
              />
            )}
          </Field>
        </div>

        {formError ? (
          <div className="form-alert" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? <Spinner size={17} /> : <ArrowRight size={17} aria-hidden="true" />}
          {submitting ? 'Checking your access…' : 'Open family'}
        </button>

        <p className="form-footnote">
          There is no public list of families. Ask an Admin of your family for these two numbers
          if you don't have them.
        </p>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Decorative hero illustration                                       */
/* ------------------------------------------------------------------ */

function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-art__halo" />
      <div className="hero-art__ring hero-art__ring--one" />
      <div className="hero-art__ring hero-art__ring--two" />

      <div className="vault-stack">
        <div className="vault-sheet vault-sheet--back">
          <FileText size={16} />
          <span>Insurance policy</span>
        </div>
        <div className="vault-sheet vault-sheet--mid">
          <ImageIcon size={16} />
          <span>Passport scan</span>
        </div>

        <div className="vault-card">
          <div className="vault-card__head">
            <BrandMark size={44} />
            <div className="vault-card__title">
              <span>Family vault</span>
              <strong>Everything important, in one place</strong>
            </div>
            <span className="vault-card__lock">
              <LockKeyhole size={18} />
            </span>
          </div>

          <ul className="vault-card__rows">
            <li>
              <span className="vault-row-icon vault-row-icon--teal">
                <FileText size={16} />
              </span>
              <div className="vault-row-text">
                <strong>Passport</strong>
                <small>Identity · Everyone</small>
              </div>
              <span className="chip-static chip-static--green">Valid</span>
            </li>
            <li>
              <span className="vault-row-icon vault-row-icon--amber">
                <ShieldCheck size={16} />
              </span>
              <div className="vault-row-text">
                <strong>Health insurance</strong>
                <small>Insurance · Selected</small>
              </div>
              <span className="chip-static chip-static--amber">Expiring soon</span>
            </li>
            <li>
              <span className="vault-row-icon vault-row-icon--violet">
                <Lock size={16} />
              </span>
              <div className="vault-row-text">
                <strong>Personal will</strong>
                <small>Finance · Private</small>
              </div>
              <span className="chip-static chip-static--grey">Only me</span>
            </li>
          </ul>

          <div className="vault-card__foot">
            <span>
              <ShieldCheck size={14} /> Encrypted at rest
            </span>
            <span>
              <Users size={14} /> Roles &amp; permissions
            </span>
          </div>
        </div>
      </div>

      <span className="hero-chip hero-chip--a">
        <Lock size={13} /> Private locker
      </span>
      <span className="hero-chip hero-chip--b">
        <Globe size={13} /> Share with selected members
      </span>
      <span className="hero-chip hero-chip--c">
        <KeyRound size={13} /> Admin · Member · Viewer
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Start page                                                         */
/* ------------------------------------------------------------------ */

const HERO_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Encrypted storage',
    text: 'Every file is encrypted before it is stored by your FamVault backend.',
  },
  {
    icon: Users,
    title: 'Roles that fit the family',
    text: 'Admin, Member and Viewer each get exactly the right level of control.',
  },
  {
    icon: Lock,
    title: 'A private locker',
    text: 'Keep personal papers visible to nobody else, not even an Admin.',
  },
  {
    icon: Eye,
    title: 'Selected sharing & expiry alerts',
    text: 'Pick who sees a document and spot what is expiring soon.',
  },
];

export default function StartPage() {
  const {
    session,
    family,
    actingMember,
    recent,
    openFamily,
    removeRecent,
  } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  const [openingRecentId, setOpeningRecentId] = useState(null);
  const [recentError, setRecentError] = useState('');

  const handleOpenRecent = async (entry) => {
    if (openingRecentId !== null) return;
    setRecentError('');
    setOpeningRecentId(entry.familyId);
    try {
      const familyData = await openFamily(entry.familyId, entry.userId);
      toast.success(`Opened ${familyData.name}`);
      navigate(`/family/${familyData.id}/documents`);
    } catch (error) {
      const message = error?.message || 'Could not open that family.';
      setRecentError(`${entry.familyName}: ${message}`);
      toast.error(message);
    } finally {
      setOpeningRecentId(null);
    }
  };

  const handleRemoveRecent = (entry) => {
    removeRecent(entry.familyId);
    toast.info(`Removed ${entry.familyName} from recent families.`);
  };

  return (
    <div className="start-shell">
      <a className="skip-link" href="#start-main">
        Skip to main content
      </a>

      <header className="start-header">
        <div className="start-header__inner">
          <Link to="/" className="start-header__brand" aria-label="FamVault home">
            <Brand />
          </Link>
          <span className="demo-pill">
            <span className="demo-pill__dot" aria-hidden="true" />
            Demo mode · no login needed
          </span>
        </div>
      </header>

      <main id="start-main" className="start-main">
        <section className="start-hero" aria-labelledby="hero-title">
          <div className="start-hero__copy">
            <p className="eyebrow">
              <ShieldCheck size={15} aria-hidden="true" />
              Secure family document locker
            </p>
            <h1 id="hero-title" className="start-hero__title">
              Every important family document, <em>locked in one safe place.</em>
            </h1>
            <p className="start-hero__lead">
              Passports, certificates, policies and property papers stay organised, encrypted and
              easy to find — with the right people able to see the right things.
            </p>

            <ul className="hero-features">
              {HERO_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title} className="hero-feature">
                    <span className="hero-feature__icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <div>
                      <strong>{feature.title}</strong>
                      <span>{feature.text}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <HeroArt />
        </section>

        {session && family ? (
          <section className="resume-banner" aria-label="Current session">
            <div className="resume-banner__text">
              <span className="resume-banner__icon" aria-hidden="true">
                <FolderLock size={20} />
              </span>
              <div>
                <strong>You're currently inside {family.name}</strong>
                <span>
                  {actingMember
                    ? `Acting as ${actingMember.name} · ${roleLabel(actingMember.role)}`
                    : `Acting as User #${session.userId}`}
                </span>
              </div>
            </div>
            <Link to={`/family/${session.familyId}/documents`} className="btn btn--primary">
              Continue to family
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : null}

        <section className="start-forms" aria-label="Get started">
          <CreateFamilyCard />
          <OpenFamilyCard />
        </section>

        <section className="recent-card" aria-labelledby="recent-title">
          <div className="recent-card__head">
            <div>
              <h2 id="recent-title" className="recent-card__title">
                <History size={18} aria-hidden="true" />
                Recent families
              </h2>
              <p className="recent-card__subtitle">
                Saved in this browser only. Open one with a single click or remove it any time.
              </p>
            </div>
            {recent.length > 0 ? (
              <span className="count-pill">{recent.length} saved</span>
            ) : null}
          </div>

          {recentError ? (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{recentError}</span>
            </div>
          ) : null}

          {recent.length === 0 ? (
            <div className="recent-empty">
              <span className="recent-empty__icon" aria-hidden="true">
                <Clock size={22} />
              </span>
              <div>
                <strong>No recent families yet</strong>
                <p>
                  Create a family or open one with its Family ID and your User ID — it will show
                  up here for quick access next time.
                </p>
              </div>
            </div>
          ) : (
            <ul className="recent-list">
              {recent.map((entry) => {
                const isOpening = openingRecentId === entry.familyId;
                return (
                  <li key={entry.familyId} className="recent-item">
                    <span className="recent-item__badge" aria-hidden="true">
                      <FolderLock size={19} />
                    </span>
                    <div className="recent-item__info">
                      <span className="recent-item__name">{entry.familyName}</span>
                      <span className="recent-item__meta">
                        Family #{entry.familyId} · Acting as User #{entry.userId}
                      </span>
                    </div>
                    <div className="recent-item__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => handleOpenRecent(entry)}
                        disabled={openingRecentId !== null}
                      >
                        {isOpening ? <Spinner size={15} /> : <ArrowRight size={15} aria-hidden="true" />}
                        {isOpening ? 'Opening…' : 'Open'}
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--danger"
                        onClick={() => handleRemoveRecent(entry)}
                        disabled={openingRecentId !== null}
                        aria-label={`Remove ${entry.familyName} from recent families`}
                        title="Remove from recent families"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <footer className="start-footer">
        <p>
          <strong>FamVault</strong> · Family Document Locker — a college project built with
          React and Spring Boot. Demo mode uses no login; please don't upload real sensitive
          documents.
        </p>
      </footer>
    </div>
  );
}
