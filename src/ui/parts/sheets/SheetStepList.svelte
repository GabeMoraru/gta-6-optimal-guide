<!-- Steps listed inside a sheet: StepRows (no title morph: the screen behind owns those names) on one ticket, each
     with an optional line under it. Opening a step closes the sheet first; a row that leaves folds away. -->
<script lang="ts">
  import type {Snippet} from 'svelte';
  import {fold} from '../../../kit/transitions.ts';
  import type {Step} from '../../../model/guide.ts';
  import StepRow from '../StepRow.svelte';

  let {
    steps,
    close,
    detail,
    showMissableTag = true,
  }: {steps: Step[]; close: () => void; detail?: Snippet<[Step]>; showMissableTag?: boolean} = $props();

  /** StepRow's title button opens the step itself; the sheet gets out of the way first (capture runs before it) */
  function closeBeforeOpeningStep(event: MouseEvent) {
    if ((event.target as Element).closest('.stepRow button.open')) close();
  }
</script>

<div class="rows ticket" onclickcapture={closeBeforeOpeningStep}>
  {#each steps as step (step.id)}
    <div class="row" transition:fold>
      <StepRow {step} morph={false} {showMissableTag} />
      {#if detail}<p class="detail">{@render detail(step)}</p>{/if}
    </div>
  {/each}
</div>

<style>
  .rows {
    border-radius: var(--radius-large);
  }
  .row + .row {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .detail {
    margin: -6px 0 0;
    padding: 0 var(--space-4) var(--space-3) calc(var(--tap-min) + var(--space-1));
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
</style>
