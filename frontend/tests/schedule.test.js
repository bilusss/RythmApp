import { planNotificationTimes } from '../src/utils/schedule';

const base = { count: 5, wakeTime: '07:00', sleepTime: '23:00', seed: 'ty@example.com' };
const midnight = new Date(2026, 9, 15, 0, 0);
const plan = (extra = {}) => planNotificationTimes({ ...base, now: midnight, ...extra });
const onDay = (times, day) => times.filter((t) => t.getDate() === day);
const minutes = (t) => t.getHours() * 60 + t.getMinutes();

it('plans `count` times a day inside the waking window, spread apart', () => {
  const today = onDay(plan(), 15);
  expect(today).toHaveLength(5);
  today.forEach((t) => {
    expect(minutes(t)).toBeGreaterThanOrEqual(7 * 60);
    expect(minutes(t)).toBeLessThanOrEqual(23 * 60);
  });
  today.slice(1).forEach((t, i) => expect(t - today[i]).toBeGreaterThanOrEqual(29 * 60000));
});

it('is stable between app starts and differs between days', () => {
  expect(plan()).toEqual(plan());
  expect(onDay(plan(), 15).map(minutes)).not.toEqual(onDay(plan(), 16).map(minutes));
});

it('keeps the same times after part of the day has passed', () => {
  const noon = new Date(2026, 9, 15, 12, 0);
  const later = planNotificationTimes({ ...base, now: noon });
  expect(later.every((t) => t > noon)).toBe(true);
  expect(onDay(later, 15)).toEqual(onDay(plan(), 15).filter((t) => t > noon));
});

it('handles a sleep time after midnight', () => {
  const now = new Date(2026, 9, 15, 0, 5);
  const times = planNotificationTimes({
    ...base,
    count: 10, // the last block (00:24-02:00) is entirely after midnight
    wakeTime: '10:00',
    sleepTime: '02:00',
    now,
  });
  expect(times.some((t) => t.getDate() === 15 && t.getHours() < 2)).toBe(true);
  times.forEach((t) => expect(minutes(t) >= 600 || minutes(t) <= 120).toBe(true));
});

it('stays below the iOS limit of pending notifications', () => {
  for (let count = 1; count <= 10; count += 1) {
    expect(plan({ count }).length).toBeLessThanOrEqual(60);
    expect(plan({ count }).length).toBeGreaterThanOrEqual(count);
  }
});

it.each([[{ count: 0 }], [{ wakeTime: '' }], [{ sleepTime: '' }]])('plans nothing for %j', (x) => {
  expect(plan(x)).toEqual([]);
});
