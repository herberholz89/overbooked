# Spine Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A reader can change any book's spine color from its page, with 24 swatches or the phone's own color picker.

**Architecture:** An optional `customColor` on the book overrides the color worked out from its id. One function, `spineLook`, turns a book into its spine, text and line colors, and every place that draws a spine or generated cover uses it. The book page gets a `SpineColorField` (swatches, Any color, undo), which saves through `updateBook`.

**Tech Stack:** What's already here: Expo SDK 58, react-native-web, Firebase JS SDK 13, Jest + RNTL 14. No new packages.

**Spec:** `claude/specs/2026-12-25-spine-colors-design.md`

**Execution:** native (superpowers:executing-plans on a `spine-colors` branch, then one whole-branch review). Start only when the owner says go.

## Decisions this plan makes *(change any of them before work starts)*
- Tapping the swatch that is the book's original color clears the custom color instead of saving it, so "Use the original color" never shows when it would change nothing.
- Choosing the color the book already has saves nothing.
- Native builds have no "Any color…" button for now: there's no built-in picker there without a new package. Swatches work everywhere.

## Global Constraints
- $0 running cost; no new dependency.
- Don't change the room's `spineColors` list: untouched books take their color from it by position.
- Books without a `customColor` look exactly as they do now.
- `customColor` is `#rrggbb`, lowercase. An invalid value is ignored.
- No hard-coded colors in `.tsx` files (a test checks). Swatches live in `src/theme/`.
- Colors aren't tied to XP or levels.
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`. Task 1 also runs `npm run test:emulator`.

## Review Focus
1. **Sliding around the picker** → one save when it closes, not dozens. *(Task 3)*
2. **A very light or mid-tone picked color** → title, format mark and lines still show. *(Task 1)*
3. **A saved color that isn't valid** → the original color, no crash. *(Task 1)*
4. **Color changed on another device while the page is open** → the ring moves, and the picker next opens on the new color. *(Tasks 2 and 3)*
5. **Color changed right after typing a custom name** → both are saved; neither undoes the other. *(Task 2)*

## File structure
```
src/theme/contrast.ts                     # new: picks the most readable color for a background
src/theme/spineSwatches.ts                # new: the 24 swatches and their names
src/theme/rooms.ts                        # + spineTextDark, spineBandDark
src/features/shelf/spineColor.ts          # + isColor, bookColor, spineLook
src/features/shelf/{Spine,LyingBook,SpineParts,FaceOutBook}.tsx   # use spineLook
src/features/books/FlipCover.tsx          # uses spineLook
src/features/books/{types,bookStore}.ts   # customColor field and edit
src/features/books/SpineColorField.tsx    # new: swatches, Any color, undo
src/features/books/BookPage.tsx           # shows it under Format
src/components/ColorPickerButton.tsx      # new: native, renders nothing
src/components/ColorPickerButton.web.tsx  # new: the browser's color input
```

---

### Task 1: Save a color and draw it

**Files:**
- Create: `src/theme/contrast.ts`, `src/theme/spineSwatches.ts`
- Modify: `src/theme/rooms.ts`, `src/features/shelf/spineColor.ts`, `Spine.tsx`, `LyingBook.tsx`, `SpineParts.tsx`, `FaceOutBook.tsx`, `src/features/books/FlipCover.tsx`, `types.ts`, `bookStore.ts`
- Test: `__tests__/spineColor.test.ts`, `__tests__/shelfPieces.test.tsx`, `tests/emulator/bookStore.test.ts`

**Interfaces, produced:**
```ts
// contrast.ts (WCAG relative luminance)
export function contrast(a: string, b: string): number;
/** The option that contrasts most with the background; the first one wins a tie. */
export function mostReadable(background: string, options: string[]): string;

// spineSwatches.ts
export const SPINE_SWATCHES: { color: string; name: string }[];

// spineColor.ts (spineColor itself is unchanged)
export function isColor(value: unknown): value is string;            // /^#[0-9a-f]{6}$/
export function bookColor(book: Pick<Book, 'id' | 'customColor'>, palette: string[]): string;
export function spineLook(book: Pick<Book, 'id' | 'customColor'>, tokens: RoomTokens): { color: string; text: string; band: string };

