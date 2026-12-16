# Milestone 1: Scaffold, Sign-in and Home-Screen Install — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo web app named Overbooked, deployed to Firebase Hosting, that installs to an iPhone home screen, opens full-screen, and keeps the user signed in across launches.

**Architecture:** Expo Router app exported as static web (`web.output: "static"`), served from Firebase Hosting. Firebase Auth with **email + password** (see "Proposed change" below) and Cloud Firestore with an offline cache, both on the free Spark plan. Firestore security rules limit each user to their own `users/{uid}` subtree. The final task is a hands-on check on a real iPhone.

**Tech Stack:** Expo (latest SDK via `create-expo-app`), Expo Router, TypeScript, Firebase JS SDK (`firebase` ≥ 12, installed with `npx expo install firebase`), firebase-tools CLI, Jest via `jest-expo`, `@testing-library/react-native`, `@firebase/rules-unit-testing` against the Firebase Emulator Suite.

**Execution:** Native, chosen 2026-12-14. Use superpowers:executing-plans; one fresh whole-branch review at the end. Built on the MacBook Air.

**Spec:** `claude/technical-plan.md` (milestone 1 and the Constraints, Delivery and Stack sections). Feature specs for later milestones: `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md`.

## Change to the technical plan (approved 2026-12-14, already applied to `technical-plan.md`)
- **Auth: email + password instead of email link / Google sign-in.** A home-screen web app on iOS keeps its storage separate from Safari, and links can't open the installed app. An email sign-in link opens in Safari and signs *Safari* in, not the app. Google sign-in uses a popup or redirect, which goes through a separate browser window and has a history of breaking in home-screen apps. Email + password happens entirely inside the app. A password-reset email still opens in Safari, but that only changes the password on the server, so it works.
- **Hosting: stay on Firebase Hosting.** Free tier: 10 GB stored, 360 MB/day transferred. The app bundle is a few MB and is cached after the first load, which is plenty for a handful of users. If art assets later push past the daily limit, Cloudflare Pages (free, no bandwidth cap) is a drop-in replacement. With email + password, moving hosts doesn't affect sign-in.

## Global Constraints
- $0 running cost: Firebase **Spark** plan only. No Cloud Functions, no Cloud Storage for Firebase, no billing account.
- No App Store / Apple Developer Program. Installed via Safari → Share → Add to Home Screen.
- Web manifest: `display: "standalone"`, `name` and `short_name`: `"Overbooked"`.
- Updates: a deploy is picked up on the next launch, with no reinstall.
- Codebase must stay buildable as a native Expo app later: no DOM APIs outside files that are web-only or guarded by `Platform.OS === "web"`.
- Colors come from theme tokens (milestone 3). Milestone 1 screens use plain system styling, with no hard-coded palette beyond the manifest's `theme_color`/`background_color`: `#1f3b3a` (evening-study wall, placeholder until milestone 3).

## Review Focus
1. **Reopening the installed app after closing it** → still signed in. *(Task 3: auth is initialized with IndexedDB persistence; Task 8 checks it on the phone.)*
2. **Wrong password, unknown email, email already used, weak password, no internet** → a plain-language message, never a crash or a raw `auth/...` code. *(Task 5: `mapAuthError` tests.)*
3. **Reading or writing another user's data** → denied. *(Task 4: rules tests.)*
4. **Signing up when a profile doc already exists** → existing `totalXp`/`unlocks` are untouched. *(Task 5: `ensureUserProfile` emulator test.)*
5. **New deploy** → next launch gets the new version instead of a cached old `index.html`. *(Task 7: hosting-headers test.)*

---

## File structure
```
overbooked/
  app.json                         # name, web.output "static"
  app/
    +html.tsx                      # web root HTML: manifest + iOS meta tags
    _layout.tsx                    # auth gate: signed out → /sign-in
    index.tsx                      # placeholder home (signed-in check screen)
    sign-in.tsx                    # sign in + "Forgot password?"
    sign-up.tsx
  public/
    manifest.json
    icons/icon-192.png, icon-512.png, apple-touch-icon.png (180×180)
  src/
    lib/firebaseConfig.ts          # read + validate EXPO_PUBLIC_FIREBASE_* env
    lib/firebase.ts                # app, auth, db singletons
    lib/displayMode.ts             # isStandalone()
    features/auth/authErrors.ts    # mapAuthError()
    features/auth/authService.ts   # signUp/signIn/signOutUser/sendReset
    features/auth/useAuth.ts       # { user, loading }
    features/profile/userProfile.ts# ensureUserProfile()
  firestore.rules
  firebase.json  .firebaserc
  .env.example
  __tests__/...                    # unit + component tests (jest-expo)
  tests/emulator/...               # rules + profile tests (node, emulator)
```

