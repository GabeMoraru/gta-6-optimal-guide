<!-- The 100% readout at the top of the Checklists tab: three readouts on one guilloche ticket (trophies earned, sets
     complete, gang operations done). None is a door: the lists below open each one, so every cell reads the same.
     `setsComplete` is null while the collectibles chunk loads. -->
<script lang="ts">
  import {progressDocument} from '../../../app/progress.svelte.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {GANG_STEPS, TROPHIES} from '../../../model/guide.ts';
  import {countDone} from '../../../model/story.ts';

  let {setsComplete, setsTotal}: {setsComplete: number | null; setsTotal: number | null} = $props();

  const trophiesEarned = $derived(TROPHIES.filter((trophy) => progressDocument.value.trophies[trophy.id]).length);
  const gang = $derived(countDone(progressDocument.value, GANG_STEPS));
</script>

{#snippet spot(value: number | null, total: number | null, label: string)}
  <span class="numerals">
    <span class="serial value" {@attach pulse(value)}>{value ?? '–'}</span><span class="serial total">
      /{total ?? '–'}
    </span>
  </span>
  <span class="label">{label}</span>
  <span class="meter" style:--fraction={value != null && total ? value / total : 0}><span></span></span>
{/snippet}

<div class="strip ticket guilloche" style:--ink="color-mix(in srgb, var(--color-success) 45%, var(--color-surface))">
  <div class="cell">{@render spot(trophiesEarned, TROPHIES.length, 'Trophies')}</div>
  <div class="cell" aria-live="polite">{@render spot(setsComplete, setsTotal, 'Sets done')}</div>
  <div class="cell">{@render spot(gang.done, gang.total, 'Gang ops')}</div>
</div>

<style>
  .strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin-bottom: var(--space-2);
  }
  .cell {
    display: grid;
    align-content: center;
    gap: 6px;
    min-height: 104px;
    padding: var(--space-3);
  }
  .cell + .cell {
    background-image: radial-gradient(circle, var(--color-background) 2.2px, transparent 2.6px);
    background-size: 6px 10px;
    background-repeat: repeat-y;
    background-position: 0 50%;
  }
  .numerals {
    display: flex;
    align-items: baseline;
    white-space: nowrap;
  }
  .value {
    display: inline-block;
    font: 900 var(--font-size-display-3xl) / 0.9 var(--font-family-display);
    color: var(--color-text);
  }
  .total {
    font: 800 var(--font-size-display-m) / 1 var(--font-family-display);
    color: var(--color-text-muted);
  }
  .label {
    white-space: nowrap;
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .meter {
    height: 4px;
  }
</style>
