export type Variant = 's' | 'm' | 'l';
/** How one copy on a shelf looks. Missing means medium and not mirrored. */
export type DecorLook = { variant?: Variant; mirrored?: boolean };

/** A decoration that can be unlocked and then placed any number of times. Sizes are grid units. */
export type Decoration = {
  id: string;
  name: string;
  unlockLevel: number;
  /** Medium, as drawn. Small and large come from it (see sizeOf). */
  variants: {
    m: {
      width: number;
      height: number;
      art: number;
      /** Drawn below the floor line, over the row beneath; takes no grid space and catches no taps. */
      hang?: number;
    };
  };
};

const d = (
  unlockLevel: number,
  id: string,
  name: string,
  width: number,
  height: number,
  art: number,
  hang?: number,
): Decoration => ({ id, name, unlockLevel, variants: { m: { width, height, art, ...(hang && { hang }) } } });

// One per level. An id is permanent once shipped: it's stored in users/{uid}.unlocks.
export const DECORATIONS: Decoration[] = [
  d(1, 'bookend', 'Bookend', 4, 6, require('../../../assets/decorations/bookend.svg')),
  d(2, 'potted-fern', 'Potted fern', 4, 6, require('../../../assets/decorations/potted-fern.svg')),
  d(3, 'tea-cup', 'Cup of tea', 3, 3, require('../../../assets/decorations/tea-cup.svg')),
  d(4, 'cactus', 'Cactus', 3, 4, require('../../../assets/decorations/cactus.svg')),
  d(5, 'candlestick', 'Candlestick', 2, 6, require('../../../assets/decorations/candlestick.svg')),
  d(6, 'mantel-clock', 'Mantel clock', 5, 6, require('../../../assets/decorations/mantel-clock.svg')),
  d(7, 'trailing-plant', 'Trailing plant', 4, 5, require('../../../assets/decorations/trailing-plant.svg'), 4),
  d(8, 'fox-pair', 'Pair of foxes', 5, 3, require('../../../assets/decorations/fox-pair.svg')),
  d(9, 'hourglass', 'Hourglass', 3, 5, require('../../../assets/decorations/hourglass.svg')),
  d(10, 'book-nook', 'Book nook', 4, 9, require('../../../assets/decorations/book-nook.svg')),
  d(11, 'bonsai', 'Bonsai', 5, 6, require('../../../assets/decorations/bonsai.svg')),
  d(12, 'sleeping-cat', 'Sleeping cat', 5, 3, require('../../../assets/decorations/sleeping-cat.svg')),
  d(13, 'reading-lamp', 'Reading lamp', 4, 9, require('../../../assets/decorations/reading-lamp.svg')),
  d(14, 'ship-in-a-bottle', 'Ship in a bottle', 5, 4, require('../../../assets/decorations/ship-in-a-bottle.svg')),
  d(15, 'desk-globe', 'Desk globe', 5, 7, require('../../../assets/decorations/desk-globe.svg')),
];

/** Ids every reader at this level has earned. */
export function unlockedIds(level: number): string[] {
  return DECORATIONS.filter((dec) => dec.unlockLevel <= level).map((dec) => dec.id);
}

const isUnlocked = (dec: Decoration, stored: string[], level: number) =>
  dec.unlockLevel <= level || stored.includes(dec.id);

/** What the reader has: everything stored (never taken away) plus everything their level reaches. */
export function unlockedDecorations(stored: string[], level: number): Decoration[] {
  return DECORATIONS.filter((dec) => isUnlocked(dec, stored, level));
}

/** The first decoration not unlocked yet, or null when there's nothing left. */
export function nextDecoration(stored: string[], level: number): Decoration | null {
  return DECORATIONS.find((dec) => !isUnlocked(dec, stored, level)) ?? null;
}

export function decorationById(id: string): Decoration | undefined {
  return DECORATIONS.find((dec) => dec.id === id);
}

const SCALE: Record<Variant, number> = { s: 0.75, m: 1, l: 1.25 };
/** Hanging leaves cross the board and the air above standing books, and no further. */
const MAX_HANG = 4;

/** A size variant, in grid units: medium scaled and rounded (halves up), never under 1. */
export function sizeOf(decoration: Decoration, variant: Variant = 'm'): { width: number; height: number; hang: number } {
  const { width, height, hang = 0 } = decoration.variants.m;
  const k = SCALE[variant];
  const scale = (n: number) => Math.max(1, Math.round(n * k));
  return {
    width: scale(width),
    height: scale(height),
    hang: hang === 0 ? 0 : Math.min(MAX_HANG, scale(hang)),
  };
}

/**
 * Where the art is drawn inside a copy's space (its size plus any hang), in grid units. Sizes are
 * rounded to whole units, so a small or large space isn't quite the art's shape: the art is as big as
 * fits, centered across, with its floor line on the shelf.
 */
export function artBox(decoration: Decoration, variant?: Variant) {
  const { width, height, hang = 0 } = decoration.variants.m;
  const space = sizeOf(decoration, variant);
  const scale = Math.min(space.width / width, (space.height + space.hang) / (height + hang), space.height / height);
  return {
    left: (space.width - width * scale) / 2,
    top: space.height - height * scale,
    width: width * scale,
    height: (height + hang) * scale,
  };
}