// types.ts: Book gains  customColor?: string
// bookStore.ts: BookEdit gains  customColor?: string | null   (null deletes the field)
```
- `RoomTokens` gains `spineTextDark: '#0c1a19'` and `spineBandDark: '#6b4f16'`.
- `SpineTrim` gains `bandColor: string`, replacing its use of `tokens.spineBand`.

**The swatches, in order (6 to a row):**

| | | | | | |
|---|---|---|---|---|---|
| Cream `#f2ede1` | Sand `#d9c7a3` | Gray `#a9a49a` | Charcoal `#2b2b2e` | Brown `#6e4a2f` | Ochre `#8c6a2f` |
| Mustard `#e8c33a` | Orange `#e58a2b` | Rust `#d9532c` | Red `#b3262b` | Oxblood `#7a2e2a` | Pink `#d98a94` |
| Lime `#a8b545` | Moss `#4f6b3a` | Green `#2f7d46` | Mint `#7fb7a6` | Teal `#2e5e5a` | Sky blue `#7db3d8` |
| Blue `#2563a8` | Slate blue `#2f4f6f` | Navy `#1c2c54` | Dusk `#3f3f5c` | Purple `#7a55a3` | Plum `#5b3a5e` |

- [ ] **Step 1: Branch, and commit the spec and this plan**
```bash
git switch -c spine-colors
git add claude/specs/2026-12-25-spine-colors-design.md claude/plans/2026-12-25-spine-colors.md
git commit -m "design and plan for choosing spine colors"
```

- [ ] **Step 2: Write the failing tests**

`__tests__/spineColor.test.ts` (`tokens` is `roomFor().tokens`):
```ts
test('a picked color replaces the original', () => {
  expect(bookColor({ id: 'book-1', customColor: '#e8c33a' }, palette)).toBe('#e8c33a');
});
test.each([undefined, '', 'red', '#fff', '#12345g', 7])('%p is not a color, so the original shows', (bad) => {
  expect(bookColor({ id: 'book-1', customColor: bad as string }, palette)).toBe(spineColor('book-1', palette));
});
test('untouched books keep cream titles and the usual gold', () => {
  for (const color of palette) {
    expect(spineLook({ id: 'x', customColor: color }, tokens)).toEqual({ color, text: tokens.spineText, band: tokens.spineBand });
  }
});
test('there are 24 different swatches, including every original color', () => {
  const colors = SPINE_SWATCHES.map((s) => s.color);
  expect(new Set(colors).size).toBe(24);
  expect(new Set(SPINE_SWATCHES.map((s) => s.name)).size).toBe(24);
  expect(colors).toEqual(expect.arrayContaining(palette));
  expect(colors.every(isColor)).toBe(true);
});
test('titles and lines show on every swatch and on any gray', () => {
  const grays = Array.from({ length: 256 }, (_, i) => `#${i.toString(16).padStart(2, '0').repeat(3)}`);
  for (const color of [...SPINE_SWATCHES.map((s) => s.color), ...grays]) {
    const look = spineLook({ id: 'x', customColor: color }, tokens);
    expect(contrast(color, look.text)).toBeGreaterThan(3.8);
    expect(contrast(color, look.band)).toBeGreaterThan(1.7);
  }
});
```
`__tests__/shelfPieces.test.tsx`, for `customColor: '#f2ede1'`:
- `'a picked color shows on a standing book, with a dark title, mark and lines'`: an ebook `Spine` has `backgroundColor` `#f2ede1`; its title's `color` and `format-mark-ebook`'s `borderColor` are `tokens.spineTextDark`; both `spine-band`s are `tokens.spineBandDark`.
- `'a picked color shows on a lying book'`: the same assertions on `LyingBook`.
- `'a picked color shows on the generated cover'`: `FaceOutBook` without a `coverUrl`; `generated-cover` is `#f2ede1` and its title is `tokens.spineTextDark`.

`tests/emulator/bookStore.test.ts`, modeled on the custom name test: `'updateBook saves a spine color and clears it'`: after `{ customColor: '#e8c33a' }` the book equals the one before plus that field; after `{ customColor: null }`, `'customColor' in book` is false.

- [ ] **Step 3: Run them and see them fail**

`npx jest spineColor shelfPieces` → fails on the missing exports. `npm run test:emulator` → the new test fails.

- [ ] **Step 4: Implement** the interfaces above. `Spine`, `LyingBook`, `FaceOutBook` and `FlipCover` each call `spineLook` once and use its colors for the background, title, format mark, lines and generated cover. `AddToShelf` is unchanged.

