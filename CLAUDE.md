# Overbooked

A gamified yearly bookshelf, built with Expo (web first, native later) and Firebase, installed to the iPhone home screen as a PWA.

## Project docs
Read the technical plan before planning or changing anything:

@claude/technical-plan.md

Read these when they apply:
- `claude/plans/2026-12-14-milestone-1-scaffold.md`: task-by-task plan for milestone 1, the current milestone. Work through it in order and tick the checkboxes as you go.
- `claude/specs/2026-12-14-currently-reading-and-custom-names-design.md`: design for the reading-now book, set-aside books and custom names (milestones 2, 3, 5 and 6).

## Scaffolding into this repo
This folder is already the `overbooked` git repo. Milestone 1, Task 1 says to run `create-expo-app@latest overbooked` and `git init`. Don't do either here: it would nest a second project inside this one. Scaffold into a temporary folder outside the repo, then move the files in, leaving out its `.git` and `node_modules`, and run `npm install` here. Keep this `CLAUDE.md` and the `claude/` folder; if the template has its own `CLAUDE.md`, merge it into this one.

## Keeping docs current
These files are the working copies. When a decision changes, update the technical plan and its decisions log in the same commit as the code.
