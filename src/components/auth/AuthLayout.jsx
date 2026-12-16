import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import '../../pages/AuthPages.css';

export function AuthLayout({ title, subtitle, eyebrow = 'Account Access', children, footer }) {
  return (
    <div className="rr-auth-shell">
      <div className="rr-auth-ambient" aria-hidden="true" />

      <header className="rr-auth-topbar">
        <div className="rr-container rr-auth-topbar-inner">
          <BrandLogo variant="full" height={48} to="/" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ThemeToggle showLabel />
            <Link to="/" className="rr-btn rr-btn-ghost rr-btn-sm">
              <ArrowLeft size={14} /> Home
            </Link>
          </div>
        </div>
      </header>

      <main className="rr-auth-main">
        <div className="rr-card-elevated rr-auth-card rr-animate-in">
          <div className="rr-auth-card-head">
            <span className="rr-eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="rr-auth-footer">{footer}</div>}

          <div className="rr-auth-security-note">
            <ShieldCheck size={14} />
            <span>Protected by Supabase Auth &amp; PostgreSQL Row Level Security</span>
          </div>
        </div>
      </main>
    </div>
  );
}
