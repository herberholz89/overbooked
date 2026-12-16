# Design: Currently reading + custom book names

**Date:** 2026-12-14 · **Status:** approved 2026-12-14 · **Size:** small change (short design)
**Changes to:** `claude/technical-plan.md` (replaces the 2026-12-05 decision "Only finished books appear on the shelf; no currently reading state")

## Why
- **Currently reading:** show what's being read right now, on the shelf, face out. It's a display, not a tracker.
- **Custom names:** titles from book APIs can be long or awkward on a spine. Let the reader shorten or personalize them.

## Goals
- One book at a time can be "reading now." It stands face out on this year's shelf.
- Finishing it turns it spine out, moves it to the first free gap on the shelf for the year it was finished, and awards XP and streak credit then.
- Starting a new book while one is in progress asks what to do with the current one.
- A book that's set aside is kept off the shelf and can be picked back up later.
- Any book can have a custom name.

## Non-goals
- No start dates, progress, pages read or reading time.
- No more than one book reading at a time.
- No reading stats in the Year in books summary.

## Anti-goals (would be a failure even if it works)
- Anything that nudges, reminds or makes an unfinished book feel overdue. The "Set aside" list never shows on the shelf and never prompts.
- A book that's reading or set aside earning XP or counting toward a streak.

## Approaches considered
| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | One `books` collection with a `status` field; the reading book is a new `faceout` item in the shelf grid | Book sits on the shelf as pictured, reuses `canPlace` and drag/snap; cost is a `status == finished` filter wherever books are counted |
| B | Same data, but the reading book sits on a fixed stand outside the grid | Never crowds a row and leaves `canPlace` alone, but isn't "on the shelf" and can't be arranged |
| C | Separate `reading` collection; move the doc into `books` on finish | XP and summary code untouched, but moving docs is fiddly and risky offline (lost or duplicate books) |

Picked **A** because it matches "on the shelf with the face shown" and costs only one filter.

## Behavior

### Adding a book
- The "Add to shelf" confirmation gets a choice: **Finished** (as today: finish date, format) or **Reading now** (format only, no date).
- **Reading now** places the book face out in the first free 5-unit gap on **this year's** shelf. If there's no room, same behavior as a full bookcase: offer "add a shelf row".
- If a book is already reading, ask **"What about *[current book]*?"** with three choices:
  - **I finished it:** runs the Finish flow below for the current book, then places the new one face out.
  - **Set it aside:** moves the current book to Set aside, then places the new one face out.
  - **Cancel:** nothing changes.

### Finishing
- The book detail screen for a reading book shows **"Finished it"**. The finish date defaults to today and can be edited.
- The face-out item is removed. The book is placed standing, spine out, in the first free gap on the shelf for its finish year.
- XP and the streak are recalculated; the streak celebration fires if this book completes a set of three.

### Set aside
- A set-aside book has no shelf item. It appears in a small **Set aside** list on the add-book screen only.
- Tapping a set-aside book opens its detail screen with **Pick it back up** (becomes reading now, with the swap prompt if needed), **Finished it** and **Remove**.
- Notes (Phase 2) stay attached throughout.

### New year
- On the first launch in a new year, a reading book's face-out item moves to the new year's shelf, in the first free 5-unit gap. *(my call)*

### Custom names
- The book detail screen gets an optional **Custom name** field.
- Displayed title = `customTitle ?? title` everywhere: spine, cover flip, Set aside list, Year in books.
- The detail screen always shows the original title in small type under the custom name. Clearing the field restores the original.

## Data model changes
```
users/{uid}/books/{bookId}
  + status: reading | finished | setAside     // existing books migrate to "finished"
  + customTitle?
    finishedAt?, year?                        // now only set when status == finished

users/{uid}/shelves/{year}.items
  + { id, kind: "faceout", bookId, row, offset }   // width 5 units, height = standing height (9)
```
- XP, streak bonus, spine placement and Year in books only count `status == finished`. Put this in one helper (`finishedBooks(books, year?)`) so it isn't repeated.
- Only one book may have `status == reading`. Enforced in the app's add/pick-up flows.
- `canPlace` handles `faceout` as a 5-wide standing item; a face-out book can't be laid flat or stacked, and dropping it on a standing book doesn't swap. *(my call: keeps the rules simple)*

## Where it fits in the milestones *(my call)*
- **2. Add books:** Finished / Reading now choice, swap prompt, `status` and `customTitle` fields, Set aside list.
- **3. Shelf:** `faceout` item rendering and automatic placement.
- **5. Arrange:** dragging the `faceout` item.
- **6. Book detail:** Finished it, Pick it back up, Custom name field.

## Left to the builder
- Face-out cover art for books without a cover (reuse the generated cover).
- Exact wording and layout of the swap prompt and Set aside list.
