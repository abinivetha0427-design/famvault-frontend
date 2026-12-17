import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { SessionProvider } from './context/SessionContext';
import FamilyLayout from './components/FamilyLayout';
import ProtectedRoute from './components/ProtectedRoute';
import StartPage from './pages/StartPage';
import DocumentsPage from './pages/DocumentsPage';
import UploadPage from './pages/UploadPage';
import DocumentDetailsPage from './pages/DocumentDetailsPage';
import MembersPage from './pages/MembersPage';
import ActivityPage from './pages/ActivityPage';
import NotFoundPage from './pages/NotFoundPage';

/** Scrolls back to the top whenever the path changes. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Full-screen welcome shown while the app opens. */
function SplashScreen() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f766e, #0b3b45)',
        color: '#ffffff',
        textAlign: 'center',
      }}
    >
      <style>{`
        @keyframes splashIn {
          from { opacity: 0; transform: scale(0.85); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
      <div style={{ animation: 'splashIn 0.8s ease-out' }}>
        <div style={{ fontSize: 72 }}>🔐</div>
        <h1 style={{ margin: '12px 0 4px', fontSize: 44, color: '#e3ae4a' }}>
          FamVault
        </h1>
        <p style={{ margin: 0, fontSize: 18 }}>Family Document Locker</p>
      </div>
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return <SplashScreen />;
  }

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <ToastProvider>
        <SessionProvider>
          <Routes>
            {/* Start page */}
            <Route path="/" element={<StartPage />} />

            {/* Family area (protected: requires a session) */}
            <Route
              path="/family/:familyId"
              element={
                <ProtectedRoute>
                  <FamilyLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="documents" replace />} />
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="documents/upload" element={<UploadPage />} />
              <Route path="documents/:docId" element={<DocumentDetailsPage />} />
              <Route path="members" element={<MembersPage />} />
              <Route path="activity" element={<ActivityPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Anything else */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </SessionProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}