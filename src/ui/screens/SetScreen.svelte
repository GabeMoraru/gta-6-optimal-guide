<!-- One collectible set: found/target in big serial numerals, what 100% needs, reward and tips as bullets, the map
     layer switch, one search, then the items grouped by region (first-appearance order), 60 at a time. -->
<script lang="ts">
  import {lazyData, loadCollectibles} from '../../app/lazyData.svelte.ts';
  import {navigator, showTab} from '../../app/navigation.svelte.ts';
  import {preferencesDocument, progressDocument} from '../../app/progress.svelte.ts';
  import {haptic} from '../../kit/haptics.ts';
  import {pulse, rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {COLLECTIBLE_PAGE_SIZE, countFound, groupByRegion, pageOfItems} from '../../model/checklists.ts';
  import {toBullets} from '../../model/text.ts';
  import Icon from '../parts/Icon.svelte';
  import Rich from '../parts/Rich.svelte';
  import CollectibleRow from '../parts/lists/CollectibleRow.svelte';
  import SearchField from '../parts/lists/SearchField.svelte';
  import TallyHeader from '../parts/lists/TallyHeader.svelte';

  let {setId}: {setId: string} = $props();
  void loadCollectibles();

  const collectibles = $derived(lazyData.collectibles);
  const set = $derived(collectibles?.COLLECTIBLE_SETS.find((each) => each.id === setId) ?? null);
  const items = $derived((set && collectibles?.COLLECTIBLES_BY_SET.get(set.id)) || []);
  const found = $derived(countFound(progressDocument.value.found, items));
  const itemsByRegion = $derived(new Map(groupByRegion(items).map((group) => [group.region, group.items])));

  let query = $state('');
  let limit = $state(COLLECTIBLE_PAGE_SIZE);
  let expandedItemId = $state<string | null>(null);
  const page = $derived(pageOfItems(items, query, limit));
  /** each shown region with its whole tally (not just the shown page) */
  const shownRegions = $derived(
    page.regions.map((region) => {
      const regionItems = itemsByRegion.get(region.region) ?? region.items;
      return {...region, found: countFound(progressDocument.value.found, regionItems), total: regionItems.length};
    }),
  );

  const facts = $derived(
    set
      ? [
          set.needed ? {text: `${set.needed} needed for 100%`} : null,
          set.total ? {text: `${set.total} in game`} : null,
          items.length !== set.total ? {text: `${items.length} listed here`} : null,
        ].filter((fact) => fact != null)
      : [],
  );
  const tipBullets = $derived(set ? set.tips.flatMap((tip) => toBullets(tip).items) : []);
  const rewardBullets = $derived(set ? toBullets(set.reward).items : []);
  const sources = $derived(
    (set?.src ?? []).flatMap((url) => {
      try {
        return [{url, host: new URL(url).hostname.replace(/^www\./, '')}];
      } catch {
        return [];
      }
    }),
  );

  const shownOnMap = $derived(!!set && preferencesDocument.value.mapCollectibleSets.includes(set.id));
  function toggleMapLayer() {
    if (!set) return;
    const layers = preferencesDocument.value.mapCollectibleSets;
    preferencesDocument.value.mapCollectibleSets = shownOnMap
      ? layers.filter((id) => id !== set.id)
      : [...layers, set.id];
    haptic();
  }
  const toggleExpanded = (itemId: string) => (expandedItemId = expandedItemId === itemId ? null : itemId);
</script>

<Screen
  id="set"
  title={set && collectibles ? collectibles.setLabel(set) : 'Collectibles'}
  largeTitle
  onback={() => navigator.pop()}
>
  {#if !collectibles}
    <p class="quiet" aria-busy="true">Loading the set…</p>
  {:else if !set}
    <p class="quiet">This set isn't in the guide any more.</p>
  {:else}
    <TallyHeader value={found} target={collectibles.targetOf(set)} verb="found" {facts} />

    {#if rewardBullets.length}
      <h2 class="sectionLabel">Reward</h2>
      <ul class="bullets">
        {#each rewardBullets as bullet, index (index)}<li><Rich text={bullet} ownerId={set.id} /></li>{/each}
      </ul>
    {/if}
    {#if tipBullets.length}
      <h2 class="sectionLabel">Tips</h2>
      <ul class="bullets">
        {#each tipBullets as bullet, index (index)}<li><Rich text={bullet} ownerId={set.id} /></li>{/each}
      </ul>
    {/if}

    <ul class="group mapCard">
      <li>
        <button class="groupRow" id="toggleMapLayer" role="switch" aria-checked={shownOnMap} onclick={toggleMapLayer}>
          <Icon name="layers" />Show unfound on the map
          <span class={['switch', shownOnMap && 'on']} aria-hidden="true"><span class="knob"></span></span>
        </button>
      </li>
      <li>
        <button class="groupRow" id="openMap" onclick={() => showTab('map')}>
          <Icon name="map" />Open map<span class="detail"><Icon name="chevron" /></span>
        </button>
      </li>
    </ul>

    <h2 class="sectionLabel">
      Items<span class="count" {@attach pulse(found)}>{found}/{items.length} found</span>
    </h2>
    <SearchField bind:query label="Search this set" placeholder="Search {items.length} by name, place or note" />

    {#each shownRegions as region (region.region)}
      <section class="region" in:rise>
        <h3 class="sectionLabel regionLabel">
          {region.region}<span
            class={['count', region.found === region.total && 'complete']}
            {@attach pulse(region.found)}
          >
            {region.found}/{region.total}
          </span>
        </h3>
        <div class="rows ticket">
          {#each region.items as item (item.id)}
            <div class="rowWrap" in:rise>
              <CollectibleRow
                {item}
                expanded={expandedItemId === item.id}
                ontoggleexpanded={() => toggleExpanded(item.id)}
              />
            </div>
          {/each}
        </div>
      </section>
    {:else}
      <p class="quiet" in:rise>Nothing matches “{query}”.</p>
    {/each}

    {#if page.hiddenCount}
      <button class="button more" id="showMoreItems" onclick={() => (limit += COLLECTIBLE_PAGE_SIZE)}>
        Show {Math.min(COLLECTIBLE_PAGE_SIZE, page.hiddenCount)} more<span class="serial">{page.hiddenCount} left</span>
      </button>
    {/if}

    {#if sources.length}
      <p class="sources">
        Sources
        {#each sources as source (source.url)}<a href={source.url} target="_blank" rel="noopener">
            {source.host}
          </a>{/each}
      </p>
    {/if}
  {/if}
</Screen>

<style>
  .quiet {
    margin: var(--space-4) 0;
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .mapCard {
    margin: var(--space-6) 0 0;
  }
  .mapCard :global(svg) {
    color: var(--color-text-muted);
  }
  .switch {
    position: relative;
    flex: none;
    width: 51px;
    height: 31px;
    margin-left: auto;
    border-radius: 16px;
    background: var(--color-surface-pressed);
    transition: background-color var(--duration-base) var(--ease-out);
  }
  .switch.on {
    background: var(--color-success);
  }
  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: var(--color-text);
    box-shadow: var(--shadow-raised);
    transition: translate var(--duration-base) var(--ease-spring);
  }
  .on .knob {
    translate: 20px 0;
  }
  .region {
    content-visibility: auto;
    contain-intrinsic-size: auto 300px;
  }
  .regionLabel {
    margin-top: var(--space-4);
  }
  .count.complete {
    color: var(--color-success);
  }
  .rows {
    border-radius: var(--radius-large);
  }
  .rowWrap + .rowWrap {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .more {
    width: 100%;
    margin-top: var(--space-4);
  }
  .more .serial {
    color: var(--color-text-muted);
  }
  .sources {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
    margin: var(--space-6) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-faint);
  }
  .sources a {
    display: inline-flex;
    align-items: center;
    min-height: var(--tap-min);
    color: var(--color-text-muted);
    text-underline-offset: 3px;
  }
</style>
