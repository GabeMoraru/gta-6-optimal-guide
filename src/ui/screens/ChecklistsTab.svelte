<!-- The Checklists tab: the 100% readout (trophies, sets complete, gang operations), then the collectible sets as play
     spots on a ticket (card sets under their own heading with a total), then the trophy list. The 1,215 collectibles
     load as their own chunk on first visit; skeleton spots hold their place until then. -->
<script lang="ts">
  import {lazyData, loadCollectibles} from '../../app/lazyData.svelte.ts';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import {reveal as revealList} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {countFound} from '../../model/checklists.ts';
  import {TROPHIES} from '../../model/guide.ts';
  import HundredPercentStrip from '../parts/lists/HundredPercentStrip.svelte';
  import PlaySpotRow from '../parts/lists/PlaySpotRow.svelte';

  void loadCollectibles();

  const SKELETON_ROWS = 6;
  const sets = $derived.by(() => {
    const collectibles = lazyData.collectibles;
    if (!collectibles) return null;
    const found = progressDocument.value.found;
    return collectibles.COLLECTIBLE_SETS.map((set) => ({
      set,
      name: collectibles.setLabel(set),
      isCards: collectibles.isCardSet(set),
      found: countFound(found, collectibles.COLLECTIBLES_BY_SET.get(set.id) ?? []),
      target: collectibles.targetOf(set),
    }));
  });
  const otherSets = $derived(sets?.filter((each) => !each.isCards) ?? []);
  const cardSets = $derived(sets?.filter((each) => each.isCards) ?? []);
  const cardsFound = $derived(cardSets.reduce((sum, each) => sum + each.found, 0));
  const cardsTotal = $derived(cardSets.reduce((sum, each) => sum + each.target, 0));
  const setsComplete = $derived(sets ? sets.filter((each) => each.found >= each.target).length : null);
  const trophiesEarned = $derived(TROPHIES.filter((trophy) => progressDocument.value.trophies[trophy.id]).length);
  const openSet = (setId: string) => navigator.push({screen: 'set', setId});
</script>

{#snippet spotList(list: NonNullable<typeof sets>)}
  <div class="spots ticket" {@attach revealList}>
    {#each list as { set, name, found, target }, index (set.id)}
      {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
      <PlaySpotRow rowId="set-{set.id}" {name} {found} {target} onopen={() => openSet(set.id)} />
    {/each}
  </div>
{/snippet}

<Screen id="lists" title="Checklists" largeTitle>
  <HundredPercentStrip {setsComplete} setsTotal={sets?.length ?? null} />

  <h2 class="sectionLabel">Collectibles</h2>
  {#if sets}
    {@render spotList(otherSets)}
    <h2 class="sectionLabel">Cards<span class="count">{cardsFound}/{cardsTotal}</span></h2>
    {@render spotList(cardSets)}
  {:else}
    <div class="spots ticket" aria-busy="true" aria-label="Loading collectibles">
      {#each {length: SKELETON_ROWS}, index (index)}
        {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
        <div class="skeleton" aria-hidden="true">
          <span class="numeralField"></span><span class="bars"><i></i><i></i></span>
        </div>
      {/each}
    </div>
  {/if}

  <h2 class="sectionLabel">Trophies</h2>
  <div class="spots ticket">
    <PlaySpotRow
      rowId="trophies"
      name="Trophy list"
      found={trophiesEarned}
      target={TROPHIES.length}
      onopen={() => navigator.push({screen: 'trophies'})}
    />
  </div>
</Screen>

<style>
  .spots {
    border-radius: var(--radius-large);
  }
  .perforation {
    margin: 0;
    background: var(--perforation), var(--color-surface);
  }
  .skeleton {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 68px;
  }
  .skeleton .numeralField {
    align-self: stretch;
    width: 58px;
    background: var(--color-surface-raised);
  }
  .bars {
    flex: 1;
    display: grid;
    gap: 9px;
    padding-right: var(--space-6);
  }
  .bars i {
    height: 14px;
    border-radius: 4px;
    background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--color-text) 6%, transparent), transparent)
      0 0 / 200% 100% var(--color-surface-raised);
    animation: shimmer 1.4s linear infinite;
  }
  .bars i + i {
    width: 40%;
    height: 8px;
  }
  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bars i {
      animation: none;
    }
  }
</style>
