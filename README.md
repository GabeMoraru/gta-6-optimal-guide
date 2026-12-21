# Leonida Route

The optimal, spoiler-safe GTA 6 route on your iPhone: every story mission from the Prologue to the ending, the
missables to grab before each point of no return, how to play each job, collectibles, trophies, gang robberies, money for
the best ending, and a session planner. Progress saves on the phone (and to a Google account if sign-in is set up).

Open <https://gabemoraru.github.io/gta-6-optimal-guide/> in Safari on an iPhone, then Share › Add to Home Screen.
Coming from the Mac guide? Settings › Backup › Import its progress.json.

## What's inside

- **Route**: the next mission as a ticket (Mark done stamps it and the next one rises), missables before the next point
  of no return, chapters with every step in play order.
- **Step**: where to go (street-level map crop and the region), what to bring, the approach, tips, reward, trophies,
  sources. Story outcomes sit under scratch-off foil: rub it with a thumb to see.
- **Map**: the Leonida poster with every step's pin and collectible layers; it flies to whatever you ask it to show.
- **Checklists**: collectible sets, trophies, gang operations. **Story**: spoiler-safe recaps, the best-ending
  tracker, money, a cheat sheet.

Content is compiled from public guides (PowerPyx, VGC, KeenGamer, GTA Boss, vice-city.app, gta.wiki and others; each
step links its sources). Map imagery © Rockstar Games. A fan project, not affiliated with Rockstar Games.

Built on base-ios-web-app: Svelte 5, Vite and TypeScript, three.js for the one 3D moment, optional Firebase sync.

## Development

```sh
npm ci && npm run test:install   # dependencies + Playwright's Chromium
npm run dev                      # dev server (?fresh forgets this app's saves); on an iPhone: http://<mac>.local:5173
npm run check                    # ESLint, Prettier, svelte-check, production build, at once
npm test                         # every test/*.js; one: node test/taps.js
npm run test:quick               # all but the two tap crawlers
npm run assets                   # icons and launch screens from brand/icon.svg and app.config.ts
npm run poster-tiles             # the map poster's WebP tiles from brand/leonida-map.jpg (needs cwebp)
npm run create-app -- --help     # turn a copy of the base into a new app
npm run sync-base                # pull the base's latest kit, tests and CI into an app
python3 scripts/streetviews.py   # map pins + street-view crops for its PLAN steps (--plan, --verify; needs cwebp)
```

| Path                            | What                                                                        |
| ------------------------------- | --------------------------------------------------------------------------- |
| `app.config.ts`                 | the app's identity: name, slug, colors, Firebase config                     |
| `src/main.ts`, `src/App.svelte` | entry and shell (the current screen, sheets, toast)                         |
| `src/model/`                    | the app's rules, pure (Node-testable)                                       |
| `src/app/`                      | state and the changes a tap makes                                           |
| `src/ui/`                       | `screens/`, `sheets/`, `parts/`, `scenes/`                                  |
| `src/kit/`                      | the base: navigation, sheets, motion, stage, saves, backend, offline, guide |
| `src/styles/`                   | the look: `theme.css` tokens, `components.css`                              |
| `brand/`, `public/`             | icon art, map poster master; generated icons, launch screens, the worker    |
| `scripts/`                      | shell plugin, assets, create-app, sync-base, parallel check                 |
| `test/`                         | Playwright and Node suites; `support/` harness, scenes, CI groups           |

Changes land through pull requests: CI runs `npm run check` and the tests in parallel jobs; a passing PR by the owner
merges itself, and the merge publishes CI's build to GitHub Pages (Settings › Pages › Source: GitHub Actions).
Agents: CLAUDE.md (and CLAUDE-KIT.md, which it imports).
