# Overbooked — Technical Plan

**App name:** Overbooked (formerly "Virtual Bookshelf")

## Constraints
- Audience: 1–2 users at launch; must be able to grow if the app works out.
- Budget: $0. No Apple Developer Program ($99/yr) and no pay-as-you-go cloud plan for now.
- Distribution: no App Store needed. App runs from the iPhone home screen.
- Keep a path open to a native App Store build later without a rewrite.
- Tone: never make the reader feel rushed, and never ask them to log daily. No time-based pressure, no page tracking, no reminders. The only thing that earns XP is "I finished a book." Notes are an optional extra.

## Delivery: installable web app (PWA) on the home screen
- Built with Expo (React Native + react-native-web), exported as a static web app.
- Web manifest with `display: "standalone"` and `name`/`short_name: "Overbooked"` so it opens full-screen from the home screen with no Safari UI, labeled Overbooked.
- Installed via Safari → Share → Add to Home Screen.
- Updates: deploy, and the next launch picks up the new version. No reinstalling, no 7-day re-signing.
- Later, if wanted: the same Expo codebase builds a native iOS app (TestFlight / App Store once on the paid program).

Rejected for now:
- **Free Xcode/AltStore/SideStore sideloading:** builds expire every 7 days, need a weekly refresh against the Mac on the same Wi-Fi, and allow 3 apps per device. Fine for my own testing, too fragile for someone else's phone.
- **Sign in with Apple:** needs the paid developer program, including for web.

