import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

function getInitials(name = '') {
  const parts = name.replace(/·.*/, '').trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'CW';
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isAuthPage = location.pathname === '/auth' || location.pathname === '/login' || location.pathname === '/register';

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  if (isAuthPage) {
    return (
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand-logo" aria-label="CareerWay home">
            <span className="brand-mark"><span className="brand-mark-inner" /></span>
            CareerWay
          </Link>
          <div className="header-right">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link to="/" className="btn btn-ghost btn-sm">
              ← Back to home
            </Link>
          </div>
        </div>
      </header>
    );
  }

  let navItems = [
    { to: '/#how-it-works', label: 'How it works', anchor: true },
    { to: '/#features', label: 'Features', anchor: true },
    { to: '/bounties', label: 'Bounties' },
    { to: '/leaderboard', label: 'Leaderboard' },
  ];

  if (user?.role === 'candidate') {
    navItems = [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/jobs', label: 'Jobs' },
      { to: '/bounties', label: 'Bounties' },
      { to: '/resume', label: 'Resume' },
      { to: '/tracker', label: 'Tracker' },
      { to: '/leaderboard', label: 'Leaderboard' },
    ];
  } else if (user?.role === 'recruiter') {
    navItems = [
      { to: '/review', label: 'Review queue' },
      { to: '/review?tab=post', label: 'Post job and bounty' },
      { to: '/leaderboard', label: 'Leaderboard' },
    ];
  } else if (user?.role === 'admin') {
    navItems = [
      { to: '/admin?tab=seed', label: 'Seed data' },
      { to: '/admin', label: 'Bounty templates' },
      { to: '/admin?tab=skills', label: 'Skill tags' },
      { to: '/admin?tab=users', label: 'Users' },
    ];
  }

  const profileTarget =
    user?.role === 'admin' ? '/admin' : user?.role === 'recruiter' ? '/review' : '/profile';

  const currentFull = `${location.pathname}${location.search}`;
  const isNavItemActive = (to) => {
    if (to.includes('?')) return currentFull === to;
    if (to === '/admin' || to === '/review') {
      return location.pathname === to && !location.search;
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to={user ? (user.role === 'candidate' ? '/dashboard' : profileTarget) : '/'} className="brand-logo">
          <span className="brand-mark"><span className="brand-mark-inner" /></span>
          CareerWay
        </Link>

        <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {navItems.map((item) =>
            item.anchor ? (
              <a key={item.label} href={item.to} onClick={() => setMenuOpen(false)}>
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={() => (isNavItemActive(item.to) ? 'active' : '')}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="header-right">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {user ? (
            <>
              <Link
                to={profileTarget}
                className={`profile-pill ${location.pathname === '/profile' ? 'active' : ''}`}
                title={user.name}
              >
                <span className="avatar-square">{getInitials(user.name)}</span>
                <span className="profile-pill-name">{user.name}</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/auth?mode=register" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}

          <button
            type="button"
            className="nav-hamburger"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
