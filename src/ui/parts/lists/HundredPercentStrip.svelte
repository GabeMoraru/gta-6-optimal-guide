<!-- The 100% readout at the top of the Checklists tab: three play spots on one guilloche ticket (trophies earned, sets
     complete, gang operations done). Trophies and gang operations open their lists; sets complete is a readout (the
     sets are listed right below). `setsComplete` is null while the collectibles chunk loads. -->
<script lang="ts">
  import {navigator} from '../../../app/navigation.svelte.ts';
  import {progressDocument} from '../../../app/progress.svelte.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {STEPS, TROPHIES} from '../../../model/guide.ts';
  import {countDone} from '../../../model/story.ts';
  import Icon from '../Icon.svelte';

  let {setsComplete, setsTotal}: {setsComplete: number | null; setsTotal: number | null} = $props();

  const GANG_STEPS = STEPS.filter((step) => step.type === 'gang');
  const trophiesEarned = $derived(TROPHIES.filter((trophy) => progressDocument.value.trophies[trophy.id]).length);
  const gang = $derived(countDone(progressDocument.value, GANG_STEPS));
</script>

{#snippet spot(value: number | null, total: number | null, label: string, opens: boolean)}
  <span class="numerals">
    <span class="serial value" {@attach pulse(value)}>{value ?? '–'}</span><span class="serial total">
      /{total ?? '–'}
    </span>
  </span>
  <span class="label">
    {label}{#if opens}<Icon name="chevron" />{/if}
  </span>
  <span class="meter" style:--fraction={value != null && total ? value / total : 0}><span></span></span>
{/snippet}

<div class="strip ticket guilloche" style:--ink="color-mix(in srgb, var(--color-success) 45%, var(--color-surface))">
  <button class="cell" id="openTrophiesFromStrip" onclick={() => navigator.push({screen: 'trophies'})}>
    {@render spot(trophiesEarned, TROPHIES.length, 'Trophies', true)}
  </button>
  <div class="cell" aria-live="polite">{@render spot(setsComplete, setsTotal, 'Sets done', false)}</div>
  <button class="cell" id="openGangOperations" onclick={() => navigator.push({screen: 'chapter', chapterKey: 'any'})}>
    {@render spot(gang.done, gang.total, 'Gang ops', true)}
  </button>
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
    border: 0;
    background: transparent;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .cell + .cell {
    background-image: radial-gradient(circle, var(--color-background) 2.2px, transparent 2.6px);
    background-size: 6px 10px;
    background-repeat: repeat-y;
    background-position: 0 50%;
  }
  button.cell:active {
    background-color: color-mix(in srgb, var(--color-surface-pressed) 70%, transparent);
  }
  .numerals {
    display: flex;
    align-items: baseline;
    white-space: nowrap;
  }
  .value {
    display: inline-block;
    font: 900 40px/0.9 var(--font-family-display);
    color: var(--color-text);
  }
  .total {
    font: 800 17px/1 var(--font-family-display);
    color: var(--color-text-muted);
  }
  .label {
    display: flex;
    align-items: center;
    gap: 2px;
    white-space: nowrap;
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .label :global(svg) {
    width: 11px;
    height: 11px;
    stroke-width: 3;
  }
  .meter {
    height: 4px;
  }
</style>
