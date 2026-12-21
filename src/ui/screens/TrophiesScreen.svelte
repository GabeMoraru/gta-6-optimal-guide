<!-- The trophy list: earned of 55 in big serial numerals, one search, then a section per tier (Platinum, Gold,
     Silver, Bronze) with its earned count. -->
<script lang="ts">
  import {navigator} from '../../app/navigation.svelte.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import {pulse, rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {trophiesByTier} from '../../model/checklists.ts';
  import {TROPHIES} from '../../model/guide.ts';
  import SearchField from '../parts/lists/SearchField.svelte';
  import TallyHeader from '../parts/lists/TallyHeader.svelte';
  import TrophyRow from '../parts/lists/TrophyRow.svelte';
  import {TIER_INK} from '../parts/lists/tierInk.ts';

  let query = $state('');
  const earned = $derived(TROPHIES.filter((trophy) => progressDocument.value.trophies[trophy.id]).length);
  const missableLeft = $derived(
    TROPHIES.filter((trophy) => trophy.missable && !progressDocument.value.trophies[trophy.id]).length,
  );
  const sections = $derived(trophiesByTier(TROPHIES, progressDocument.value.trophies, query));
  const facts = $derived([
    {text: `${TROPHIES.filter((trophy) => trophy.hidden).length} hidden`},
    ...(missableLeft ? [{text: `${missableLeft} missable left`, warn: true}] : []),
  ]);
</script>

<Screen id="trophies" title="Trophies" largeTitle onback={() => navigator.pop()}>
  <TallyHeader value={earned} target={TROPHIES.length} verb="earned" {facts} />
  <SearchField bind:query label="Search trophies" placeholder="Search by name, description or tip" />

  {#each sections as section (section.tier)}
    <section class="tier" style:--tier-ink={TIER_INK[section.tier]} in:rise>
      <h2 class="sectionLabel">
        <span class="inkDot" aria-hidden="true"></span>{section.tier}<span
          class="count"
          {@attach pulse(section.earned)}
        >
          {section.earned}/{section.trophies.length}
        </span>
      </h2>
      <div class="rows ticket">
        {#each section.trophies as trophy (trophy.id)}
          <div class="rowWrap" in:rise><TrophyRow {trophy} /></div>
        {/each}
      </div>
    </section>
  {:else}
    <p class="quiet" in:rise>No trophy matches “{query}”.</p>
  {/each}
</Screen>

<style>
  .inkDot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    align-self: center;
    background: var(--tier-ink);
    rotate: 45deg;
  }
  .sectionLabel {
    color: var(--tier-ink);
  }
  .sectionLabel .count {
    color: var(--color-text-muted);
  }
  .rows {
    border-radius: var(--radius-large);
  }
  .rowWrap + .rowWrap {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .quiet {
    margin: var(--space-4) 0;
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
</style>
