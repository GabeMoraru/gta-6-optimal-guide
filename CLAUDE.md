# Notes for agents

@CLAUDE-KIT.md

The base's conventions are above (CLAUDE-KIT.md, shared by every app made from the base). This file is the app's own:
what it is, its rules and its exceptions. Product and look: PRODUCT.md, DESIGN.md. Commands and layout: README.md.

## This app: Leonida Route

The optimal, spoiler-safe GTA 6 route as an iPhone Home Screen app, for the owner, friends and family. It replaces the
Mac folder guide one level up (../index.html and its data scripts), which stays as it was.

- Data: `src/model/data/*.json` (route, approaches, positions, street views, collectibles, trophies, spoilers, story),
  converted from the Mac guide plus researched Prologue to Chapter 2. One entry per line, Prettier-ignored. Step ids are
  stable: saved progress and the Mac guide's backups (progress.json) map by id. Edit the JSON by hand, keep ids.
- Model (pure): `guide.ts` (steps in play order, chapters), `story.ts` (story pointer, passed/closed, missables, points
  of no return, next up), `planner.ts`, `text.ts` (bullets, spoiler runs), `map.ts` (poster math), `money.ts`,
  `progress.ts` (saved shapes and their normalize, backups), `storyArc.ts`; lazy chunks `collectibles.ts`,
  `streetviews.ts` (loaded by `app/lazyData.svelte.ts`).
- State: `app/progress.svelte.ts`: two `persisted()` documents, progress and preferences, and the changes a tap makes.
  Finishing a chapter's last mission pushes the celebration (`ChapterDoneScreen.svelte`, the `ticketRain.ts` scene).
- Navigation: `app/navigation.svelte.ts`: the stack's root is a tab (`TabBar.svelte`: Route, Map, Checklists, Story);
  switching tabs resets the stack (cross-fade), the current tab pops to its root.
- Look: a scratch-off ticket book on night stock (DESIGN.md). Spoilers are foil a thumb rubs off (`Foil.svelte`,
  `foilScratch.ts`); guide text always renders through `Rich.svelte`.
- Base tests adapted to this app: `test/stage.js` (the celebration's scene), `test/build.js` (offline Checklists, a
  chapter screen across a deploy), `test/motion.js` (edge swipe on a chapter). Re-adapt them after `npm run sync-base`.
- Kit and test fixes made here that belong in the base repo (send them upstream, or `npm run sync-base` undoes them):
  `ToastHost.svelte` transitions are `|global` (a first toast never animated); `Sheet.svelte` grabber and head are
  `flex: none` (a tall body squashed them); `crawl.js` `settle()` waits one rendered frame before trusting quiet.
- Motion helpers of this app: `glideOnReflow.ts` (blocks pushed by a resize slide instead of jumping), `unfold.ts`,
  `openStepFromTitle` in `transitionNames.ts` (a title gets its morph name only when tapped).
