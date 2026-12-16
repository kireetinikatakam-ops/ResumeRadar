import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import './Layout.css';

export function Footer() {
  return (
    <footer className="rr-footer">
      <div className="rr-container">
        <div className="rr-footer-grid">
          <div className="rr-footer-brand">
            <BrandLogo variant="full" height={66} to="/" />
            <p className="rr-footer-desc">
              Structured resume analysis, formatting hygiene, and clear improvement
              guidance crafted for candidates who value substance over hype.
            </p>
            <div className="rr-footer-pledge">
              <ShieldCheck size={15} />
              <span>
                Transparent checks — never guaranteed ATS claims or black-box scores.
              </span>
            </div>
          </div>

          <div className="rr-footer-col">
            <h4>Workspace</h4>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/analyzer">Resume Analyzer</Link>
            <Link to="/results">Analysis Results</Link>
            <Link to="/resumes">My Resumes</Link>
          </div>

          <div className="rr-footer-col">
            <h4>Resources</h4>
            <Link to="/templates">Resume Templates</Link>
            <Link to="/settings">Profile &amp; Settings</Link>
            <Link to="/analyzer">Job Description Match</Link>
          </div>

          <div className="rr-footer-col">
            <h4>Architecture</h4>
            <span className="rr-footer-meta">Frontend: React + Vite</span>
            <span className="rr-footer-meta">Data Layer: Supabase-ready</span>
            <span className="rr-footer-meta">Parsing: Python service hook</span>
          </div>
        </div>

        <hr className="rr-divider" />

        <div className="rr-footer-bottom">
          <span>© {new Date().getFullYear()} ResumeRadar. Scan. Analyze. Improve.</span>
          <span>Built with transparent analysis principles.</span>
        </div>
      </div>
    </footer>
  );
}
