# Overbooked

A gamified yearly bookshelf, built with Expo (web first, native later) and Firebase, installed to the iPhone home screen as a PWA.

## Project docs
Read the technical plan before planning or changing anything:

@claude/technical-plan.md

Read these when they apply:
- `claude/plans/2026-12-22-milestone-7-polish.md`: milestone 7 (done, and the MVP with it), with its simulator, review and iPhone results.
- `claude/plans/2026-12-21-milestone-6-book-detail.md`: milestone 6 (done), with its simulator, review and iPhone results.
- `claude/plans/2026-12-21-milestone-5-arrange.md`: milestone 5 (done), with its simulator, review and iPhone results.
- `claude/plans/2026-12-18-milestone-4-rewards.md`: milestone 4 (done), with its simulator and iPhone results.
- `claude/plans/2026-12-17-milestone-3-shelf.md`: milestone 3 (done), with its iPhone and simulator results.
- `claude/plans/2026-12-17-milestone-2-add-books.md`: milestone 2 (done), with its iPhone results.
- `claude/plans/2026-12-14-milestone-1-scaffold.md`: milestone 1 (done), with its iPhone results.
- `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md`: design for the reading-now book, set-aside books and custom names (milestones 2, 3, 5 and 6).

## Scaffolding into this repo
This folder is already the `overbooked` git repo. Milestone 1, Task 1 says to run `create-expo-app@latest overbooked` and `git init`. Don't do either here: it would nest a second project inside this one. Scaffold into a temporary folder outside the repo, then move the files in, leaving out its `.git` and `node_modules`, and run `npm install` here. Keep this `CLAUDE.md` and the `claude/` folder; if the template has its own `CLAUDE.md`, merge it into this one.

## Keeping docs current
These files are the working copies. When a decision changes, update the technical plan and its decisions log in the same commit as the code.

## Working with Expo (from the template's AGENTS.md)
- Expo ships breaking changes every SDK. Check the `expo` major version in `package.json` and read the matching docs (`https://docs.expo.dev/versions/v<major>.0.0/`, index at https://docs.expo.dev/llms.txt) before writing code against an Expo or React Native API.
- Add packages with `npx expo install <package>` (dev-only: `npx expo install <package> -- --save-dev`, then check it landed in `devDependencies`).
- Routes live in `src/app/`; every file there is a screen. Keep non-route code in `src/` outside `app/`. Import from `@/…`.
- `ios/` and `android/` are generated; never edit them by hand.
- Tests: React Native Testing Library 14 has async APIs (`await render(...)`, `await fireEvent...`). TypeScript 6 needs test types listed in `tsconfig.json` `types`.
- Before calling a task done: `npm test`, `npm run typecheck`, `npx expo lint`.
- Changes that could look different on an iPhone (clock area, screen edges, keyboard, screen sizes) also get checked in the iOS Simulator before deploying, installed to its Home Screen from `http://localhost:8081` with the emulators running. A desktop browser doesn't show iOS's blur or the short page. The simulator doesn't show everything: iOS 27.3 there never tinted the area behind the clock with the page background, as the phone does.
