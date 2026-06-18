import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ActiveJobBar from '../ActiveJobBar';
import './Layout.css';

const nav = [
  { to: '/', icon: '⬡', label: 'Dashboard', end: true },
  { to: '/board', icon: '▦', label: 'Board' },
  { to: '/ai', icon: '✦', label: 'AI Tools' },
  { to: '/import', icon: '↑', label: 'Import Job' },
  { to: '/cv', icon: '◈', label: 'CV Builder' },
  { to: '/contacts', icon: '◎', label: 'Contacts' },
  { to: '/reminders', icon: '◷', label: 'Reminders' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">◈</span>
          <span className="logo-text">JobTrackr<span className="logo-ai">AI</span></span>
        </div>

        <nav className="sidebar-nav">
          {nav.map(({ to, icon, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </NavLink>
          <button type="button" className="logout-btn" onClick={handleLogout} title="Logout">⏻</button>
        </div>
      </aside>

      <main className="main-content">
        <ActiveJobBar />
        <Outlet />
      </main>
    </div>
  );
}