## Stack
| Layer | Choice | Notes |
|---|---|---|
| UI | Expo Router, TypeScript | Web first, native later |
| Gestures | react-native-gesture-handler + Reanimated | Drag with snap-to-slot, stacking. Set `touch-action: none` on the shelf and disable page zoom |
| State | React state (no Zustand) | Each drop writes the shelf's whole layout once; the screen shows it at once and holds it until the saved shelf catches up |
| Auth | Firebase Auth | Email + password, entirely inside the app (home-screen web apps on iOS don't share storage with Safari, so email links and Google popups/redirects are unreliable) |
| Database | Cloud Firestore (Spark/free plan) | Offline cache built in. Free tier does not pause idle projects |
| Hosting | Firebase Hosting (free) | One `firebase deploy` (`npm run deploy`). A Workbox service worker (`workbox-cli`, generated after `expo export`) stores the app's files so it opens offline |
| Book data | Google Books API (key limited to the app's domain), Open Library as fallback; with no key, Open Library only | Save each book's details to Firestore so repeat lookups don't call the API |
| Art | Static assets bundled with the app | Bookcase backgrounds, room backdrops, book spines (standing and lying), decorations (plants, lamps, seasonal items) |

Why Firebase rather than Supabase: Supabase free projects pause after a week with little activity. A reader who goes a few weeks between books would find the app broken. Firebase's free tier doesn't pause. Revisit if relational queries are needed (stats, friends).

Free-plan limits that shape the design:
- **No Cloud Functions** (they need the pay-as-you-go Blaze plan). XP is calculated in the app.
- **No Cloud Storage for Firebase** (it also needs Blaze). The app never uploads images. Covers come from the book APIs by URL; books without a cover get a generated spine/cover (color + title).

## Adding books
Two ways to add a book, both leading to the same "Add to shelf" confirmation. It offers **Finished** (finish date, format) or **Reading now** (format only); see "Currently reading" below:
1. **Search:** title/author search against Google Books, with Open Library as fallback.
2. **Manual entry:** title, author, page count (optional, at most 9,999), format. With no cover image, the app generates a colored spine and cover with the title.

## Currently reading and custom names (decided 2026-12-14)
Full design: `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md`.
- **One book at a time** can be reading now. It stands **face out** (5 units wide, standing height) in the first free gap on this year's shelf. No start date, progress or reminders.
- Starting a new book while one is reading asks "What about *[current book]*?": **I finished it** / **Set it aside** / **Cancel**.
- **Finished it** (book detail): finish date defaults to today; the book turns spine out, moves to the first free gap on its finish year's shelf, and earns XP/streak credit then.
- **Set aside:** off the shelf, listed only in a small Set aside list on the add-book screen; can be picked back up, finished or removed. Notes stay attached.
- New year: a reading book's face-out item moves to the new year's shelf on first launch.
- **Custom name:** optional field on the book detail screen. Displayed title = custom name or original everywhere; the original shows in small type on the detail screen. Clearing restores it.
- Only `status == finished` books count toward XP, streaks, spine placement and Year in books (one shared helper).

## Formats
- Each book has a `format`: `print` | `ebook` | `audiobook`.
- XP and spine thickness use the page count of the edition picked. Audiobooks use the print edition's page count from the search result, or can be entered by hand. With no page count, the spine is normal thickness and the book earns base XP.
- Spine decoration by format (art to be decided): e.g. a small headphones mark for audiobooks and a tablet mark for ebooks. Shelf behavior is the same for all formats.
- The format can be changed later from the book detail screen.

## Notes, quotes and reviews
- Notes are attached to a book and typed in by hand. Types: `quote` | `thought` | `review` (one review per book, optional star rating).
- Quotes can have an optional page number.
- Notes appear on the book detail screen (tap a spine → flip to the cover → notes underneath).
- Notes don't earn XP, to keep XP tied to finishing books and avoid making notes feel like a chore.

## Yearly summaries
- A "Year in books" screen for any year's shelf, available all year and featured after December 31:
  - Books finished, total pages, longest book, average length
  - Books by format (print / ebook / audiobook)
  - Books per month (small bar chart)
  - Streak bonuses earned, XP earned, decorations unlocked that year
  - A favorite quote from that year's notes, and the highest-rated book
- Calculated from the books and notes on the device. Nothing extra is stored.
- Later: a shareable image of the summary.

## Shelf layout: fixed bookcase art with snap slots (decided)
### Grid
- Each bookcase design defines rows. Each row has a fixed **width** in width units and a fixed **clearance** (headroom) in height units. It's drawn over fixed bookcase art.
- **Book thickness follows page count:**
  | Spine | Page count | Thickness |
  |---|---|---|
  | Thin | under 200 | 1 unit |
  | Normal | 200–499, or unknown | 2 units |
  | Thick | 500+ (same as "long book") | 3 units |
- **Every spine looks the same way (decided 2026-12-23):** one thin gold line near each end and a darker edge down one side, on standing and lying books alike. The title reads top to bottom and never touches the lines: it shrinks to fit (10pt down to 6.7pt on an iPhone 17), or wraps to two lines when that's clearly bigger or the only way it fits, and only then ends in "…". A title that has to be cut can also break after a hyphen. Thin books show a title only where it's big enough to read (an iPhone 17, not an iPhone SE).
- **Spine color (decided 2026-12-25):** a book gets one of the room's 8 `spineColors` from its id, until the reader picks another on its page, from 24 swatches or the phone's own picker (**Any color…**), whose eyedropper can take a color straight from the cover. "Use the original color" undoes it. The color also shows on the generated cover. On light spines the title turns dark and the lines a darker gold (`spineTextDark`, `spineBandDark`), whichever contrasts more.
- Every book has the same standing height and lying-flat footprint, so stacks line up cleanly (starting values: standing height 9 height units, lying footprint 7 width units, row clearance 12 height units; tune with the art).
- Decorations have a width and a height (in units), set per item and size variant.
- Positions are stored as grid coordinates, not pixels, so layouts work on any screen size.

### Standing and lying books (decided)
- A book can **stand upright** (takes its thickness in width) or **lie flat** (takes the 7-unit footprint in width and its thickness in height).
- New books are placed standing, in the first free gap that fits.
- **Double-tap** a standing book to lay it flat where it stands (or the nearest spot in its row where 7 units fit), and a single lying book to stand it back up. Dropping a book on a lying book lies it on top of that stack. A book taken off a stack lands standing.

### Stacks
- Lying books form a **stack**: dropping a book onto a lying book adds it to the top of the stack.
- A stack is allowed as long as its total height (sum of thicknesses) fits under the row's clearance. If it doesn't fit, the book springs back with a gentle shake.
- Only the top book of a stack can be dragged off. Reordering a stack = taking books off the top and putting them back on.
- Removing a book from the middle of a stack (from the book detail screen) closes the gap.

### Decorations on top of a stack
- A decoration can sit on top of a stack if:
  - its width ≤ the stack's footprint (7 units), and
  - stack height + decoration height ≤ the row's clearance.
- While dragging a decoration, stacks that can take it light up as valid targets.
- A stack with a decoration on top is "capped": to add a book, move the decoration off first (or, if the decoration still fits after the new book, it rises with the stack automatically).
- Decorations can still stand on the shelf floor as before.

### Decoration copies (decided 2026-12-17)
- An unlocked decoration can be placed **any number of times**: on several shelves (any year) and more than once on the same shelf.
- Decor never runs out: **Put on the {year} shelf** under each unlocked decoration always places a new copy, in the first free floor spot, and scrolls the shelf to it. Tapping a copy on the shelf opens a sheet to resize it, mirror it or take it off; taking it off just deletes that copy.

### Arranging
- Dragging an item shows a highlighted target. Dropping snaps it to the nearest unit boundary with enough free room; if there isn't room, it springs back. Dropping a standing book onto a standing book of the same thickness swaps the two.
- Every drag starts with a short hold (200 ms). In a stack, pressing the top piece (top book or topper) lifts it alone; pressing any piece below it moves the whole stack, topper included.
- A stack or decoration that loses its spot (say a book grew thicker) moves to the first free gap instead of being dropped.
- "Resize" means picking a decoration size variant (S/M/L). "Rotate" means mirroring or alternate poses. That keeps everything lined up with the art.
- When a book or a decoration has no room, the shelf says so and offers **Add a shelf row** (later, an unlockable larger bookcase). The shelf scrolls to the new row, and a decoration that had no room goes on it. The book being read gets a spot before finished books that are new to the shelf; if it still has none, the message says so.
- Finished books stand spine out; the one book being read stands face out (see "Currently reading" above). A face-out book can be dragged but not laid flat, stacked or swapped.

## Navigation and screen layout (decided 2026-12-18)
- A **footer** on the main screens: **Shelf**, **Add a book**, **Decor**, **Profile**. Built with milestone 4, when Decor has something to show; it replaces the Add a book button on the shelf.
- **The shelf fits one screen, no scrolling:** year switcher, bookcase, streak and XP, and footer together. The bookcase's unit size comes from the height left over as well as the width, so it shrinks on shorter phones. A shelf with added rows (`extraRows`) may scroll inside the bookcase area rather than shrink until spines are unreadable.
- **No app title on the shelf.** The add screen keeps its title and back button until the footer replaces them.
- **Profile** holds who's signed in, Sign out and the build line, which move off the shelf. Later it's the home for all-time stats (e.g. most books read in a year) and the way into Year in books. Stats are only there to look at: no goals, targets or reminders. **Download my books** (2026-12-23) saves the whole library to one JSON file, in two taps; it needs a connection, and the app can't load the file back in.
- **Back goes one step (decided 2026-12-18, built with milestone 4).** The "Adding …" confirmation is its own page, so the header's back arrow (and the iPhone's swipe back) returns to the search results with the search and scroll position kept, or to the hand-entry form with what was typed. The "Pick a different book" link goes away. "What about *[current book]*?" also goes back one step, to the confirmation, and keeps its **Cancel** link. The search screen is a footer screen, so it has no back arrow.
- **Leaving Add a book starts it fresh (changed 2026-12-20):** tapping another footer screen partway and then Add a book opens an empty search, not the half-added book. Back within adding a book still keeps the search and results. The search field has a clear (×) button whenever it has text, which empties it and the results. After a book is added, the app shows the shelf, and Add a book starts fresh.

## Yearly shelves (decided)
- One shelf per calendar year. A new year starts with an empty bookcase.
- **Past years stay fully editable**: add a missed book, remove one, rearrange, decorate (with any decoration unlocked so far).
- The book's `finishedAt` date decides which year's shelf it goes on, and it defaults to today. If you enter a date in a previous year (e.g. something missed in December, added in January), it goes on that year's shelf.
- A year switcher at the top of the shelf screen (e.g. `‹ 2026 · 2027 ›`).
- Editing the finished date to a different year moves the book to that year's shelf, standing in its first free gap.

## Rooms (decided)
- A **room** is the setting around the bookcase: wall, lighting, color palette. It never changes the grid. The **bookcase** (`caseId`) sets the grid. Rooms and bookcases mix freely, so adding a room never touches `canPlace` or any saved layouts.
- Each year's shelf has its own `roomId`, so past years can look different when you flip back through them.
- All colors come from a room's set of theme tokens (`wall`, `light`, `shadow`, `text`, `reward`, …). Components never hard-code colors.
- The `reward` color (XP, unlocks) is the same in every room, so gold always means "you earned something." A room whose art hides it gets adjusted. The one exception is the softer gold of the lines on every spine (`spineBand`), which is decoration.
- **MVP ships one room:** `evening-study` (deep green-teal wall, oak bookcase, warm lamplight). Unlockable rooms come in Phase 2.

## Data model (Firestore)
```
users/{uid}
  displayName
  totalXp, level                         // cached; recalculated from books whenever books change
  unlocks: [decorationId]                // lifetime, never reset; each unlock can be placed unlimited times

users/{uid}/books/{bookId}
  title, authors[], isbn13?, coverUrl?, pageCount?
  customTitle?                           // shown instead of title when set
  customColor?                           // spine color the reader picked, #rrggbb; otherwise it comes from the id
  source: google | openlibrary | manual
  sourceId?
  format: print | ebook | audiobook
  status: reading | finished | setAside  // only one book may be reading
  finishedAt?, year?                     // set only when finished; year comes from finishedAt
  spine: thin | normal | thick           // from pageCount; thickness 1/2/3 units
  rating?                                // 1–5, set with a review

users/{uid}/notes/{noteId}
  bookId
  type: quote | thought | review
  text, page?
  createdAt

users/{uid}/shelves/{year}
  caseId                                 // which bookcase art/grid
  roomId                                 // which room (backdrop + theme tokens); default "evening-study"
  items: [
    // a standing book
    { id, kind: "book", bookId, row, offset }                 // width = thickness
    // a stack of lying books (bottom → top), with an optional decoration on top
    { id, kind: "stack", row, offset,                         // width = 7-unit footprint
      bookIds: [bookId, ...],
      topper?: { decorationId, variant?, mirrored? } }
    // a decoration on the shelf floor
    // any number of copies of the same decorationId
    { id, kind: "decoration", decorationId, row, offset, variant?, mirrored? }
    // the book being read, standing face out
    { id, kind: "faceout", bookId, row, offset }              // width 5, height = standing height
  ]
  extraRows?                             // rows added when the bookcase filled up; copies of its last row
  updatedAt

decorations (bundled JSON in the app, not in Firestore)
  id, name, assets per variant, width and height per variant, unlockLevel, seasonal?

bookcases (bundled JSON)
  id, art, rows: [{ width, clearance }], unlockLevel

rooms (bundled JSON)
  id, name, backdrop art, tokens: { wall, light, shadow, text, reward, ... }, unlockLevel
```
- A single lying book is just a stack with one book.
- Validation lives in one pure function (`canPlace(item, row, offset)` / `canStack(book or decoration, stack)`), shared by drag previews and saves, so it's easy to unit-test.
- Notes are text-only, so Firestore's free 1 GiB covers years of use.

## XP and rewards (first pass, tune later)
**Per book:**
- Finished a book: 100 XP
- Long book (pageCount ≥ **500**): 150 XP instead
- Missing page count: 100 XP
- Same for every format and orientation, and for every year's shelf: books added for a past year earn full XP (no backfill reduction).

**Streak bonus: every 3rd book of the year:**
- Every 3rd finished book on a year's shelf (3rd, 6th, 9th…) earns a flat **+50 XP** bonus, with a small "3-book streak!" celebration. The amount stays the same every time; revisit later if needed.
- Counted per calendar year, so it starts over with each new shelf, the same as the shelf itself.
- Calculated from the books rather than stored as separate events: bonus for a year = floor(books that year ÷ 3) × 50. Adding a missed book to last year or removing one updates the bonus automatically, with no double-counting.
- Shown under the shelf as a small 3-pip counter (●●○ = one more book until the bonus).

**Totals:**
- totalXp = sum of per-book XP + sum of every year's streak bonus. Recalculated whenever a book is added, edited or removed (only a few hundred books, so it's cheap).
- Example year with 7 normal books: 700 + 2 × 50 = 800 XP.
- Notes earn no XP.

