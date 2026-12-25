/** XP and unlocks. The same in every room, so gold always means "you earned something" (except `spineBand`). */
export const REWARD_GOLD = '#e0b44c';

export type RoomTokens = {
  wall: string;
  wallShade: string;
  light: string;
  shadow: string;
  text: string;
  textMuted: string;
  /** Error messages, readable on the wall. */
  error: string;
  caseWood: string;
  caseWoodDark: string;
  caseBack: string;
  spineText: string;
  /** Titles on spines too light for `spineText`. */
  spineTextDark: string;
  /** The lines across every spine: a muted gold, softer than `reward`, that doesn't mean "earned". */
  spineBand: string;
  /** The same lines on spines where `spineBand` would disappear. */
  spineBandDark: string;
  /** A book's original color is picked from these by position, so changing the list recolors books. */
  spineColors: string[];
  reward: string;
};

/** The setting around a bookcase. It never changes the grid. */
export type Room = { id: string; name: string; tokens: RoomTokens };

export const DEFAULT_ROOM_ID = 'evening-study';

export const ROOMS: Record<string, Room> = {
  [DEFAULT_ROOM_ID]: {
    id: DEFAULT_ROOM_ID,
    name: 'Evening study',
    tokens: {
      wall: '#1f3b3a',
      wallShade: '#16302f',
      light: '#f3d9a4',
      shadow: '#0c1a19',
      text: '#f4ede0',
      textMuted: '#c9bfae',
      error: '#f2a49b',
      caseWood: '#8a5a33',
      caseWoodDark: '#5e3b20',
      caseBack: '#2a1c12',
      spineText: '#f4ede0',
      spineTextDark: '#0c1a19',
      spineBand: '#c79f45',
      spineBandDark: '#6b4f16',
      spineColors: ['#7a2e2a', '#2f4f6f', '#4f6b3a', '#8c6a2f', '#5b3a5e', '#2e5e5a', '#6e4a2f', '#3f3f5c'],
      reward: REWARD_GOLD,
    },
  },
};

export function roomFor(roomId: string = DEFAULT_ROOM_ID): Room {
  return ROOMS[roomId] ?? ROOMS[DEFAULT_ROOM_ID];
}
