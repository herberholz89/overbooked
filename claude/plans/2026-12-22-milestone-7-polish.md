# Milestone 7: Polish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The installed app looks like Overbooked from the Home Screen icon to the first screen, opens and works with no connection, says plainly what needs one, shows covers sharp, and never shows a blank or unexplained screen.

**Architecture:** Five separate pieces. (1) One SVG drawing of the icon is the source for every icon file; the Expo template's leftover art goes. (2) Launch: the screen shown while sign-in and fonts load gets the shelf mark, and iOS gets startup images if the simulator shows it needs them. (3) Offline launch: a Workbox service worker, generated after `expo export`, precaches the app's files, so the installed app opens with no connection; Firestore's offline cache (already on) supplies the books and shelf. Pages are fetched network first, so a deploy is still picked up on the next launch. (4) Covers: the saved cover address is rewritten when it's shown, to ask the book service for a picture as wide as the cover is on screen. (5) Copy and empty states: search says when it's offline, an empty year says so, and the Add a book pages move onto the wall like every other screen.

**Tech Stack:** Expo SDK 58 (expo-router 58, static web export), TypeScript 6, Firebase JS SDK 13, `expo-image` (SVG art, as `DecorationArt` does), Jest + RNTL 14. **One new dev package:** `workbox-cli` (Expo's PWA guide: run it as a post-build step on `dist`). macOS `qlmanage` and `sips` render and resize the icon PNGs once; the PNGs are committed, so nothing in the build depends on them.

**Spec:** `claude/technical-plan.md` (milestone 7: "icons, splash screen, offline behavior, empty states"; Delivery: "deploy, and the next launch picks up the new version"; Rooms: "Components never hard-code colors"; Decisions log 2026-12-21: "Milestone 7 can revisit" offline arranging).

**Execution:** proposed native, like milestones 3–6 (superpowers:executing-plans on a `milestone-7-polish` branch, then one review of the whole branch). Start only when the owner says go.

## Global Constraints
- $0 running cost: Firebase Spark and Hosting only. The service worker is a static file; nothing new runs on a server.
- Updates: after a deploy, the **next launch with a connection** shows the new version. A service worker that serves an old copy while online breaks this rule.
- Tone: offline messages say what needs a connection and what still works, never that something is wrong. No new banners, badges or reminders.
- Colors come from room tokens (`roomFor().tokens`); `reward` only for XP and unlocks. After this milestone no screen file hard-codes a color (icon SVGs excepted: they're art).
- Wall color `#1f3b3a` everywhere the app is shown before React runs (manifest, `theme-color`, startup images, splash).
- No DOM APIs outside `*.web.tsx` files, `+html.tsx` inline scripts, or `Platform.OS === 'web'` / `typeof window` / `typeof navigator` guards.
- Commits: author `herberholz89 <66396436+herberholz89@users.noreply.github.com>`, no Claude attribution lines.
- Before a task is done: `npm test`, `npm run typecheck`, `npx expo lint`. Tasks that change the build also run `npm run build:web && npm test -- exportedHtml hostingConfig serviceWorker`.

## Decisions this plan makes *(my calls: change any of them before work starts)*
- **Keep the Home Screen icon you made on 2026-12-20** (three books on a shelf, on the wall). It's redrawn once as an SVG, `assets/brand/icon.svg`, matching the current PNG, and every icon file is rendered from it: `icon-192`, `icon-512`, `apple-touch-icon` (180), the favicon (48), and Expo's 1024 `icon.png` for a native build later. The Expo template's art (the blue "A" icon, `expo.icon`, Android icons, splash icon, tab icons, React and Expo logos, tutorial image) is deleted.
- **The mark** is the same three books without the background square, `assets/brand/mark.svg`, cream and oak on transparent. It's shown, 96 pt wide, in the middle of the wall while sign-in and fonts load, and in the startup images.
- **iOS startup images only if needed.** The first step of Task 2 cold-launches the installed app in the simulator. If anything but the wall shows before the app (a white or black flash), Task 2 adds `apple-touch-startup-image` links for the portrait iPhone sizes listed there, rendered from one SVG template. If the wall already shows, there are no startup images, and the result is recorded.
- **Offline launch with a Workbox service worker, built from `dist` after export.** It precaches every file the app needs (`js`, `css`, `html`, `ttf`, `png`, `svg`, `json`). Page loads go to the network first and fall back to the cached copy after 3 seconds or with no connection, so a deploy is still picked up on the next launch. It registers only in production builds, never under `expo start`, so it can't serve a stale bundle during development.
- **Covers are cached as they're seen** (Google Books and Open Library image hosts, cache first, the 300 most recent, 1 year), so the face-out book and book pages keep their covers offline. Search itself is never cached.
- **Covers are sized where they're shown, not when they're saved** (from the owner's look at a book page on 2026-12-22: the cover was blurry). Google covers ask for the on-screen width with `fife=w…`, Open Library covers use `-L` above 180 px. If the bigger picture won't load, the saved one shows, then the generated cover. Nothing in Firestore is rewritten, and books already saved get sharp covers too.
- **Arranging stays online-only.** The 2026-12-21 decision left it for this milestone to revisit. Arranging offline would need merging two layouts later, or risk a cached layout overwriting a newer one, and the shelf already says "Arranging needs a connection." Everything else (adding a book by hand, editing, finishing, setting aside, removing, opening books) works offline and syncs later, as today.
- **Search says when it's offline:** with no connection (`navigator.onLine === false` when it fails), it shows `Search needs a connection. You can still add the book by hand.` instead of `Search isn't working right now…`.
- **No offline banner.** Messages appear only where something needs a connection: search, arranging, signing in or up.
- **The empty shelf gets a way forward.** The first-run line (`Your shelf is empty. Add a book you've finished, or the one you're reading now.`) gets an **Add a book** button. A year with no books, when other years have some, says `Nothing on the {year} shelf yet.` (past and current years alike; no button, so a past year doesn't nag).
- **Add a book moves onto the wall** (search, results, hand entry, Adding …, What about …?, Set aside list), the last light pages. It removes the white flash when switching footer screens and the hard-coded greys and greens there. The light `formStyles` stay only if something still uses them; otherwise they go.

## Review Focus
1. **A deploy while the installed app is closed, then a launch with a connection** → the new version shows on that launch, not the one after. *(Task 3: `pages are fetched network first`, `the new worker takes over at once`; Task 7 simulator item 4.)*
2. **Launching offline on a book page, Decor or Profile (iOS reopens the app where it was)** → that page shows with cached data, not a 404 or a blank wall. *(Task 3: `page loads fall back to the cached app shell`; Task 7 simulator item 3.)*
3. **Launching offline while signed in** → the shelf from the cache, still signed in; no sign-in screen. *(Task 7 simulator item 2; auth persistence is IndexedDB, as today.)*
4. **A book added by hand offline, then the app closed before it syncs** → it's still there on the next launch and syncs when the connection is back. *(Task 7 simulator item 5; Firestore's persistent cache keeps queued writes.)*
5. **Search started offline, or the connection dropping mid-search** → the offline message, the field and results untouched, hand entry still there. *(Task 4: `offline search says it needs a connection`; `a failed search online keeps the old message`.)*

---

## File structure
```
assets/brand/icon.svg              # the icon, source for every icon PNG
assets/brand/mark.svg              # the three books alone, for the splash and startup images
assets/brand/startup.svg           # (only if Task 2 needs it) the wall with the mark, for startup images
assets/images/icon.png             # rendered 1024 (native, later)
assets/images/favicon.png          # rendered 48
public/icons/*.png                 # rendered 192, 512, 180
public/startup/*.png               # (only if Task 2 needs them)
scripts/renderIcons.sh             # one-off: renders the PNGs from the SVGs (qlmanage + sips)
workbox-config.js                  # the service worker's settings
src/app/+html.tsx                  # + worker registration (production), + startup image links if needed
src/app/_layout.tsx                # the splash shows the mark
src/components/BrandMark.tsx       # the mark, via expo-image
src/components/coverUrl.ts         # asks for a cover picture sized for the screen
src/components/BookCover.tsx       # sized picture → saved picture → generated cover
src/features/search/searchBooks.ts # + SEARCH_OFFLINE
src/app/(tabs)/add/*               # on the wall
src/features/books/*               # on the wall (ManualEntryForm, AddToShelf, SwapPrompt, SetAsideList, FormatOptions)
src/features/auth/formParts.tsx    # light styles removed once unused
src/app/(tabs)/index.tsx           # empty-shelf button, empty-year line
firebase.json                      # sw.js is never cached
package.json                       # build:web runs Workbox; + preview:offline
```

---

### Task 1: Icons from one drawing

**Files:**
- Create: `assets/brand/icon.svg`, `assets/brand/mark.svg`, `scripts/renderIcons.sh`
- Replace: `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `assets/images/icon.png`, `assets/images/favicon.png`
- Delete: `assets/expo.icon/`, `assets/images/android-icon-*.png`, `splash-icon.png`, `tabIcons/`, `react-logo*.png`, `expo-badge*.png`, `expo-logo.png`, `logo-glow.png`, `tutorial-web.png`
- Modify: `app.json`, `public/manifest.json`
- Test: `__tests__/manifest.test.ts`, `__tests__/appConfig.test.ts`

**Interfaces:**
- `icon.svg`: `viewBox="0 0 512 512"`, full-bleed `#1f3b3a` square, then the shelf and three books as plain `rect`/`path` shapes in the current icon's colors and positions (orange-red, cream and oak spines with cream and oak bands; oak shelf with a darker edge). No text, no filters, so `qlmanage` draws it exactly.
- `mark.svg`: the same books and shelf, no square, `viewBox` cropped to them.
- `renderIcons.sh`: `qlmanage -t -s 1024 -o <tmp> assets/brand/icon.svg`, then `sips -z <n> <n>` to each size above; prints each output's `pixelWidth` × `pixelHeight` (`sips -g`). Run by hand; not part of any build.
- `app.json`: `icon` stays `./assets/images/icon.png` (now ours); `ios.icon` → `./assets/images/icon.png`; `android.adaptiveIcon` → `{ backgroundColor: '#1f3b3a', foregroundImage: './assets/images/icon.png' }`; the `expo-splash-screen` plugin's `image` → `./assets/images/splash-mark.png` (a 512-wide PNG rendered from `mark.svg`; the plugin takes PNGs), `imageWidth: 96`.
- `manifest.json`: each icon gains `"purpose": "any"`.

- [ ] **Step 1: Write the failing tests:**
  - `manifest.test.ts`: `every icon file exists at its stated size` (read each PNG's width and height from bytes 16–23 of the file; `192x192`, `512x512`); `the apple-touch-icon is 180 × 180`.
  - `appConfig.test.ts`: `no template art is left` (no path in `app.json` contains `expo.icon`, `android-icon` or `splash-icon`; every image path it names exists); `the splash shows the mark at 96` (`image` is `./assets/images/splash-mark.png`, `imageWidth` 96, `backgroundColor` `#1f3b3a`).
- [ ] **Step 2:** Run `npm test -- manifest appConfig`. Expected: FAIL.
- [ ] **Step 3:** Draw the SVGs, write and run `renderIcons.sh` (also renders `splash-mark.png`), update `app.json` and the manifest, delete the template art. Check no file still imports a deleted image: `grep -rn "expo-logo\|react-logo\|tabIcons\|splash-icon" src app.json` → nothing.
- [ ] **Step 4:** Compare the new `icon-512.png` with the old one side by side (Read both): same art, sharp edges. Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `draw the icon once and render every icon file from it`.

---

### Task 2: Launch screen

**Files:**
- Create: `src/components/BrandMark.tsx`
- Modify: `src/app/_layout.tsx`
- Only if Step 1 finds a flash: create `assets/brand/startup.svg`, `public/startup/*.png`; modify `scripts/renderIcons.sh`, `src/app/+html.tsx`
- Test: `__tests__/authGate.test.tsx`, `__tests__/exportedHtml.test.ts` (only with startup images)

**Interfaces:**
- `BrandMark({ width }: { width: number })`: `expo-image` of `assets/brand/mark.svg`, height from its aspect ratio, `accessibilityLabel="Overbooked"`, `testID="brand-mark"`.
- Root layout: the `auth-splash` view centers `<BrandMark width={96} />` on the wall. Static export renders it into every page's HTML (signed-in state is unknown there), so it also shows before JavaScript runs.
- Startup images (only if needed): one `<link rel="apple-touch-startup-image" media="screen and (device-width: W px) and (device-height: H px) and (-webkit-device-pixel-ratio: R) and (orientation: portrait)" href="/startup/{W*R}x{H*R}.png">` per size: 440×956@3, 402×874@3, 420×912@3, 430×932@3, 393×852@3, 428×926@3, 390×844@3, 375×812@3, 414×896@3, 414×896@2, 375×667@2. Each PNG: wall color with the mark 96 pt wide (×R px) at the center, rendered from `startup.svg` by `renderIcons.sh`.

- [ ] **Step 1: Look first.** In the simulator (iPhone 17, iOS 27.3), with the app installed from `http://localhost:8081`: swipe it away, cold-launch from the icon, screen-record or screenshot repeatedly. Record what shows before the app. Wall only → skip startup images (Steps 3b, 5b). A white or black flash → do them.
- [ ] **Step 2: Write the failing tests:**
  - `authGate.test.tsx`: `loading → the mark on the wall` (`brand-mark` inside `auth-splash`; replaces `loading → neither, just a blank splash`).
  - *(3b only)* `exportedHtml.test.ts`: `has a startup image for each iPhone size` (11 `apple-touch-startup-image` links; each `href` file exists in `dist`).
- [ ] **Step 3:** Run `npm test -- authGate`. Expected: FAIL. Implement `BrandMark` and the splash.
- [ ] **Step 3b (only if needed):** Implement the startup images.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint` (with 3b, also `npm run build:web && npm test -- exportedHtml`). Expected: PASS.
- [ ] **Step 5:** Re-install to the simulator's Home Screen (iOS reads startup images when the app is added), cold-launch, and record what shows.
- [ ] **Step 6:** Commit: `show the mark while the app starts` (with 3b: `…and give iOS startup images`).

---

### Task 3: Open with no connection

**Files:**
- Create: `workbox-config.js`
- Modify: `package.json`, `src/app/+html.tsx`, `firebase.json`, `.gitignore` (nothing new expected; `dist/` is already ignored)
- Test: `__tests__/serviceWorker.test.ts` (new), `__tests__/exportedHtml.test.ts`, `__tests__/hostingConfig.test.ts`

**Interfaces:**
- `npx expo install workbox-cli -- --save-dev`; check it's in `devDependencies`.
- `workbox-config.js` (CommonJS, `module.exports`):
  ```js
  {
    globDirectory: 'dist/',
    globPatterns: ['**/*.{js,css,html,ttf,png,svg,json,ico}'],
    globIgnores: ['sw.js', 'workbox-*.js', '404.html'],
    swDest: 'dist/sw.js',
    dontCacheBustURLsMatching: /\/_expo\/static\//,   // hashed names
    maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
    skipWaiting: true,
    clientsClaim: true,
    cleanupOutdatedCaches: true,
    navigateFallback: null,
    runtimeCaching: [
      { urlPattern: ({ request }) => request.mode === 'navigate', handler: 'NetworkFirst',
        options: { cacheName: 'pages', networkTimeoutSeconds: 3, precacheFallback: { fallbackURL: '/index.html' } } },
      { urlPattern: /^https:\/\/(books\.google\.com|books\.googleusercontent\.com|covers\.openlibrary\.org)\//, handler: 'CacheFirst',
        options: { cacheName: 'covers', expiration: { maxEntries: 300, maxAgeSeconds: 365 * 24 * 60 * 60 }, cacheableResponse: { statuses: [0, 200] } } },
    ],
  }
  ```
  Firestore, Auth and search requests match nothing, so they always go to the network (Firestore keeps its own offline cache).
- `package.json`:
  - `build:web`: `… expo export -p web && cp dist/+not-found.html dist/404.html && workbox generateSW workbox-config.js`
  - `preview:offline`: the same export with `EXPO_PUBLIC_USE_EMULATORS=1`, then `firebase emulators:start --only auth,firestore,hosting` (serves `dist` at `http://localhost:5050`, a secure context, so the worker registers). For simulator checks only; never deployed.
- `+html.tsx`: when `process.env.NODE_ENV === 'production'`, an inline script: `if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))`. Nothing under `expo start`.
- `firebase.json`: a header rule `{ "source": "/sw.js", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] }`, so the browser checks for a new worker on every launch.

- [ ] **Step 1: Write the failing tests:**
  - `serviceWorker.test.ts` (reads `workbox-config.js`): `precaches the app's files` (`globPatterns` covers `js`, `html`, `ttf`, `png`, `svg`); `pages are fetched network first` (the navigate rule is `NetworkFirst`, `networkTimeoutSeconds` 3); `page loads fall back to the cached app shell` (`precacheFallback.fallbackURL` `/index.html`, and `index.html` is matched by `globPatterns`); `the new worker takes over at once` (`skipWaiting` and `clientsClaim` true); `covers are cached, search is not` (the covers rule matches `https://covers.openlibrary.org/b/id/1-M.jpg` and `https://books.google.com/books/content?id=x`, and no rule matches `https://openlibrary.org/search.json?q=dune` or `https://www.googleapis.com/books/v1/volumes?q=dune` or `https://firestore.googleapis.com/…`).
  - `serviceWorker.test.ts` (skips with a message if `dist/sw.js` doesn't exist, like `exportedHtml`): `the built worker precaches index.html and the entry bundle`.
  - `exportedHtml.test.ts`: `registers the service worker` (`dist/index.html` contains `navigator.serviceWorker.register('/sw.js')`).
  - `hostingConfig.test.ts`: `the service worker is never cached` (`cacheControl('/sw.js')` is `no-cache`).
- [ ] **Step 2:** Run `npm test -- serviceWorker hostingConfig`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run build:web && npm test && npm run typecheck && npx expo lint`. Expected: PASS, and `dist/sw.js` exists.
- [ ] **Step 5:** Run `npm run preview:offline` (in the background), open `http://localhost:5050` in the browser pane, sign in with a seeded test account, reload once (the worker now controls the page), then check with `javascript_tool`: `navigator.serviceWorker.controller !== null`, and `caches.keys()` lists the precache and `pages`. Record it.
- [ ] **Step 6:** Commit: `open the installed app with no connection`.

---

### Task 4: Saying what needs a connection

**Files:**
- Modify: `src/features/search/searchBooks.ts`, `src/app/(tabs)/add/index.tsx`
- Test: `__tests__/searchBooks.test.ts`, `__tests__/addScreen.test.tsx`

**Interfaces:**
- `searchBooks.ts`: `export const SEARCH_OFFLINE = 'Search needs a connection. You can still add the book by hand.';` and `export function isOffline(): boolean` (`typeof navigator !== 'undefined' && navigator.onLine === false`).
- Add screen: on a failed search, `isOffline() ? SEARCH_OFFLINE : SEARCH_UNAVAILABLE`. Earlier results are cleared as today; the query stays.

- [ ] **Step 1: Write the failing tests:**
  - `searchBooks.test.ts`: `isOffline follows navigator.onLine` (`jest.spyOn(navigator, 'onLine', 'get')` true/false).
  - `addScreen.test.tsx`: `offline search says it needs a connection` (fetch rejects with `TypeError`, `onLine` false → `SEARCH_OFFLINE`, the query still in the field, **Enter it by hand** still there); `a failed search online keeps the old message` (fetch rejects, `onLine` true → `SEARCH_UNAVAILABLE`).
- [ ] **Step 2:** Run `npm test -- searchBooks addScreen`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS.
- [ ] **Step 5:** Commit: `say when search needs a connection`.

---

### Task 5: Sharp covers

The owner saw that a book page's cover is a little blurry. The saved cover address is the smallest picture each service offers: Google's `zoom=1` thumbnail is 128 × 192, Open Library's `-M` is 180 × 266. The book page shows the cover at 160 × 240 pt, which is 480 × 720 px on a 3× iPhone, so a Google cover is enlarged almost 4×. Measured on 2026-12-22: the same Google address with `fife=w800` (and no `zoom`) gives 800 × 1200; Open Library's `-L` gives 337 × 500 (its largest).

**Files:**
- Create: `src/components/coverUrl.ts`
- Modify: `src/components/BookCover.tsx`
- Test: `__tests__/coverUrl.test.ts` (new), `__tests__/bookCover.test.tsx` (new)

**Interfaces:**
- Produces (`coverUrl.ts`):
  ```ts
  /** The saved cover address, asking for a picture at least widthPx wide. Other addresses come back unchanged. */
  export function sizedCoverUrl(url: string, widthPx: number): string;
  ```
  - Google (`books.google.com` or `books.googleusercontent.com`, `/books/content` or `/books/publisher/content`): remove `zoom` and `edge`, set `fife=w{widthPx rounded up to a multiple of 100}` (rounding keeps the cached pictures few). Keep every other parameter and its order.
  - Open Library (`covers.openlibrary.org/b/{id|isbn|olid}/{key}-{S|M|L}.jpg`): `-M` when `widthPx <= 180`, otherwise `-L`.
  - Anything else, or an address that doesn't parse: unchanged.
- `BookCover`: tries `sizedCoverUrl(url, Math.ceil(width * PixelRatio.get()))` first; if that picture fails, the saved `url` (when it's different); if that fails too, the `fallback`, as today. Nothing saved changes, so books already on the shelves get sharp covers too, and the four places that show a cover (search results, Adding …, the face-out book, the book page) need no change. The search thumbnails (48 pt) still ask for small pictures.
- The covers rule in Task 3's `workbox-config.js` already matches both hosts, so sharper covers are cached offline too.

- [ ] **Step 1: Write the failing tests:**
  - `coverUrl.test.ts`:
    - `a Google thumbnail asks for the width`: `('https://books.google.com/books/content?id=B1hSG45JCX4C&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api', 480)` → `'https://books.google.com/books/content?id=B1hSG45JCX4C&printsec=frontcover&img=1&source=gbs_api&fife=w500'`.
    - `widths round up to a hundred`: 144 → `fife=w200`; 500 → `fife=w500`.
    - `Open Library medium for small, large for big`: `('https://covers.openlibrary.org/b/id/8231856-M.jpg', 144)` → `…-M.jpg`; `(…, 480)` → `…-L.jpg`; `-S` → `-L` at 480.
    - `other addresses are left alone`: `https://example.com/cover.jpg`, and `'not a url'`.
  - `bookCover.test.tsx` (`jest.spyOn(PixelRatio, 'get').mockReturnValue(3)`, a Google URL, width 160):
    - `asks for a picture sized for the screen`: `cover-image`'s source uri has `fife=w500`.
    - `falls back to the saved picture, then the generated cover`: fire the image's `onError` → the uri is the saved url; fire it again → the fallback shows.
    - `an Open Library cover that fails at -L shows the saved -M`.
- [ ] **Step 2:** Run `npm test -- coverUrl bookCover`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use `URL` / `URLSearchParams` for Google addresses, and a regex on the path for Open Library.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS. In the browser pane at `http://localhost:8081` (emulators running, a seeded book with a Google cover), open its book page and check with `javascript_tool` that the cover `img`'s `naturalWidth` is at least 480.
- [ ] **Step 5:** Commit: `ask for covers big enough for where they're shown`.

---

### Task 6: Empty states and Add a book on the wall

**Files:**
- Modify: `src/app/(tabs)/index.tsx`, `src/app/(tabs)/add/index.tsx`, `confirm.tsx`, `swap.tsx`, `src/app/(tabs)/add/_layout.tsx` (header on the wall), `src/features/books/ManualEntryForm.tsx`, `AddToShelf.tsx`, `SwapPrompt.tsx`, `SetAsideList.tsx`, `FormatOptions.tsx`, `src/components/DateField.web.tsx`, `src/features/auth/formParts.tsx`
- Test: `__tests__/home.test.tsx`, `__tests__/addScreen.test.tsx`, `__tests__/noHardCodedColors.test.ts` (new); existing add-flow tests still pass

**Interfaces:**
- Shelf screen, over the bookcase (as the loading and empty lines are today; the button needs `pointerEvents="box-none"` on its wrapper):
  - No books at all (`!loading && books.length === 0`): the existing line, then **Add a book** (`PrimaryButton`, `wallButton` colors) → `router.navigate('/add')`.
  - This year has no items but the reader has books (`!loading && books.length > 0 && items.length === 0`): `Nothing on the {year} shelf yet.` No button.
- Add a book pages: wall background, `tokens.text` / `textMuted`, fields with `Field tone="wall"`, buttons with `wallButton`, errors in `tokens.error`, the clear (×) button in `tokens.wallShade` / `tokens.text`, result rows and Set aside rows divided by `tokens.shadow`. `FormatOptions` loses its light look (only `tone="wall"` remains). `DateField.web.tsx` uses `tokens.textMuted` for its border in both tones. Headers use `wallHeader`.
- `formStyles` keeps only what's still imported after this; unused light styles are deleted.

- [ ] **Step 1: Write the failing tests:**
  - `home.test.tsx`: `an empty shelf offers Add a book` (button present; pressing it shows the search page); `a year with nothing on it says so` (books only in 2025, viewing 2026 → `Nothing on the 2026 shelf yet.`, no button); `no empty-year line while loading`.
  - `noHardCodedColors.test.ts`: reads every `.tsx` under `src/` except `src/theme/`, and fails listing any file with a `#rgb` / `#rrggbb` literal or `'white'` / `'black'` color string. *(Today's offenders: `add/index.tsx`, `formParts.tsx`, `FormatOptions.tsx`, `SetAsideList.tsx`, `DateField.web.tsx`; the footer icons' SVG stroke is in `.svg`, not checked.)*
  - `addScreen.test.tsx`: `the search page is on the wall` (the screen's background is `tokens.wall`).
- [ ] **Step 2:** Run `npm test -- home addScreen noHardCodedColors`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npx expo lint`. Expected: PASS. In the browser pane, walk through search → Adding … → What about …? → back, and hand entry, and screenshot each on the wall.
- [ ] **Step 5:** Commit: `empty shelves point the way, and Add a book moves onto the wall`.

---

### Task 7: Simulator, review, deploy, phone check and docs

- [ ] **Step 1:** Run `npm run test:emulator`, then `npm run build:web && npm test`. Expected: PASS.
- [ ] **Step 2:** Whole-branch review (superpowers:requesting-code-review); fix what it confirms.
- [ ] **Step 3: Simulator** (iPhone 17, iOS 27.3). Offline checks need the worker, so they use `npm run preview:offline` at `http://localhost:5050`, installed to the Home Screen from there with a seeded test account; the rest use `http://localhost:8081`. Turn the connection off with the Mac's Wi-Fi (the simulator shares it) or Network Link Conditioner's 100% Loss profile. Record results in "Milestone 7 results" below:
  1. The Home Screen icon and its label; the launch shows the wall and the mark, no white flash.
  2. Online launch, close the app, go offline, cold-launch: the shelf with its books, still signed in. A hold says "Arranging needs a connection."
  3. Offline, open a book page, close the app, cold-launch: the book page comes back (or the shelf), never a blank page or a 404. Covers seen before still show.
  4. Back online: change something visible in the code (e.g. Profile's build line), `npm run build:web` again, reload the emulator hosting; close and cold-launch the app: the change shows on that launch.
  5. Offline, add a book by hand, close the app, cold-launch: it's on the shelf. Go online: it syncs (seen from the browser pane signed in as the same reader).
  6. Offline search shows the connection message; hand entry works.
  7. A new account: the empty-shelf line and **Add a book**; flip to last year once a book exists: `Nothing on the 2025 shelf yet.`
  8. Add a book pages on the wall, header below the clock, keyboard doesn't cover the search field.
  9. A book page's cover and the face-out book look sharp (zoom a screenshot of the cover next to one taken before this branch), for a Google cover and an Open Library one.
- [ ] **Step 4:** With the owner's go-ahead, run `npm run deploy`. Expected: a deploy to `overbooked-1924c` and the Hosting URL; `curl -sI <url>/sw.js` shows `cache-control: no-cache`.
- [ ] **Step 5 (manual, on the owner's iPhone):** remove and re-add the app to the Home Screen (iOS reads the icon and any startup images only then). Item 9 (is the cover still blurry?), then items 1, 2, 3 and 6 with Airplane Mode; then item 4 against the real deploy (the next deploy after this one).
- [ ] **Step 6:** Update `claude/technical-plan.md`: mark milestone 7 done (and the MVP); decisions log entries for this plan's Decisions that add to the spec (icon source and template art gone; launch mark and startup images or none; the service worker and its network-first pages; covers cached; covers sized where they're shown; arranging stays online-only; search offline message; empty-year line; Add a book on the wall; no hard-coded colors, with the test). Add `workbox-cli` to the Stack table's Hosting row. Add this plan to the list in `CLAUDE.md`. Commit: `record milestone 7 results`.

---

## Milestone 7 results

### Checks (2026-12-22)
`npm test` 646/646, `npm run test:emulator` 30/30, typecheck and lint clean, `npm run build:web` precaches 60 files (3.67 MB).

### Review
One whole-branch review (fresh reviewer). It found that the worker answered `/`, `/decor` and other pages from its stored copies, because Workbox registers its precache route before the network-first rule. So after a deploy, the first launch showed the old version, and once the new worker took over, screens opened in that session could come up blank (their files were gone). Fixed in `e4aaf50`:
- No page is precached; `build:web` copies `index.html` to `offline.html`, the only stored page, shown when there's no connection.
- After a new version takes over an open copy of the app, the next screen change reloads it (`useReloadOnUpdate`), so it opens in the new version.
- The pages cache keeps at most 50.

Deferred minors: covers are stored as opaque responses, which count padded against storage; the offline search message relies on `navigator.onLine` after the failure, and a failed search replaces earlier results; the empty-shelf card can cover a decoration placed under it; no startup image for the iPhone 12/13 mini; no test that switching years doesn't flash the empty-year line.

### Simulator (iPhone 17, iOS 27.3)
1. **Pass.** The Home Screen shows the three-books icon labelled Overbooked. Cold launch: iOS's black frames, then the startup image (the mark on the wall), then the in-app mark, then the app. No white flash.
2. **Partly.** With the hosting server stopped, a cold launch opened the app still signed in, on the shelf, and Decor opened. The Firestore emulator was still reachable, so data with no connection at all wasn't tested (turning off the Mac's Wi-Fi would also cut this session off). Left for the phone with Airplane Mode.
3. **Not run** (the test account had no books). Left for the phone.
4. **Pass after the fix.** Before it: the first launch after publishing a new build showed the old build, and Profile came up blank. After it: a build published to the local hosting showed on the very next cold launch (Profile build line).
5. **Not run** (needs no connection at all). Firestore's offline queue isn't changed by this branch. Left for the phone.
6. **Unit tests only.** Left for the phone.
7. **Pass** for a new account: the empty-shelf card with **Add a book**. The empty-year line is checked by tests only.
8. **Browser pane only:** search, results (blank-cover blocks in the wall shade), Adding…, What about…, hand entry and the date field are all on the wall.
9. **Browser pane only:** the Adding page asks Google for a 300-pixel-wide cover (was 128). The book page is left for the phone check.

### Deploys and the owner's iPhone (2026-12-22)
Deployed three times. Between deploys the owner's phone showed:
- **A cover cut off at the sides.** *The Art and Soul of Dune* is a square art book; the app had always trimmed covers to a 2:3 book shape. Covers now show whole, in their own shape, as big as fits the book-shaped space, standing at its bottom (`87ec0ea`). The other covers looked sharp.
- **The splash mark blinked.** iOS's startup image showed the mark, but the first page drew an empty space there until scripts ran (expo-image draws nothing before then). On the web the mark is now a plain picture from `public/brand/mark.svg`, in the first page (`b552de5`).
- **An empty shelf showed for a moment on launch.** The screen drew an empty bookcase while loading, and after the app was re-added the phone's empty copy of the books counted as the whole library. Now no bookcase draws while loading ("Loading your shelf…" only after a second), and an empty copy waits up to 3 seconds for the server unless offline (`b552de5`). In the simulator a cold launch went from iOS's black frames to the mark to the full shelf.

Each fix has tests that failed first (661 tests pass). On the phone after the last deploy:
- Covers are sharp, and square covers show whole.
- The launch goes from the mark to the shelf without a blink or an empty shelf.
- Each deploy showed on the next launch.
- In Airplane Mode: the app opened signed in with the shelf; a book page came back after closing and reopening, with its cover; search said it needs a connection and hand entry worked; a book added offline was still there once back online.

**Milestone 7 done, and with it the MVP.**

