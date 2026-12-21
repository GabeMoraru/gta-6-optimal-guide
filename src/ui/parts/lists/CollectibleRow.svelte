<!-- One collectible: a found check, then its name (tap to open: note bullets and "Show on map"). Fixed furniture:
     check | name | chevron; a found row rests in muted print. Text inside the open button is spoiler-masked (a Foil is
     a button and can't nest); the opened note uses Rich. -->
<script lang="ts">
  import {showCollectibleOnMap} from '../../../app/navigation.svelte.ts';
  import {progressDocument, toggleFound} from '../../../app/progress.svelte.ts';
  import {fold, pulse} from '../../../kit/transitions.ts';
  import {maskSpoilers, toBullets} from '../../../model/text.ts';
  import type {Collectible} from '../../../model/types.ts';
  import {lazyData, loadStreetViews} from '../../../app/lazyData.svelte.ts';
  import Icon from '../Icon.svelte';
  import StreetView from '../step/StreetView.svelte';
  import Rich from '../Rich.svelte';

  let {item, expanded, ontoggleexpanded}: {item: Collectible; expanded: boolean; ontoggleexpanded: () => void} =
    $props();
  const streetView = $derived(item.view ? lazyData.streetViews?.STREET_VIEWS[item.view]?.[0] : undefined);
  const found = $derived(!!progressDocument.value.found[item.id]);
  const noteBullets = $derived(toBullets(item.note));
  // rows exist only once the collectibles chunk has loaded
  const serial = $derived(lazyData.collectibles?.serialOf(item) ?? null);
</script>

<div class={['collectible', found && 'found', expanded && 'expanded']} data-collectible={item.id}>
  <div class="line">
    <button
      class="check"
      aria-label={found ? `Mark ${item.name} not found` : `Mark ${item.name} found`}
      aria-pressed={found}
      onclick={() => toggleFound(item.id)}
    >
      <span class="box" {@attach pulse(found)}><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
    </button>
    <button class="open" aria-expanded={expanded} onclick={ontoggleexpanded}>
      <span class="name">
        {#if serial}<span class="serial">No. {serial}</span>{:else}{maskSpoilers(item.name, item.set)}{/if}
      </span>
      {#if item.note && !expanded}<span class="preview">{maskSpoilers(item.note, item.set)}</span>{/if}
    </button>
    <span class="chevron" aria-hidden="true"><Icon name="chevronDown" /></span>
  </div>
  {#if expanded}
    <div class="more" transition:fold>
      {#if noteBullets.items.length}
        <svelte:element this={noteBullets.ordered ? 'ol' : 'ul'} class="bullets">
          {#each noteBullets.items as bullet, index (index)}<li><Rich text={bullet} ownerId={item.set} /></li>{/each}
        </svelte:element>
      {/if}
      {#if item.view}
        {#if streetView}
          <StreetView view={streetView} title={item.name} pinLabel={item.name} spotLabel={(n) => 'Spot ' + n} />
        {:else}
          <div class="viewSkeleton" aria-hidden="true" {@attach () => void loadStreetViews()}></div>
        {/if}
      {/if}
      <button class="button showOnMap" onclick={() => showCollectibleOnMap(item.id)}>
        <Icon name="pin" />Show on map
      </button>
    </div>
  {/if}
</div>

<style>
  .viewSkeleton {
    aspect-ratio: 4 / 3;
    border-radius: var(--radius-medium);
    background: var(--color-surface-raised);
  }
  .collectible {
    transition: background-color var(--duration-base) var(--ease-out);
  }
  .expanded {
    background: var(--color-surface-raised);
  }
  .line {
    display: flex;
    align-items: center;
    min-height: 56px;
    padding-left: var(--space-1);
  }
  .open {
    flex: 1;
    min-width: 0;
    min-height: 52px;
    display: grid;
    align-content: center;
    gap: 2px;
    padding: var(--space-2) 0;
    border: 0;
    background: transparent;
    text-align: left;
  }
  .name {
    font: var(--font-headline);
    color: var(--color-text);
    transition: color var(--duration-base) var(--ease-out);
  }
  .found .name {
    color: var(--color-text-faint);
  }
  .preview {
    font: var(--font-footnote);
    color: var(--color-text-faint);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chevron {
    display: grid;
    place-items: center;
    width: 40px;
    color: var(--color-text-faint);
    transition: rotate var(--duration-base) var(--ease-out);
  }
  .chevron :global(svg) {
    width: 16px;
    height: 16px;
  }
  .expanded .chevron {
    rotate: 180deg;
  }
  .more {
    display: grid;
    gap: var(--space-3);
    padding: 0 var(--space-4) var(--space-4) calc(var(--tap-min) + var(--space-1));
  }
  .showOnMap {
    justify-self: start;
    min-height: var(--tap-min);
    padding: 0 var(--space-4);
    font: var(--font-callout);
    font-weight: 600;
    background: var(--color-surface-pressed);
  }
  .showOnMap :global(svg) {
    color: var(--color-accent);
  }
</style>
