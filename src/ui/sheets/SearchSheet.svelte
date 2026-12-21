<!-- Search every step, with the one filter menu folded under its button. Results are StepRows grouped by chapter; with
     nothing typed and no filter on, the current chapter's open steps. -->
<script lang="ts">
  import {currentStoryStep, preferencesDocument, progressDocument} from '../../app/progress.svelte.ts';
  import type {SheetProps} from '../../kit/sheets.svelte.ts';
  import {fold, popIn, popOut, pulse, rise} from '../../kit/transitions.ts';
  import {CHAPTERS, STEPS, chapterOfGroup, stepsOfChapter} from '../../model/guide.ts';
  import {activeFilterCount, noFilters, stepMatches} from '../../model/search.ts';
  import {isClosed, isDone} from '../../model/story.ts';
  import Icon from '../parts/Icon.svelte';
  import FilterPanel from '../parts/sheets/FilterPanel.svelte';
  import SheetStepList from '../parts/sheets/SheetStepList.svelte';

  let {close}: SheetProps = $props();

  let query = $state('');
  let filtersOpen = $state(false);
  const preferences = $derived(preferencesDocument.value);
  const filterCount = $derived(activeFilterCount(preferences));
  const searching = $derived(query.trim() !== '' || filterCount > 0);

  const currentChapter = $derived(chapterOfGroup(currentStoryStep().g));
  const results = $derived(
    searching
      ? STEPS.filter((step) => stepMatches(step, query, preferences, progressDocument.value.done))
      : stepsOfChapter(currentChapter).filter(
          (step) => !isDone(progressDocument.value, step) && !isClosed(progressDocument.value, step),
        ),
  );
  const resultsByChapter = $derived(
    CHAPTERS.map((chapter) => ({chapter, steps: results.filter((step) => chapter.groups.includes(step.group))})).filter(
      (section) => section.steps.length,
    ),
  );
  /** a tap on a filter (or the Filter button, which pushes the list down) redraws the list rising in; typing only
      updates it */
  const filterSignature = $derived(
    JSON.stringify([
      preferences.types,
      preferences.who,
      preferences.hideDone,
      preferences.onlyMissables,
      searching,
      filtersOpen,
    ]),
  );

  const focusOnOpen = (input: HTMLInputElement) => input.focus({preventScroll: true});
</script>

<div class="search">
  <div class="bar">
    <label class="fieldWrap">
      <span class="srOnly">Search the route</span>
      <Icon name="search" />
      <input
        class="field"
        id="searchQuery"
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        spellcheck="false"
        placeholder="Mission, place, code…"
        bind:value={query}
        {@attach focusOnOpen}
      />
    </label>
    <button
      class={['filterButton', filtersOpen && 'open']}
      id="toggleFilters"
      aria-expanded={filtersOpen}
      aria-controls="filterPanel"
      onclick={() => (filtersOpen = !filtersOpen)}
    >
      <Icon name="filter" />Filter
      {#if filterCount}<span class="badge serial" in:popIn out:popOut {@attach pulse(filterCount)}>
          {filterCount}
        </span>{/if}
    </button>
  </div>

  {#if filtersOpen}
    <div transition:fold><FilterPanel /></div>
  {/if}

  {#key filterSignature}
    <div class="results" in:rise={{y: 10, duration: 260}}>
      {#if searching}
        <h3 class="sectionLabel" aria-live="polite">
          Results<span class="count" {@attach pulse(results.length)}>{results.length} of {STEPS.length}</span>
        </h3>
      {:else}
        <p class="hint">Search titles, places, tips, rewards and codes. Still open in this chapter:</p>
      {/if}

      {#each resultsByChapter as { chapter, steps } (chapter.key)}
        <section transition:fold>
          <h3 class="sectionLabel">
            {chapter.title}<span class="count" {@attach pulse(steps.length)}>{steps.length}</span>
          </h3>
          <SheetStepList {steps} {close} />
        </section>
      {:else}
        <div class="empty" in:rise>
          {#if searching}
            <p><strong>Nothing matches{query.trim() ? ` “${query.trim()}”` : ''}.</strong></p>
            <p>Try a mission name, a place like Ocean Beach, or a code.</p>
            {#if filterCount}
              <p>
                {filterCount === 1 ? 'A filter is' : `${filterCount} filters are`} on.
                <button
                  class="linkButton"
                  id="resetFiltersFromEmpty"
                  onclick={() => Object.assign(preferences, noFilters())}
                >
                  Reset filters
                </button>
              </p>
            {/if}
          {:else}
            <p>Nothing open in {currentChapter.title}. Try a mission name, a place like Ocean Beach, or a code.</p>
          {/if}
        </div>
      {/each}
    </div>
  {/key}
</div>

<style>
  .search {
    min-height: calc(var(--screen) * 0.62);
  }
  .bar {
    position: sticky;
    top: calc(var(--space-2) * -1);
    z-index: 2;
    display: flex;
    gap: var(--space-2);
    margin: calc(var(--space-2) * -1) calc(var(--page-gutter) * -1) 0;
    padding: var(--space-2) var(--page-gutter);
    background: var(--color-surface);
  }
  .fieldWrap {
    position: relative;
    flex: 1;
    min-width: 0;
  }
  .fieldWrap :global(svg) {
    position: absolute;
    left: 12px;
    top: 50%;
    translate: 0 -50%;
    width: 20px;
    height: 20px;
    color: var(--color-text-faint);
    pointer-events: none;
  }
  .field:focus-visible {
    outline: none;
  }
  .field {
    min-height: var(--tap-min);
    padding-left: 40px;
    font: var(--font-body);
  }
  .filterButton {
    position: relative;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: var(--tap-min);
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-medium);
    background: var(--color-surface-raised);
    color: var(--color-text);
    font: var(--font-headline);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .filterButton.open,
  .filterButton:active {
    background: var(--color-surface-pressed);
  }
  .filterButton :global(svg) {
    width: 20px;
    height: 20px;
  }
  /* an iOS corner badge: appearing never shifts the field beside it */
  .badge {
    position: absolute;
    top: -6px;
    right: -6px;
    display: grid;
    place-items: center;
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border-radius: var(--radius-pill);
    font-size: var(--font-size-footnote);
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-surface);
  }
  .results :global(.sectionLabel:first-child) {
    margin-top: var(--space-4);
  }
  .hint,
  .empty {
    margin: var(--space-4) 0 0;
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .empty p {
    margin: 0 0 var(--space-2);
  }
  .empty strong {
    color: var(--color-text);
  }
</style>
