import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planNotificationTimes } from '../utils/schedule';

// The only module that talks to expo-notifications. Everything is scheduled on the device.

const CHANNEL = 'checkins';
const TYPE = 'checkin';

// Show check-in reminders also while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// iOS "provisional" authorisation delivers quietly and is reported as not `granted`.
const isAllowed = (permission) =>
  permission.granted ||
  // eslint-disable-next-line import/namespace
  permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Check-iny',
    // The export exists; eslint's resolver cannot follow expo-notifications' type re-exports.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function ensurePermission() {
  try {
    // Android 13+ only shows the permission dialog once a channel exists.
    await ensureChannel();
    let permission = await Notifications.getPermissionsAsync();
    if (!isAllowed(permission) && permission.canAskAgain !== false) {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (isAllowed(permission)) return 'granted';
    return permission.canAskAgain === false ? 'blocked' : 'denied';
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    return 'denied';
  }
}

export const hasPermission = async () => isAllowed(await Notifications.getPermissionsAsync());

// Runs one at a time: two overlapping "cancel and schedule" passes would leave duplicates.
let queue = Promise.resolve();
const serialised = (task) => {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
};

const schedule = (at, trigger) =>
  Notifications.scheduleNotificationAsync({
    content: {
      title: 'Czas na check-in',
      body: 'Co teraz robisz i jak się czujesz?',
      data: { type: TYPE, scheduledAt: at.toISOString() },
    },
    trigger: { ...trigger, channelId: CHANNEL },
  });

/** Replaces everything planned with the upcoming check-ins; returns how many. Never prompts. */
export function syncSchedule(settings, { seed, now } = {}) {
  return serialised(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!settings?.notificationsEnabled || !(await hasPermission())) return 0;
    await ensureChannel();
    const times = planNotificationTimes({
      count: settings.notificationsCount,
      wakeTime: settings.wakeTime,
      sleepTime: settings.sleepTime,
      seed,
      now,
    });
    for (const at of times) {
      await schedule(at, { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at });
    }
    return times.length;
  });
}

export const cancelSchedule = () =>
  serialised(() => Notifications.cancelAllScheduledNotificationsAsync());

export async function sendTestNotification() {
  if ((await ensurePermission()) !== 'granted') return false;
  const seconds = 5;
  await schedule(new Date(Date.now() + seconds * 1000), {
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds,
  });
  return true;
}

let lastHandled = null;

/** Calls `onTap(scheduledAt)` for tapped reminders, including the one that launched the app. */
export function subscribeToTaps(onTap) {
  const handle = (response) => {
    const request = response?.notification.request;
    const data = request?.content.data;
    if (data?.type !== TYPE) return;
    const key = `${request.identifier}:${response.notification.date}`;
    const scheduledAt = new Date(data.scheduledAt);
    if (key === lastHandled || Number.isNaN(scheduledAt.getTime())) return;
    lastHandled = key;
    Notifications.clearLastNotificationResponse();
    onTap(scheduledAt);
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => subscription.remove();
}