---

### Task 1: Scaffold the Expo app with a working test runner

**Files:**
- Create: project via `npx create-expo-app@latest overbooked` (default Expo Router + TypeScript template), then remove the template's example tabs/screens.
- Create: `app/index.tsx` (renders the text `Overbooked`)
- Modify: `app.json`: `expo.name: "Overbooked"`, `expo.slug: "overbooked"`, `expo.web.output: "static"`
- Modify: `package.json`: add scripts `"test": "jest"`, `"typecheck": "tsc --noEmit"`; jest config `"preset": "jest-expo"`, `testPathIgnorePatterns: ["/tests/emulator/"]`
- Test: `__tests__/index.test.tsx`

**Interfaces:**
- Produces: `npm test`, `npm run typecheck`, the `app/` route folder.

- [x] **Step 1:** Create the project, `git init`, first commit of the untouched template.
- [x] **Step 2:** Install test deps: `npx expo install jest-expo jest @testing-library/react-native -- --save-dev` (plus `@types/jest`).
- [x] **Step 3: Write the failing test** `renders the app name`: render `app/index.tsx`, `expect(screen.getByText("Overbooked")).toBeTruthy()`.
- [x] **Step 4:** Run `npm test`. Expected: FAIL (template screen has no "Overbooked").
- [x] **Step 5:** Strip the template down to `app/_layout.tsx` (plain `<Stack />`) and `app/index.tsx`; set `app.json` values above.
- [x] **Step 6:** Run `npm test && npm run typecheck`. Expected: PASS, no type errors. Run `npx expo start --web` and see "Overbooked" in the browser.
- [x] **Step 7:** Commit: `scaffold Expo Router app with jest`.

---

### Task 2: Installable web app shell (manifest, icons, iOS meta tags)

**Files:**
- Create: `public/manifest.json`, `public/icons/*` (placeholder art: "O" on `#1f3b3a`; real icon in milestone 7)
- Create: `app/+html.tsx`
- Test: `__tests__/manifest.test.ts`, `__tests__/exportedHtml.test.ts`

**Interfaces:**
- Produces: `dist/` web export containing `manifest.json` and an `index.html` that links it.

