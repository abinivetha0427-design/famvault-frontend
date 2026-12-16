import { useId } from 'react';

/** The FamVault vault-shield mark. Works on light and dark backgrounds. */
export function BrandMark({ size = 38, className = '' }) {
  const gradientId = useId();
  return (
    <svg
      className={`brand-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="FamVault"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14918a" />
          <stop offset="1" stopColor="#0a3441" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill={`url(#${gradientId})`} />
      <rect
        x="1.25"
        y="1.25"
        width="61.5"
        height="61.5"
        rx="15.75"
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="2.5"
      />
      <path
        d="M32 11.5 48.5 17.6v13.2c0 10.7-6.8 18.2-16.5 21.7-9.7-3.5-16.5-11-16.5-21.7V17.6L32 11.5Z"
        fill="rgba(12,36,49,0.35)"
        stroke="#f1c56d"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="29" r="4.6" fill="none" stroke="#f1c56d" strokeWidth="3" />
      <path d="M32 33.6V41.5" stroke="#f1c56d" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/** Mark + wordmark. Wrap it in a <Link> where needed. */
export default function Brand({ subtitle = 'Family Document Locker', size = 40, className = '' }) {
  return (
    <span className={`brand ${className}`.trim()}>
      <BrandMark size={size} />
      <span className="brand__text">
        <span className="brand__name">FamVault</span>
        {subtitle ? <span className="brand__subtitle">{subtitle}</span> : null}
      </span>
    </span>
  );
}
