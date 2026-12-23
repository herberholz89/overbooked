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
2. **Manual entry:** title, author, page count (optional), format. With no cover image, the app generates a colored spine and cover with the title.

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
- Every book has the same standing height and lying-flat footprint, so stacks line up cleanly (starting values: standing height 9 height units, lying footprint 5 width units, row clearance 12 height units; tune with the art).
- Decorations have a width and a height (in units), set per item and size variant.
- Positions are stored as grid coordinates, not pixels, so layouts work on any screen size.

### Standing and lying books (decided)
- A book can **stand upright** (takes its thickness in width) or **lie flat** (takes the 5-unit footprint in width and its thickness in height).
- New books are placed standing, in the first free gap that fits.
- **Double-tap** a standing book to lay it flat where it stands (or the nearest spot in its row where 5 units fit), and a single lying book to stand it back up. Dropping a book on a lying book lies it on top of that stack. A book taken off a stack lands standing.

### Stacks
- Lying books form a **stack**: dropping a book onto a lying book adds it to the top of the stack.
- A stack is allowed as long as its total height (sum of thicknesses) fits under the row's clearance. If it doesn't fit, the book springs back with a gentle shake.
- Only the top book of a stack can be dragged off. Reordering a stack = taking books off the top and putting them back on.
- Removing a book from the middle of a stack (from the book detail screen) closes the gap.

### Decorations on top of a stack
- A decoration can sit on top of a stack if:
  - its width ≤ the stack's footprint (5 units), and
  - stack height + decoration height ≤ the row's clearance.
- While dragging a decoration, stacks that can take it light up as valid targets.
- A stack with a decoration on top is "capped": to add a book, move the decoration off first (or, if the decoration still fits after the new book, it rises with the stack automatically).
- Decorations can still stand on the shelf floor as before.

### Decoration copies (decided 2026-12-17)
- An unlocked decoration can be placed **any number of times**: on several shelves (any year) and more than once on the same shelf.
- Decor never runs out: **Put on the {year} shelf** under each unlocked decoration always places a new copy, in the first free floor spot. Tapping a copy on the shelf opens a sheet to resize it, mirror it or take it off; taking it off just deletes that copy.

### Arranging
- Dragging an item shows a highlighted target. Dropping snaps it to the nearest unit boundary with enough free room; if there isn't room, it springs back. Dropping a standing book onto a standing book of the same thickness swaps the two.
- Every drag starts with a short hold (200 ms). In a stack, pressing the top piece (top book or topper) lifts it alone; pressing any piece below it moves the whole stack, topper included.
- A stack or decoration that loses its spot (say a book grew thicker) moves to the first free gap instead of being dropped.
- "Resize" means picking a decoration size variant (S/M/L). "Rotate" means mirroring or alternate poses. That keeps everything lined up with the art.
- When the bookcase is full, show "add a shelf row" (later, an unlockable larger bookcase).
- Finished books stand spine out; the one book being read stands face out (see "Currently reading" above). A face-out book can be dragged but not laid flat, stacked or swapped.

