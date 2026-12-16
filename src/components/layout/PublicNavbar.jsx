import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, LogIn, Menu, X } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import './Layout.css';

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const navItems = [
    { label: 'Dashboard', to: '/dashboard' },
    { label: 'Analyzer', to: '/analyzer' },
    { label: 'Templates', to: '/templates' },
    { label: 'My Resumes', to: '/resumes' },
  ];

  return (
    <header className="rr-pub-nav">
      <div className="rr-container rr-pub-nav-inner">
        <BrandLogo variant="full" height={50} to="/" />

        <nav className="rr-pub-nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rr-pub-link ${isActive ? 'active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="rr-pub-nav-actions">
          <ThemeToggle showLabel />
          {!isAuthenticated && (
            <Link to="/login" className="rr-btn rr-btn-ghost rr-btn-sm">
              <LogIn size={14} />
              Sign In
            </Link>
          )}
          <Link
            to={isAuthenticated ? '/analyzer' : '/register'}
            className="rr-btn rr-btn-primary rr-btn-sm"
          >
            {isAuthenticated ? 'Analyze My Resume' : 'Get Started'}
            <ArrowRight size={14} />
          </Link>

          <button
            type="button"
            className="rr-mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="rr-pub-mobile-drawer">
          <div className="rr-container rr-pub-mobile-inner">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="rr-pub-mobile-link"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="rr-pub-mobile-cta">
              <Link
                to="/analyzer"
                className="rr-btn rr-btn-primary"
                onClick={() => setMobileOpen(false)}
              >
                Analyze My Resume <ArrowRight size={15} />
              </Link>
              {!isAuthenticated ? (
                <Link
                  to="/login"
                  className="rr-btn rr-btn-secondary"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Link>
              ) : (
                <Link
                  to="/templates"
                  className="rr-btn rr-btn-secondary"
                  onClick={() => setMobileOpen(false)}
                >
                  Explore Templates
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
