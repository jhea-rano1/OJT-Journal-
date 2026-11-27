import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { mode, resolvedMode, cycleTheme } = useTheme();
  const Icon = mode === 'system' ? Monitor : resolvedMode === 'dark' ? Moon : Sun;
  const modeLabel = mode === 'system' ? `System (${resolvedMode})` : mode;

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      onClick={cycleTheme}
      title={`Theme: ${modeLabel}. Click to change.`}
      aria-label={`Theme: ${modeLabel}. Click to change theme.`}
    >
      <Icon size={16} strokeWidth={1.8} />
    </button>
  );
}
