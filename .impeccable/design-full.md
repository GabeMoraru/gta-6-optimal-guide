---
name: Leonida Route
description: The spoiler-safe GTA 6 route as a scratch-off ticket book printed on night stock.
colors:
  stock: '#0a1214'
  stock-surface: '#101b1e'
  stock-raised: '#172528'
  stock-pressed: '#1f3135'
  print-text: '#eef4ee'
  print-muted: '#9db1ab'
  print-faint: '#80948b'
  sun-yellow: '#ffd23f'
  on-sun-yellow: '#1d1600'
  flamingo-coral: '#ff6b5e'
  lime: '#a6e34b'
  on-lime: '#142000'
  jason-orange: '#ff9a3c'
  lucia-cyan: '#4fd3e8'
  secret-violet: '#c39bff'
  money-mint: '#7be0a0'
  chapter-teal: '#19b394'
  chapter-sky: '#3fa7ff'
  chapter-pink: '#ff4fa3'
  chapter-orange: '#ff8f2e'
  chapter-violet: '#9b6bff'
  chapter-extra-gold: '#d9c27a'
  foil-light: '#eef2f3'
  foil-mid: '#b9c3c6'
  foil-shadow: '#7d888c'
typography:
  large-title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 42px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 0.01em
  ticket:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 40px
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: 0.01em
  title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 26px
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: 0.01em
  serial:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 15px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.02em
    fontFeature: tnum
  display-5xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 64px
    fontWeight: 900
    lineHeight: 0.85
  display-4xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 52px
    fontWeight: 900
    lineHeight: 0.92
  display-2xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 34px
    fontWeight: 900
    lineHeight: 1
  display-l:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 22px
    fontWeight: 800
    lineHeight: 1.02
  display-m:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 17px
    fontWeight: 800
    lineHeight: 1
  display-xs:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1
  headline:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.42
  callout:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.38
  footnote:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.35
  caption:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  2xs: 2px
  xs: 4px
  small: 8px
  medium: 12px
  large: 18px
  sheet: 28px
  pill: 999px
spacing:
  space-1: 4px
  space-2: 8px
  space-3: 12px
  space-4: 16px
  space-5: 20px
  space-6: 24px
  space-8: 32px
components:
  button:
    backgroundColor: '{colors.stock-raised}'
    textColor: '{colors.print-text}'
    typography: '{typography.headline}'
    rounded: '{rounded.medium}'
    padding: 0 20px
    height: 50px
  button-pressed:
    backgroundColor: '{colors.stock-pressed}'
  button-primary:
    backgroundColor: '{colors.sun-yellow}'
    textColor: '{colors.on-sun-yellow}'
    typography: '{typography.headline}'
    rounded: '{rounded.medium}'
    height: 50px
  ticket:
    backgroundColor: '{colors.stock-surface}'
    rounded: '{rounded.large}'
  tag:
    textColor: '{colors.print-muted}'
    typography: '{typography.caption}'
    rounded: '{rounded.xs}'
    padding: 0 7px
    height: 20px
  tag-missable:
    textColor: '{colors.flamingo-coral}'
  tag-done:
    textColor: '{colors.lime}'
  field:
    backgroundColor: '{colors.stock-raised}'
    textColor: '{colors.print-text}'
    rounded: '{rounded.medium}'
    padding: 12px 16px
    height: 52px
---

# Design System: Leonida Route

The look lives in `src/styles/theme.css` as tokens; components read tokens only (`test/conventions.js` fails a raw curve
outside it). Shared component looks are in `src/styles/components.css`; one-off styles stay in their component. This
file says what each token is for. `app.config.ts` repeats the stock and the accent (`backgroundColor`, `accentColor`)
for the launch screen and first paint: keep them in step.

## Overview

**Creative North Star: "The Scratch-off Ticket Book"**

The route is a book of Florida Lottery scratchers printed on night stock. Each mission is a play spot on a ticket; what
the game has not shown yet stays under silver foil a thumb rubs away (`Foil.svelte`, `foilScratch.ts`). The stock is an
inked teal-black paper in three layers; saturated process inks print on it, and every ink has one job. Security print
(guilloche) and perforation rows are the ticket's own furniture, used where a real ticket has them.

Color commits at region scale: a chapter owns one flat ink across its stub and its ticket band (`chapterInk`), rather
than scattering accents. Only the current step carries full ink; everything else rests in muted print. Rows are fixed
furniture: the same columns in the same place, only the contents change.

**Key Characteristics:**

