import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FileBarChart2,
  FilePenLine,
  FileStack,
  FileUp,
  Home,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { useAppState } from '../../context/AppStateContext';
import { useAuth } from '../../context/AuthContext';
import './Layout.css';

const NAV_SECTIONS = [
  { label: 'Dashboard', to: '/dashboard', Icon: LayoutDashboard },
  { label: 'Resume Analyzer', to: '/analyzer', Icon: FileUp },
  { label: 'Analysis Results', to: '/results', Icon: FileBarChart2 },
  { label: 'Resume Editor', to: '/editor', Icon: FilePenLine },
  { label: 'Resume Templates', to: '/templates', Icon: LayoutTemplate },
  { label: 'My Resumes', to: '/resumes', Icon: FileStack },
  { label: 'Profile & Settings', to: '/settings', Icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/analyzer': 'Resume Analyzer',
  '/results': 'Analysis Results',
  '/editor': 'Resume Editor',
  '/templates': 'Resume Templates',
  '/resumes': 'My Resumes',
  '/settings': 'Profile & Settings',
};

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { profile, analyses, isDemoMode } = useAppState();
  const { user, isSupabaseConfigured, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    setDrawerOpen(false);
    navigate('/login', { replace: true });
  };

  const currentPathKey =
    Object.keys(ROUTE_TITLES).find((key) => location.pathname.startsWith(key)) ||
    '/dashboard';
  const currentTitle = ROUTE_TITLES[currentPathKey];

  const displayName =
    (profile.fullName || '').trim() ||
    (user?.user_metadata?.full_name || '').trim() ||
    (user?.email || '').split('@')[0] ||
    'Account';

  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'RR';

  return (
    <div className={`rr-shell ${collapsed ? 'is-collapsed' : ''}`}>
      {/* Desktop Sidebar */}
      <aside className="rr-sidebar" aria-label="Workspace navigation">
        <div className="rr-sidebar-top">
          {collapsed ? (
            <BrandLogo variant="mark" height={34} to="/" />
          ) : (
            <BrandLogo variant="full" height={46} to="/" />
          )}
          <button
            type="button"
            className="rr-sidebar-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <nav className="rr-sidebar-nav">
          {NAV_SECTIONS.map(({ label, to, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `rr-side-link ${isActive ? 'active' : ''}`
              }
              title={collapsed ? label : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              {!collapsed && <span>{label}</span>}
              {!collapsed && to === '/results' && analyses.length > 0 && (
                <span className="rr-side-count">{analyses.length}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="rr-sidebar-bottom">
          {!collapsed && (
            <div className="rr-env-pill">
              <span className={`rr-env-dot ${isSupabaseConfigured ? 'live' : 'preview'}`} />
              <div>
                <div className="rr-env-title">
                  {isSupabaseConfigured
                    ? 'Supabase RLS Active'
                    : isDemoMode
                      ? 'Demo Mode (Sample Data)'
                      : 'Local Mode'}
                </div>
                <div className="rr-env-sub">
                  {isSupabaseConfigured
                    ? 'Per-User Cloud Isolation'
                    : isDemoMode
                      ? 'Illustrative Local Sample Data'
                      : 'Configure .env.local for Cloud'}
                </div>
              </div>
            </div>
          )}

          <Link to="/" className="rr-side-link rr-side-home" title="Back to Landing Page">
            <Home size={17} strokeWidth={1.8} />
            {!collapsed && <span>Landing Page</span>}
          </Link>

          <button
            type="button"
            className="rr-side-link"
            onClick={handleSignOut}
            title="Sign Out"
            style={{ width: '100%', background: 'transparent', textAlign: 'left' }}
          >
            <LogOut size={17} strokeWidth={1.8} />
            {!collapsed && <span>Sign Out</span>}
          </button>

          <Link to="/settings" className="rr-side-profile" title="Profile & Settings">
            <span className="rr-avatar-badge">{initials}</span>
            {!collapsed && (
              <div className="rr-side-profile-meta">
                <div className="rr-side-profile-name">{displayName}</div>
                <div className="rr-side-profile-role">
                  {profile.targetRole || user?.email || 'Personal Workspace'}
                </div>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="rr-drawer-backdrop"
          onClick={() => setDrawerOpen(false)}
          role="presentation"
        >
          <aside
            className="rr-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Mobile workspace navigation"
          >
            <div className="rr-drawer-head">
              <BrandLogo variant="full" height={44} to="/" />
              <button
                type="button"
                className="rr-btn rr-btn-ghost rr-btn-sm"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close sidebar menu"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="rr-sidebar-nav">
              {NAV_SECTIONS.map(({ label, to, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `rr-side-link ${isActive ? 'active' : ''}`
                  }
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                </NavLink>
              ))}
              <Link
                to="/"
                className="rr-side-link"
                onClick={() => setDrawerOpen(false)}
              >
                <Home size={18} strokeWidth={1.8} />
                <span>Landing Page</span>
              </Link>
              <button
                type="button"
                className="rr-side-link"
                onClick={handleSignOut}
                style={{ width: '100%', background: 'transparent', textAlign: 'left' }}
              >
                <LogOut size={18} strokeWidth={1.8} />
                <span>Sign Out</span>
              </button>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="rr-shell-main">
        <header className="rr-topbar">
          <div className="rr-topbar-left">
            <button
              type="button"
              className="rr-topbar-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="rr-topbar-crumb">
              <span className="rr-crumb-brand">ResumeRadar</span>
              <span className="rr-crumb-sep">/</span>
              <span className="rr-crumb-current">{currentTitle}</span>
            </div>
          </div>

          <div className="rr-topbar-right">
            <ThemeToggle showLabel />
            <Link to="/analyzer" className="rr-btn rr-btn-primary rr-btn-sm">
              <FileUp size={14} />
              <span>New Scan</span>
            </Link>
          </div>
        </header>

        <main className="rr-workspace-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
