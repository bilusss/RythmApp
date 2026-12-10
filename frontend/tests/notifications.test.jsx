import { act, render, screen, userEvent } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import React from 'react';
import { Platform } from 'react-native';
import App from '../App';
/* eslint-disable-next-line import/no-duplicates */
import * as service from '../src/api/notifications';
// A platform variant, not a duplicate: the resolver treats both paths as one module.
/* eslint-disable-next-line import/no-duplicates */
import * as webService from '../src/api/notifications.web';
import { toCheckinBody } from '../src/api/mappers';
import { DEFAULT_CATEGORIES } from '../src/models/categories';
import OnboardingScreen from '../src/screens/OnboardingScreen';
import ProfileScreen from '../src/screens/ProfileScreen';
import { EMPTY_SETTINGS } from '../src/state/appReducer';

jest.mock('../src/api/supabase', () => ({ getSupabase: jest.fn() }));

const settings = {
  categories: [{ ...DEFAULT_CATEGORIES[2], serverId: 7 }],
  notificationsCount: 3,
  wakeTime: '07:00',
  sleepTime: '23:00',
  notificationsEnabled: true,
  gpsEnabled: false,
};
const now = new Date(2026, 9, 15, 0, 0);
const options = { seed: 'ty@example.com', now };
const response = (data, identifier = 'n1') => ({
  notification: { date: 1, request: { identifier, content: { data } } },
});

afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('permission', () => {
  it.each([
    [{ granted: false, canAskAgain: true }, { granted: true }, 'granted'],
    [{ granted: false, canAskAgain: true }, { granted: false, canAskAgain: true }, 'denied'],
    [{ granted: false, canAskAgain: false }, null, 'blocked'],
  ])('maps %j then %j to %s', async (current, answer, expected) => {
    Notifications.getPermissionsAsync.mockResolvedValueOnce(current);
    if (answer) Notifications.requestPermissionsAsync.mockResolvedValueOnce(answer);
    expect(await service.ensurePermission()).toBe(expected);
  });

  it('accepts the quiet (provisional) authorisation of iOS', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, ios: { status: 3 } });
    expect(await service.ensurePermission()).toBe('granted');
    expect(await service.hasPermission()).toBe(true);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    Notifications.getPermissionsAsync.mockReset();
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
  });

  it('creates the Android channel before asking', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const order = [];
    Notifications.setNotificationChannelAsync.mockImplementationOnce(async () => order.push('ch'));
    Notifications.getPermissionsAsync.mockImplementationOnce(async () => {
      order.push('ask');
      return { granted: true };
    });
    await service.ensurePermission();
    expect(order).toEqual(['ch', 'ask']);
  });
});

describe('syncSchedule', () => {
  it('replaces the plan with the upcoming check-ins', async () => {
    const count = await service.syncSchedule(settings, options);
    expect(count).toBe(21);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(21);
    const [{ content, trigger }] = Notifications.scheduleNotificationAsync.mock.calls[0];
    expect(content.title).toBe('Czas na check-in');
    expect(content.data).toEqual({ type: 'checkin', scheduledAt: trigger.date.toISOString() });
  });

  it('only cancels when notifications are off', async () => {
    expect(await service.syncSchedule({ ...settings, notificationsEnabled: false }, options)).toBe(
      0
    );
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does not ask for permission', async () => {
    Notifications.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true });
    expect(await service.syncSchedule(settings, options)).toBe(0);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('never interleaves two runs, so there are no duplicates', async () => {
    const log = [];
    Notifications.cancelAllScheduledNotificationsAsync.mockImplementation(async () =>
      log.push('c')
    );
    Notifications.scheduleNotificationAsync.mockImplementation(async () => log.push('s'));
    await Promise.all([
      service.syncSchedule(settings, options),
      service.syncSchedule(settings, options),
    ]);
    expect(log.join('')).toBe(`c${'s'.repeat(21)}c${'s'.repeat(21)}`);
  });
});

describe('taps', () => {
  const at = '2026-10-15T09:30:00.000Z';

  it('reports a cold-start tap once', () => {
    const data = { type: 'checkin', scheduledAt: at };
    Notifications.getLastNotificationResponse.mockReturnValue(response(data, 'cold'));
    const onTap = jest.fn();
    service.subscribeToTaps(onTap)();
    service.subscribeToTaps(onTap)();
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onTap).toHaveBeenCalledWith(new Date(at));
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
    Notifications.getLastNotificationResponse.mockReturnValue(null);
  });

  it.each([[{}], [{ type: 'other' }], [{ type: 'checkin', scheduledAt: 'nonsense' }]])(
    'ignores %j',
    (data) => {
      const onTap = jest.fn();
      service.subscribeToTaps(onTap);
      Notifications.addNotificationResponseReceivedListener.mock.calls[0][0](response(data, 'x'));
      expect(onTap).not.toHaveBeenCalled();
    }
  );
});

it('is unsupported on the web', async () => {
  expect(await webService.ensurePermission()).toBe('unsupported');
  expect(await webService.syncSchedule()).toBe(0);
  expect(await webService.sendTestNotification()).toBe(false);
});

