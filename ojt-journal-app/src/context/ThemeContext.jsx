import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'ojt-theme';
const ThemeContext = createContext(null);

function getStoredTheme() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (['light', 'dark', 'system'].includes(stored)) return stored;
  } catch (error) {
    return 'system';
  }
  return 'system';
}

function prefersDark() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(getStoredTheme);
  const [systemDark, setSystemDark] = useState(prefersDark);

  useEffect(() => {
    if (!window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event) => setSystemDark(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolvedMode);
    root.style.colorScheme = resolvedMode;

    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch (error) {
      // Theme still applies for the current session.
    }

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', resolvedMode === 'dark' ? '#0D161F' : '#172B3A');
    }
  }, [mode, resolvedMode]);

  function cycleTheme() {
    setMode((current) => {
      if (current === 'system') return 'light';
      if (current === 'light') return 'dark';
      return 'system';
    });
  }

  const value = useMemo(
    () => ({ mode, resolvedMode, setMode, cycleTheme }),
    [mode, resolvedMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider.');
  }
  return context;
}
