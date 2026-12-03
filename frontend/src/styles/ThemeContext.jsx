import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors } from './theme';

export const THEME_STORAGE_KEY = 'rytm.themePreference';
const PREFERENCES = ['system', 'light', 'dark'];

// Without a provider (isolated component tests) the app renders the light theme.
const ThemeContext = createContext({
  colors: lightColors,
  scheme: 'light',
  preference: 'system',
  setPreference: () => {},
});

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setStoredPreference] = useState('system');
  const chosen = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        // A choice made while we were reading wins over the stored one.
        if (!chosen.current && PREFERENCES.includes(stored)) setStoredPreference(stored);
      } catch (error) {
        console.warn('Could not read the theme preference:', error);
      }
    })();
  }, []);

  const value = useMemo(() => {
    const followed = systemScheme === 'dark' ? 'dark' : 'light';
    const scheme = preference === 'system' ? followed : preference;
    return {
      colors: scheme === 'dark' ? darkColors : lightColors,
      scheme,
      preference,
      setPreference: (next) => {
        chosen.current = true;
        setStoredPreference(next);
        AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch((error) =>
          console.warn('Could not save the theme preference:', error)
        );
      },
    };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// makeStyles must be a module-level function, so styles are rebuilt only when the palette changes.
export function useStyles(makeStyles) {
  const { colors } = useTheme();
  return useMemo(() => makeStyles(colors), [makeStyles, colors]);
}
