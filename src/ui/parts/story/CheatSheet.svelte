<!-- The cheat sheet: the systems that decide a run (survival, stealth, heat, then the route's own cards), each a card
     that folds open. Rows are label + guide text, the labels in one column per card. -->
<script lang="ts">
  import {CHEATSHEET, HEAT_RULES, STEALTH_RULES, SURVIVAL_RULES} from '../../../model/guide.ts';
  import Rich from '../Rich.svelte';
  import FoldCard from './FoldCard.svelte';

  // money lives in the Money section; the best ending in the Ending section, which also keeps its finale choices
  // under foil (this card would print them plainly)
  const COVERED_BY_OTHER_SECTIONS = new Set(['Money gates', 'Family Savings perks', 'Best ending needs']);
  const cards = [
    {h: 'Stay alive in fights', rows: SURVIVAL_RULES},
    {h: 'Stealth basics', rows: STEALTH_RULES},
    {h: 'Lose the heat, in order', rows: HEAT_RULES},
    ...CHEATSHEET.filter((card) => !COVERED_BY_OTHER_SECTIONS.has(card.h)),
  ];
</script>

{#each cards as card, index (card.h)}
  <FoldCard title={card.h} count={card.rows.length} id="sheet-{index}">
    <dl class="rows">
      {#each card.rows as [label, text] (label)}
        <div class="row">
          <dt>{label}</dt>
          <dd><Rich {text} ownerId="sheet" /></dd>
        </div>
      {/each}
    </dl>
  </FoldCard>
{/each}

<style>
  /* one label column per card, as wide as its longest label (up to 40%) */
  .rows {
    margin: 0;
    display: grid;
    grid-template-columns: fit-content(40%) 1fr;
    column-gap: var(--space-4);
  }
  .row {
    display: contents;
  }
  dt,
  dd {
    padding: var(--space-2) 0;
  }
  .row + .row > * {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  dt {
    padding-top: calc(var(--space-2) + 2px);
    font: var(--font-caption);
    letter-spacing: 0.02em;
    color: var(--color-text-muted);
  }
  dd {
    margin: 0;
    font: var(--font-callout);
  }
</style>
