<!-- Under a point of no return's ticket, before it is played: the missables still open that it takes away, as rows to
     check off right here (each one folds away as it is done). With none left it turns calm: safe to go. While any are
     open the Done bar is a tear, not a tap (TearStrip). A long list (11 at Welcome to Vice City) shows its first rows
     and folds the rest behind a quiet "N more", so Where and Bring stay near the top. -->
<script lang="ts">
  import {progressDocument} from '../../../app/progress.svelte.ts';
  import {fold, pulse, rise} from '../../../kit/transitions.ts';
  import type {Step} from '../../../model/guide.ts';
  import {isDone, isPassed, isPointOfNoReturn, openMissablesBefore} from '../../../model/story.ts';
  import Icon from '../Icon.svelte';
  import StepRow from '../StepRow.svelte';

  let {step}: {step: Step} = $props();
  const gating = $derived(
    isPointOfNoReturn(step) && !isDone(progressDocument.value, step) && !isPassed(progressDocument.value, step),
  );
  const stillOpen = $derived(openMissablesBefore(progressDocument.value, step));
  const MISSABLES_SHOWN_FOLDED = 3;
  // folding away a single row saves nothing: a list one longer than the folded length shows whole
  const listFolds = $derived(stillOpen.length > MISSABLES_SHOWN_FOLDED + 1);
  let showingEveryMissable = $state(false);
  const missablesShown = $derived(
    listFolds && !showingEveryMissable ? stillOpen.slice(0, MISSABLES_SHOWN_FOLDED) : stillOpen,
  );
</script>

{#if gating}
  <aside transition:fold class={['ponrGate', stillOpen.length ? 'open' : 'clear']} aria-label="Point of no return">
    <p class="heading">
      <Icon name={stillOpen.length ? 'warning' : 'check'} />Point of no return
    </p>
    {#if stillOpen.length}
      <p class="count" in:rise={{y: 6}}>
        <span class="number" {@attach pulse(stillOpen.length)}>{stillOpen.length}</span> still open before this
      </p>
      <div class="rows ticket">
        {#each missablesShown as missable (missable.id)}
          <div class="row" transition:fold><StepRow step={missable} morph={false} /></div>
        {/each}
        {#if listFolds}
          <button
            class="moreMissables"
            id="ponrMoreMissables"
            aria-expanded={showingEveryMissable}
            transition:fold
            onclick={() => (showingEveryMissable = !showingEveryMissable)}
          >
            {showingEveryMissable ? 'Fewer missables' : `${stillOpen.length - MISSABLES_SHOWN_FOLDED} more missables`}
            <span class={['chevron', showingEveryMissable && 'open']} aria-hidden="true">
              <Icon name="chevronDown" />
            </span>
          </button>
        {/if}
      </div>
    {:else}
      <p class="count" in:rise={{y: 6}}>Nothing left open: safe to go.</p>
    {/if}
  </aside>
{/if}

<style>
  .ponrGate {
    --gate-ink: var(--color-missable);
    margin-top: var(--space-4);
    padding: var(--space-3) var(--space-4) var(--space-4);
    border-radius: var(--radius-large);
    background: color-mix(in srgb, var(--gate-ink) 20%, var(--color-surface));
    box-shadow: inset 0 0 0 2px var(--gate-ink);
    transition:
      background-color var(--duration-base) var(--ease-out),
      box-shadow var(--duration-base) var(--ease-out),
      padding var(--duration-base) var(--ease-out);
  }
  .ponrGate.clear {
    --gate-ink: var(--color-success);
    background: color-mix(in srgb, var(--gate-ink) 9%, var(--color-surface));
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--gate-ink) 45%, transparent);
  }
  .heading {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font: var(--font-serial);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--gate-ink);
  }
  .heading :global(svg) {
    width: 18px;
    height: 18px;
  }
  .count {
    margin: var(--space-2) 0 0;
    font: var(--font-headline);
    color: var(--color-text);
  }
  .number {
    display: inline-block;
    font: var(--font-serial);
    font-size: var(--font-size-display-l);
    color: var(--gate-ink);
  }
  .rows {
    margin-top: var(--space-3);
    border-radius: var(--radius-medium);
  }
  .row + .row,
  .moreMissables {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  /* quiet: muted print, a turning chevron, the full row width to tap */
  .moreMissables {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
    width: 100%;
    min-height: var(--tap-min);
    border: 0;
    background: transparent;
    font: var(--font-callout);
    color: var(--color-text-muted);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .moreMissables:active {
    background: var(--color-surface-pressed);
  }
  .chevron {
    display: grid;
    transition: transform var(--duration-base) var(--ease-out);
  }
  .chevron :global(svg) {
    width: 16px;
    height: 16px;
  }
  .chevron.open {
    transform: rotate(180deg);
  }
</style>