## Navigation and screen layout (decided 2026-12-18)
- A **footer** on the main screens: **Shelf**, **Add a book**, **Decor**, **Profile**. Built with milestone 4, when Decor has something to show; it replaces the Add a book button on the shelf.
- **The shelf fits one screen, no scrolling:** year switcher, bookcase, streak and XP, and footer together. The bookcase's unit size comes from the height left over as well as the width, so it shrinks on shorter phones. A shelf with added rows (`extraRows`) may scroll inside the bookcase area rather than shrink until spines are unreadable.
- **No app title on the shelf.** The add screen keeps its title and back button until the footer replaces them.
- **Profile** holds who's signed in, Sign out and the build line, which move off the shelf. Later it's the home for all-time stats (e.g. most books read in a year) and the way into Year in books. Stats are only there to look at: no goals, targets or reminders.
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
- The `reward` color (XP, unlocks) is the same in every room, so gold always means "you earned something." A room whose art hides it gets adjusted.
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
    { id, kind: "stack", row, offset,                         // width = 5-unit footprint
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
- The decorations (sizes in grid units, width × height; every one fits the 5-unit stack footprint and the 12-unit clearance). Each `id` is stored in `unlocks`, so it never changes:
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
8. **Notes:** quotes, thoughts and reviews on the book detail screen.
9. **Year in books:** summary screen for any year, plus all-time stats on the Profile screen.
10. **Rooms:** more rooms on the reward track (e.g. every 5th level) alongside bookcases; room picker in the Decor tray; choose a room per year's shelf.

## Later (only if it keeps being fun)
Seasonal decorations, more bookcase designs, a shareable year-summary image, achievements, then social features. Native build + TestFlight when it's worth $99/yr.

## Decisions log
- 2026-12-05: Fixed bookcase art with snap slots, not freeform placement.
- 2026-12-05: Long book = 500+ pages.
- 2026-12-05: Past years' shelves stay editable; a book's finish date decides which year it belongs to.
- 2026-12-05: No page tracking or daily logging. Streak = bonus on every 3rd book finished in a year.
- 2026-12-05: Spine thickness follows page count (thin / normal / thick).
- 2026-12-05: Only finished books appear on the shelf; no "currently reading" state. *(Superseded 2026-12-14.)*
- 2026-12-05: Streak bonus is a flat +50 XP for now.
- 2026-12-08: Added manual entry, formats, hand-typed notes, and yearly summaries.
- 2026-12-08: Dropped barcode scanning, OCR/image capture, and daily note reviews.
- 2026-12-09: Dropped Goodreads and Kindle imports.
- 2026-12-14: App named **Overbooked**.
- 2026-12-14: Books can stand or lie flat; lying books form stacks; a decoration can sit on top of a stack if it fits under the row's clearance.
- 2026-12-14: Rooms are separate from bookcases (setting vs. grid), chosen per year's shelf, with colors from theme tokens. MVP ships one room (`evening-study`); unlockable rooms move to Phase 2.
- 2026-12-14: Added "currently reading": one book at a time, face out on this year's shelf; finishing moves it spine out to the first free gap on its finish year's shelf; swapping asks finished / set aside; set-aside books kept in a list off the shelf. Data: `status` field on books, `faceout` shelf item (approach A of three).
- 2026-12-14: Books can have an optional custom name; the original title stays visible on the detail screen.
- 2026-12-14: Auth changed to email + password (from email link / Google sign-in), because an iOS home-screen web app's storage is separate from Safari's. Hosting stays on Firebase Hosting; Cloudflare Pages is the fallback if bandwidth outgrows the free tier.
- 2026-12-14: Visual direction: "evening study" — deep green-teal wall, oak bookcase, lamplight gold reserved for rewards; Young Serif for headings and spines, SF Pro (system) for UI.
- 2026-12-15: Milestone 1 done. Email + password sign-in survives closing the installed app and restarting the iPhone, so the anonymous sign-in fallback is not needed.
- 2026-12-17: Search skips Google Books when no API key is set (Google refuses every keyless request) and asks Open Library directly. Adding a key switches Google back on as the first source.
- 2026-12-17: Milestone 2 done. Level curve: going from level n to n+1 costs 100·n XP, so level L starts at 50·L·(L−1) XP (0 → 1, 100 → 2, 300 → 3, 600 → 4).
- 2026-12-17: Screens show the stack header (title, back button). The status bar style is `default`, not `black-translucent`: on iOS 26 the installed app drew under the status bar but reported a top safe-area inset of 0, so the header sat under the clock.
- 2026-12-17: Level curve changed: going from level n−1 to n costs 100·n XP, so level 2 is at 200 XP and level 3 at 500 (total for level L = 50·L·(L+1) − 100). Replaces the milestone-2 curve (level L at 50·L·(L−1): 100 → 2, 300 → 3). `levelFor` and its tests updated to match.
- 2026-12-17: Unlocked decorations can be placed unlimited times, on any year's shelf.
- 2026-12-17: No reduced XP for backfilled books; the escalating curve limits big backfills. Can revisit later without losing unlocks.
- 2026-12-18: The shelf layout is worked out from the books plus saved positions (`reconcileShelf`), not written when a book is added. It's drawn at once, offline too, and saved only while both the books and the shelf are confirmed by the server, so a stale copy can't overwrite a saved layout.
- 2026-12-18: When a bookcase is full, the shelf says how many books don't fit and offers **Add a shelf row** (`extraRows` on the shelf doc).
- 2026-12-18: First bookcase is `oak-classic`: 4 rows, 30 units wide, clearance 12, drawn with plain shapes until there's art. Spine color comes from the book's id, so renaming a book doesn't recolor it.
- 2026-12-18: The room wall runs behind the clock (`black-translucent`, replacing `default`). iOS draws a white clock there, so every screen, light ones included, gets a 62pt wall-colored strip at the top. The height is fixed (`statusBarHeight`, installed iPhone app only) because iOS 26 reports a top inset of 0. iOS reads the setting when the app is added to the Home Screen, so a change needs the app removed and re-added.
- 2026-12-18: Added a footer (Shelf, Add a book, Decor, Profile), to be built in milestone 4. The shelf must fit one screen without scrolling. Sign out and the build line move to Profile, which can hold stats later. The app title is gone from the shelf.
- 2026-12-18: Covers show in the search results and on the "Adding …" screen. A book without one previews a generated cover there.
- 2026-12-18: The page background is the wall color on every screen, because iOS tints the area behind the clock with it (seen on an iPhone 17, iOS 27.2.1; a fixed bar there didn't help, and the simulator doesn't show the tint). The installed app is `100lvh` tall: `100%` stops 62pt short of the screen, which left a wall-colored band under light screens, and `100dvh` falls short too once the keyboard has pushed the page up.
- 2026-12-18: Page zoom is off everywhere (`touch-action: pan-x pan-y` on every element), not only on the shelf: an accidental pinch zoomed the whole installed app. Setting it on `html` alone didn't work on iOS, where scrolling areas don't pick it up.
- 2026-12-18: Milestone 3 done.
- 2026-12-18: Back from the "Adding …" page will return to the search results instead of the shelf, replacing the "Pick a different book" link, and switching footer screens keeps your place in adding a book. Both planned for milestone 4, with the footer.
- 2026-12-19: A level never costs more than 500 XP, so rewards keep coming every 4–5 books instead of slowing to 10 or more. Levels 1–5 are unchanged. A 50-book backfill now reaches level 13 instead of 10. Replaces the uncapped curve when milestone 4 ships.
- 2026-12-19: Fifteen decorations, one per level from 1 to 15. A bookend is free at level 1, so Decor is never empty; it's a single piece, so one can hold up books that start at the shelf's side, and two (one mirrored) make a pair; the globe comes last. Also added: a pair of white foxes, a cactus, a bonsai, a trailing plant and a book nook (a lantern-lit alley in a book-sized box). The trailing plant's leaves hang over the shelf below as drawing only: they take no space and don't catch taps. It stands on a shelf floor, not on a stack.
- 2026-12-20: The bookend is a carved wooden bracket (upright with a carved edge, a concave brace, a carved base) instead of a plain metal L, at 4 × 6 units instead of 2 × 5 so its curve shows.
- 2026-12-20: Leaving Add a book for another footer screen starts it fresh, replacing "switching footer screens keeps your place" (from the owner's phone check: coming back to the last search meant deleting it by hand). Back inside adding a book still keeps the results. The search field gets a clear (×) button.
- 2026-12-20: Decor shows unlocked decorations and the next one, but placing them waits for milestone 5's dragging. The bookend is simply there from the start, with no banner.
- 2026-12-20: The celebration is one small banner above the footer, for 6 seconds or until tapped, and only for a book finished on this device, never for books that load or sync in from elsewhere. "~N books to go" counts normal 100 XP books, streak bonuses included. The streak pips follow the year on screen; level and XP are lifetime.
- 2026-12-20: Milestone 5's two shelf save guards shipped with milestone 4, so every copy of the app people have open has them before any new item kinds exist.
- 2026-12-20: Milestone 4 done.
- 2026-12-20: Sign-in and sign-up are drawn on the wall too (light text, wall-shade fields, a lamplight button, errors in the room's new `error` color). On the phone, iOS blurs the area under the clock, which smeared the green strip into the light page. Now every screen before signing in matches the strip.
- 2026-12-20: The installed app fills a saved password but never offers to save one; Safari does, with the sign-in form as it is. Save the password once by signing in at the site in Safari (or add it in the Passwords app). A real HTML form was tried and dropped: Safari already offered to save without it.
- 2026-12-21: Decorations go on a shelf from Decor (**Put on the {year} shelf**), not by dragging from a tray on the shelf, which has no room left since it was fitted to one screen. The new copy takes the first free floor spot and is highlighted for 2 seconds.
- 2026-12-21: In a stack, what's under your finger decides what moves: the top piece comes off alone, anything below moves the whole stack. Replaces "drag its bottom book".
- 2026-12-21: A book taken off a stack lands standing; only a drop on a stack makes a book lie.
- 2026-12-21: Double-tap switches a book between standing and lying (settled on the owner's phone; the long-press menu fallback wasn't needed).
- 2026-12-21: Decoration sizes are worked out from the medium art: S is 0.75×, L is 1.25×. A trailing plant's leaves are cut off at the bottom board, and it stands on a shelf floor only, not on a stack. While dragged, a decoration is drawn whole, leaves included.
- 2026-12-21: Arranging needs the shelf confirmed by the server (the same condition as saving), so a stale cached layout can't overwrite a newer one; offline, a hold shows "Arranging needs a connection." Milestone 7 can revisit.
- 2026-12-21: No Zustand: each drop writes the whole layout once, held on screen until the saved shelf catches up, and the hold ends for good once the saved shelf moves on.
- 2026-12-21: A stack or decoration that loses its spot moves to the first free gap (stacks before standing books, decorations after) instead of being deleted.
- 2026-12-21: Drags start after a 200 ms hold (300 ms felt slow on the phone). Pictures in the app never take touches or drag: on iOS a still hold on a picture started Safari's own image drag and cancelled the app's.
- 2026-12-21: Milestone 5 done.
- 2026-12-22: A book's page (`/book/{id}`) opens over the footer screens, so back (and the iPhone's swipe back) returns to where it was opened. A single tap opens a book anywhere on the shelf, a lying book in a stack included, and works offline; it waits for a possible double-tap, whose second tap must come within 250 ms (the gesture library's 500 ms felt slow on the phone). The footer isn't shown on it.
- 2026-12-22: The books, shelf-year and rewards providers moved from the footer screens' layout to the root layout, so the book page shares them. The shelf-year state is reset for each reader who signs in.
- 2026-12-22: The cover turns from edge-on to face the reader over 350 ms when a book's page opens, using React Native's `Animated` (Reanimated's animations don't run under the app's tests). Reduce Motion skips it.
- 2026-12-22: Edits on a book's page save as they're made, with no Save button: a format on tap, a custom name when its field is left or on Return, a finish date when its field is left. On the iPhone the date popover changes the field on every pick, and saving each one would have moved the book between years mid-edit. A blank custom name, or one that matches the original, clears it.
- 2026-12-22: The reading book's page also has **Set it aside**. Finishing, setting aside, picking up or removing a book goes back to the shelf; after Finished it the shelf shows the finish year, where the reward banner shows.
- 2026-12-22: The shelf keeps its last size while a book's page covers it. Hidden screens measure 0 × 0 on the web, which dropped the bookcase and made the shelf blink on the way back.
- 2026-12-22: The Set aside list on Add a book is a list of books to tap; its actions moved to the book page. Page count isn't editable on a book's page.
- 2026-12-22: Milestone 6 done.
- 2026-12-22: Every icon file is rendered from one drawing, `assets/brand/icon.svg` (`scripts/renderIcons.sh`); the Expo template's art is gone. The launch shows the three-books mark on the wall: iOS startup images for 11 iPhone sizes, then the same mark in the app while it starts.
- 2026-12-22: The installed app opens with no connection: a Workbox service worker stores the app's files. Pages go to the network first (3-second timeout), so a deploy shows on the next launch; no page is stored except `offline.html`, a copy of the app page shown offline. When a new version takes over an open app, the next screen change reloads it, since the old version's screen files are gone.
- 2026-12-22: Covers seen online are kept on the phone (up to 300, a year), so they show offline. Each cover is asked for at the size it's shown (Google's `fife=w…`, keeping `zoom=1`; Open Library's `-L` above thumbnails), worked out when shown, so saved books need no change. Some scanned old editions have no picture larger than Google's 128-pixel one, and show the generated cover.
- 2026-12-22: Arranging still needs a connection (revisited in milestone 7 and kept: a stale cached layout could overwrite a newer one). Search offline says it needs a connection and that the book can be added by hand.
- 2026-12-22: An empty shelf has an **Add a book** button; a year with no books says "Nothing on the {year} shelf yet.", with no button. The Add a book pages are on the wall like every other screen, and a test fails if any screen file hard-codes a color.
- 2026-12-22: Covers show whole, in their own shape, as big as fits the space a book-shaped cover would take, standing at the bottom of it (so a square art book on the shelf stands like a square book). Replaces trimming every cover to 2:3, which cut the sides off square covers.
- 2026-12-22: Loading draws no empty bookcase: the shelf screen shows just the wall until the books and shelf are in, and "Loading your shelf…" only after a second. An empty book list from the phone's own copy (as after re-adding the app to the Home Screen) waits up to 3 seconds for the server instead of showing an empty shelf; offline, it counts at once. On the owner's phone an empty shelf showed for a moment on launch.
- 2026-12-22: On the web the launch mark is a plain picture from `public/brand/mark.svg` (a copy of `assets/brand/mark.svg`; a test checks they match), so the first page shows it before any script runs. With expo-image it was blank until scripts ran, and the mark blinked between iOS's startup image and the app.
- 2026-12-23: Small and large decorations stand on the shelf. Their sizes are rounded to whole units, and the art was centered in the rounded space, which left a gap under it. The art now keeps its shape with its floor line on the shelf (`artBox`); saved sizes and layouts don't change.
- 2026-12-23: The sheet for a decoration on a shelf (size, mirror, take off) closes with a swipe down, as well as Done and a tap above it. A swipe that starts on a button never presses it.
- 2026-12-23: The earliest finish date is 1 January 1900. A mistyped year like 0202 used to give the year switcher about 1,800 empty years.
- 2026-12-23: A custom name still being typed is saved when the book's page closes, since going back doesn't always leave the field first. Not when the book was just removed.
- 2026-12-23: A decoration asked for on Decor goes only on the year its button named. If it had to wait for a connection and another year is on screen by then, it waits until that year is shown again.

## Open decisions
- None right now.
