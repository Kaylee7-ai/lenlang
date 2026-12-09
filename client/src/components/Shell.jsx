import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { Icon } from './ui.jsx';

const DESTINATIONS = [
  { to: '/app', label: 'Home', icon: 'home', end: true },
  { to: '/app/practise', label: 'Practise', icon: 'mic' },
  { to: '/app/vocabulary', label: 'Vocabulary', icon: 'book' },
  { to: '/app/progress', label: 'Progress', icon: 'chart' },
  { to: '/app/profile', label: 'Profile', icon: 'user' },
];

export function Shell({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const initials = (user?.displayName || 'You')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-text">
            Lenlang
            <small>internal name</small>
          </span>
        </div>

        <nav className="side-nav">
          {DESTINATIONS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="side-link">
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="side-footer">
          <button type="button" className="side-user" onClick={() => navigate('/app/profile')}>
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="side-user-text">
              <strong>{user?.displayName}</strong>
              <small>{user?.email}</small>
            </span>
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-block"
            onClick={async () => {
              await signOut();
              navigate('/', { replace: true });
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="main" id="main-content">
        <div className="mobile-bar">
          <div className="brand brand-compact">
            <span className="brand-mark" aria-hidden="true">
              <span />
            </span>
            <span className="brand-text">Lenlang</span>
          </div>
          <button type="button" className="avatar avatar-sm" onClick={() => navigate('/app/profile')} aria-label="Open profile">
            {initials}
          </button>
        </div>
        <div className="screen">{children}</div>
      </main>

      <nav className="tabbar" aria-label="Main navigation">
        {DESTINATIONS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className="tab-link">
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
