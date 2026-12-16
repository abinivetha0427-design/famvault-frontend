import { Link, Navigate, useParams } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import Brand from './Brand';
import ErrorState from './ErrorState';
import { FullPageLoader } from './Spinner';

/**
 * Route guard for /family/:familyId/*:
 *  - no session          -> Start page
 *  - verifying session   -> loading splash
 *  - backend unreachable -> error panel with Retry / Switch family
 *  - different family id -> redirect to the session's own family
 */
export default function ProtectedRoute({ children }) {
  const { session, status, error, retry, leaveFamily } = useSession();
  const { familyId } = useParams();

  if (!session) return <Navigate to="/" replace />;

  if (status === 'loading') {
    return <FullPageLoader label="Opening your family vault…" />;
  }

  if (status === 'error') {
    return (
      <div className="boot-error">
        <Brand subtitle="Family Document Locker" />
        <ErrorState
          title="We couldn't open this family"
          message={error}
          onRetry={retry}
          retryLabel="Try again"
        >
          <Link to="/" className="btn btn--ghost btn--sm" onClick={leaveFamily}>
            Switch family
          </Link>
        </ErrorState>
      </div>
    );
  }

  if (Number(familyId) !== Number(session.familyId)) {
    return <Navigate to={`/family/${session.familyId}/documents`} replace />;
  }

  return children;
}
