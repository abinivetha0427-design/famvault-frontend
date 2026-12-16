import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { BrandMark } from '../components/Brand';

export default function NotFoundPage() {
  const { session } = useSession();
  const home = session ? `/family/${session.familyId}/documents` : '/';

  return (
    <div className="notfound-shell">
      <div className="message-screen notfound-card">
        <BrandMark size={56} />
        <p className="notfound-code">404</p>
        <h1 className="message-screen__title">This page isn't in the vault</h1>
        <p className="message-screen__text">
          The link may be mistyped, or the page has moved. Let's get you back to something
          useful.
        </p>
        <div className="message-screen__actions">
          <Link to={home} className="btn btn--primary">
            <ArrowLeft size={16} aria-hidden="true" />
            {session ? 'Back to documents' : 'Go to the Start page'}
          </Link>
        </div>
      </div>
    </div>
  );
}
