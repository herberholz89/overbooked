# Overbooked

A cozy virtual bookshelf that fills up as you finish books. It's a web app you install to your iPhone's home screen, with one shelf for each year.

Nothing in it rushes you: no page tracking, no daily logging, no reminders. The only thing that earns XP is finishing a book.

## What it does

- **Add books** by searching Google Books and Open Library, or by hand. Print, ebook and audiobook all count the same.
- **A shelf for every year.** Spines are thicker for longer books, and the one book you're reading stands face out. Past years stay editable.
- **Arrange it.** Hold and drag books and decorations, and double-tap a book to lay it flat. Books stack, and a decoration can sit on top.
- **Earn rewards.** Finished books give XP, and every third book in a year gives a bonus. Levels 1 to 15 each unlock a decoration, which you can place as often as you like, in three sizes.
- **Works offline.** The app opens and your books can be edited with no connection. Searching and arranging need one.
- **Keep a copy.** Download my books, on Profile, saves your books, shelves and decorations to a file. It needs a connection.

## Install it on an iPhone

Open the site in Safari, then Share → Add to Home Screen. New versions show up on the next launch.

## Built with

[Expo](https://expo.dev) (Expo Router, React Native for Web) and TypeScript, with Firebase Auth, Cloud Firestore and Firebase Hosting on the free plan. A Workbox service worker keeps the app's files for offline use.

## Run it locally

You need Node 22.13 or later, the [Firebase CLI](https://firebase.google.com/docs/cli), and Java for the Firestore emulator.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy the settings file, then fill in `.env` from the Firebase console. Set `EXPO_PUBLIC_USE_EMULATORS=1` to work against local data instead of the real database.

   ```bash
   cp .env.example .env
   ```

3. Start the emulators:

   ```bash
   firebase emulators:start --only auth,firestore
   ```

4. In another terminal, start the app at http://localhost:8081:

   ```bash
   npm run web
   ```

The Google Books key is optional. Without it, search uses Open Library only.

## Commands

| Command | What it does |
|---|---|
| `npm run web` | Starts the app for development |
| `npm test` | Unit and screen tests |
| `npm run test:emulator` | Database and security rule tests, in the Firebase emulators |
| `npm run typecheck` | TypeScript checks |
| `npm run lint` | Lint |
| `npm run build:web` | Builds the site and its service worker into `dist/` |
| `npm run preview:offline` | Builds and serves the site locally, to try it offline (keep the emulators from step 3 running) |
| `npm run deploy` | Builds, then deploys the site and Firestore rules to the live project |

## Where things are

```
src/app/         Screens (every file is a route)
src/features/    Auth, books, search, shelf, rewards and profile
src/components/  Shared pieces, such as covers and the date field
src/theme/       Room colors, fonts and startup images
src/lib/         Firebase setup, app updates and network checks
assets/          Decoration and brand art
__tests__/       Unit and screen tests
tests/emulator/  Tests that run against the Firebase emulators
claude/          Technical plan, milestone plans and design specs
```

The [technical plan](claude/technical-plan.md) covers how the shelf, XP and data model work and what's planned next. The [decisions log](claude/decisions.md) has the reasons behind them.
