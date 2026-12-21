<!-- The Checklists tab: the 100% readout (trophies, sets complete, gang operations), then the collectible sets as play
     spots on a ticket (the 20 card sets folded into one Cards spot that unfolds them), then the doors to the trophy list
     and the gang operations. The 1,215 collectibles load as their own chunk on first visit; skeleton spots hold their
     place until then. -->
<script module lang="ts">
  /** the card sets stay unfolded while the app is open: back from a card set lands on the list it was opened from */
  const cardSetsDisclosure = $state({open: false});
</script>

<script lang="ts">
  import {lazyData, loadCollectibles} from '../../app/lazyData.svelte.ts';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import {fold, reveal as revealList} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {countFound} from '../../model/checklists.ts';
  import {GANG_STEPS, TROPHIES} from '../../model/guide.ts';
  import {countDone} from '../../model/story.ts';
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
  const gang = $derived(countDone(progressDocument.value, GANG_STEPS));
  const openSet = (setId: string) => navigator.push({screen: 'set', setId});
</script>

{#snippet spotRows(list: NonNullable<typeof sets>)}
  {#each list as { set, name, found, target }, index (set.id)}
    {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
    <PlaySpotRow rowId="set-{set.id}" {name} {found} {target} onopen={() => openSet(set.id)} />
  {/each}
{/snippet}

<Screen id="lists" title="Checklists" largeTitle>
  <HundredPercentStrip {setsComplete} setsTotal={sets?.length ?? null} />

  <h2 class="sectionLabel">Collectibles</h2>
  {#if sets}
    <div class="ticket" {@attach revealList}>
      {@render spotRows(otherSets)}
      <div class="perforation" aria-hidden="true"></div>
      <PlaySpotRow
        rowId="cards"
        name="Cards · {cardSets.length} sets"
        found={cardsFound}
        target={cardsTotal}
        expanded={cardSetsDisclosure.open}
        onopen={() => (cardSetsDisclosure.open = !cardSetsDisclosure.open)}
      />
      {#if cardSetsDisclosure.open}
        <div class="cardSets" id="cardSets" transition:fold>
          <div class="perforation" aria-hidden="true"></div>
          {@render spotRows(cardSets)}
        </div>
      {/if}
    </div>
  {:else}
    <div class="ticket" aria-busy="true" aria-label="Loading collectibles">
      {#each {length: SKELETON_ROWS}, index (index)}
        {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
        <div class="skeleton" aria-hidden="true">
          <span class="numeralField"></span><span class="bars"><i></i><i></i></span>
        </div>
      {/each}
    </div>
  {/if}

  <h2 class="sectionLabel">Trophies and gang ops</h2>
  <div class="ticket">
    <PlaySpotRow
      rowId="trophies"
      name="Trophy list"
      found={trophiesEarned}
      target={TROPHIES.length}
      onopen={() => navigator.push({screen: 'trophies'})}
    />
    <div class="perforation" aria-hidden="true"></div>
    <PlaySpotRow
      rowId="gangOperations"
      name="Gang operations"
      found={gang.done}
      target={gang.total}
      onopen={() => navigator.push({screen: 'chapter', chapterKey: 'any'})}
    />
  </div>
</Screen>

<style>
  .perforation {
    margin: 0;
    background: var(--perforation), var(--color-surface);
  }
  /* the card sets sit a step in from the Cards spot that folds them */
  .cardSets {
    background: color-mix(in srgb, var(--color-text) 3%, var(--color-surface));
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
    border-radius: var(--radius-xs);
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
