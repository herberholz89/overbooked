# Download My Books: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A reader can save a full copy of their library (books, shelves, decorations, profile) to a file from Profile, so Firestore no longer holds the only complete copy.

**Architecture:** `readBackup` reads the reader's documents from the server and returns one plain object. `saveFile` hands a text file to the reader: the share sheet in the installed iPhone app, a normal download elsewhere. A small `DownloadBooks` component on Profile joins the two.

**Tech Stack:** What's already here: Expo SDK 58, Firebase JS SDK 13, Jest + RNTL 14. No new packages.

**Spec:** This file; there's no separate design doc. Background: `claude/technical-plan.md` (Data model, Navigation: Profile).

**Execution:** proposed native (superpowers:executing-plans on the `download-my-books` branch, then one whole-branch review). Start only when the owner says go.

## Decisions this plan makes *(change any of them before work starts)*
- **Two taps, not one.** "Download my books" gets the data, then becomes "Save the file". WebKit bug reports describe the share sheet refusing to open when a page waits on the network between the tap and the share. Loading everything whenever Profile opens would allow one tap, but would re-read the whole library on visits that don't need it.
- **Share sheet in the installed iPhone app.** WebKit bug reports describe ordinary downloads failing silently in Home Screen apps. The sheet offers Save to Files. Task 2 checks this in the simulator before anything is built on it.
- **Needs a connection.** The phone's own copy may lack past years' shelves, and a backup that's quietly incomplete is worse than none.
- **One JSON file, with documents copied as stored.** Fields this version doesn't know are kept. No email or user id goes in the file.
- **Cut: restoring from the file, a spreadsheet version, automatic backups, reminders, "last downloaded" dates.** If data is ever lost, the file has everything needed to write a one-off restore.

## Global Constraints
- $0 running cost; no new dependency.
- Tone: no reminders or badges about backing up.
- Colors come from `roomFor().tokens`; `reward` is not used here.
- No DOM APIs without a `typeof` guard. Where files can't be saved (native, for now), the button isn't shown.
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`. Task 1 also runs `npm run test:emulator`.

## Review Focus
1. **Share sheet closed without saving** → no error; "Save the file" is still there. *(Tasks 2 and 3)*
2. **File prepared, then books changed on another screen** → leaving Profile discards it, so an old copy can't be saved later. *(Task 3)*
3. **Connection lost, or never there** → a plain message and a working button, never a partial file. *(Task 3)*
4. **Shelf items or fields from a newer version** → copied unchanged. *(Task 1)*
5. **Another reader signs in on the same device** → never offered the first reader's file. *(Task 3)*

## File structure
```
src/features/profile/backup.ts          # reads the library into one object; names the file
src/lib/saveFile.ts                     # share sheet or browser download
src/features/profile/DownloadBooks.tsx  # button, progress and messages
src/app/(tabs)/profile.tsx              # shows DownloadBooks above Sign out
tests/emulator/backup.test.ts
__tests__/saveFile.test.ts
__tests__/downloadBooks.test.tsx
```

---

### Task 1: Read the library

**Files:** create `src/features/profile/backup.ts`, `tests/emulator/backup.test.ts`

**Interfaces, produced:**
```ts
export type Backup = {
  app: 'overbooked';
  version: 1;                              // of this file's layout
  exportedAt: string;                      // ISO
  profile: Record<string, unknown> | null;
  books: ({ id: string } & Record<string, unknown>)[];
  shelves: ({ id: string } & Record<string, unknown>)[];  // id is the year, e.g. "2026"
};
export function readBackup(db: Firestore, uid: string, now: Date): Promise<Backup>;
export function backupFileName(now: Date): string;        // overbooked-2026-12-23.json, local date
```

- [ ] **Step 1: Write the failing emulator tests**, set up like `shelfStore.test.ts` with project id `demo-overbooked-backup`:
  - `copies the profile, every book and every year's shelf`: seed with `ensureUserProfile`, `addFinishedBook`, `addReadingBook`, and `saveShelfItems` for 2025 and 2026. Expect `profile.displayName` to be `'Alice'`, 2 books whose ids match the stored documents, and shelf ids `['2025', '2026']`.
  - `keeps fields and item kinds this version doesn't know`: `setDoc` a shelf with `items: [{ id: 'x', kind: 'hologram', row: 0, offset: 0 }]` and `futureField: 'kept'`. Expect both unchanged.
  - `writes times as text`: after `saveShelfItems`, expect `updatedAt` to match `/^\d{4}-\d\d-\d\dT.*Z$/`, and `JSON.parse(JSON.stringify(backup))` to equal `backup`.
  - `a new reader gets empty lists`: expect `{ profile: null, books: [], shelves: [] }` within the result.
  - `names the file by local date`: `backupFileName(new Date(2026, 11, 31, 23, 30))` is `'overbooked-2026-12-31.json'`.