- [ ] **Step 5: Run everything**

`npm test`, `npm run typecheck`, `npx expo lint`, `npm run test:emulator` → all pass, including the existing gold-line test, unedited.

- [ ] **Step 6: Commit**: `git commit -m "books can have their own spine color"`

---

### Task 2: Swatches on the book page

**Files:**
- Create: `src/features/books/SpineColorField.tsx`
- Modify: `src/features/books/BookPage.tsx`
- Test: `__tests__/bookPage.test.tsx`

**Interfaces:**
- Consumes: `SPINE_SWATCHES`, `spineColor`, `bookColor`, `BookEdit.customColor`
- Produces:
```ts
export function SpineColorField({ book, onChange }: {
  book: Book;
  onChange: (color: string | null) => void;   // null: back to the original
}): JSX.Element;
```
All the "should this save?" rules live here, in one `pick(color)` function: the current color does nothing, the original color gives `null`, anything else gives that color. Task 3 uses it too.

- [ ] **Step 1: Write the failing tests**, in the `editing` group. For `dune` (id `d1`), find the original with `spineColor('d1', palette)` and its name from `SPINE_SWATCHES`; `press` is the file's helper.

| Test | Do | Expect |
|---|---|---|
| `'a swatch tap saves the color'` | `press('Mustard')` | `updateBook` called once with `(db, 'alice', 'd1', { customColor: '#e8c33a' })` |
| `'the original color is ringed until another is picked'` | open; then emit the book with `customColor: '#e8c33a'` | first the original's swatch is `selected` and no other; then only Mustard is |
| `'"Use the original color" clears it'` | open with Mustard saved, press it | called with `{ customColor: null }` |
| `'no "Use the original color" on an untouched book'` | open | the button isn't there |
| `'tapping the original swatch clears a picked color'` | open with Mustard saved, press the original's name | called with `{ customColor: null }` |
| `'tapping the current color saves nothing'` | press the original's name on an untouched book | not called |
| `'a color outside the swatches rings none of them'` | open with `customColor: '#123456'` | no swatch is `selected`; "Use the original color" shows |
| `'a half-typed name survives a color change'` | type a name, press Mustard, emit the book with the color, then blur the name | the field keeps the typed name, and both edits are saved, each with only its own field |
| `'reading and set-aside books have spine colors too'` | open each | Mustard is there |

- [ ] **Step 2: Run** `npx jest bookPage` → the new tests fail: no button named "Mustard".

- [ ] **Step 3: Implement.** On `BookPage`, right under the status line (moved up from under Format in Task 4, to keep the cover in view), with `onChange={(customColor) => edit({ customColor })}`. The label is "Spine color", styled like "Format". Each swatch is a round `Pressable` with `accessibilityRole="button"`, its name as the label and `accessibilityState={{ selected }}`. Six to a row at every width, at least 44pt per tap area on a 375pt screen, circles 36pt. Every circle has a thin `textMuted` edge so dark ones show on the wall. The selected one has a `light` ring with a gap. The undo is a `TextButton`.

- [ ] **Step 4: Run** `npm test`, `npm run typecheck`, `npx expo lint` → pass.

- [ ] **Step 5: Commit**: `git commit -m "pick a spine color from swatches on the book page"`

---

### Task 3: Any color

**Files:**
- Create: `src/components/ColorPickerButton.tsx`, `ColorPickerButton.web.tsx`, `onColorPicked.ts`
- Modify: `src/features/books/SpineColorField.tsx`
- Test: `__tests__/colorPicker.test.tsx`

**Interfaces, produced:**
```ts
export type ColorPickerButtonProps = { label: string; value: string; selected: boolean; onPick: (color: string) => void };
export function ColorPickerButton(props: ColorPickerButtonProps): JSX.Element | null;   // native: null

/** Calls back with the final color, lowercase, on the input's own `change` event. Returns a stop function. */
export function onColorPicked(input: EventTarget & { value: string }, onPick: (color: string) => void): () => void;
```

- [ ] **Step 1: Check the picker in the simulator before building on it.** In a throwaway page in the scratchpad, served on localhost and added to the Home Screen, log `input` and `change` from an `<input type="color">`. Expected: many `input` events while choosing, and one `change` on closing. If iOS also fires `change` while choosing, `onColorPicked` should instead remember the latest color and call back on `blur`; update the test in Step 2 to match and note it in this plan. Also note whether the eyedropper appears.