describe('screens', () => {
  const checked = () => screen.getByTestId('push-permission').props.accessibilityState.checked;

  it('turns the switch on only with permission', async () => {
    const user = userEvent.setup();
    await render(<OnboardingScreen requestNotifications={async () => 'blocked'} />);
    await user.press(screen.getByTestId('push-permission'));
    expect(checked()).toBe(false);
    expect(screen.getByTestId('push-open-settings')).toBeTruthy();
  });

  it('still saves the account setting where notifications are unsupported', async () => {
    const user = userEvent.setup();
    await render(<OnboardingScreen requestNotifications={async () => 'unsupported'} />);
    await user.press(screen.getByTestId('push-permission'));
    expect(checked()).toBe(true);
    expect(screen.getByTestId('push-hint')).toHaveTextContent(/tylko w aplikacji na telefonie/);
  });

  it.each([
    [true, /za 5 sekund/],
    [false, /Brak zgody na powiadomienia/],
  ])('test button when sending returns %s', async (sent, text) => {
    const user = userEvent.setup();
    const profile = { email: 'ty@example.com', settings: EMPTY_SETTINGS };
    await render(
      <ProfileScreen user={profile} checkins={[]} onTestNotification={async () => sent} />
    );
    await user.press(screen.getByTestId('test-notification'));
    expect(screen.getByTestId('notification-status')).toHaveTextContent(text);
  });

  it('warns when the permission was revoked in the system', async () => {
    const profile = { email: 'ty@example.com', settings };
    await render(
      <ProfileScreen user={profile} checkins={[]} hasNotificationPermission={async () => false} />
    );
    expect(await screen.findByTestId('notification-status')).toHaveTextContent(/Brak zgody/);
  });
});

describe('app', () => {
  function setup({ session = true } = {}) {
    let tap;
    const notifications = {
      subscribeToTaps: jest.fn((onTap) => {
        tap = onTap;
        return () => {};
      }),
      syncSchedule: jest.fn(async () => 0),
      cancelSchedule: jest.fn(async () => {}),
      sendTestNotification: jest.fn(async () => true),
      hasPermission: jest.fn(async () => true),
    };
    let finishLoad;
    const api = {
      hasSession: async () => session,
      load: () =>
        new Promise((resolve) => {
          finishLoad = () =>
            resolve({
              user: { email: 'ty@example.com', isOnboarded: true, settings },
              checkins: [],
            });
        }),
      createCheckin: jest.fn(async (entry) => ({ ...entry, id: '1', status: 'done' })),
      signOut: async () => {},
    };
    return {
      api,
      notifications,
      tap: (date) => act(async () => tap(date)),
      load: () => act(async () => finishLoad()),
    };
  }

  const at = new Date(2026, 9, 15, 9, 30);

  it('plans after loading the account and cancels on logout', async () => {
    const t = setup();
    const user = userEvent.setup();
    await render(<App api={t.api} notifications={t.notifications} />);
    await t.load();
    expect(t.notifications.syncSchedule).toHaveBeenCalledWith(settings, { seed: 'ty@example.com' });
    await user.press(screen.getByTestId('nav-profile'));
    await user.press(screen.getByTestId('logout'));
    expect(t.notifications.cancelSchedule).toHaveBeenCalled();
    await t.tap(at);
    expect(screen.queryByTestId('checkin-banner')).toBeNull();
  });

  it('opens the check-in for a tap that arrived while loading, and saves it as not manual', async () => {
    const t = setup();
    const user = userEvent.setup();
    await render(<App api={t.api} notifications={t.notifications} />);
    await t.tap(at);
    await t.load();
    expect(screen.getByText('Check-in wygenerowany o 09:30')).toBeTruthy();
    await user.press(screen.getByTestId('checkin-category-Praca'));
    await user.press(screen.getByTestId('mood-4'));
    await user.press(screen.getByTestId('save-checkin'));
    const [entry] = t.api.createCheckin.mock.calls[0];
    expect(entry).toMatchObject({ isManual: false, scheduledAt: at });
    expect(screen.queryByTestId('checkin-banner')).toBeNull();
    await user.press(screen.getByTestId('nav-add'));
    expect(screen.getByText(/Nowy check-in o/)).toBeTruthy();
  });

  it('skipping only closes the form', async () => {
    const t = setup();
    const user = userEvent.setup();
    await render(<App api={t.api} notifications={t.notifications} />);
    await t.load();
    await t.tap(at);
    await user.press(screen.getByTestId('skip-checkin'));
    expect(screen.queryByTestId('checkin-banner')).toBeNull();
    expect(t.api.createCheckin).not.toHaveBeenCalled();
  });

  it('cancels leftovers when there is no session', async () => {
    const t = setup({ session: false });
    await render(<App api={t.api} notifications={t.notifications} />);
    await screen.findByText('Witaj w Rythm');
    expect(t.notifications.cancelSchedule).toHaveBeenCalled();
  });

  it('keeps working when planning fails', async () => {
    const t = setup();
    t.notifications.syncSchedule.mockRejectedValue(new Error('no'));
    await render(<App api={t.api} notifications={t.notifications} />);
    await t.load();
    expect(screen.getByText('Twój dzień')).toBeTruthy();
  });
});

it('sends is_manual to the backend', () => {
  expect(toCheckinBody({ isManual: false }, 1, null).is_manual).toBe(false);
});
