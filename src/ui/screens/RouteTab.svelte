<!-- The Route tab, the app's first screen: welcome back, the next ticket (and under it the one just stamped, with
     Undo), the missables before the next point of no
     return, a session planner, and the chapter stubs. -->
<script lang="ts">
  import {isStepDone, previousSessionAt, progressDocument, setStepDone} from '../../app/progress.svelte.ts';
  import {pulse, rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {shortTitle, type Step} from '../../model/guide.ts';
  import {lastFinishedStep, nextPointOfNoReturn, nextUp, urgentMissables} from '../../model/story.ts';
  import {maskSpoilers} from '../../model/text.ts';
  import ChapterStubs from '../parts/ChapterStubs.svelte';
  import Icon from '../parts/Icon.svelte';
  import UpNextTicket from '../parts/UpNextTicket.svelte';
  import {glideOnReflow} from '../parts/glideOnReflow.ts';
  import {openMissables, openPlanner, openSearch, openSettings} from '../sheets/index.ts';

  const next = $derived(nextUp(progressDocument.value));
  // the ticket last stamped here: a slip of the thumb is taken back right where it happened
  let stamped = $state<Step | null>(null);
  const ponr = $derived(nextPointOfNoReturn(progressDocument.value));
  const urgent = $derived(urgentMissables(progressDocument.value));
  const urgentSummary = $derived(
    urgent
      .slice(0, 3)
      .map((step) => shortTitle(step))
      .join(' · ') + (urgent.length > 3 ? ' …' : ''),
  );
  const SIX_HOURS_MS = 6 * 3600e3;
  const welcomeBack =
    previousSessionAt && Date.now() - previousSessionAt > SIX_HOURS_MS
      ? new Date(previousSessionAt).toLocaleDateString(undefined, {weekday: 'long', month: 'short', day: 'numeric'})
      : null;
  // read once at launch: the step that ends the last session, not the one just ticked off below
  const finishedLastTime = lastFinishedStep(progressDocument.value);
</script>

<Screen id="route" title="Leonida Route" largeTitle>
  {#snippet actions()}
    <button class="barButton" id="openSearch" aria-label="Search the route" onclick={openSearch}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20" />
      </svg>
    </button>
    <button class="barButton" id="openSettings" aria-label="Settings" onclick={openSettings}>
      <Icon name="settings" />
    </button>
  {/snippet}

  <div class="column" {@attach glideOnReflow}>
    {#if welcomeBack}
      <p class="welcome" in:rise>
        Welcome back. {#if finishedLastTime}Last time ({welcomeBack}) you finished
          <strong>{shortTitle(finishedLastTime)}</strong>.{:else}Last played {welcomeBack}.{/if}
      </p>
    {/if}

    {#if next}
      <UpNextTicket step={next} onstamped={(step) => (stamped = step)} />
    {:else}
      <article class="ticket finished">
        <h2>Route complete</h2>
        <p>Every step is done. Leonida is yours.</p>
      </article>
    {/if}

    {#if stamped && isStepDone(stamped.id)}
      {const step = $derived(stamped)}
      <div class="stamped" role="status" in:rise out:rise>
        {#key step.id}
          <span class="stampedTitle" in:rise={{y: 6}}>
            <strong>{maskSpoilers(shortTitle(step), step.id)}</strong> done
          </span>
        {/key}
        <button class="linkButton" id="undoStamp" onclick={() => setStepDone(step, false)}>Undo</button>
      </div>
    {/if}

    {#if ponr && urgent.length}
      <button class="missables" id="openMissables" onclick={openMissables} in:rise out:rise>
        <span class="count serial" {@attach pulse(urgent.length)}>{urgent.length}</span>
        {#key ponr.id + urgentSummary}
          <span class="text" in:rise={{y: 6}}>
            <strong>{urgent.length === 1 ? 'missable' : 'missables'} before {shortTitle(ponr)}</strong>
            <span>{urgentSummary}</span>
          </span>
        {/key}
        <Icon name="chevron" />
      </button>
    {/if}

    <button class="planner" id="openPlanner" onclick={openPlanner}>
      <Icon name="calendar" />
      <span class="text"><strong>Plan a session</strong><span>What fits in the time you have</span></span>
      <Icon name="chevron" />
    </button>

    <h2 class="sectionLabel">Chapters</h2>
    <ChapterStubs />
  </div>
</Screen>

<style>
  .welcome {
    margin: 0 0 var(--space-4);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .welcome strong {
    color: var(--color-text);
  }
  .stamped {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin: 0 var(--space-4) var(--space-3);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .stampedTitle {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .stamped strong {
    color: var(--color-text);
  }
  .stamped .linkButton {
    flex: none;
    min-width: var(--tap-min);
  }
  .finished {
    margin-bottom: var(--space-3);
    padding: var(--space-5);
  }
  .finished p {
    margin: 0;
  }
  .finished h2 {
    margin: 0 0 var(--space-2);
    font: var(--font-ticket);
    text-transform: uppercase;
    color: var(--color-success);
  }
  .missables,
  .planner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 64px;
    margin-bottom: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border: 0;
    border-radius: var(--radius-large);
    text-align: left;
    transition: transform var(--duration-fast) var(--ease-out);
  }
  .missables {
    color: var(--color-background);
    background: var(--color-missable);
  }
  .missables:active,
  .planner:active {
    transform: scale(0.98);
  }
  /* two digits wide whatever the count: a count going down never shifts the words beside it */
  .missables .count {
    min-width: 2ch;
    text-align: center;
    font: 900 var(--font-size-display-3xl) / 1 var(--font-family-display);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .text strong {
    font: var(--font-headline);
  }
  .text span {
    font: var(--font-footnote);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .missables .text span {
    color: color-mix(in srgb, var(--color-background) 75%, var(--color-missable));
  }
  .planner {
    background: var(--color-surface);
    box-shadow: var(--shadow-raised);
  }
  .planner .text span {
    color: var(--color-text-muted);
  }
  .planner > :global(svg:first-child) {
    color: var(--color-accent);
  }
  .barButton svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
