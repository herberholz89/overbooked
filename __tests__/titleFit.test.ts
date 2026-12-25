import { fitTitle, MIN_TITLE_SIZE, titleSizeFor, titleWidth } from '@/features/shelf/titleFit';

// A normal spine on an iPhone 17: 11pt a unit, 22pt wide.
const normal = { length: 71.8, across: 20.2, maxSize: 10 };

const LONG = 'The Absolutely True and Remarkably Complicated Diary of an Extraordinarily Patient Reader';

test('titles are measured with the letter widths of Young Serif', () => {
  // Kerning, left out here, makes the real text a few percent shorter (42.3 and 95.6), never longer.
  expect(titleWidth('Piranesi', 10)).toBeCloseTo(42.8, 1);
  expect(titleWidth('Wuthering Heights', 10)).toBeCloseTo(97.2, 1);
  expect(titleWidth('Les Misérables', 10)).toBeGreaterThan(titleWidth('Les Misrables', 10));
});

test('a letter the font does not have counts as a full square', () => {
  expect(titleWidth('雪国', 10)).toBe(20);
});

test('a short title keeps the full size on one line', () => {
  expect(fitTitle('Emma', normal)).toEqual({ fontSize: 10, lines: ['Emma'] });
});

test('a longer title shrinks to stay on one line', () => {
  const { fontSize, lines } = fitTitle('Wuthering Heights', normal);
  expect(lines).toEqual(['Wuthering Heights']);
  expect(fontSize).toBeLessThan(10);
  expect(fontSize).toBeGreaterThanOrEqual(MIN_TITLE_SIZE);
});

test('a title too long for one line wraps to two', () => {
  expect(fitTitle('The Seven Husbands of Evelyn Hugo', normal).lines).toEqual(['The Seven Husbands', 'of Evelyn Hugo']);
});

test('two lines use the bigger size a thick spine has room for', () => {
  expect(fitTitle('The Count of Monte Cristo', { ...normal, across: 30.4 })).toEqual({
    fontSize: 10,
    lines: ['The Count of', 'Monte Cristo'],
  });
});

// On a big screen this used to be one tiny line, though the iPhone showed two big ones.
test('a thick spine uses two lines when they make the title clearly bigger', () => {
  const { fontSize, lines } = fitTitle('The Count of Monte Cristo', { length: 97, across: 41, maxSize: 13.6 });
  expect(lines).toEqual(['The Count of', 'Monte Cristo']);
  expect(fontSize).toBeGreaterThan(12);
});

test('a title too long even for two lines ends in …', () => {
  const { fontSize, lines } = fitTitle(LONG, normal);
  expect(fontSize).toBe(MIN_TITLE_SIZE);
  expect(lines).toHaveLength(2);
  expect(lines[0]).not.toContain('…');
  expect(lines[1]).toMatch(/\S…$/);
});

test('a spine with room for one line cuts a long title there', () => {
  const { lines } = fitTitle(LONG, { length: 71.8, across: 10, maxSize: 7 });
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/^The Absolutely.*…$/);
});

// Lines only broke at spaces, so this read "The" over "Hundred-Yea…".
test('a title too long for two lines can break after a hyphen', () => {
  const { lines } = fitTitle('The Hundred-Year-Old Man Who Climbed Out of the Window and Disappeared', normal);
  expect(lines).toEqual(['The Hundred-Year-', expect.stringMatching(/^Old Man Who.*…$/)]);
});

test('a hyphenated word that fits is not broken', () => {
  expect(fitTitle('Catch-22', normal).lines).toEqual(['Catch-22']);
  expect(fitTitle('Harry Potter and the Half-Blood Prince', normal).lines).toEqual([
    'Harry Potter and the',
    'Half-Blood Prince',
  ]);
});

test('one very long word is cut, not split', () => {
  expect(fitTitle('x'.repeat(120), normal).lines).toEqual([expect.stringMatching(/^x+…$/)]);
});

test('extra spaces and accents typed as separate marks do not matter', () => {
  expect(fitTitle('  Les   Mise\u0301rables ', { ...normal, length: 200 }).lines).toEqual(['Les Misérables']);
});

test.each(['Emma', 'Wuthering Heights', 'The Seven Husbands of Evelyn Hugo', LONG, 'W'.repeat(40), '雪国'.repeat(20)])(
  'no line of "%s" is ever longer or wider than its room',
  (title) => {
    for (const length of [20, 30, 41, 58, 71.8, 110]) {
      for (const [across, maxSize] of [[10.1, 7], [16.6, 8.2], [20.2, 10], [30.4, 10]]) {
        const { fontSize, lines } = fitTitle(title, { length, across, maxSize });
        expect(fontSize).toBeGreaterThanOrEqual(MIN_TITLE_SIZE);
        expect(fontSize).toBeLessThanOrEqual(maxSize);
        for (const line of lines) expect(titleWidth(line, fontSize)).toBeLessThanOrEqual(length + 0.001);
        if (lines.length > 1) expect(lines.length * fontSize).toBeLessThanOrEqual(across);
      }
    }
  },
);

test('a thin book has a title where it is readable: iPhone 17 yes, iPhone SE no', () => {
  expect(titleSizeFor(1, 11)).toBeGreaterThanOrEqual(MIN_TITLE_SIZE);
  expect(titleSizeFor(1, 9)).toBeNull();
});

test('normal and thick books have a title down to the smallest shelf', () => {
  expect(titleSizeFor(2, 11)).toBeCloseTo(10, 0);
  expect(titleSizeFor(2, 7)).toBe(MIN_TITLE_SIZE);
  expect(titleSizeFor(3, 7)).toBe(MIN_TITLE_SIZE);
  expect(titleSizeFor(2, 6)).toBeNull();
});
