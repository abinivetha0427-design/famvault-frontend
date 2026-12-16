import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError, api, setActingUserId } from '../api';
import { useToast } from '../components/Toast';

const SESSION_KEY = 'famvault.session';
const RECENT_KEY = 'famvault.recentFamilies';
const MAX_RECENT = 8;

const SessionContext = createContext(null);

/* ------------------------------------------------------------------ */
/* localStorage helpers                                               */
/* ------------------------------------------------------------------ */

function toPositiveNumber(value) {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) && numeric > 0 ? numeric : null;
}

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const familyId = toPositiveNumber(parsed?.familyId);
    const userId = toPositiveNumber(parsed?.userId);
    if (!familyId || !userId) return null;
    return { familyId, userId };
  } catch {
    return null;
  }
}

function writeStoredSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* Storage can be unavailable (private mode); the in-memory session still works. */
  }
}

function readRecentFamilies() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => {
        const familyId = toPositiveNumber(entry?.familyId);
        const userId = toPositiveNumber(entry?.userId);
        if (!familyId || !userId) return null;
        return {
          familyId,
          userId,
          familyName:
            typeof entry.familyName === 'string' && entry.familyName.trim()
              ? entry.familyName.trim()
              : `Family #${familyId}`,
        };
      })
      .filter(Boolean)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function writeRecentFamilies(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Provider                                                           */
/* ------------------------------------------------------------------ */

export function SessionProvider({ children }) {
  const toast = useToast();

  const [session, setSession] = useState(readStoredSession);
  const [recent, setRecent] = useState(readRecentFamilies);
  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [status, setStatus] = useState(() => (readStoredSession() ? 'loading' : 'idle'));
  const [error, setError] = useState(null);

  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Keep the API module's X-User-Id in sync with the session.
  useEffect(() => {
    setActingUserId(session ? session.userId : null);
  }, [session]);

  /** Adds or updates a recent-family entry (newest first). */
  const upsertRecent = useCallback((entry) => {
    const familyId = toPositiveNumber(entry.familyId);
    const userId = toPositiveNumber(entry.userId);
    if (!familyId || !userId) return;
    const nextEntry = {
      familyId,
      userId,
      familyName:
        typeof entry.familyName === 'string' && entry.familyName.trim()
          ? entry.familyName.trim()
          : `Family #${familyId}`,
    };
    setRecent((previous) => {
      const next = [nextEntry, ...previous.filter((item) => item.familyId !== familyId)].slice(
        0,
        MAX_RECENT
      );
      writeRecentFamilies(next);
      return next;
    });
  }, []);

  const clearSessionState = useCallback(() => {
    sessionRef.current = null;
    setSession(null);
    setFamily(null);
    setMembers([]);
    setStatus('idle');
    setError(null);
    writeStoredSession(null);
    setActingUserId(null);
  }, []);

  /**
   * Verifies a familyId + userId pair against the backend
   * (GET family and GET members) and, on success, makes it the active session.
   * Used by "Create a family", "Open an existing family" and recent families.
   * Throws the ApiError so the Start page can show it inline.
   */
  const openFamily = useCallback(
    async (rawFamilyId, rawUserId, options = {}) => {
      const familyId = toPositiveNumber(rawFamilyId);
      const userId = toPositiveNumber(rawUserId);
      if (!familyId || !userId) {
        throw new ApiError('Family ID and User ID must be positive numbers.', 400);
      }

      const previousUserId = sessionRef.current ? sessionRef.current.userId : null;
      setActingUserId(userId);

      try {
        const [familyData, membersData] = await Promise.all([
          api.getFamily(familyId),
          api.getMembers(familyId),
        ]);

        const stillMember = membersData.some(
          (member) => Number(member.userId) === userId
        );
        if (!stillMember) {
          throw new ApiError('You are not a member of this family', 403);
        }

        const nextSession = { familyId: Number(familyData.id ?? familyId), userId };
        sessionRef.current = nextSession;
        setSession(nextSession);
        writeStoredSession(nextSession);
        setActingUserId(userId);
        setFamily(familyData);
        setMembers(membersData);
        setStatus('ready');
        setError(null);
        upsertRecent({
          familyId: nextSession.familyId,
          userId,
          familyName: familyData.name || options.familyName || `Family #${nextSession.familyId}`,
        });
        return familyData;
      } catch (err) {
        // Restore the API acting user to whatever session is still active.
        setActingUserId(previousUserId);
        throw err;
      }
    },
    [upsertRecent]
  );

  /** Re-verifies the stored session (used by the initial load and the retry button). */
  const verifyStoredSession = useCallback(
    async (targetSession) => {
      setStatus('loading');
      setError(null);
      setActingUserId(targetSession.userId);
      try {
        const [familyData, membersData] = await Promise.all([
          api.getFamily(targetSession.familyId),
          api.getMembers(targetSession.familyId),
        ]);
        const stillMember = membersData.some(
          (member) => Number(member.userId) === Number(targetSession.userId)
        );
        if (!stillMember) {
          throw new ApiError('You are not a member of this family', 403);
        }
        setFamily(familyData);
        setMembers(membersData);
        setStatus('ready');
        upsertRecent({
          familyId: targetSession.familyId,
          userId: targetSession.userId,
          familyName: familyData.name,
        });
      } catch (err) {
        if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
          // The stored session is no longer valid: forget it and return to Start.
          clearSessionState();
          toast.error(
            err.status === 404
              ? 'That family no longer exists. Please open or create another family.'
              : err.message || 'You are no longer a member of this family.'
          );
        } else {
          setError(err?.message || 'Could not open this family.');
          setStatus('error');
        }
      }
    },
    [clearSessionState, toast, upsertRecent]
  );

  // On first mount, verify a session remembered in localStorage.
  const bootstrappedRef = useRef(false);
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    const stored = readStoredSession();
    if (stored) verifyStoredSession(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Retry after a boot error (for example when the backend was not running). */
  const retry = useCallback(() => {
    const stored = readStoredSession();
    if (stored) verifyStoredSession(stored);
  }, [verifyStoredSession]);

  /**
   * Switches the acting person inside the current family.
   * Pages re-fetch their data because the routed page is keyed by userId.
   */
  const switchUser = useCallback(
    (rawUserId) => {
      const current = sessionRef.current;
      const userId = toPositiveNumber(rawUserId);
      if (!current || !userId) return;

      const nextSession = { ...current, userId };
      sessionRef.current = nextSession;
      setActingUserId(userId);
      setSession(nextSession);
      writeStoredSession(nextSession);
      upsertRecent({
        familyId: current.familyId,
        userId,
        familyName: family?.name || `Family #${current.familyId}`,
      });
    },
    [family, upsertRecent]
  );

  /**
   * Reloads the member list (after adding / editing / removing a member).
   * Throws on failure so callers can show the backend message.
   */
  const refreshMembers = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return [];
    try {
      const membersData = await api.getMembers(current.familyId);
      setMembers(membersData);
      const stillMember = membersData.some(
        (member) => Number(member.userId) === Number(current.userId)
      );
      if (!stillMember) {
        clearSessionState();
        toast.info('You are no longer a member of this family.');
      }
      return membersData;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        clearSessionState();
        toast.error(err.message || 'You are no longer a member of this family.');
      }
      throw err;
    }
  }, [clearSessionState, toast]);

  /** "Switch family": forgets the active session but keeps the recent list. */
  const leaveFamily = useCallback(() => {
    clearSessionState();
  }, [clearSessionState]);

  const removeRecent = useCallback((familyId) => {
    setRecent((previous) => {
      const next = previous.filter((item) => item.familyId !== Number(familyId));
      writeRecentFamilies(next);
      return next;
    });
  }, []);

  const actingMember = useMemo(() => {
    if (!session) return null;
    return (
      members.find((member) => Number(member.userId) === Number(session.userId)) || null
    );
  }, [members, session]);

  const value = useMemo(
    () => ({
      session,
      family,
      members,
      status,
      error,
      recent,
      actingMember,
      role: actingMember?.role || null,
      openFamily,
      switchUser,
      refreshMembers,
      leaveFamily,
      removeRecent,
      retry,
    }),
    [
      session,
      family,
      members,
      status,
      error,
      recent,
      actingMember,
      openFamily,
      switchUser,
      refreshMembers,
      leaveFamily,
      removeRecent,
      retry,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside a SessionProvider');
  return context;
}

export default SessionContext;
