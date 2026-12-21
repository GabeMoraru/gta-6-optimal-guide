---
version: 1
slug: 'src-app-svelte'
primary_target: 'src/App.svelte'
related_targets: []
---

# Surface brief: Leonida Route app (all screens)

- Scope: the whole iPhone Home Screen app (Route, Step, Map, Checklists, Story/Money, sheets). Mode: Operate.
- Audience/job: GTA 6 players (owner, friends, family), couch, dark TV-lit room, phone in one hand; next step at a glance, missables before points of no return, no spoilers.
- Proof: real route data (../data.js etc. plus researched prologue–Ch2), real counts, sources per entry.
- Constraints: base-ios-web-app kit (Svelte 5, View Transitions, sheets, persisted, Stage); 60 fps; offline; few quiet controls (owner); bullets not prose.
- Decision round: run unattended (owner asleep, asked for no approvals); assigned direction built without the decision page. Challengers weighed below.

## Direction contract

THESIS: The route is a scratch-off ticket book. Each mission is a play spot; what the game hasn't shown you yet stays under silver foil that your thumb rubs away. Refuses the category default: a wiki list with a neon synthwave skin and blurred spoilers.

OWN-WORLD: Florida Lottery scratcher print on a night ground: deep inked teal-black stock (#0b1416 family), saturated process inks doing real jobs: sun yellow (current step / primary action), flamingo coral (missable, point of no return), lime (done/found), sky cyan (Lucia), orange (Jason). Fine guilloche line patterns as the ticket's security print in headers only; perforation rows (dotted) divide chapters; tabular serial numerals for counts and step numbers; one condensed bold display face for titles (self-hosted), system SF for body. Silver foil (animated metallic gradient + grain) only where something is hidden.

STORY: The player opens the app, sees the ticket for "Up next" with its chapter and a count of missables before the next point of no return; taps through to the mission, reads where/bring/tips as numbered bullets, rubs off an outcome only if they choose, marks it done (a stamp lands), and the next ticket slides up. Returning after days, the app says where they left off.

FIRST VIEWPORT: Route tab. Large title row "Leonida Route" with search + filter buttons. Below it, the Up next ticket fills ~45% of the viewport: guilloche band header (chapter, step number n/N), mission title in display type, who (J/L chips), where line, a yellow "Mark done" primary button at its foot. Under it a coral strip: "3 missables before The Cartel Heist". Then the chapter stubs list with progress counts. Standard iOS bottom tab bar (Route, Map, Checklists, Story).

FORM: own grounded list position 5 of 7 (Florida Lottery scratch-off ticket), seed:0e7dfe9386eb3ed7.
Raises: (Saville catalog, declined) only the current step carries full ink; every other row rests in muted print. (Zoo guide map, competitive on audience) color commits at region scale: each chapter owns a flat ink field on its stub and header, not scattered accents. (Split-flap board, declined) fixed furniture: every step row keeps the same columns in the same place; only contents change; the Up next title cascades when it advances.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Signature interactions (overdrive candidates)

1. Scratch-to-reveal spoilers (canvas foil, thumb rubs, auto-clears at ~55%, haptic ticks).
2. Mark done: rubber stamp lands on the ticket, next ticket slides up (View Transition shared element), the chapter stub's count ticks.
3. Map: the Leonida poster with pinch/pan, pins as ink dots, tap a step → camera flies to its pin.

## Open decisions (owner)

- Name "Leonida Route" inferred; Firebase sync off until owner sets it up.
