<!-- One play spot of the checklist ticket: a set (or the trophy list) with found/target in serial numerals and a lime
     meter. A complete spot is stamped: its numeral field turns lime with a check. Fixed furniture: same columns always. -->
<script lang="ts">
  import {popIn, popOut, pulse} from '../../../kit/transitions.ts';
  import Icon from '../Icon.svelte';

  let {
    name,
    found,
    target,
    detail,
    rowId,
    onopen,
  }: {name: string; found: number; target: number; detail?: string; rowId: string; onopen: () => void} = $props();
  const complete = $derived(target > 0 && found >= target);
</script>

<button class={['spot', complete && 'complete', found === 0 && 'untouched']} data-row={rowId} onclick={onopen}>
  <span class="numeralField" aria-hidden="true">
    {#if complete}
      <svg class="stamp" viewBox="0 0 24 24" in:popIn out:popOut><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {:else}
      <span class="serial found" {@attach pulse(found)} in:popIn out:popOut>{found}</span>
    {/if}
  </span>
  <span class="text">
    <span class="name">{name}</span>
    <span class="sub">
      <span class="serial">{found}/{target}</span>
      {#if detail}<span>{detail}</span>{/if}
    </span>
    <span class="meter" style:--fraction={target ? Math.min(1, found / target) : 0}><span></span></span>
  </span>
  <span class="go" aria-hidden="true"><Icon name="chevron" /></span>
</button>

<style>
  .spot {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 68px;
    padding: var(--space-3) var(--space-3) var(--space-3) 0;
    border: 0;
    background: transparent;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .spot:active {
    background: var(--color-surface-pressed);
  }
  .numeralField {
    display: grid;
    place-items: center;
    align-self: stretch;
    width: 58px;
    margin: calc(var(--space-3) * -1) 0;
    color: var(--color-success);
    background: color-mix(in srgb, var(--color-success) 9%, var(--color-surface));
    transition:
      background-color var(--duration-base) var(--ease-out),
      color var(--duration-base) var(--ease-out);
  }
  .found {
    font: 900 26px/1 var(--font-family-display);
  }
  /* lime means found: a set with nothing found yet prints in plain stock */
  .untouched .numeralField {
    color: var(--color-text-faint);
    background: var(--color-surface-raised);
  }
  .complete .numeralField {
    background: var(--color-success);
  }
  .stamp {
    width: 28px;
    height: 28px;
    fill: none;
    stroke: var(--color-on-success);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .numeralField > :global(*) {
    grid-area: 1 / 1;
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 5px;
  }
  .name {
    font: var(--font-title);
    font-size: 21px;
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sub {
    display: flex;
    align-items: center;
    gap: 6px;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .complete .sub .serial {
    color: var(--color-success);
  }
  .go {
    color: var(--color-text-faint);
  }
  .go :global(svg) {
    width: 16px;
    height: 16px;
  }
</style>
