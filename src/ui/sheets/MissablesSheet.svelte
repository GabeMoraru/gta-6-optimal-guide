<!-- Before it's gone: the open missables before the next point of no return, timed first, each with what to grab (the
     row's own Missable tag is hidden here: every row would repeat it) and when it closes if sooner than the header's.
     Ticking one off folds it away and the count ticks down. Below, folded shut, what the story has already closed. -->
<script lang="ts">
  import {progressDocument} from '../../app/progress.svelte.ts';
  import type {SheetProps} from '../../kit/sheets.svelte.ts';
  import {fold, pulse, rise} from '../../kit/transitions.ts';
  import {STEPS, isTimed, shortTitle, type Step} from '../../model/guide.ts';
  import {missHeadline, missStateOf, nextPointOfNoReturn, urgentMissables} from '../../model/story.ts';
  import Icon from '../parts/Icon.svelte';
  import Rich from '../parts/Rich.svelte';
  import SheetStepList from '../parts/sheets/SheetStepList.svelte';

  let {close}: SheetProps = $props();

  const ponr = $derived(nextPointOfNoReturn(progressDocument.value));
  const urgent = $derived(urgentMissables(progressDocument.value));
  const missed = $derived(STEPS.filter((step) => missStateOf(progressDocument.value, step)?.kind === 'missed'));
  let missedOpen = $state(false);

  function missLineOf(step: Step) {
    const state = missStateOf(progressDocument.value, step);
    switch (state?.kind) {
      case 'closes':
        // the header already names the next point of no return: say only what closes sooner
        if (state.closer === ponr) return isTimed(step) ? 'Do it before the story moves on' : '';
        return state.storyStepsAway === 0
          ? `Closes at ${shortTitle(state.closer)}: that's your current mission`
          : `Closes at ${shortTitle(state.closer)} · ${state.storyStepsAway} ${state.storyStepsAway === 1 ? 'mission' : 'missions'} away`;
      case 'this-mission':
        return 'Grab it during this mission';
      case 'missed':
        return `Closed at ${shortTitle(state.closer)}`;
      case 'done':
      case 'open':
      case undefined:
        return '';
    }
  }
</script>

{#snippet missLine(step: Step)}{missLineOf(step)}{/snippet}
{#snippet grabLine(step: Step)}
  <span class="grab">
    {#if isTimed(step)}<span class="timed">Timed ·</span>{/if}
    <Rich text={missHeadline(step)} ownerId={step.id} />
  </span>
  {#if missLineOf(step)}<span class="closes">{missLineOf(step)}</span>{/if}
{/snippet}

{#if ponr}
  <header class={['head', !urgent.length && 'clear']}>
    <p class="before">Before <strong>{shortTitle(ponr)}</strong></p>
    <p class="left">
      <span class="serial number" {@attach pulse(urgent.length)}>{urgent.length}</span>
      {urgent.length === 1 ? 'missable left' : 'missables left'}
    </p>
    <p class="note">
      {urgent.length ? 'Once it starts, these close for good. Timed ones first.' : 'All clear. Nothing closes there.'}
    </p>
  </header>
{:else}
  <p class="none">No points of no return ahead. Anything still open stays open.</p>
{/if}

{#if urgent.length}
  <div transition:fold><SheetStepList steps={urgent} {close} detail={grabLine} showMissableTag={false} /></div>
{/if}

{#if missed.length}
  <button
    class="missedToggle"
    id="toggleMissed"
    aria-expanded={missedOpen}
    aria-controls="missedList"
    onclick={() => (missedOpen = !missedOpen)}
  >
    <span class="sectionLabel">Already missed<span class="count">{missed.length}</span></span>
    <span class={['chevron', missedOpen && 'turned']}><Icon name="chevronDown" /></span>
  </button>
  {#if missedOpen}
    <div id="missedList" transition:fold>
      <p class="missedNote" in:rise>The story has moved past these. Did one anyway? Tick it.</p>
      <SheetStepList steps={missed} {close} detail={missLine} />
    </div>
  {/if}
{/if}

<style>
  .grab,
  .closes {
    display: block;
  }
  .grab {
    color: var(--color-text);
  }
  .closes,
  .timed {
    color: var(--color-missable);
  }
  .closes {
    margin-top: 2px;
  }
  .timed {
    font-weight: 600;
  }
  .head {
    margin: 0 0 var(--space-4);
    padding: var(--space-4);
    border-radius: var(--radius-large);
    color: var(--color-background);
    background: var(--color-missable);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .head.clear {
    background: var(--color-success);
  }
  .head p {
    margin: 0;
  }
  .before {
    font: var(--font-headline);
  }
  .head .left {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin: var(--space-1) 0;
    font: var(--font-headline);
  }
  .number {
    display: inline-block;
    font: var(--font-large-title);
  }
  .note {
    font: var(--font-footnote);
    color: color-mix(in srgb, var(--color-background) 72%, transparent);
  }
  .none {
    margin: 0 0 var(--space-4);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .missedToggle {
    display: flex;
    align-items: center;
    width: 100%;
    min-height: var(--tap-min);
    margin-top: var(--space-5);
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-text-muted);
  }
  .missedToggle .sectionLabel {
    flex: 1;
    margin: 0;
  }
  .chevron {
    display: grid;
    margin-left: var(--space-2);
    transition: transform var(--duration-base) var(--ease-out);
  }
  .chevron.turned {
    transform: rotate(180deg);
  }
  .missedNote {
    margin: 0 0 var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
</style>
