/* global __dirname */
import { render, screen, userEvent } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import { categoryColors, DEFAULT_CATEGORIES } from '../src/models/categories';
import AuthScreen from '../src/screens/AuthScreen';
import CheckInScreen from '../src/screens/CheckInScreen';
import DashboardScreen from '../src/screens/DashboardScreen';
import HistoryScreen from '../src/screens/HistoryScreen';
import InsightsScreen from '../src/screens/InsightsScreen';
import OnboardingScreen from '../src/screens/OnboardingScreen';
import ProfileScreen from '../src/screens/ProfileScreen';
import { EMPTY_SETTINGS } from '../src/state/appReducer';
import { THEME_STORAGE_KEY, ThemeProvider } from '../src/styles/ThemeContext';
import { darkColors } from '../src/styles/theme';

const user = { email: 'ty@example.com', settings: EMPTY_SETTINGS };
const dark = (ui) => render(<ThemeProvider>{ui}</ThemeProvider>);
const color = (element) => StyleSheet.flatten(element.props.style).color;

beforeEach(() => AsyncStorage.setItem(THEME_STORAGE_KEY, 'dark'));

it('keeps colour literals out of screens and components', () => {
  const offenders = ['../src/screens', '../src/components', '../src/components/map'].flatMap(
    (dir) =>
      fs
        .readdirSync(path.join(__dirname, dir))
        // Source files only; the inlined Leaflet build is third-party code.
        .filter((file) => /\.jsx?$/.test(file) && file !== 'leafletAssets.js')
        .filter((file) =>
          /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(
            fs.readFileSync(path.join(__dirname, dir, file), 'utf8')
          )
        )
  );
  expect(offenders).toEqual([]);
});

it.each([
  ['Auth', <AuthScreen key="a" />, 'Witaj w Rythm'],
  ['Onboarding', <OnboardingScreen key="o" />, 'Ustaw swój rytm dnia'],
  ['Dashboard', <DashboardScreen key="d" checkins={[]} categories={[]} />, 'Twój dzień'],
  ['History', <HistoryScreen key="h" checkins={[]} categories={[]} />, 'Historia'],
  ['Insights', <InsightsScreen key="i" checkins={[]} />, 'Insights'],
  ['Profile', <ProfileScreen key="p" user={user} checkins={[]} />, 'Profil'],
])('%s screen uses the dark palette', async (_, ui, title) => {
  await dark(ui);
  expect(color(await screen.findByText(title))).toBe(darkColors.textPrimary);
});

it('renders the check-in form in dark mode', async () => {
  await dark(<CheckInScreen categories={DEFAULT_CATEGORIES} />);
  expect(color(await screen.findByText('Kategoria czasu'))).toBe(darkColors.textPrimary);
});

it('gives categories their own colours per theme', () => {
  const [category] = DEFAULT_CATEGORIES;
  expect(categoryColors(category, 'light')).toEqual({
    background: category.background,
    text: category.text,
  });
  expect(categoryColors(category, 'dark').background).not.toBe(category.background);
});

it('lets the user pick the theme in the profile', async () => {
  await dark(<ProfileScreen user={user} checkins={[]} />);
  await userEvent.setup().press(screen.getByTestId('tab-light'));
  expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  expect(screen.getByTestId('theme-switch')).toBeTruthy();
});
