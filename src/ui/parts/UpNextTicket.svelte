<!-- The ticket for the one thing to do next: chapter band, step number, title, who and where, and the main action.
     Marking it done slams a DONE stamp onto the ticket, tears it off along its perforation, and the next ticket rises
     into the same place (both share one grid cell, so nothing below jumps). -->
<script lang="ts">
  import {openStep} from '../../app/navigation.svelte.ts';
  import {progressDocument, setStepDone} from '../../app/progress.svelte.ts';
  import {haptic} from '../../kit/haptics.ts';
  import {animate, EASE, reducedMotion} from '../../kit/motion.ts';
  import {rise} from '../../kit/transitions.ts';
  import type {TransitionConfig} from 'svelte/transition';
  import {STEPS, areaNameOf, chapterOfGroup, isTimed, type Step} from '../../model/guide.ts';
  import {missStateOf} from '../../model/story.ts';
  import {toBullets} from '../../model/text.ts';
  import Icon from './Icon.svelte';
  import Rich from './Rich.svelte';
  import {stepTitleTransitionName} from './transitionNames.ts';

  let {step}: {step: Step} = $props();
  const chapter = $derived(chapterOfGroup(step.g));
  const firstStop = $derived(toBullets(step.where).items[0] ?? areaNameOf(step) ?? '');
  const miss = $derived(missStateOf(progressDocument.value, step));
  let stamping = $state(false);
  let ticket: HTMLElement | undefined = $state();
  let stamp: HTMLElement | undefined = $state();

  /** the stamp slams down, the ticket takes the hit, then the step is marked done (the next ticket takes over) */
  async function stampDone() {
    if (stamping) return;
    stamping = true;
    haptic();
    await animate(
      stamp,
      [
        {opacity: 0, transform: 'rotate(-14deg) scale(2.4)'},
        {opacity: 1, transform: 'rotate(-11deg) scale(0.94)', offset: 0.7},
        {opacity: 1, transform: 'rotate(-12deg) scale(1)'},
      ],
      {duration: 260, easing: EASE.in, fill: 'forwards'},
    )?.finished;
    await animate(
      ticket,
      [{transform: 'none'}, {transform: 'translateY(3px) scale(0.985)', offset: 0.35}, {transform: 'none'}],
      {duration: 220, easing: EASE.out},
    )?.finished;
    setStepDone(step, true);
    stamping = false;
  }

  /** exit: the ticket tears off upward along its perforation */
  const tearAway = (_node: Element): TransitionConfig =>
    reducedMotion.matches
      ? {duration: 150, css: (t) => `opacity:${t}`}
      : {
          duration: 380,
          easing: (t) => t * t,
          css: (t, u) =>
            `opacity:${t};transform:translateY(${-46 * u}px) rotate(${-4 * u}deg);transform-origin:0 0;filter:blur(${u * 2}px)`,
        };

  const inkOf = (number: number | null) =>
    number == null || number > 5 ? 'var(--ink-chapter-extra)' : `var(--ink-chapter-${number})`;
</script>

<div class="stack">
  {#key step.id}
    <article
      class="ticket upNext"
      style:--ink={inkOf(chapter.number)}
      data-step={step.id}
      bind:this={ticket}
      in:rise={{y: 36, delay: 120, duration: 420}}
      out:tearAway
    >
      <span class="stamp" bind:this={stamp} aria-hidden="true">Done</span>
      <header class="band guilloche">
        <span class="chapter">{chapter.title}</span>
        <span class="serial">No. {String(step.index + 1).padStart(3, '0')}<span class="of">/{STEPS.length}</span></span>
      </header>
      <button class="body" onclick={() => openStep(step.id)}>
        <span class="kicker">Up next · {step.group.name}</span>
        <h2 class="title" style:view-transition-name={stepTitleTransitionName(step.id)}>
          <Rich text={step.t} ownerId={step.id} emphasis={false} />
        </h2>
        <span class="facts">
          <span class={['who', step.who]}>{step.who === 'any' ? 'Either' : step.who === 'JL' ? 'J+L' : step.who}</span>
          {#if firstStop}<span class="where"><Icon name="pin" /><Rich text={firstStop} ownerId={step.id} /></span>{/if}
        </span>
        {#if miss && miss.kind !== 'done' && miss.kind !== 'missed'}
          <span class="missLine">
            <Icon name={isTimed(step) ? 'clock' : 'warning'} />
            {miss.kind === 'this-mission' ? 'Missable during this mission' : 'Missable: do it now'}
          </span>
        {/if}
      </button>
      <div class="actions">
        <button class="button primary markDone" id="markUpNextDone" disabled={stamping} onclick={stampDone}>
          <Icon name="check" />Mark done
        </button>
        <button class="button details" id="openUpNext" aria-label="Open step" onclick={() => openStep(step.id)}>
          <Icon name="chevron" />
        </button>
      </div>
    </article>
  {/key}
</div>

<style>
  .stack {
    display: grid;
    margin-bottom: var(--space-3);
  }
  .upNext {
    grid-area: 1 / 1;
  }
  /* a rubber stamp in lime ink: double rule, a little worn */
  .stamp {
    position: absolute;
    right: var(--space-4);
    top: 52px;
    z-index: 2;
    padding: 4px 14px;
    border: 3px double var(--color-success);
    border-radius: 8px;
    font: 900 34px/1 var(--font-family-display);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-success);
    opacity: 0;
    pointer-events: none;
    mask-image: repeating-radial-gradient(circle at 30% 40%, black 0 2px, rgb(0 0 0 / 0.78) 2px 3px);
  }
  .band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    height: 38px;
    padding: 0 var(--space-4);
    color: var(--color-text);
  }
  .chapter {
    font: 800 15px/1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .of {
    color: var(--color-text-muted);
  }
  .body {
    display: grid;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-4) var(--space-4) var(--space-3);
    border: 0;
    background: transparent;
    text-align: left;
  }
  .kicker {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-accent);
  }
  .title {
    justify-self: start;
    margin: 0;
    font: var(--font-ticket);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    text-wrap: balance;
  }
  .facts {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    color: var(--color-text-muted);
    font: var(--font-callout);
  }
  .where {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .where :global(svg) {
    width: 16px;
    height: 16px;
    flex: none;
  }
  .missLine {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font: var(--font-headline);
    font-size: 15px;
    color: var(--color-missable);
  }
  .missLine :global(svg) {
    width: 18px;
    height: 18px;
  }
  .actions {
    display: flex;
    gap: var(--space-2);
    padding: 0 var(--space-4) var(--space-4);
  }
  .markDone {
    flex: 1;
  }
  .details {
    width: 56px;
    padding: 0;
  }
</style>
