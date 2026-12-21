<!-- The head of a checklist screen: a guilloche ticket in lime with the tally in big serial numerals ("37 /100
     found"), a meter, and quiet facts beneath (what 100% needs, how many in game). Complete: the tally stamps lime. -->
<script lang="ts">
  import {popIn, popOut, pulse} from '../../../kit/transitions.ts';

  let {
    value,
    target,
    verb,
    facts,
  }: {value: number; target: number; verb: string; facts: {text: string; warn?: boolean}[]} = $props();
  const complete = $derived(target > 0 && value >= target);
</script>

<div
  class={['tally', 'ticket', 'guilloche', complete && 'complete']}
  style:--ink="color-mix(in srgb, var(--color-success) 45%, var(--color-surface))"
>
  <p class="numerals">
    <span class="serial value" {@attach pulse(value)}>{value}</span><span class="serial target">/{target}</span>
    <span class="verb">{verb}</span>
    {#if complete}<span class="stamp" in:popIn out:popOut>Complete</span>{/if}
  </p>
  <span class="meter" style:--fraction={target ? Math.min(1, value / target) : 0}><span></span></span>
  {#if facts.length}
    <p class="facts">
      {#each facts as fact (fact.text)}<span class={[fact.warn && 'warn']}>{fact.text}</span>{/each}
    </p>
  {/if}
</div>

<style>
  .tally {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
  }
  .numerals {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0 var(--space-2);
    margin: 0;
  }
  .value {
    display: inline-block;
    font: 900 var(--font-size-display-5xl) / 0.85 var(--font-family-display);
    color: var(--color-text);
  }
  .target {
    margin-left: calc(var(--space-2) * -1);
    font: 800 var(--font-size-display-xl) / 1 var(--font-family-display);
    color: var(--color-text-muted);
  }
  .verb {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .stamp {
    align-self: center;
    margin-left: auto;
    padding: 4px 10px;
    border-radius: var(--radius-xs);
    font: 900 var(--font-size-display-m) / 1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-on-success);
    background: var(--color-success);
    rotate: -6deg;
  }
  .complete .value {
    color: var(--color-success);
  }
  .meter {
    height: 8px;
    border-radius: var(--radius-xs);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    margin: 0;
    font: var(--font-footnote);
    color: var(--color-text);
  }
  .warn {
    color: var(--color-missable);
  }
</style>
