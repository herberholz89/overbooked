# Spine colors: design

Status: approved 2026-12-25. Size: small change.

## Why
Spines get one of 8 muted colors from the book's id, whatever the cover looks like. Readers want to set a spine's color, ideally close to the real cover, so the shelf looks like their own books.

## Goals
- Any book's spine color can be changed from its page, in two taps for a common color.
- An exact color is possible for readers who want one.
- Every color stays readable. Books nobody changes look exactly as they do now.

## Not doing
- Matching the cover automatically. Google's covers can't be read by the app (no CORS headers, checked 2026-12-25). Open Library's can, but the edition or main color would often be wrong. It can be added later on the same field.
- Choosing title or line colors, or patterns.
- Picking a color while adding a book.
- Unlocking colors with XP. All are available from the start.

## Approaches
- **A. Swatches only:** quick, and always looks good, but never exact.
- **B. The phone's color picker only:** exact, but fiddly for a quick change.
- **C. Both (picked 2026-12-25):** swatches for most books, the picker for an exact match. Little extra work over B, and no new package.

## What the reader sees
On the book page, right under the book's details and above Custom name, for every status (moved up from under Format during the build: on a small phone the cover had scrolled away, so there was nothing to match):

    Spine color
    ● ● ● ● ● ●
    ● ● ● ● ● ●
    ● ● ● ● ● ●
    ● ● ● ● ● ●
    [ Any color… ]
    Use the original color

- 24 swatches, 6 to a row so each is big enough to tap: today's 8 plus 16 new ones. The current color has a ring, including an untouched book's original color. A color from the picker shows on the Any color button instead.
- Tapping a swatch saves right away.
- **Any color…** opens the phone's own picker, starting from the current color. It saves once, when the picker closes, not for every color passed over.
- **Use the original color** shows only when a color has been picked. It goes back to the color from the book's id.
- A small sample spine beside the swatches isn't needed: the ring shows the choice, and the shelf is one tap back.

Starting values for the 16 new swatches (tune by eye on the shelf):
`#f2ede1` `#d9c7a3` `#a9a49a` `#2b2b2e` `#b3262b` `#d9532c` `#e58a2b` `#e8c33a` `#d98a94` `#a8b545` `#2f7d46` `#7fb7a6` `#7db3d8` `#2563a8` `#1c2c54` `#7a55a3`

## Where the color shows
Standing books, lying books, and the generated cover (book page and face out). Real cover pictures don't change. The Add to shelf preview keeps its title-based color.

## Keeping it readable
- **Title and format mark:** cream (`spineText`) or a new dark token, whichever contrasts more with the spine. The generated cover's text follows the same rule. With `#0c1a19` as the dark, the better of the two is always at least about 3.9:1.
- **Lines:** always `spineBand`, whatever the spine color. (First built with a darker gold on light spines; dropped after seeing it on the phone, 2026-12-25.)
- All 8 original colors still get cream and the current gold, so untouched books don't change.

## Data
- New optional `customColor` on a book: `#rrggbb`, lowercase. Missing means the original color. Going back to the original deletes the field, like `customTitle`.
- A saved value that isn't a valid color is ignored, and the original color is used.
- The color belongs to the book, so it's the same in every room.
- Older app versions ignore the field. Firestore rules need no change, and Download my books copies stored fields already.

## Constraints for the builder
- The swatches are their own list in `src/theme/`. Don't add to the room's `spineColors`: a book's original color depends on that list's length, so every untouched book would change color.
- One function works out a book's color, used everywhere a color shows today.
- The picker is `<input type="color">` in a `.web.tsx` file, like `DateField`. iOS reports every color passed over, so remember the color on change and save when the field is left (`blur`), which happens once, when the picker closes. Native and tests get a stand-in.
- Each swatch needs a spoken name ("Mustard") and a selected state.

## Checks
- Tests: the color function (picked, missing, invalid), the contrast rule on all 24 swatches and the 8 originals, saving and clearing (emulator), and the book page controls, including one save per picker use.
- Look at all 24 on the shelf, standing and lying, in the simulator. The charcoal and navy swatches are close to the case's dark back, so check they still stand out.
- **To confirm on the phone:** the picker opens in the installed app, saves on closing, and whether its eyedropper can pick from the cover. The feature doesn't depend on the eyedropper.

## Docs to update with the code
The technical plan (data model, spine look, book page) and a dated line in `claude/decisions.md`.
