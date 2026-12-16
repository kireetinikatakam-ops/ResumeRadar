import { Link } from 'react-router-dom';

/**
 * Renders the official ResumeRadar brand logo using the exact attached transparent artwork.
 * Preserves aspect ratio, proportions, and cream/ivory/champagne-gold appearance in both themes.
 */
export function BrandLogo({
  variant = 'full',
  height = 46,
  to = '/',
  className = '',
  interactive = true,
}) {
  const src =
    variant === 'mark'
      ? '/brand/resumeradar-mark.png'
      : '/brand/resumeradar-logo.png';

  const imgClass =
    variant === 'mark' ? 'rr-brand-mark-img' : 'rr-brand-logo-img';

  const content = (
    <span
      className={`rr-brand-wrap ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: `${height}px`,
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt="ResumeRadar — Scan. Analyze. Improve."
        className={imgClass}
        style={{ height: '100%', width: 'auto' }}
        draggable={false}
      />
    </span>
  );

  if (!interactive || !to) return content;

  return (
    <Link
      to={to}
      aria-label="ResumeRadar Home"
      style={{ display: 'inline-flex', alignItems: 'center' }}
    >
      {content}
    </Link>
  );
}