- [x] **Step 1: Write the failing test** `manifest.test.ts` reads `public/manifest.json` and asserts:
  ```ts
  expect(m.name).toBe("Overbooked");
  expect(m.short_name).toBe("Overbooked");
  expect(m.display).toBe("standalone");
  expect(m.start_url).toBe("/");
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  ```
- [x] **Step 2:** Run `npm test -- manifest`. Expected: FAIL (file missing).
- [x] **Step 3:** Create `public/manifest.json` (fields above plus `theme_color`/`background_color` `#1f3b3a`) and the icons.
- [x] **Step 4: Write the failing test** `exportedHtml.test.ts` (skips with a clear message if `dist/index.html` doesn't exist) asserts that `dist/index.html` contains `rel="manifest" href="/manifest.json"`, `rel="apple-touch-icon"`, `name="apple-mobile-web-app-title" content="Overbooked"`, `name="apple-mobile-web-app-capable" content="yes"`, and `viewport-fit=cover`.
- [x] **Step 5:** Run `npx expo export -p web && npm test -- exportedHtml`. Expected: FAIL.
- [x] **Step 6:** Write `app/+html.tsx` following Expo's `expo-router/html` root template, adding to `<head>`: the manifest link, `apple-touch-icon` → `/icons/apple-touch-icon.png`, the two `apple-mobile-web-app-*` meta tags above, `apple-mobile-web-app-status-bar-style` `black-translucent`, and viewport `width=device-width, initial-scale=1, viewport-fit=cover`.
- [x] **Step 7:** Re-run step 5's command. Expected: PASS.
- [x] **Step 8:** Add `dist/` to `.gitignore`. Commit: `add web manifest and iOS home-screen meta tags`.

---

### Task 3: Firebase project and client setup

**Manual setup (once, in the Firebase console):** create project `overbooked` on Spark; add a Web app; enable **Authentication → Email/Password** (not the email-link option); create a **Firestore** database (production mode, nearest region). Install `firebase-tools` globally, run `firebase login` and `firebase init` (Firestore + Hosting + Emulators: Auth, Firestore; Hosting public dir `dist`, single-page rewrite **No**). The emulators need a Java JDK installed; firebase-tools reports the required version if yours is too old.

**Switching from the emulators to the real project:** until the console steps are done, `.firebaserc` points at `demo-overbooked` and `.env` holds demo values with `EXPO_PUBLIC_USE_EMULATORS=1`, so everything runs against the local emulators. After creating the project: set `.firebaserc` `default` to its project ID, and copy the web app's config into `.env` (see `.env.example`). `npm run deploy` refuses to run while either file still names a `demo-` project or they disagree (`scripts/checkDeployConfig.js`); the web build always turns the emulators off.

**Files:**
- Create: `src/lib/firebaseConfig.ts`, `src/lib/firebase.ts`, `.env.example`, `.env` (gitignored)
- Test: `__tests__/firebaseConfig.test.ts`

**Interfaces:**
- Produces:
  - `readFirebaseConfig(env: Record<string, string | undefined>): FirebaseOptions`. It reads `EXPO_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID`, `_MESSAGING_SENDER_ID`, and throws `Error` whose message lists every missing key name.
  - `app: FirebaseApp`, `auth: Auth`, `db: Firestore` exported from `src/lib/firebase.ts`.

- [x] **Step 1: Write the failing tests:** `returns options when all keys are set` (checks the mapping to `apiKey`, `authDomain`, `projectId`, `appId`, `messagingSenderId`), and `lists every missing key` (with `_API_KEY` and `_APP_ID` missing, message contains both names).
- [x] **Step 2:** Run `npm test -- firebaseConfig`. Expected: FAIL.
- [x] **Step 3:** Implement `readFirebaseConfig`. Pass `process.env` with explicit `process.env.EXPO_PUBLIC_…` property reads, because Expo only inlines env vars accessed by full name.
- [x] **Step 4:** Run the tests. Expected: PASS.
- [x] **Step 5:** Implement `src/lib/firebase.ts`:
  - `auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })` (explicit, so the installed app's sign-in survives relaunch)
  - `db = initializeFirestore(app, { localCache: persistentLocalCache() })`
  - When `EXPO_PUBLIC_USE_EMULATORS === "1"`, call `connectAuthEmulator(auth, "http://127.0.0.1:9099")` and `connectFirestoreEmulator(db, "127.0.0.1", 8080)`.
- [x] **Step 6:** Run `npm run typecheck` and `npx expo start --web`. Expected: no console errors on load.
- [x] **Step 7:** Commit (not `.env`): `add Firebase client setup`.

---

### Task 4: Firestore security rules

**Files:**
- Create: `firestore.rules`, `tests/emulator/firestoreRules.test.ts`, `jest.emulator.config.js` (`testEnvironment: "node"`, `testMatch: ["<rootDir>/tests/emulator/**/*.test.ts"]`)
- Modify: `package.json`: `"test:emulator": "firebase emulators:exec --only auth,firestore \"jest -c jest.emulator.config.js\""`

**Interfaces:**
- Produces: rules allowing a signed-in user full read/write on `users/{uid}` and everything under it, only when `request.auth.uid == uid`, and denying everything else.

- [x] **Step 1: Write the failing tests** with `@firebase/rules-unit-testing` (`initializeTestEnvironment` using `firestore.rules`):
  - `owner can write and read own profile`: alice sets and gets `users/alice` → `assertSucceeds`
  - `owner can write a nested book`: alice sets `users/alice/books/b1` → `assertSucceeds`
  - `other user cannot read`: bob gets `users/alice` and `users/alice/books/b1` → `assertFails`
  - `other user cannot write`: bob sets `users/alice/books/b2` → `assertFails`
  - `signed-out user is denied`: unauthenticated get `users/alice` → `assertFails`
  - `unknown top-level collection is denied`: alice sets `other/x` → `assertFails`
- [x] **Step 2:** Run `npm run test:emulator`. Expected: the owner tests FAIL (default rules deny everything).
- [x] **Step 3:** Write `firestore.rules`: a `match /users/{uid}` block with a nested `match /{document=**}`, both `allow read, write: if request.auth != null && request.auth.uid == uid;`
- [x] **Step 4:** Run `npm run test:emulator`. Expected: all PASS.
- [x] **Step 5:** Commit: `add Firestore rules with owner-only access`.

---

### Task 5: Email + password sign-in, sign-up and the auth gate

**Files:**
- Create: `src/features/auth/authErrors.ts`, `authService.ts`, `useAuth.ts`, `src/features/profile/userProfile.ts`, `app/sign-in.tsx`, `app/sign-up.tsx`
- Modify: `app/_layout.tsx`
- Test: `__tests__/authErrors.test.ts`, `__tests__/signIn.test.tsx`, `__tests__/authGate.test.tsx`, `tests/emulator/userProfile.test.ts`

**Interfaces:**
- Consumes: `auth`, `db` (Task 3).
- Produces:
  - `mapAuthError(code: string): string`
  - `signUp(email: string, password: string, displayName: string): Promise<User>` (creates the account, sets `displayName`, calls `ensureUserProfile`)
  - `signIn(email: string, password: string): Promise<User>`, `signOutUser(): Promise<void>`, `sendReset(email: string): Promise<void>`
  - `useAuth(): { user: User | null; loading: boolean }`
  - `ensureUserProfile(db: Firestore, uid: string, displayName: string): Promise<void>` creates `users/{uid}` as `{ displayName, totalXp: 0, level: 1, unlocks: [] }` only if it doesn't exist (transaction). *(Starting at level 1 is my call.)*

- [x] **Step 1: Write the failing test** `authErrors.test.ts`. Use `it.each` over this exact copy:
  | code | message |
  |---|---|
  | `auth/invalid-credential`, `auth/wrong-password`, `auth/user-not-found` | `That email and password don't match.` |
  | `auth/email-already-in-use` | `There's already an account with that email. Try signing in.` |
  | `auth/weak-password` | `Use at least 6 characters for your password.` |
  | `auth/invalid-email` | `That doesn't look like an email address.` |
  | `auth/network-request-failed` | `Can't reach the internet right now. Try again when you're online.` |
  | `auth/too-many-requests` | `Too many tries. Wait a minute and try again.` |
  | anything else | `Something went wrong. Try again.` |
- [x] **Step 2:** Run `npm test -- authErrors`. Expected: FAIL. Implement `mapAuthError`. Run again. Expected: PASS.
- [x] **Step 3: Write the failing emulator tests** `userProfile.test.ts`: `creates the profile with starting values`, and `does not overwrite an existing profile` (seed `{ totalXp: 450, unlocks: ["plant-s"] }`, call `ensureUserProfile`, values unchanged).
- [x] **Step 4:** Run `npm run test:emulator`. Expected: FAIL. Implement `ensureUserProfile` and the four `authService` functions. Run again. Expected: PASS.
- [x] **Step 5: Write the failing component tests** (mock `authService` and `useAuth`):
  - `signIn.test.tsx`: `shows the mapped message when sign-in fails` (rejects with `{ code: "auth/invalid-credential" }` → text `That email and password don't match.`); `disables the button while signing in`; `"Forgot password?" sends a reset for the typed email and confirms` with the text `Check your email for a reset link.`
  - `authGate.test.tsx`: signed out → `/sign-in` shown; signed in → home shown; `loading` → neither (blank splash view).
- [x] **Step 6:** Run `npm test`. Expected: FAIL. Implement the screens and the gate in `app/_layout.tsx` (Expo Router `<Redirect>` based on `useAuth`). Sign-up asks for name, email and password; sign-in has a link to sign-up. Run again. Expected: PASS.
- [x] **Step 7:** Manually, with `EXPO_PUBLIC_USE_EMULATORS=1 npx expo start --web` and `firebase emulators:start`: sign up, refresh the page (still signed in), sign out, sign in.
- [x] **Step 8:** Commit: `add email/password auth with profile creation`.

---

### Task 6: Placeholder home screen for the phone check

**Files:**
- Create: `src/lib/displayMode.ts`
- Modify: `app/index.tsx`
- Test: `__tests__/displayMode.test.ts`, `__tests__/home.test.tsx`

**Interfaces:**
- Produces: `isStandalone(win?: { matchMedia?: (q: string) => { matches: boolean }; navigator?: { standalone?: boolean } }): boolean`. Returns `true` if `(display-mode: standalone)` matches or `navigator.standalone === true`, and `false` when `win` is undefined (native or server render).

- [x] **Step 1: Write the failing tests:** `displayMode.test.ts` covers media-query true, `navigator.standalone` true, both false, and `undefined` → false. `home.test.tsx` checks that the screen shows `Signed in as <displayName>`, a mode line (`Opened from home screen` / `Opened in browser`), the build time from `EXPO_PUBLIC_BUILD_TIME`, and that a `Sign out` button calls `signOutUser`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL. Implement. Run again. Expected: PASS.
- [x] **Step 3:** Commit: `add signed-in check screen`.

---

### Task 7: Deploy to Firebase Hosting with update-friendly caching

**Files:**
- Modify: `firebase.json`, `package.json`
- Test: `__tests__/hostingConfig.test.ts`

**Interfaces:**
- Produces: `npm run deploy` (exports and deploys hosting + Firestore rules).

- [x] **Step 1: Write the failing test** `hostingConfig.test.ts` reads `firebase.json` and asserts:
  - `hosting.public === "dist"`
  - a header rule matching `**/*.html` and one matching `/manifest.json`, each with `Cache-Control: no-cache`
  - a header rule for `/_expo/static/**` with `Cache-Control: public, max-age=31536000, immutable`
  - `firestore.rules === "firestore.rules"`
- [x] **Step 2:** Run `npm test -- hostingConfig`. Expected: FAIL. Edit `firebase.json`. Run again. Expected: PASS.
- [x] **Step 3:** Add scripts: `"predeploy": "EXPO_PUBLIC_BUILD_TIME=$(date -u +%FT%TZ) expo export -p web"`, `"deploy": "npm run predeploy && firebase deploy --only hosting,firestore:rules"`.
- [x] **Step 4:** Run `npm run deploy`. Expected: a Hosting URL ending in `.web.app`. Run `curl -sI https://<project>.web.app/ | grep -i cache-control`. Expected: `no-cache`.
- [x] **Step 5:** Commit: `deploy to Firebase Hosting`.

---

### Task 8: Real-iPhone check (manual, the point of this milestone)

Record each result (pass/fail + iOS version) in a "Milestone 1 results" section at the bottom of this plan.

- [x] 1. In Safari, open the `.web.app` URL, then Share → **Add to Home Screen**. The icon is labeled **Overbooked**.
- [x] 2. Open it from the icon. No Safari address bar; home screen shows `Opened from home screen`.
- [x] 3. Sign up inside the installed app. The home screen shows `Signed in as <name>`.
- [x] 4. Swipe the app away in the app switcher, reopen it from the icon. **Still signed in.** *(The key risk.)*
- [x] 5. Restart the phone, reopen. Still signed in.
- [x] 6. Sign out, then "Forgot password?". The email link opens in Safari; set a new password there. Back in the installed app, sign in with the new password. Works.
- [x] 7. Run `npm run deploy` again. Close and reopen the installed app. The build time on the home screen changes. *(If it takes two launches, note it; that's acceptable.)*
- [x] 8. In the Firebase console, `users/{uid}` exists with `totalXp: 0`, `level: 1`, `unlocks: []`.

**If step 4 or 5 fails:** stop and bring the result back before milestone 2. The fallback to discuss is anonymous sign-in plus an optional "link email" step, but only once the failure is understood.

**When all pass:** mark milestone 1 done in `claude/technical-plan.md` (the Auth row and decision log were already updated on approval).

---

## Milestone 1 results
Checked 2026-12-15 on a real iPhone against https://overbooked-1924c.web.app (iOS version not recorded).

| Step | Check | Result |
|---|---|---|
| 1 | Add to Home Screen, icon labeled Overbooked | Pass |
| 2 | Opens full-screen, "Opened from home screen" | Pass |
| 3 | Sign up in the installed app, "Signed in as <name>" | Pass |
| 4 | Swipe away and reopen: still signed in | Pass |
| 5 | Restart the phone and reopen: still signed in | Pass |
| 6 | Password reset via Safari, sign in with the new password | Pass |
| 7 | Redeploy: build time changes on next launch | Pass |
| 8 | `users/{uid}` has totalXp 0, level 1, unlocks [] | Pass |
