<!-- Marking a point of no return done while missables are still open is no single tap: the thumb tears the ticket's
     stub off along its perforation. Drag right along the dots: the stub rips behind the thumb and sags, a haptic tick
     at each run of holes; past 60% (or on a flick) it rips clean off and falls, short of that it springs back with the
     release's speed. A plain tap (VoiceOver, keyboard, anyone) asks instead: Not yet / Tear off. Reduced motion:
     nothing follows the finger; the tap's confirm is the way. -->
<script lang="ts">
  import {tick} from 'svelte';
  import {haptic} from '../../kit/haptics.ts';
  import {draggable} from '../../kit/gesture.ts';
  import {DURATION, EASE, reducedMotion} from '../../kit/motion.ts';
  import {spring} from '../../kit/spring.ts';
  import {popIn, popOut, pulse} from '../../kit/transitions.ts';
  import Icon from './Icon.svelte';

  let {openCount, id, onTorn}: {openCount: number; id: string; onTorn: () => unknown} = $props();

  /** the tear front rests under the knob's centre: the first holes are already started */
  const REST_FRONT_PX = 30;
  const HAPTIC_TICK_EVERY_PX = 32;
  const RIP_AT_FRACTION = 0.6;
  const FLICK_PX_PER_MS = 0.5;
  const FLICK_RIPS_FROM_FRACTION = 0.25;
  /** a press that travels further than this before its click was a drag (any way), not a tap asking to confirm */
  const TAP_SLOP_PX = 8;

  let strip: HTMLButtonElement | undefined = $state();
  let notYetButton: HTMLButtonElement | undefined = $state();
  let confirming = $state(false);
  let ripping = false;
  // a mouse drag (along the dots or not) ends in a click on the strip: that click is the drag's
  let pressedAt: {x: number; y: number} | null = null;
  let tornPx = 0,
    trackPx = 1,
    lastTickIndex = 0;

  const frontOf = (px: number) => `${REST_FRONT_PX + px}px`;
  const sagOf = (px: number) => px / trackPx;
  const tearFrame = (px: number) => ({'--tear-front': frontOf(px), '--tear-sag': sagOf(px)});

  function tearTo(px: number) {
    tornPx = Math.min(trackPx, Math.max(0, px));
    strip!.style.setProperty('--tear-front', frontOf(tornPx));
    strip!.style.setProperty('--tear-sag', String(sagOf(tornPx)));
  }

  /** the tear front springs back from where the finger let go, carrying the release's speed */
  function springTearBack(releasePxPerMs: number) {
    const fromPx = tornPx;
    tearTo(0);
    // velocity in progress per second: toward rest is a negative release speed over the distance left
    const settle = spring({stiffness: 420, damping: 30, velocity: fromPx ? (-releasePxPerMs * 1000) / fromPx : 0});
    strip!.animate([tearFrame(fromPx), tearFrame(0)], settle);
  }

  async function ripOff() {
    ripping = true;
    haptic();
    const fromPx = tornPx;
    tearTo(trackPx);
    // the rest of the tear runs out fast: a spring's settling tail would hold the stub still before it falls
    await strip!.animate([tearFrame(fromPx), tearFrame(trackPx)], {duration: DURATION.fast, easing: EASE.out}).finished;
    const flap = strip!.querySelector('.flap')!;
    await flap.animate(
      [
        {translate: '0 0', rotate: getComputedStyle(flap).rotate},
        {translate: '-6px 56px', rotate: '-22deg', opacity: 0},
      ],
      {duration: DURATION.base, easing: EASE.in, fill: 'forwards'},
    ).finished;
    await onTorn();
  }

  const tearAlongTheDots = draggable({
    axis: 'x',
    startsAt: () => !ripping && !confirming && !reducedMotion.matches,
    onStart() {
      trackPx = strip!.clientWidth - 2 * REST_FRONT_PX;
      lastTickIndex = 0;
    },
    onMove({deltaX}) {
      tearTo(deltaX);
      const tickIndex = Math.floor(tornPx / HAPTIC_TICK_EVERY_PX);
      if (tickIndex !== lastTickIndex) haptic();
      lastTickIndex = tickIndex;
    },
    onEnd({velocityX}) {
      const fraction = tornPx / trackPx;
      const flicked = velocityX > FLICK_PX_PER_MS && fraction > FLICK_RIPS_FROM_FRACTION;
      if (fraction >= RIP_AT_FRACTION || flicked) void ripOff();
      else void springTearBack(velocityX);
    },
    onCancel: () => void springTearBack(0),
  });

  async function onStripClicked(event: MouseEvent) {
    const travelledPx = pressedAt ? Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) : 0;
    pressedAt = null;
    // detail 0: a keyboard's or VoiceOver's click, which no press came before
    if (ripping || (event.detail > 0 && travelledPx > TAP_SLOP_PX)) return;
    confirming = true;
    await tick();
    notYetButton?.focus();
  }
  async function notYet() {
    confirming = false;
    await tick();
    strip?.focus();
  }
</script>

