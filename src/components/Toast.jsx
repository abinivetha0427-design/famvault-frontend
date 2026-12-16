import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const DURATIONS = { success: 4000, info: 4500, error: 6500 };
const MAX_VISIBLE = 4;

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

let nextToastId = 1;

/**
 * Toast provider: useToast() returns { success(message), error(message), info(message) }.
 * Identical toasts that are still on screen are merged instead of stacked.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toastsRef = useRef([]);
  const timersRef = useRef(new Map());

  const commit = useCallback((next) => {
    toastsRef.current = next;
    setToasts(next);
  }, []);

  const clearTimer = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const remove = useCallback(
    (id) => {
      clearTimer(id);
      commit(toastsRef.current.filter((toast) => toast.id !== id));
    },
    [clearTimer, commit]
  );

  const scheduleRemoval = useCallback(
    (id, duration) => {
      clearTimer(id);
      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        commit(toastsRef.current.filter((toast) => toast.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
    },
    [clearTimer, commit]
  );

  const push = useCallback(
    (type, message) => {
      const text =
        typeof message === 'string' && message.trim()
          ? message.trim()
          : 'Something went wrong. Please try again.';
      const duration = DURATIONS[type] || DURATIONS.info;

      const existing = toastsRef.current.find(
        (toast) => toast.type === type && toast.message === text
      );
      if (existing) {
        scheduleRemoval(existing.id, duration);
        return existing.id;
      }

      const id = nextToastId;
      nextToastId += 1;

      let next = [...toastsRef.current, { id, type, message: text }];
      if (next.length > MAX_VISIBLE) {
        const dropped = next.slice(0, next.length - MAX_VISIBLE);
        dropped.forEach((toast) => clearTimer(toast.id));
        next = next.slice(next.length - MAX_VISIBLE);
      }
      commit(next);
      scheduleRemoval(id, duration);
      return id;
    },
    [clearTimer, commit, scheduleRemoval]
  );

  // Clear every pending timer when the provider unmounts.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const toast = useMemo(
    () => ({
      success: (message) => push('success', message),
      error: (message) => push('error', message),
      info: (message) => push('info', message),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div className="toast-viewport" aria-live="polite" aria-atomic="false">
          {toasts.map((item) => {
            const Icon = ICONS[item.type] || Info;
            return (
              <div
                key={item.id}
                className={`toast toast--${item.type}`}
                role={item.type === 'error' ? 'alert' : 'status'}
              >
                <span className="toast__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <p className="toast__message">{item.message}</p>
                <button
                  type="button"
                  className="toast__close"
                  onClick={() => remove(item.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastProvider');
  return context;
}

export default ToastProvider;