**Result (2026-12-25, iPhone 17 simulator, Safari):** iOS fires `input` and `change` together for every color passed over, and `blur` once, on closing. The eyedropper is there, picks a color from the page exactly, and doesn't cause a `blur`. So the button uses React's `onChange` to remember the color and `onBlur` to report it, also reporting one still pending when it unmounts. `onColorPicked.ts` isn't needed; the tests below were changed to match (see `__tests__/colorPicker.test.tsx`).

- [ ] **Step 2: Write the failing tests**
```ts
test('sliding through colors reports only the last one', () => {
  const input = Object.assign(new EventTarget(), { value: '#000000' });
  const onPick = jest.fn();
  const stop = onColorPicked(input, onPick);
  for (const value of ['#111111', '#222222', '#ABCDEF']) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  expect(onPick).not.toHaveBeenCalled();
  input.dispatchEvent(new Event('change'));
  expect(onPick.mock.calls).toEqual([['#abcdef']]);
  stop();
  input.dispatchEvent(new Event('change'));
  expect(onPick).toHaveBeenCalledTimes(1);
});
```
Also `'the web button opens on the current color'`: render the `.web` version as `dateField.test.tsx` does; the input labeled "Any color" has `type` `color` and `defaultValue` `#e8c33a`. Rerender with `#2563a8`; the input's `defaultValue` is now that.

- [ ] **Step 3: Run** `npx jest colorPicker` → fails, modules missing.

- [ ] **Step 4: Implement.** The web button is a `<label>` drawn like the `Option` pill, reading "Any color…", with a transparent color input covering all of it, so the reader's tap lands on the input itself. The input is uncontrolled with `key={value}`, so a color saved elsewhere resets it. An effect connects `onColorPicked`. In `SpineColorField` it sits under the swatches with `value` the book's current color, `selected` when that color is in no swatch, and `onPick` going to `pick`. When selected, the pill has the `light` ring and a dot of the color.

- [ ] **Step 5: Run** `npm test`, `npm run typecheck`, `npx expo lint` → pass.

- [ ] **Step 6: Commit**: `git commit -m "pick any spine color with the phone's color picker"`

---

### Task 4: Look at it, and update the docs

**Files:** modify `claude/technical-plan.md`, `claude/decisions.md`; maybe `src/theme/spineSwatches.ts`, `src/theme/rooms.ts`

- [ ] **Step 1: Look in the simulator**, installed to the Home Screen from `http://localhost:8081` with the emulators running, on an iPhone 17 and an iPhone SE:
  - All 24 colors on one shelf, standing and lying. Charcoal and Navy stand out from the case back; Cream and Mustard have readable titles and visible lines. Adjust values if not (Task 1's tests still apply).
  - Six swatches to a row on the SE, none cut off, all easy to tap.
  - Any color opens the picker, saves once on closing, and the shelf shows the color.
  - A color picked offline shows at once and is still there after reopening.

- [ ] **Step 2: Update the docs.** Technical plan: `customColor?` in the data model; the picked color, title and line rules under "Every spine looks the same way"; that lines are a darker gold on light spines. `decisions.md`, one dated line: readers pick spine colors by swatch or picker; no automatic matching, because Google's covers can't be read by the app; titles and lines switch to dark versions on light spines.

- [ ] **Step 3: Run all four checks**, then commit: `git commit -m "document spine colors"`

- [ ] **Step 4: Whole-branch review**, then fix what it finds.

- [ ] **Step 5: Owner's iPhone, after deploying** (deploy and PR only when asked): the picker opens in the installed app, saves on closing, and whether its eyedropper picks from the cover. Record the results here.

## Results (2026-12-25)
- **Simulator (iPhone 17, Safari) and browser at iPhone SE size:** all 24 colors are readable standing and lying, and Charcoal and Navy stand out from the case back. The eyedropper took a color from a Google cover, saved once on closing. A color picked offline shows at once and survives a reload.
- **Review:** nothing critical or important. Fixed: a color saved on another device while the picker was open closed it and saved the half-chosen color. The input is now controlled instead of keyed, which also shows the color on the button while choosing. Checked again in the simulator.
- **Left for later:** the Any color button has no visible keyboard focus; the dark title on the book page's generated cover has no test of its own (it's tested on the shelf's).
- **Still to check on the phone:** Step 5 above.
