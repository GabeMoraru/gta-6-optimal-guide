<!-- What the map prints: the route's pins (the list's filters, shared; whether pins off the way ahead print faint),
     the collectible sets drawn as silver diamonds (unfound only), and a two-line key to the inks. -->
<script lang="ts">
  import {lazyData, loadCollectibles} from '../../../app/lazyData.svelte.ts';
  import {preferencesDocument, progressDocument} from '../../../app/progress.svelte.ts';
  import {haptic} from '../../../kit/haptics.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {CHAPTERS, STEP_TYPES, WHO_LABEL} from '../../../model/guide.ts';
  import {chapterInk} from '../chapterInk.ts';
  import {filtersActive} from '../../../model/mapLayers.ts';
  import MapDrawer from './MapDrawer.svelte';
  import {radioGroupKeys} from '../radioGroupKeys.ts';

  let {
    stepsShown,
    stepsTotal,
    onclose,
  }: {
    stepsShown: number;
    stepsTotal: number;
    onclose: () => void;
  } = $props();
  // one swatch per ink: the Prologue shares Chapter 1's, post-game and any-time steps share the gold
  const INK_SWATCHES = [
    {label: '1', chapter: 1},
    {label: '2', chapter: 2},
    {label: '3', chapter: 3},
    {label: '4', chapter: 4},
    {label: '5', chapter: 5},
    {label: 'Any time', chapter: null},
  ].filter(({chapter}) => CHAPTERS.some((each) => each.number === chapter));
  void loadCollectibles();

  const preferences = $derived(preferencesDocument.value);
  const WHO_OPTIONS = [
    {value: 'all', label: WHO_LABEL.any},
    {value: 'J', label: 'Jason'},
    {value: 'L', label: 'Lucia'},
  ] as const;
  const sets = $derived.by(() => {
    const data = lazyData.collectibles;
    if (!data) return null;
    const found = progressDocument.value.found;
    return data.COLLECTIBLE_SETS.map((set) => ({
      id: set.id,
      label: data.isCardSet(set) ? 'Cards · ' + data.setLabel(set) : set.label,
      left: (data.COLLECTIBLES_BY_SET.get(set.id) ?? []).filter((item) => !found[item.id]).length,
      on: preferences.mapCollectibleSets.includes(set.id),
    }));
  });

  function toggleSet(setId: string) {
    const list = preferencesDocument.value.mapCollectibleSets;
    const at = list.indexOf(setId);
    if (at >= 0) list.splice(at, 1);
    else list.push(setId);
    haptic();
  }
  function resetFilters() {
    Object.assign(preferencesDocument.value, {types: [], who: 'all', hideDone: false, onlyMissables: false});
    haptic();
  }
</script>

{#snippet toggleRow(id: string, label: string, on: boolean, onclick: () => void, detail?: string)}
  <button class="check toggleRow" {id} role="checkbox" aria-checked={on} {onclick}>
    <span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
    <span class="label">{label}</span>
    {#if detail}<span class="detail serial" {@attach pulse(detail)}>{detail}</span>{/if}
  </button>
{/snippet}

<MapDrawer id="mapLayers" heading="Layers" {onclose}>
  <h2 class="sectionLabel first">
    Route pins <span class="count" {@attach pulse(stepsShown)}>{stepsShown} of {stepsTotal}</span>
  </h2>
  {#if preferences.types.length}
    <p class="note">Only {preferences.types.map((type) => STEP_TYPES[type].label).join(', ')}</p>
  {/if}
  {@render toggleRow('mapFadeOffWay', 'Fade pins off the way ahead', preferences.mapFadeOffWayAhead, () => {
    preferencesDocument.value.mapFadeOffWayAhead = !preferences.mapFadeOffWayAhead;
    haptic();
  })}
  {@render toggleRow('mapHideDone', 'Hide done', preferences.hideDone, () => {
    preferencesDocument.value.hideDone = !preferences.hideDone;
    haptic();
  })}
  {@render toggleRow('mapOnlyMissables', 'Missables only', preferences.onlyMissables, () => {
    preferencesDocument.value.onlyMissables = !preferences.onlyMissables;
    haptic();
  })}
  <div class="segmented playingAs" role="radiogroup" {@attach radioGroupKeys} aria-label="Playing as">
    {#each WHO_OPTIONS as option (option.value)}
      <button
        role="radio"
        aria-checked={preferences.who === option.value}
        onclick={() => {
          preferencesDocument.value.who = option.value;
          haptic();
        }}
      >
        {option.label}
      </button>
    {/each}
  </div>
  {#if filtersActive(preferences)}
    <button class="linkButton reset" id="mapResetFilters" onclick={resetFilters}>Show every pin</button>
  {/if}

  <h2 class="sectionLabel">Collectibles <span class="count">unfound only</span></h2>
  {#if sets}
    {#each sets as set (set.id)}
      {@render toggleRow('mapSet-' + set.id, set.label, set.on, () => toggleSet(set.id), set.left + ' left')}
    {/each}
  {:else}
    <p class="note">Loading sets…</p>
  {/if}

  <h2 class="sectionLabel">Key</h2>
  <ul class="key">
    <li class="inks">
      Chapter ink
      {#each INK_SWATCHES as swatch (swatch.label)}
        <span class="keyItem"><span class="sample" style:--ink={chapterInk(swatch.chapter)}></span>{swatch.label}</span>
      {/each}
    </li>
    <li>
      <span class="keyItem"><span class="sample current"></span>Up next</span>
      <span class="keyItem"><span class="sample missable"></span>Missable</span>
      <span class="keyItem"><span class="sample way"></span><span class="sample tear"></span>Way to no return</span>
    </li>
  </ul>
</MapDrawer>

<style>
  .sectionLabel.first {
    margin-top: 0;
  }
  .note {
    margin: 0 0 var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .toggleRow.check {
    display: flex;
    justify-content: flex-start;
    gap: var(--space-3);
    width: 100%;
    height: auto;
    min-height: var(--tap-min);
    text-align: left;
    color: var(--color-text);
    font: var(--font-callout);
  }
  .toggleRow .box {
    width: 22px;
    height: 22px;
    border-radius: var(--radius-small);
  }
  .label {
    flex: 1;
    min-width: 0;
  }
  .detail {
    color: var(--color-text-muted);
  }
  .playingAs {
    margin: var(--space-2) 0;
  }
  .playingAs button {
    min-height: var(--tap-min);
  }
  .reset {
    display: block;
    font: var(--font-callout);
  }
  .key {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .key li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
  }
  .inks {
    color: var(--color-text);
  }
  .keyItem {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--color-text-muted);
  }
  .sample {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--ink, var(--color-text-muted));
  }
  .sample.current {
    width: 12px;
    height: 12px;
    background: radial-gradient(circle, var(--color-on-accent) 0 1.5px, var(--color-accent) 2px);
  }
  .sample.missable {
    width: 7px;
    height: 7px;
    margin: 0 2px;
    box-shadow:
      0 0 0 1.5px var(--color-surface),
      0 0 0 3px var(--color-missable);
  }
  /* the line and the coral perforated ring it stops at, as on the map */
  .sample.way {
    width: 14px;
    height: 3px;
    border-radius: var(--radius-2xs);
    background: var(--ink-chapter-3);
  }
  .sample.tear {
    width: 11px;
    height: 11px;
    margin-left: -6px;
    background: none;
    border: 2px dotted var(--color-missable);
  }
</style>
