import { z } from 'zod';

// "Zapisz status": the fields filled in on the check-in screen.
export const entry = z.object({
  category_id: z.number(),
  description: z.string().max(500).optional(),
  mood: z.int().min(1).max(5),
  energy_level: z.int().min(0).max(100),
  latitude: z.number().nullish(),
  longitude: z.number().nullish(),
});

// A check-in created by the app: manual ("+" button) or filled in from a local notification.
export const newEntry = entry.extend({
  scheduled_at: z.iso.datetime().optional(),
  is_manual: z.boolean().default(true),
});
