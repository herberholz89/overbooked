# Overbooked

A gamified yearly bookshelf, built with Expo (web first, native later) and Firebase, installed to the iPhone home screen as a PWA.

## Project docs
Read the technical plan before planning or changing anything:

@claude/technical-plan.md

Read these when they apply:
- `claude/decisions.md`: the decisions log, with the reason behind each choice. Read it before changing how something already works, or proposing something that may have been decided or dropped before.
- `claude/plans/`: one plan per milestone (1–7, all done), each with its test, review and iPhone results.
- `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md`: design for the reading-now book, set-aside books and custom names.

## Workflow (Superpowers)
- Save specs to `claude/specs/` and plans to `claude/plans/`, not `docs/superpowers/`.
- Work on a branch per feature. Don't start building until I say go.
- Default to native execution (superpowers:executing-plans), then one whole-branch review.
- Small fixes don't need a full plan, but do need a regression test.

## Working style
- During brainstorming and planning, challenge requirements that seem wrong or overbuilt, even if I've already specified them. Say what you'd cut.
- Don't add a dependency without saying why existing packages won't do. Get my OK first.

## Keeping docs current
These files are the working copies. When a decision changes, update the technical plan and add a dated line to `claude/decisions.md` in the same commit as the code.

## Working with Expo (from the template's AGENTS.md)
- Expo ships breaking changes every SDK. Check the `expo` major version in `package.json` and read the matching docs (`https://docs.expo.dev/versions/v<major>.0.0/`, index at https://docs.expo.dev/llms.txt) before writing code against an Expo or React Native API.
- Add packages with `npx expo install <package>` (dev-only: `npx expo install <package> -- --save-dev`, then check it landed in `devDependencies`).
- Routes live in `src/app/`; every file there is a screen. Keep non-route code in `src/` outside `app/`. Import from `@/…`.
- `ios/` and `android/` are generated; never edit them by hand.
- Tests: React Native Testing Library 14 has async APIs (`await render(...)`, `await fireEvent...`). TypeScript 6 needs test types listed in `tsconfig.json` `types`.
- Before calling a task done: `npm test`, `npm run typecheck`, `npx expo lint`. If Firestore rules, stores or the data model changed, also run `npm run test:emulator` (`npm test` skips `tests/emulator/`).
- Changes that could look different on an iPhone (clock area, screen edges, keyboard, screen sizes) also get checked in the iOS Simulator before deploying, installed to its Home Screen from `http://localhost:8081` with the emulators running. A desktop browser doesn't show iOS's blur or the short page. The simulator doesn't show everything: iOS 27.3 there never tinted the area behind the clock with the page background, as the phone does.
