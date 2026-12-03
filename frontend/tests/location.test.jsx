import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import * as Location from 'expo-location';
import React from 'react';
import App from '../App';
import { getCurrentCoords, requestLocationPermission } from '../src/api/location';
import { DEFAULT_CATEGORIES } from '../src/models/categories';
import CheckInScreen from '../src/screens/CheckInScreen';
import OnboardingScreen from '../src/screens/OnboardingScreen';

jest.mock('../src/api/supabase', () => ({ getSupabase: jest.fn() }));

const permission = (status, canAskAgain = true) => ({ status, canAskAgain });
const KRAKOW = { latitude: 50.0647, longitude: 19.945 };

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('requestLocationPermission', () => {
  it.each([
    [permission('granted'), 'granted'],
    [permission('denied'), 'denied'],
    [permission('denied', false), 'blocked'],
  ])('maps %j to %s', async (response, expected) => {
    Location.requestForegroundPermissionsAsync.mockResolvedValueOnce(response);
    expect(await requestLocationPermission()).toBe(expected);
  });

  it('treats a failing request as denied', async () => {
    Location.requestForegroundPermissionsAsync.mockRejectedValueOnce(new Error('boom'));
    expect(await requestLocationPermission()).toBe('denied');
  });
});

describe('getCurrentCoords', () => {
  it('returns the position', async () => {
    expect(await getCurrentCoords()).toEqual(KRAKOW);
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns null without permission and never reads the position', async () => {
    Location.getForegroundPermissionsAsync.mockResolvedValueOnce(permission('denied', false));
    expect(await getCurrentCoords()).toBeNull();
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('asks once when this device has never been asked', async () => {
    Location.getForegroundPermissionsAsync.mockResolvedValueOnce(permission('undetermined'));
    expect(await getCurrentCoords()).toEqual(KRAKOW);
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('returns null when location services fail', async () => {
    Location.getCurrentPositionAsync.mockRejectedValueOnce(new Error('services off'));
    expect(await getCurrentCoords()).toBeNull();
  });

  it('gives up after the timeout', async () => {
    jest.useFakeTimers();
    Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => {}));
    const result = getCurrentCoords({ timeoutMs: 5000 });
    await jest.advanceTimersByTimeAsync(5000);
    expect(await result).toBeNull();
  });
});

describe('GPS switch in onboarding', () => {
  const checked = () => screen.getByTestId('gps-permission').props.accessibilityState.checked;

  it('turns on only after permission is granted', async () => {
    const requestLocation = jest.fn(async () => 'granted');
    const user = userEvent.setup();
    await render(<OnboardingScreen requestLocation={requestLocation} />);
    await user.press(screen.getByTestId('gps-permission'));
    expect(checked()).toBe(true);
    await user.press(screen.getByTestId('gps-permission'));
    expect(checked()).toBe(false);
    expect(requestLocation).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['denied', false],
    ['blocked', true],
  ])('stays off when %s', async (result, offersSettings) => {
    const user = userEvent.setup();
    await render(<OnboardingScreen requestLocation={async () => result} />);
    await user.press(screen.getByTestId('gps-permission'));
    expect(checked()).toBe(false);
    expect(screen.getByTestId('gps-hint')).toHaveTextContent(/Brak zgody na lokalizację/);
    expect(Boolean(screen.queryByTestId('gps-open-settings'))).toBe(offersSettings);
  });

  it('does not ask twice while the dialog is open', async () => {
    let answer;
    const requestLocation = jest.fn(() => new Promise((resolve) => (answer = resolve)));
    await render(<OnboardingScreen requestLocation={requestLocation} />);
    await fireEvent.press(screen.getByTestId('gps-permission'));
    await fireEvent.press(screen.getByTestId('gps-permission'));
    expect(requestLocation).toHaveBeenCalledTimes(1);
    await act(async () => answer('granted'));
    expect(checked()).toBe(true);
  });
});

it.each([
  ['off', 'Lokalizacja wyłączona'],
  ['loading', 'Pobieranie lokalizacji…'],
  ['ready', 'Lokalizacja pobrana'],
  ['unavailable', 'Lokalizacja niedostępna — zapiszesz bez niej'],
])('check-in shows the %s state', async (locationStatus, text) => {
  await render(<CheckInScreen categories={DEFAULT_CATEGORIES} locationStatus={locationStatus} />);
  expect(screen.getByText(text)).toBeTruthy();
});

describe('saving a check-in', () => {
  const [, , praca] = DEFAULT_CATEGORIES;

  async function save(gpsEnabled) {
    const createCheckin = jest.fn(async (entry) => ({ ...entry, id: '1', status: 'done' }));
    const api = {
      hasSession: async () => true,
      load: async () => ({
        user: {
          email: 'ty@example.com',
          isOnboarded: true,
          settings: {
            categories: [{ ...praca, serverId: 7 }],
            wakeTime: '07:00',
            sleepTime: '23:00',
            gpsEnabled,
          },
        },
        checkins: [],
      }),
      createCheckin,
    };
    const user = userEvent.setup();
    await render(<App api={api} />);
    await user.press(await screen.findByTestId('nav-add'));
    await user.press(screen.getByTestId('checkin-category-Praca'));
    await user.press(screen.getByTestId('mood-4'));
    await user.press(screen.getByTestId('save-checkin'));
    return createCheckin.mock.calls[0];
  }

  it('sends the coordinates', async () => {
    const [, serverId, coords] = await save(true);
    expect(serverId).toBe(7);
    expect(coords).toEqual(KRAKOW);
  });

  it('saves without coordinates when the position is unavailable', async () => {
    Location.getCurrentPositionAsync.mockRejectedValue(new Error('no fix'));
    const [, , coords] = await save(true);
    expect(coords).toBeNull();
    Location.getCurrentPositionAsync.mockResolvedValue({ coords: KRAKOW });
  });

  it('does not touch GPS when the user turned it off', async () => {
    const [, , coords] = await save(false);
    expect(coords).toBeNull();
    expect(Location.getForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });
});