<div class="tearStrip">
  {#if confirming}
    <div class="confirm" role="group" aria-labelledby="{id}-question" in:popIn out:popOut>
      <!-- the strip just said how many are open: the question is VoiceOver's; the row keeps the strip's height -->
      <p class="srOnly" id="{id}-question">Tear it off? {openCount} still open</p>
      <div class="choices">
        <button class="button" id="{id}-not-yet" bind:this={notYetButton} onclick={notYet}>Not yet</button>
        <button class="button tearOff" id="{id}-tear-off" onclick={onTorn}>Tear off</button>
      </div>
    </div>
  {:else}
    <button
      class="strip"
      {id}
      aria-label="Mark done anyway"
      aria-describedby="{id}-why"
      bind:this={strip}
      onpointerdown={(event) => (pressedAt = {x: event.clientX, y: event.clientY})}
      onclick={onStripClicked}
      {@attach tearAlongTheDots}
      {@attach pulse(openCount)}
      in:popIn
      out:popOut
    >
      <span class="upper">
        <span class="label">Tear off</span><span class="arrows" aria-hidden="true">
          <Icon name="chevron" /><Icon name="chevron" /><Icon name="chevron" />
        </span>
      </span>
      <span class="perforation seam" aria-hidden="true"></span>
      <!-- the stub, twice: the part still attached, and the flap the thumb has torn free (it sags as it grows) -->
      <span class="lower attached" aria-hidden="true"><span class="stubText">{openCount} still open</span></span>
      <span class="lower flap" aria-hidden="true"><span class="stubText">{openCount} still open</span></span>
      <span class="knob" aria-hidden="true"><Icon name="check" /></span>
      <span class="srOnly" id="{id}-why">
        {openCount} missable{openCount === 1 ? ' is' : 's are'} still open and gone once you play this. Tap to confirm.
      </span>
    </button>
  {/if}
</div>

<style>
  @property --tear-front {
    syntax: '<length>';
    inherits: true;
    initial-value: 30px;
  }
  @property --tear-sag {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }
  .tearStrip {
    display: grid;
    flex: 1;
    min-width: 0;
  }
  .tearStrip > * {
    grid-area: 1 / 1;
  }
  /* a coral stub, its two halves joined by a row of punched holes; the thumb runs the knob along them */
  .strip {
    --tear-front: 30px;
    --tear-sag: 0;
    --stub-ink: var(--color-missable);
    --stub-paper: color-mix(in srgb, var(--stub-ink) 18%, var(--color-surface));
    position: relative;
    display: grid;
    grid-template-rows: 30px 26px;
    min-height: 56px;
    padding: 0;
    border: 0;
    background: transparent;
    text-align: left;
    /* the page still scrolls vertically; a sideways drag is the tear's */
    touch-action: pan-y;
    -webkit-user-select: none;
    user-select: none;
    color: var(--color-text);
  }
  .upper,
  .lower {
    display: flex;
    align-items: center;
    padding-left: 60px;
    background: var(--stub-paper);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--stub-ink) 60%, transparent);
  }
  .upper {
    gap: var(--space-2);
    padding-right: var(--space-3);
    border-radius: var(--radius-medium) var(--radius-medium) 0 0;
    box-shadow:
      inset 0 0 0 1.5px color-mix(in srgb, var(--stub-ink) 60%, transparent),
      var(--shadow-floating);
  }
  .label {
    font: 800 var(--font-size-display-m) / 1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }
  .arrows {
    display: inline-flex;
    margin-left: auto;
    color: var(--stub-ink);
  }
  .arrows :global(svg) {
    width: 14px;
    height: 14px;
    margin-left: -6px;
    opacity: 0.7;
    /* beckons three times as the strip shows, then rests: no loop running for as long as the step is open */
    animation: beckon 1.6s var(--ease-out) 3;
  }
  .arrows :global(svg:nth-child(2)) {
    animation-delay: 0.12s;
  }
  .arrows :global(svg:nth-child(3)) {
    animation-delay: 0.24s;
  }
  /* a glint runs along the chevrons: each lights up, dips, and comes back to rest */
  @keyframes beckon {
    0%,
    100% {
      opacity: 0.7;
    }
    20% {
      opacity: 1;
    }
    50% {
      opacity: 0.35;
    }
  }
  .lower {
    grid-row: 2;
    grid-column: 1;
    border-radius: 0 0 var(--radius-medium) var(--radius-medium);
  }
  .stubText {
    font: var(--font-serial);
    font-size: var(--font-size-display-xs);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--stub-ink);
  }
  .attached {
    clip-path: inset(0 0 0 var(--tear-front));
  }
  /* the torn flap: hinged at the tear front, its free end sagging; its top edge ragged where the holes split */
  .flap {
    clip-path: inset(0 calc(100% - var(--tear-front)) 0 0);
    transform-origin: var(--tear-front) 0;
    rotate: calc(var(--tear-sag) * -7deg);
    translate: 0 calc(var(--tear-sag) * 4px);
    mask: radial-gradient(circle at 5px 0, transparent 2.6px, black 3px) 0 0 / 10px 100% repeat-x;
  }
  /* the holes still joining the halves: only ahead of the tear front */
  .seam {
    position: absolute;
    inset: 27px 0 auto;
    margin: 0 var(--space-2);
    mask: linear-gradient(to right, transparent var(--tear-front), black calc(var(--tear-front) + 1px));
  }
  .knob {
    position: absolute;
    top: 6px;
    /* at rest centred on the rest front (30px); it follows the tear front by translation, never by layout */
    left: 8px;
    translate: calc(var(--tear-front) - 30px) 0;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    color: var(--color-background);
    background: var(--stub-ink);
    box-shadow: 0 6px 16px -6px rgb(0 0 0 / 0.8);
    transition: scale var(--duration-fast) var(--ease-out);
  }
  .strip:active .knob {
    scale: 1.08;
  }
  .knob :global(svg) {
    width: 22px;
    height: 22px;
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .choices .button {
    min-height: 56px;
    padding: 0 var(--space-3);
  }
  .tearOff {
    color: var(--color-background);
    background: var(--color-missable);
  }
  .tearOff:active {
    background: color-mix(in srgb, var(--color-missable) 80%, var(--color-background));
  }
  @media (prefers-reduced-motion: reduce) {
    .arrows :global(svg) {
      animation: none;
    }
  }
</style>