- Dark teal-black stock, always dark (white status-bar text).
- One job per ink: yellow now, coral missable, lime done, orange Jason, cyan Lucia.
- Condensed upper-case display type for ticket titles and serial numerals; system SF for reading.
- Guilloche bands, perforation rows and a rubber stamp as the world's own devices.
- Silver foil only where something is hidden.

## Colors

Process inks on night stock: a quiet three-layer ground so a few saturated inks can each mean one thing.

### Primary

- **Sun Yellow** (#ffd23f, `--color-accent`): the current step and the one main action per view (Mark done), the tab
  bar's ink bar, focus rings, link buttons, selection. Text on it is `--color-on-accent` (#1d1600). Pressed:
  `--color-accent-strong` (80% yellow, 20% black).

### Secondary

- **Flamingo Coral** (#ff6b5e, `--color-missable`, also `--color-danger`): missable, the point of no return,
  destructive actions. The missables strip on Route is a full coral field.
- **Lime** (#a6e34b, `--color-success`): done, found, earned; the check box fill, the DONE and COMPLETE stamps, the
  default meter ink. Text on it is `--color-on-success`.

### Tertiary

- **Who plays it:** Jason Orange (#ff9a3c, `--color-jason`, also `--color-warm`), Lucia Cyan (#4fd3e8,
  `--color-lucia`); both split half and half.
- **Kinds of step:** Secret Violet (#c39bff, `--color-secret`), Money Mint (#7be0a0, `--color-money`).
- **Chapter fields** (`--ink-chapter-0` to `--ink-chapter-5`, `--ink-chapter-extra`): Prologue and Chapter 1 teal
  (#19b394), 2 sky (#3fa7ff), 3 pink (#ff4fa3), 4 orange (#ff8f2e), 5 violet (#9b6bff); post-game and any-time steps
  gold (#d9c27a). Used at region scale only, through a component's `--ink`.
- **Silver Foil** (`--foil-light`, `--foil-mid`, `--foil-shadow`): the scratch layer, painted with a pressed grain.

### Neutral

- **Stock** (#0a1214, `--color-background`): the page and launch screen.
- **Surface** (#101b1e, `--color-surface`): tickets, grouped lists, cards. **Raised** (#172528,
  `--color-surface-raised`): buttons, fields, segmented controls. **Pressed** (#1f3135, `--color-surface-pressed`): the
  `:active` state.
- **Print** text: `--color-text` (#eef4ee), `--color-text-muted` (#9db1ab, secondary and resting rows),
  `--color-text-faint` (#80948b, the quietest legible print: tab labels, serials, counts, section labels, chevrons,
  placeholders, done rows; 5.5:1 on surface, 4.9:1 on raised, so never below 4.5:1 at rest).
- **Lines:** `--color-line` (pale mint at 10%) hairlines between rows; `--color-line-strong` (20%) tag and check
  outlines. `--color-scrim` dims behind sheets.

### Named Rules

**The One Job Rule.** Each process ink means one thing; a color used for decoration where it does not carry its meaning is wrong.

**The Full Ink Rule.** Only the current step and the one main action print in full ink; other rows stay in muted print.

**The Foil Rule.** Silver foil appears only over something hidden; never as a decorative metallic.

## Typography

**Display Font:** Big Shoulders Display (self-hosted, variable 100 to 900), falling back to Arial Narrow: the condensed
poster face of a scratcher's game name. Always upper case in titles.

**Body Font:** SF Pro (`-apple-system`, `system-ui`): native, no download, for everything read rather than glanced at.

### Hierarchy

- **Large Title** (900, 42px, 1, `--font-large-title`): a tab's title, mixed case ("Leonida Route").
- **Ticket** (900, 40px, 0.94, `--font-ticket`): the Up next mission title and the step screen's title, upper case,
  balanced (the same size at both ends of the title's morph).
- **Title** (800, 26px, 1.02, `--font-title`): card titles, upper case; row titles in a list (chapter stubs, play spots,
  the timeline, fold cards) take it at display-l, 22px.
- **Serial** (800, 15px, 1, `--font-serial`, tabular numerals, tracked 0.02em): counts, step numbers ("No. 064/220"),
  money. Class `.serial`.
- **Headline** (600, 17px, `--font-headline`): button labels, row titles.
- **Body / Callout / Footnote** (400; 17, 15, 13px): reading text; guide bullets are callout.
- **Caption** (600, 12px, `--font-caption`): tags; section labels upper case, tracked `--tracking-caps` (0.08em).

**Display and numeral ramp** (Big Shoulders, `--font-size-display-*`): xs 12 (pin counts, map dots, chips, small
serials), s 15 (serial, band labels, section heads), m 17 (small numerals and labels: the tear label, the Done bar's next
title, money ladder amounts), l 22 (row titles, inline numerals and amounts, the Done bar stamp), xl 26 (title, the step
ticket stamp, play spot counts), 2xl 34 (stub numerals, the Up next and celebration stamps), 3xl 40 (ticket, big counts),
4xl 52 (the celebration's chapter title), 5xl 64 (the Checklists tally). A size off this ramp is a new role: add it here
and in `theme.css`, never in a component.

**Text ramp** (SF, `--font-size-*`): caption 12, footnote 13, callout 15, body 17 (headline is body at 600).

Every size is a rem token (1rem = 16px at the default text size), so text zoom scales the whole ramp; components read the
tokens and never write a px font size (`test/conventions.js`). Type does not follow iOS's own Text Size
(`-apple-system-body`): CSS cannot cap it, and at the accessibility sizes the fixed ticket furniture (58px stubs, the
Done bar, map pins) would break. Pinch zoom stays on (no `maximum-scale`), so fields stay at 16px or more: iOS zooms into
a smaller one by itself.

## Layout

iPhone only, one column. `--page-gutter` 16px; a 4px spacing grid (`--space-1` to `--space-8`). Tap targets are at
least 44px (`--tap-min`); buttons 50px, list rows and fields 52px. A frosted bottom tab bar (`--tab-bar-height` 56px:
Route, Map, Checklists, Story); every screen's foot clears it (`--bottom-clear`). Sections open with a `.sectionLabel`
(24px above, 8px below), the iOS grouped-list header in print ink.

## Elevation & Depth

Mostly flat tonal layering on the three stock layers. Two shadows, each with a faint top highlight:

- `--shadow-raised` (inset 1px highlight at 5%, 0 12px 28px -14px black at 80%): tickets, the checked segment.
- `--shadow-floating` (inset highlight at 8%, 0 18px 40px -10px black at 80%): toasts and floating cards.

The tab bar is the one glass surface (stock at 78%, `blur(20px) saturate(1.4)`).

## Shapes

Tickets have small radii; sheets keep iOS's. `--radius-2xs` 2px (tiny marks: bullets, swatches, ink bars, map
marks), `--radius-xs` 4px (chips, tags, numbered bullets, stamps, inline code, skeleton bars), `--radius-small` 8px
(check boxes, segments), `--radius-medium` 12px (buttons, fields, grouped lists), `--radius-large` 18px (tickets),
`--radius-sheet` 28px, `--radius-pill` (capsules: switches, round-ended buttons, badges, meters); a circle is 50%. A
segmented track is its segment's radius plus its 2px padding, so the corners stay concentric. Plain bullets are small
rotated squares. Radii are tokens only (`test/conventions.js`). Borders are inset hairlines (`box-shadow: inset 0 0 0 1px`), not
CSS borders. Perforation (`--perforation`, `.perforation`): a 6px row of punched dots in stock color between stubs.

## Components

- **Buttons** (`.button`): full width, raised stock, headline type, 50px, radius medium; `:active` scales to 0.97 on
  pressed stock; disabled at 40% opacity. `.primary` is sun yellow, one per view. `.danger` keeps raised stock with
  coral text.
- **Ticket** (`.ticket`): surface stock, radius large, `--shadow-raised`, clipped. Its band is `.guilloche`: two crossed
  repeating radial line patterns in the chapter `--ink` over a 22% ink wash, holding the chapter name (display 15px,
  upper case, tracked) and the serial step number. The Up next ticket (`UpNextTicket.svelte`) adds the mission title,
  who chip, where line and Mark done.
- **Stamp** (`.stampInk`, each stamp sets its own size and place): marking done slams a lime DONE stamp (display 900, 34px, double 3px lime rule, worn by a radial mask) and
  tears the ticket off; a finished chapter is stamped COMPLETE while stubs rain down (`ticketRain.ts`).
- **Who chip** (`.who`): 20px, radius xs, display 800 12px upper case, stock-color text on the player's ink.
- **Tag** (`.tag`): 20px quiet pill with an inset hairline; `.missable` coral outline (closes later), `.urgent` solid coral
  (missable this mission, or the next point of no return: the most urgent prints loudest), `.done` lime outline.
- **Check** (`.check`): 44px target, 26px box, radius 8px; checked fills lime and draws the tick on.
- **Grouped lists** (`.group`, `.groupRow`, `.groupLabel`): iOS settings style on surface stock, hairlines between rows.
- **Fields** (`.field`): raised stock, inset hairline; focus is a 2px yellow inset ring.
- **Segmented** (`.segmented`): raised track, the checked segment on pressed stock with `--shadow-raised`.
- **Bullets** (`.bullets`): diamonds for lists; `ol.bullets` prints numbers in 21px muted chips.
- **Meter** (`.meter`): 6px bar, `--meter-ink` (lime by default).
- **Foil:** a canvas of silver foil laid over the hidden words' line boxes; rubbing flakes it away, a tap sweeps it off,
  revealed text sharpens from blur.
- **Done bar** (`StepDoneBar.svelte`): the step screen's one yellow action, 56px, pinned above the tab bar with
  `--shadow-floating` over a stock fade. On the step that is up next it reads "Done", a dotted perforation, then the
  next ticket (serial numerals over its display title) and a chevron; done, it turns lime with DONE as a dark stamp.
- **Tear strip** (`TearStrip.svelte`): stands in for Mark done (on the Up next ticket and the Done bar) on a point of
  no return with missables open. A coral stub (point of no return ink) on a paper of its own, a perforation of holes, a round
  knob and three beckoning chevrons; dragged past 60% it rips off. A tap opens Not yet / Tear off (coral).
- **Point of no return gate** (`PonrGate.svelte`): under the step's ticket, a coral box (20% coral wash, 2px coral
  inset rule) headed in tracked serial caps, the open count in display numerals, and the open missables as rows (three,
  then a quiet "N more"). With none open it calms to a lime hairline: "Nothing left open: safe to go."
- **Way ahead** (`MapWayAhead.svelte`): on the map, a line in Up next's chapter ink cased in stock through the next
  pins in play order, ending at a coral perforated ring on the point of no return.
- **Map key** (Layers drawer, `MapLayersPanel.svelte`): two lines of small swatches with labels: the chapter inks, then
  Up next, Missable and the way to no return.

## Motion

Curves and durations are tokens in `theme.css`: `--ease-out` (a steep deceleration) for arrivals and state changes,
`--ease-in` for exits, `--ease-screen` and `--ease-sheet` for screens and sheets; `--duration-fast` 150ms, `--duration-base`
260ms, `--duration-slow` 460ms, `--duration-screen` 420ms. Per-frame motion is transform and opacity only (the tab ink,
meters, the tear knob).

- **The stamp is the one deliberate bounce.** `stampLands.ts` slams the DONE stamp down from 2.4× and faint, overshoots
  to 0.94 and settles at its tilt; then what it struck dips 3px and comes back. `--ease-stamp` is that overshoot as a
  curve. `--ease-spring` is kept for physical snaps (a switch knob, a map pin, a reordered spot), never for indicators:
  the tab ink slides on `--ease-out`.
- **Continuity:** a push slides the new screen in; a tab switch fades the new screen in over the old one. A tapped title
  (a row's, the Up next ticket's, the Done bar's next ticket) morphs into the step screen's title, clipped to its box,
  its words swapped in 110ms. Keep going grows into the Up next ticket. The toast and the tab bar hold still, live,
  while the screen changes under them.
- **The tear** follows the thumb, springs back with the release's speed, and rips off fast before the stub falls. Its
  chevrons beckon three times as it shows, then rest.
- **The map** flies to Up next, then inks the way ahead out from it.
- **Reduced motion:** nothing moves. Screen changes are a 150ms fade of the new screen over the old; the stamp fades in;
  the way ahead fades in; the tear is a tap and a confirm.

## Do's and Don'ts

### Do:

- **Do** read every color, radius, shadow and curve from `theme.css`; set a chapter's ink through `chapterInk`.
- **Do** keep one sun-yellow action per view.
- **Do** set ticket titles in display type, upper case, balanced; counts and step numbers in serial numerals.
- **Do** commit chapter color at region scale (stub, band), flat.
- **Do** keep every interactive target at 44px or more and use `:active`, never hover.

### Don't:

- **Don't** use foil, or a metallic gradient, over anything that is not hidden.
- **Don't** give an ink a second job (coral for decoration, yellow for a secondary action).
- **Don't** print resting rows in full ink; only the current step gets it.
- **Don't** blur spoilers instead of foiling them; blur only shows while foil is clearing.
- **Don't** set reading text in the display face.
