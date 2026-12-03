import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const resolvedMode = 'light';
  useEffect(() => {
    document.documentElement.dataset.theme = 'light';
  }, []);
  const cycleTheme = () => setMode((current) => current === 'light' ? 'light' : 'light');
  const value = useMemo(() => ({ mode, resolvedMode, cycleTheme }), [mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider.');
  return context;
}