- [ ] **Step 2:** Run `npm run test:emulator`. Expected: FAIL, `backup` module not found.
- [ ] **Step 3: Implement.** Use `getDocFromServer` and `getDocsFromServer`, which reject instead of falling back to the cache. Read all three in one `Promise.all`. Use `data({ serverTimestamps: 'estimate' })` so an unconfirmed save has a time, and turn top-level `Timestamp` values into ISO strings. Set `id` after spreading the data, as `subscribeBooks` does. Use `localToday` for the name.
- [ ] **Step 4:** Run `npm run test:emulator && npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit, with this plan: `read a reader's whole library for a backup`.

---

### Task 2: Save a file

**Files:** create `src/lib/saveFile.ts`, `__tests__/saveFile.test.ts`

**Interfaces**
- Consumes: `isStandalone` from `@/lib/displayMode`.
- Produces:
```ts
export function canSaveFiles(): boolean;   // typeof document !== 'undefined'
export function saveFile(name: string, text: string): Promise<'done' | 'cancelled'>;
```

- [ ] **Step 1: Check the iPhone first.** In the simulator, put a temporary button on Profile that calls `navigator.share({ files: [new File(['{}'], 'test.json', { type: 'application/json' })] })`. Install to the Home Screen from `http://localhost:8081`, tap it, and choose Save to Files. Expected: `test.json` appears in Files. If `canShare` refuses JSON, repeat with `test.txt` and `text/plain`; if that works, use that type and a `.txt` name here and in `backupFileName`. If neither works, stop and tell the owner. Remove the button and record the result below.
- [ ] **Step 2: Write the failing tests**, with stand-ins for `window`, `document`, `navigator` and `URL.createObjectURL`, restored after each test:
  - `the installed app opens the share sheet`: standalone with `canShare` true. Expect `share` to be called once with one file of the given name, and no link clicked.
  - `the share sheet opens in the same tap`: call `saveFile` without awaiting it; `share` has already been called.
  - `closing the share sheet is not an error`: `share` rejects with `name: 'AbortError'`; resolves `'cancelled'`.
  - `any other share failure is passed on`: `share` rejects with `name: 'NotAllowedError'`; `saveFile` rejects.
  - `a browser tab downloads the file`: not standalone, with `canShare` true. Expect a link with `download` set to the name to be clicked, `share` not called, and `'done'`.
  - `an installed app that can't share files downloads instead`: standalone with no `canShare`; the link is clicked.
  - `can't save files without a document`: `canSaveFiles()` is `false`.
- [ ] **Step 3:** Run `npm test -- saveFile`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement.** Nothing may be awaited before `navigator.share`. Share only `files`: no title or text, which could be saved as a second item. Release the object URL after 60 seconds, not straight after the click.
- [ ] **Step 5:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 6:** Commit: `save a file from the browser or the installed app`.

---

### Task 3: The button on Profile

**Files:** create `src/features/profile/DownloadBooks.tsx`, `__tests__/downloadBooks.test.tsx`; modify `src/app/(tabs)/profile.tsx`, `__tests__/profile.test.tsx`, `claude/technical-plan.md`, `claude/decisions.md`, `README.md`

**Interfaces**
- Consumes: `readBackup`, `backupFileName` (Task 1); `canSaveFiles`, `saveFile` (Task 2); `isOffline` from `@/lib/network`; `TextButton`.
- Produces: `export function DownloadBooks({ uid }: { uid: string })`, shown on Profile between "Signed in as" and Sign out as `<DownloadBooks key={user.uid} uid={user.uid} />`. The key gives each reader a fresh one.

**What it shows**

| State | On screen |
|---|---|
| Start | Button `Download my books`; under it, small: `Saves a copy of your books, shelves and decorations to a file.` |
| Reading | `Getting your books…`, no button |
| Ready | Button `Save the file` |
| No connection | Start, plus `Downloading needs a connection.` |
| Reading failed | Start, plus `Couldn't get your books. Try again in a moment.` |
| Saving failed | Ready, plus `Couldn't save the file. Try again.` |

After `'done'` it returns to Start, with no "Saved" message: a closed share sheet doesn't prove where the file went. After `'cancelled'` it stays Ready.

