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
- Map poster: `brand/leonida-map.jpg` is the master; `npm run poster-tiles` cuts it into the WebP tiles of `map.ts`
  `POSTER_TILES` (`src/ui/poster-tiles/`), drawn by `PosterTiles.svelte`. A step's mini-map (`RegionMap.svelte`)
  loads only the tiles its crop touches (a few MB decoded instead of the whole poster's 43); the Map tab lays out all.
- Look: a scratch-off ticket book on night stock (DESIGN.md). Spoilers are foil a thumb rubs off (`Foil.svelte`,
  `foilScratch.ts`); guide text always renders through `Rich.svelte`.
- Base tests adapted to this app: `test/stage.js` (the celebration's scene), `test/build.js` (offline Checklists, a
  chapter screen across a deploy), `test/motion.js` (edge swipe on a chapter). Re-adapt them after `npm run sync-base`.
- Kit and test fixes made here that belong in the base repo (send them upstream, or `npm run sync-base` undoes them):
  `ToastHost.svelte` transitions are `|global` (a first toast never animated); `Sheet.svelte` grabber and head are
  `flex: none` (a tall body squashed them); `crawl.js` `settle()` waits one rendered frame before trusting quiet; `Screen.svelte` `.largeTitle` is `text-wrap: balance` (a long title left one word alone); `Sheet.svelte`
  `holdFocusWhileOpen` (a modal sheet focuses its title, makes the page behind inert, returns focus to its opener);
  `storage.ts` asks `navigator.storage.persist()` once on the first save (saves could be evicted);
  `HomeScreenGuide.svelte` `aim()` returns when `screen` is gone (a timer after closing threw on `isConnected`);
  `ToastHost.svelte` names the toast `toast` and drops its old picture, so a screen change no longer slides it along
  (an outgoing toast gives the name up); `kit.css` cross fade (`data-navigation='fade'`) keeps the old screen opaque
  and fades only the new one in, in `--duration-fast` (fading both dimmed the screen mid-way; a longer fade left the
  old screen reading through); `index.html` drops `maximum-scale` (pinch zoom on, WCAG 1.4.4; fields are 16px or more,
  so iOS never zooms into one by itself); `conventions.js` fails a raw font size (px, pt, rem) or radius outside
  `theme.css` (the Add to Home Screen guide's miniature iOS and `kit.css`'s field floor aside); `Sheet.svelte` grabber
  radius is `var(--radius-pill, 999px)` (a starter theme needs `--radius-pill` or the fallback holds); `navigation.svelte.ts`
  `push` returns its View Transition and `motion.ts` `EASE.screen` reads `--ease-screen` (a caller retimes a shared
  element's flight, `landTitleBeforeItsPage`); `mobile.js` fails a field under 16px (a component's own `font:` beat
  `kit.css`'s floor and iOS zoomed in); `Sheet.svelte` reads the panel's height once when a grabber pull starts
  (read on every move, right after the transform write, it forced a style recalc a frame); `cloud.svelte.ts`
  `startCloudSync` ignores the real Firebase config in the test build (`--mode test`), so only a test's stand-in
  signs in, and `test/build.js` (the production bundle) gives its pages the stand-in (with a real config, sign-in's
  iframe held the page's load event and `page.goto` timed out); `app.js`
  `waitForStillness` also waits for a lazy sheet to load (before its entrance starts nothing runs, and mobile.js
  measured a sheet still below the screen); `storage.ts`, `update.ts` and `cloud.svelte.ts` carry device saves, the
  offline cache and account documents over a slug rename (`app.config.ts` `formerSlug`, `test/formerSlug.js`).
- Motion helpers of this app: `glideOnReflow.ts` (blocks pushed by a resize slide instead of jumping), `unfold.ts`,
  `openStepFromTitle` in `transitionNames.ts` (a title gets its morph name only when tapped, and only where
  `view-transition-class` clips the morph: StepScreen.svelte's `step-title` class; its rise or drop lands by half-way
  while it keeps sideways pace with the page, so it never prints over the new ticket), and
  `keepGoingIntoUpNextTicket` there too (the celebration's Keep going grows into the Route tab's Up next ticket).
