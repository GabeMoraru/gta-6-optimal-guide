<!-- A collapsible card: a header button (title, a count, a turning chevron) that folds its body open and shut (in a
     column with glideOnReflow, so the cards below slide with it). -->
<script lang="ts">
  import type {Snippet} from 'svelte';
  import Icon from '../Icon.svelte';
  import {unfold} from '../unfold.ts';

  let {
    title,
    count,
    id,
    open = $bindable(false),
    children,
  }: {title: string; count?: string | number; id: string; open?: boolean; children: Snippet} = $props();
</script>

<section class="card ticket">
  <h3 class="heading">
    <button class="header" aria-expanded={open} aria-controls="{id}-body" onclick={() => (open = !open)}>
      <span class="title">{title}</span>
      {#if count != null}<span class="count serial">{count}</span>{/if}
      <span class={['chevron', open && 'open']} aria-hidden="true"><Icon name="chevronDown" /></span>
    </button>
  </h3>
  {#if open}
    <div class="body" id="{id}-body" in:unfold out:unfold>
      <div class="inner">{@render children()}</div>
    </div>
  {/if}
</section>

<style>
  .card {
    margin-bottom: var(--space-3);
  }
  .heading {
    margin: 0;
  }
  .header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 56px;
    padding: var(--space-2) var(--space-4);
    border: 0;
    background: transparent;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .header:active {
    background: var(--color-surface-pressed);
  }
  .title {
    flex: 1;
    min-width: 0;
    font: var(--font-title);
    font-size: var(--font-size-display-l);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
  }
  .count {
    color: var(--color-text-faint);
  }
  .chevron {
    display: grid;
    color: var(--color-text-faint);
    transition: transform var(--duration-base) var(--ease-out);
  }
  .chevron :global(svg) {
    width: 18px;
    height: 18px;
  }
  .chevron.open {
    transform: rotate(180deg);
  }
  .inner {
    padding: 0 var(--space-4) var(--space-4);
  }
</style>
