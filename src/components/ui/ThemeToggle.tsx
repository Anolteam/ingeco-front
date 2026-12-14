import { Monitor, Moon, Sun } from 'lucide-react';
import type { ResolvedTheme, ThemePreference } from '../../hooks/useTheme';

export interface ThemeToggleProps {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onCycle: () => void;
}

const LABELS: Record<ThemePreference, string> = {
  system: 'Thème automatique',
  light: 'Thème clair',
  dark: 'Thème sombre',
};

export function ThemeToggle({ theme, resolvedTheme, onCycle }: ThemeToggleProps) {
  const Icon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={onCycle}
      aria-label={`${LABELS[theme]} (changer d'apparence)`}
      title={LABELS[theme]}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-border bg-surface-100 px-3 text-sm font-medium text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      <span className="hidden md:inline text-xs text-ink-muted">
        {theme === 'system' ? 'Auto' : theme === 'dark' ? 'Sombre' : 'Clair'}
      </span>
    </button>
  );
}
