import { useEffect } from 'react';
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

export default function App() {
  return (
    <BrowserRouter>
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
