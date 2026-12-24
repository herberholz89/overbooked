import { YOUNG_SERIF_WIDTHS } from '@/theme/youngSerifWidths';

/** Smaller than this, a title is too small to read. */
export const MIN_TITLE_SIZE = 6.7;
export const TITLE_LINE_HEIGHT = 1.1;
const MAX_TITLE_SIZE = 14;
/** How much bigger two lines must make a title before they replace one line that fits. */
const CLEARLY_BIGGER = 1.3;
/** Narrower than this, a normal or thick spine has no room for a title. */
const MIN_TITLE_WIDTH = 14;

const widths = new Map(
  Object.entries(YOUNG_SERIF_WIDTHS).flatMap(([width, letters]) =>
    [...letters].map((letter) => [letter, Number(width) / 1000] as const),
  ),
);

/** How long a line of Young Serif is, without kerning, so never too short. A letter the font doesn't have counts as a full square. */
export function titleWidth(text: string, fontSize: number): number {
  return [...text].reduce((sum, letter) => sum + (widths.get(letter) ?? 1), 0) * fontSize;
}

/** The biggest title a spine `thickness` units thick takes, or null when it would be too small to read. */
export function titleSizeFor(thickness: number, unit: number): number | null {
  if (thickness === 1) return unit * 0.64 >= MIN_TITLE_SIZE ? Math.min(unit * 0.64, MAX_TITLE_SIZE) : null;
  if (thickness * unit < MIN_TITLE_WIDTH) return null;
  return Math.max(MIN_TITLE_SIZE, Math.min(unit * 0.91, MAX_TITLE_SIZE));
}

type Room = {
  /** Along the spine. */
  length: number;
  /** Across the spine. */
  across: number;
  maxSize: number;
};

/**
 * Fits a title to its spine: full size if it can, then smaller on one line, or on two lines when
 * that's clearly bigger or the only way it fits, and only then cut off with "…".
 */
export function fitTitle(title: string, { length, across, maxSize }: Room): { fontSize: number; lines: string[] } {
  const text = title.normalize('NFC').trim().replace(/\s+/g, ' ');

  const words = text.split(' ');
  const oneLine = Math.min(maxSize, length / titleWidth(text, 1));
  const split = evenSplit(words);
  const twoLineMax = Math.min(maxSize, across / (2 * TITLE_LINE_HEIGHT));
  const twoLines = split.length === 2 ? Math.min(twoLineMax, length / widest(split)) : 0;

  if (twoLines >= MIN_TITLE_SIZE && (oneLine < MIN_TITLE_SIZE || twoLines >= oneLine * CLEARLY_BIGGER)) {
    return { fontSize: twoLines, lines: split };
  }
  if (oneLine >= MIN_TITLE_SIZE) return { fontSize: oneLine, lines: [text] };
  if (twoLineMax >= MIN_TITLE_SIZE) return { fontSize: MIN_TITLE_SIZE, lines: fillTwoLines(words, length) };
  return { fontSize: MIN_TITLE_SIZE, lines: [cut(text, length)] };
}

const widest = (lines: string[]) => Math.max(...lines.map((line) => titleWidth(line, 1)));

/** The split into two lines whose longer line is shortest. */
function evenSplit(words: string[]): string[] {
  let best = [words.join(' ')];
  for (let i = 1; i < words.length; i += 1) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (widest(lines) < widest(best)) best = lines;
  }
  return best;
}

/** As many whole words as fit on the first line, and the rest, cut off, on the second. */
function fillTwoLines(words: string[], length: number): string[] {
  let count = 0;
  while (count < words.length && titleWidth(words.slice(0, count + 1).join(' '), MIN_TITLE_SIZE) <= length) count += 1;
  if (count === 0) return [cut(words.join(' '), length)];
  return [words.slice(0, count).join(' '), cut(words.slice(count).join(' '), length)];
}

function cut(text: string, length: number): string {
  if (titleWidth(text, MIN_TITLE_SIZE) <= length) return text;
  const letters = [...text];
  while (letters.length > 0 && titleWidth(`${letters.join('').trimEnd()}…`, MIN_TITLE_SIZE) > length) letters.pop();
  return `${letters.join('').trimEnd()}…`;
}