- [ ] **Step 1: Write the failing tests**, rendering through `renderRouter` with `backup`, `saveFile` and `network` mocked:
  - `gets the books, then saves the file`: press both buttons. Expect `saveFile` to get the file name and text that parses back to the backup, then the Start button.
  - `offline says it needs a connection`: `isOffline` true; the message shows and `readBackup` isn't called.
  - `a failed read can be tried again`: `readBackup` rejects once; the message shows, and a second press reaches Ready with the message gone.
  - `closing the share sheet keeps the file ready`: `'cancelled'`; `Save the file` still shows, with no message.
  - `a failed save can be tried again`: `saveFile` rejects; the message and `Save the file` both show.
  - `leaving Profile drops the prepared file`: reach Ready, go to another route and back; `Download my books` shows.
  - `a read that finishes after leaving is ignored`: leave while `readBackup` is pending, resolve it, come back; `Download my books` shows.
  - `another reader starts fresh` (in `profile.test.tsx`): reach Ready as Alice, switch the mocked user to Bob and re-render; `Download my books` shows.
  - `no button where files can't be saved`: `canSaveFiles` false; nothing is drawn.
- [ ] **Step 2:** Run `npm test -- downloadBooks profile`. Expected: FAIL.
- [ ] **Step 3: Implement.** Reset in the cleanup of expo-router's `useFocusEffect`, and ignore a read started before the latest reset. Build the text with `JSON.stringify(backup, null, 2)` when the read finishes, so the second tap goes straight to `saveFile`. Log failures with `console.error`, as `save.ts` does.
- [ ] **Step 4: Update the docs.**
  - `technical-plan.md`: add the button to the Profile bullet, and add to milestone 8 (Notes): "add notes to the downloaded file (`readBackup`)". Without that, notes would be missing from backups.
  - `decisions.md`: a dated line covering the two taps, share sheet, connection needed, and no restore.
  - `README.md`: one bullet under "What it does".
- [ ] **Step 5:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 6:** Commit: `download my books from Profile`.

---

### Task 4: Check it for real

- [ ] **Step 1:** In the browser pane with the emulators running, use an account with books in two years and a decoration. Download, open the file, and compare its book count and shelf years with the app.
- [ ] **Step 2:** In the simulator, installed to the Home Screen: save to Files and open the file; close the share sheet without saving and try again; check that Profile's text and buttons clear the footer.
- [ ] **Step 3:** Whole-branch review (superpowers:requesting-code-review); fix what it confirms.
- [ ] **Step 4:** Run `npm test`, `npm run test:emulator`, `npm run typecheck`, `npx expo lint`, then `npm run build:web && npm test -- exportedHtml hostingConfig serviceWorker`. Expected: PASS.
- [ ] **Step 5:** With the owner's go-ahead, run `npm run deploy`.
- [ ] **Step 6 (owner's iPhone):** save the file to Files and open it; in Airplane Mode, the button says it needs a connection.
- [ ] **Step 7:** Record the results below and commit: `record download results`.

## Results
**Share sheet check (2026-12-23, iPhone 17 simulator, iOS 27.3, installed app):** `canShare` accepts a `.json` file, the sheet offers Save to Files, and the file arrives unchanged. JSON it is; no `.txt` fallback needed.

**Browser pane (emulators, a reader with 4 books over 2 years and a bookend):** the download started with the right name, and its contents had all 4 books and both shelves. With the browser reporting no connection: "Downloading needs a connection."

**Simulator, installed app:** the share sheet opened with `overbooked-2026-12-23.json`. Closing it kept **Save the file**; saving to Files wrote the full file, accents and emoji intact.

**Found and fixed:** with the database frozen mid-read, "Getting your books…" stayed for as long as the stall (55 seconds), with no way to retry. Reads now give up after 15 seconds with the usual message (`READ_LIMIT_MS`).

**Review:** one whole-branch review (fresh reviewer): nothing critical or important. Two of its minor points were raised and fixed: apps installed on a computer now download instead of opening a share sheet, and an emulator test proves a read with no connection fails rather than returning the device's copy. The README says a connection is needed. Deferred: a quick double-click on **Save the file** in a browser can start a second read; if sign-up never managed to save a name, the profile's name is the reader's email, so that would be in the file.

**Checks:** `npm test` 701/701, `npm run test:emulator` 36/36, typecheck and lint clean, `npm run build:web` and its tests pass.

**Deployed 2026-12-23** from `main` (`f060ced`, build `2026-12-23T21:16:24Z`); the live files matched the build.

**The owner's iPhone (2026-12-23), all passed:**
1. The new build showed after closing and reopening the app.
2. **Download my books**, then **Save the file**, opened the share sheet, and Save to Files worked. This also confirms the installed-app check that changed after the simulator run.
3. The saved file opened in Files with the owner's books in it.
4. In Airplane Mode, the button said "Downloading needs a connection."

**Done.**
