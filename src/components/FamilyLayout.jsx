import { useOutlet } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import Navbar from './Navbar';

/**
 * Shell for every page inside a family: top bar, tab navigation and content.
 * The routed page is keyed by userId, so switching "Acting as" reloads it.
 */
export default function FamilyLayout() {
  const { session, family } = useSession();
  const outlet = useOutlet();

  if (!session || !family) return null;

  const actingKey = `${session.familyId}:${session.userId}`;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="page-container" tabIndex={-1}>
        <div key={actingKey} className="page-transition">
          {outlet}
        </div>
      </main>
      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>
            <strong>FamVault</strong> · Family Document Locker
          </span>
          <span>Demo mode: no login. Documents are stored by your local FamVault backend.</span>
        </div>
      </footer>
    </div>
  );
}
