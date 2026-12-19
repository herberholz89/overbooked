import { REWARD_GOLD, ROOMS, roomFor } from '@/theme/rooms';

const rooms = Object.values(ROOMS);

test.each(rooms)("$id's reward color is the shared gold", (room) => {
  expect(room.tokens.reward).toBe(REWARD_GOLD);
});

test.each(rooms)('every color in $id is a hex color', (room) => {
  for (const color of Object.values(room.tokens).flat()) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
});

test('an unknown or missing room is the evening study', () => {
  expect(roomFor('nope').id).toBe('evening-study');
  expect(roomFor().id).toBe('evening-study');
});
