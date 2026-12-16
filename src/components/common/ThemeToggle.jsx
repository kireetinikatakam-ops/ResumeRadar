import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle({ showLabel = false, compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rr-theme-toggle"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'Light Ivory' : 'Dark Espresso'} theme`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: compact ? '8px' : '8px 12px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-default)',
        background: 'var(--bg-surface)',
        color: 'var(--text-primary)',
        fontSize: '0.82rem',
        fontWeight: 500,
        boxShadow: 'var(--shadow-xs)',
        transition:
          'border-color var(--transition-fast), background-color var(--transition-fast), transform var(--transition-fast)',
      }}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.8} style={{ color: 'var(--accent-gold)' }} />
      ) : (
        <Moon size={16} strokeWidth={1.8} style={{ color: 'var(--accent-primary)' }} />
      )}
      {showLabel && <span>{isDark ? 'Dark' : 'Light'}</span>}
    </button>
  );
}
