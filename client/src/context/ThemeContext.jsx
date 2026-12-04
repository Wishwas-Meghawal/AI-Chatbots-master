import { createContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const { user } = useAuth();

  // Initialize theme from localStorage, or user preferences, or default to dark
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'dark';
  });

  // Apply theme to document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Sync with user's saved preferences on login
  useEffect(() => {
    if (user?.preferences?.theme && (user.preferences.theme === 'dark' || user.preferences.theme === 'light')) {
      setThemeState(user.preferences.theme);
    }
  }, [user]);

  const setTheme = useCallback(
    async (newTheme) => {
      if (newTheme !== 'dark' && newTheme !== 'light') return;
      setThemeState(newTheme);

      // Persist to user preference on backend if logged in
      if (user) {
        try {
          await api.patch('/auth/preferences', { theme: newTheme });
        } catch (e) {
          // Ignore offline / network preference sync errors
        }
      }
    },
    [user]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;
