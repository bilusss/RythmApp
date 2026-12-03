import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import React from 'react';
import * as ReactNative from 'react-native';
import { Text, TouchableOpacity } from 'react-native';
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from '../src/styles/ThemeContext';
import { darkColors, lightColors } from '../src/styles/theme';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

function Probe() {
  const { scheme, preference, setPreference } = useTheme();
  return (
    <TouchableOpacity testID="pick-dark" onPress={() => setPreference('dark')}>
      <Text testID="state">{`${preference}/${scheme}`}</Text>
    </TouchableOpacity>
  );
}

const renderProbe = () =>
  render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>
  );

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('palettes', () => {
  it('define the same tokens', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it.each([
    ['light', lightColors],
    ['dark', darkColors],
  ])('%s palette keeps text readable', (_, colors) => {
    for (const text of [colors.textPrimary, colors.textSecondary]) {
      for (const surface of [colors.card, colors.background]) {
        expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.4);
      }
    }
  });
});

describe('ThemeProvider', () => {
  let systemScheme;

  beforeEach(async () => {
    await AsyncStorage.clear();
    systemScheme = jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  });

  afterEach(() => jest.restoreAllMocks());

  it('follows the system by default', async () => {
    systemScheme.mockReturnValue('dark');
    await renderProbe();
    expect(screen.getByTestId('state')).toHaveTextContent('system/dark');
  });

  it('applies and stores the chosen theme', async () => {
    await renderProbe();
    await userEvent.setup().press(screen.getByTestId('pick-dark'));
    expect(screen.getByTestId('state')).toHaveTextContent('dark/dark');
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('restores the stored theme', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'dark');
    await renderProbe();
    expect(await screen.findByText('dark/dark')).toBeTruthy();
  });

  it('ignores a broken stored value', async () => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, 'purple');
    await renderProbe();
    expect(screen.getByTestId('state')).toHaveTextContent('system/light');
  });

  it('survives a failing storage read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await renderProbe();
    expect(screen.getByTestId('state')).toHaveTextContent('system/light');
  });

  it('keeps the user choice when the stored value arrives late', async () => {
    let finishRead;
    jest
      .spyOn(AsyncStorage, 'getItem')
      .mockImplementationOnce(() => new Promise((resolve) => (finishRead = resolve)));
    await renderProbe();
    await userEvent.setup().press(screen.getByTestId('pick-dark'));
    await act(async () => finishRead('light'));
    expect(screen.getByTestId('state')).toHaveTextContent('dark/dark');
  });

  it('defaults to the light theme without a provider', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('state')).toHaveTextContent('system/light');
  });
});
