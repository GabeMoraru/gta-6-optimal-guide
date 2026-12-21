# Leonida Route

<!-- impeccable:product-schema 1 -->

<!-- Written unattended on 2026-12-21 from the owner's brief and the existing Mac guide (../index.html, ../app.js,
     ../*.js data). Lines marked (inferred) were not confirmed by the owner yet. -->

## Platform

web

## Users

- The owner and friends/family playing GTA 6 (PS5) through the story, mostly one sitting at a time over many days.
- The scene: on the couch, controller in hand, phone beside them, a dark room lit by the TV (inferred). They glance
  at the phone between missions, often with one thumb, and want the answer in a second or two.
- They come back after days away and need to know where they left off without remembering anything.

## Product Purpose

The optimal route through GTA 6's story, from the first mission to the ending: what to do next, what to do before it
becomes missable, which choices matter (Professional/Hardened, relationship, money for the best ending), and how to
play each mission well. Collectibles, trophies, gang robberies and money tracking ride alongside. Success: a player
finishes the story with nothing missed, gets the best ending, and never has a story beat spoiled by the guide.

## Positioning

Not a wiki and not a map dump: one ordered route with progress, missable warnings before each point of no return,
and a spoiler shield that hides outcomes but never instructions. Every fact carries its sources.

## Capabilities and Constraints

- The route: every story mission and the side content worth doing, in order, grouped by chapter, with where to go,
  what to bring, tips, rewards, what becomes missable, tactical approaches, map pin and street-level view.
- Progress per player per device: done steps, current story step, resume after days away.
- Missables and points of no return: a checklist before each one.
- Collectibles (sets with totals, found counts), trophies (55), gang operations, money (savings/checking for the
  best-ending $2M), and a session planner ("I have 45 minutes as Lucia").
- Spoiler shield: story outcomes blurred until tapped, or all shown via a setting.
- Map: the official Leonida poster with calibrated pins; street crops from the game map.
- Saves: device only (persisted()); optional Google sync if the owner turns Firebase on (BACKEND.md). Old Mac guide
  progress (progress.json, localStorage `gta6-route-v1`) can be imported; route entry ids stay stable so it maps.
- Offline after first launch. Every tap that changes the screen animates; test/taps.js enforces it.
- Content is compiled from public guides (PowerPyx, VGC, KeenGamer, GTA Boss, vice-city.app and others) with links;
  map imagery © Rockstar Games.

## Brand Commitments

- Name: Leonida Route (inferred from the Mac guide's "Leonida route.html").
- Voice: terse and concrete; bullets and numbered steps, never walls of text; few quiet controls (one search, one
  filter menu) rather than many chips (owner's stated preference).

## Evidence on Hand

- Route data, approaches, gang ops, positions, street views, collectibles, trophies, spoilers: ../*.js (Ch3 onward),
  plus researched prologue–Ch2 data.
- Map poster ../leonida-map.jpg; 288 street crops ../maps/*.webp.

## Product Principles

- The next step is always one glance away.
- Warn before it's gone: missables lead, everything else follows.
- Instructions visible, outcomes hidden.
- One thumb, dark room: big targets, calm contrast, no glare.
