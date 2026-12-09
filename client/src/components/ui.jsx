export function Icon({ name, size = 20, className = '' }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: `icon ${className}`.trim(),
    'aria-hidden': 'true',
    focusable: 'false',
  };
  switch (name) {
    case 'home':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V21h13V9.5" />
        </svg>
      );
    case 'mic':
      return (
        <svg {...common}>
          <rect x="9" y="2.5" width="6" height="11" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
          <path d="M12 18v3.5" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17.5H6.5A2.5 2.5 0 0 0 4 22z" />
          <path d="M4 19.5V4.5" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 20V9" />
          <path d="M10 20V4" />
          <path d="M16 20v-7" />
          <path d="M22 20H2" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="M4 12.5 9 17.5 20 6.5" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...common}>
          <path d="M9 5v14M15 5v14" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <path d="M7 4.5 19 12 7 19.5z" />
        </svg>
      );
    case 'stop':
      return (
        <svg {...common}>
          <rect x="5" y="5" width="14" height="14" rx="3" />
        </svg>
      );
    case 'mic-off':
      return (
        <svg {...common}>
          <path d="M9 9V5.5a3 3 0 0 1 5.6-1.5" />
          <path d="M15 11v.5a3 3 0 0 1-4.4 2.6" />
          <path d="M5.5 11.5A6.5 6.5 0 0 0 12 18" />
          <path d="M12 18v3.5" />
          <path d="M3 3l18 18" />
        </svg>
      );
    case 'text':
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h12M4 18h8" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16" />
          <path d="M9 7V4.5h6V7" />
          <path d="M6.5 7l.8 13h9.4l.8-13" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...common}>
          <path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 1.5 3.5C11 9 12 6.5 12 3z" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case 'back':
      return (
        <svg {...common}>
          <path d="M19 12H5" />
          <path d="M11 6l-6 6 6 6" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'eye-off':
      return (
        <svg {...common}>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a15 15 0 0 1-2.4 3.2" />
          <path d="M6.5 7.9A15.6 15.6 0 0 0 2.5 12S6 18 12 18a9.4 9.4 0 0 0 3.3-.6" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3l7 3v5.5c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case 'x':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <path d="M12 7.6v.1" />
        </svg>
      );
    case 'repeat':
      return (
        <svg {...common}>
          <path d="M4 10a6 6 0 0 1 6-6h7" />
          <path d="M14 1.8 17.2 4 14 6.2" />
          <path d="M20 14a6 6 0 0 1-6 6H7" />
          <path d="M10 22.2 6.8 20 10 17.8" />
        </svg>
      );
    case 'gauge':
      return (
        <svg {...common}>
          <path d="M4 17a8 8 0 1 1 16 0" />
          <path d="M12 17l4-5" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M4 12l16-8-6.2 16L12 13z" />
          <path d="M12 13 4.5 12.4" />
        </svg>
      );
    case 'phone-off':
      return (
        <svg {...common}>
          <path d="M3 3l18 18" />
          <path d="M6.6 3.9a2 2 0 0 1 2.7.6l1.4 2.1a2 2 0 0 1-.3 2.5l-1 1a12 12 0 0 0 4.6 4.6l1-1a2 2 0 0 1 2.5-.3l2.1 1.4a2 2 0 0 1 .6 2.7" />
          <path d="M9.5 19.4a12 12 0 0 0 8-3.2" />
        </svg>
      );
    case 'wave':
      return (
        <svg {...common}>
          <path d="M4 12h1.5M8 8v8M12 5v14M16 8.5v7M20 11v2" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M15 4h4v16h-4" />
          <path d="M11 12H3" />
          <path d="M7.5 8 3.5 12l4 4" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M3.8 6.5 12 13l8.2-6.5" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4.5" y="10" width="15" height="11" rx="2.5" />
          <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17" />
          <path d="M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5S14.5 18.1 12 20.5c-2.5-2.4-3.8-5.3-3.8-8.5S9.5 5.9 12 3.5z" />
        </svg>
      );
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z" />
          <path d="M10 21h4" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
          <path d="M8 3.5V6M16 3.5V6M3.5 10h17" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16" />
          <path d="M9 7V4.5h6V7" />
          <path d="M6.5 7l.8 13h9.4l.8-13" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

export function Field({ label, hint, error, id, children, ...rest }) {
  return (
    <label className="field" htmlFor={id} {...rest}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error ? <span className="field-hint">{hint}</span> : null}
      {error ? (
        <span className="field-error" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function Badge({ children, tone = 'violet' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function EmptyState({ icon = 'spark', title, children, body, action }) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {children}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function Meter({ value = 0, max = 1, label }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label={label || 'Progress'}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="meter-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Skeleton({ lines = 2 }) {
  return (
    <span className="skeleton" aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span key={index} className="skeleton-line" style={{ width: `${88 - index * 16}%` }} />
      ))}
    </span>
  );
}

export function StatTile({ label, value, hint, icon }) {
  return (
    <div className="stat">
      {icon ? (
        <span className="stat-icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
      ) : null}
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}
