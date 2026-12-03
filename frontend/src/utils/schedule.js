import { dayKey, timeToMinutes } from './date';

const MAX_PENDING = 60; // iOS keeps at most 64 pending local notifications
const MAX_DAYS = 7;
const DAY_MINUTES = 24 * 60;

// Small seeded generator (mulberry32 over an FNV-1a hash): the same day always gets the same
// times, so re-planning on every app start neither moves nor duplicates notifications.
function seededRandom(text) {
  let state = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    state = Math.imul(state ^ text.charCodeAt(i), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One random minute in each of `count` equal blocks, padded from the block edges
// (same algorithm as backend/src/scheduler.js).
function slots(count, start, end, random) {
  const length = (end - start) / count;
  const pad = Math.min(15, length / 4);
  return Array.from({ length: count }, (_, i) =>
    Math.round(start + i * length + pad + random() * (length - 2 * pad))
  );
}

/** Upcoming check-in times (ascending) for the next few days. */
export function planNotificationTimes({ count, wakeTime, sleepTime, now = new Date(), seed }) {
  const start = timeToMinutes(wakeTime?.slice(0, 5));
  const sleep = timeToMinutes(sleepTime?.slice(0, 5));
  if (!count || count < 1 || start === null || sleep === null) return [];

  const overnight = sleep <= start;
  const end = overnight ? sleep + DAY_MINUTES : sleep;
  const days = Math.min(MAX_DAYS, Math.floor(MAX_PENDING / count));
  const times = [];
  // With a window crossing midnight, yesterday's window may still be running.
  for (let offset = overnight ? -1 : 0; offset < days; offset += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const random = seededRandom([seed, dayKey(day), count, start, sleep].join('|'));
    slots(count, start, end, random).forEach((minute) => {
      const time = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
      if (time > now) times.push(time);
    });
  }
  return times.sort((a, b) => a - b).slice(0, MAX_PENDING);
}
