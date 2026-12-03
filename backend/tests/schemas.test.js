import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entry, newEntry } from '../src/schemas.js';

const base = { category_id: 1, mood: 3, energy_level: 50 };

test('a new check-in is manual unless it says otherwise', () => {
  assert.equal(newEntry.parse(base).is_manual, true);
  assert.equal(newEntry.parse({ ...base, is_manual: false }).is_manual, false);
  assert.throws(() => newEntry.parse({ ...base, is_manual: 'no' }));
});

test('updating a sent check-in cannot change is_manual', () => {
  assert.equal('is_manual' in entry.parse({ ...base, is_manual: true }), false);
});