**Levels and unlocks (curve decided 2026-12-17, capped 2026-12-19; the cap ships with milestone 4):**
- Going from level n−1 to level n takes **100 · n XP, but never more than 500**. Level 2 takes 200, level 3 another 300, level 4 another 400, and every level from 5 on takes 500 (about 4 books).
- Total XP needed to reach level L = 50 · L · (L + 1) − 100 up to level 5, then 500 · L − 1,100 (level 1 at 0 XP):
  | Level | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12 | 14 | 15 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Total XP | 200 | 500 | 900 | 1,400 | 1,900 | 2,400 | 2,900 | 3,400 | 3,900 | 4,900 | 5,900 | 6,400 |
- Rough feel: 2–4 books per level at first, then 4–5. At 12 normal books a year: level 5 after one year, then about 3 levels a year. Example: 800 XP = level 3.
- Backfilling a whole past year gives a handful of starter unlocks (12 books → level 5). A very big one gives most of them (50 books → level 13); accepted with the cap.
- Each level from 1 to 15 unlocks one decoration. Everyone starts with a bookend (level 1); then fern, cup of tea, cactus, candlestick, mantel clock, trailing plant, pair of foxes, hourglass, book nook, bonsai, sleeping cat, reading lamp, ship in a bottle, globe. More can be added from level 16 (some levels may unlock a bookcase, and in Phase 2 a room, instead).
- The decorations (sizes in grid units, width × height; every one fits the 7-unit stack footprint and the 12-unit clearance). Each `id` is stored in `unlocks`, so it never changes:
  | Level | id | Name | Size |
  |---|---|---|---|
  | 1 | `bookend` | Bookend | 4 × 6 |
  | 2 | `potted-fern` | Potted fern | 4 × 6 |
  | 3 | `tea-cup` | Cup of tea | 3 × 3 |
  | 4 | `cactus` | Cactus | 3 × 4 |
  | 5 | `candlestick` | Candlestick | 2 × 6 |
  | 6 | `mantel-clock` | Mantel clock | 5 × 6 |
  | 7 | `trailing-plant` | Trailing plant | 4 × 5, leaves hang 4 more |
  | 8 | `fox-pair` | Pair of foxes | 5 × 3 |
  | 9 | `hourglass` | Hourglass | 3 × 5 |
  | 10 | `book-nook` | Book nook | 4 × 9 |
  | 11 | `bonsai` | Bonsai | 5 × 6 |
  | 12 | `sleeping-cat` | Sleeping cat | 5 × 3 |
  | 13 | `reading-lamp` | Reading lamp | 4 × 9 |
  | 14 | `ship-in-a-bottle` | Ship in a bottle | 5 × 4 |
  | 15 | `desk-globe` | Desk globe | 5 × 7 |
