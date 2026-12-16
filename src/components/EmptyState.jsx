import { Inbox } from 'lucide-react';

/** Friendly empty state with an icon, message and optional action(s). */
export default function EmptyState({
  icon: Icon = Inbox,
  title,
  message,
  action,
  tone = 'default',
  compact = false,
  className = '',
}) {
  return (
    <div className={`empty-state empty-state--${tone} ${compact ? 'empty-state--compact' : ''} ${className}`.trim()}>
      <span className="empty-state__icon" aria-hidden="true">
        <Icon size={compact ? 22 : 28} />
      </span>
      <h3 className="empty-state__title">{title}</h3>
      {message ? <p className="empty-state__message">{message}</p> : null}
      {action ? <div className="empty-state__actions">{action}</div> : null}
    </div>
  );
}