- Level comes from totalXp through one pure function (`levelFor` in `src/features/books/xp.ts`), so the curve can be retuned later without touching saved data.
- Progress bar under the shelf: XP toward the next level, shown as "~N books to go."
- Removing a book can lower the XP total, but decorations already unlocked are never taken away.

## MVP milestones
1. **Scaffold:** Expo web app, Firebase project, auth, deploy to Hosting, add to home screen on a real iPhone. **Done 2026-12-15.**
2. **Add books:** search and manual entry → "Add to shelf" as Finished (finish date, format, award XP) or Reading now; swap prompt; Set aside list; `status` and `customTitle` fields. **Done 2026-12-17.**
3. **Shelf:** bookcase art with a width/height unit grid, spines sized by page count (with a format mark), books placed standing automatically, the reading book placed face out, year switcher, past years editable. Colors come from room theme tokens; ship the `evening-study` room only. **Done 2026-12-18.**
4. **Rewards:** level/XP display (escalating curve, capped at 500 XP a level), 3-book streak counter, a small banner when a finished book earns something, and the Decor screen showing unlocked decorations and the next one (look only; placing them comes with milestone 5). Also the footer (Shelf, Add a book, Decor, Profile), a simple Profile screen, the shelf fitted to one screen, the add-a-book back arrow going one step at a time (see Navigation and screen layout), and milestone 5's two shelf save guards: a shelf containing item kinds this version doesn't know is never saved, and a save waits while the shelf names a book that isn't loaded yet. **Done 2026-12-20.**
5. **Arrange:** drag books (including the face-out book) and decorations with snap and swap; lay books flat and stack them; place decorations on top of stacks when they fit; size variants, mirroring; save the layout. The save guards it needs before adding new item kinds shipped with milestone 4. **Done 2026-12-21.**
6. **Book detail:** tap a book to see its info, edit the finish date, format or custom name, mark the reading book Finished it, pick a set-aside book back up, or remove it, with a 2D rotateY flip to the cover. **Done 2026-12-22.**
7. **Polish:** icons, splash screen, offline behavior, empty states. **Done 2026-12-22; the MVP is done.**

## Phase 2 (after the MVP feels good)
8. **Notes:** quotes, thoughts and reviews on the book detail screen. Also add notes to the downloaded file (`readBackup`), or backups will be missing them.
9. **Year in books:** summary screen for any year, plus all-time stats on the Profile screen.
10. **Rooms:** more rooms on the reward track (e.g. every 5th level) alongside bookcases; room picker in the Decor tray; choose a room per year's shelf.

## Later (only if it keeps being fun)
Seasonal decorations, more bookcase designs, a shareable year-summary image, achievements, then social features. Native build + TestFlight when it's worth $99/yr.

## Decisions log
Moved to `claude/decisions.md`.

## Open decisions
- None right now.
