<!-- What the map prints: the route's pins (the list's filters, shared), the collectible sets drawn as silver diamonds
     (unfound only), and a small key. -->
<script lang="ts">
  import {lazyData, loadCollectibles} from '../../../app/lazyData.svelte.ts';
  import {preferencesDocument, progressDocument} from '../../../app/progress.svelte.ts';
  import {haptic} from '../../../kit/haptics.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {STEP_TYPES} from '../../../model/guide.ts';
  import {filtersActive} from '../../../model/mapLayers.ts';
  import MapDrawer from './MapDrawer.svelte';

  let {stepsShown, stepsTotal, onclose}: {stepsShown: number; stepsTotal: number; onclose: () => void} = $props();
  void loadCollectibles();

  const preferences = $derived(preferencesDocument.value);
  const WHO_OPTIONS = [
    {value: 'all', label: 'Either'},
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
  <button class="check toggleRow" {id} aria-pressed={on} {onclick}>
    <span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
    <span class="label">{label}</span>
    {#if detail}<span class="detail serial" {@attach pulse(detail)}>{detail}</span>{/if}
  </button>
{/snippet}

<MapDrawer id="mapLayers" heading="Layers" {onclose}>
  <h3 class="sectionLabel first">
    Route pins <span class="count" {@attach pulse(stepsShown)}>{stepsShown} of {stepsTotal}</span>
  </h3>
  {#if preferences.types.length}
    <p class="note">Only {preferences.types.map((type) => STEP_TYPES[type].label).join(', ')}</p>
  {/if}
  {@render toggleRow('mapHideDone', 'Hide done', preferences.hideDone, () => {
    preferencesDocument.value.hideDone = !preferences.hideDone;
    haptic();
  })}
  {@render toggleRow('mapOnlyMissables', 'Only missables', preferences.onlyMissables, () => {
    preferencesDocument.value.onlyMissables = !preferences.onlyMissables;
    haptic();
  })}
  <div class="segmented playingAs" role="radiogroup" aria-label="Playing as">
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

  <h3 class="sectionLabel">Collectibles <span class="count">unfound only</span></h3>
  {#if sets}
    {#each sets as set (set.id)}
      {@render toggleRow('mapSet-' + set.id, set.label, set.on, () => toggleSet(set.id), set.left + ' left')}
    {/each}
  {:else}
    <p class="note">Loading sets…</p>
  {/if}

  <h3 class="sectionLabel">Key</h3>
  <ul class="key">
    <li><span class="sample current"></span>Up next</li>
    <li><span class="sample missable"></span>Missable</li>
    <li><span class="sample approximate"></span>Approx. area</li>
    <li><span class="sample done"></span>Done</li>
    <li><span class="sample collectible"></span>Collectible</li>
    <li><span class="sample ink"></span>Ink = chapter</li>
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
    border-radius: 6px;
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
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2) var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .key li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .sample {
    flex: none;
    width: 12px;
    height: 12px;
    margin: 3px;
    border-radius: 50%;
    background: var(--ink-chapter-3);
  }
  .sample.current {
    background: var(--color-accent);
  }
  .sample.missable {
    box-shadow:
      0 0 0 2px var(--color-surface),
      0 0 0 4px var(--color-missable);
  }
  .sample.approximate {
    background: none;
    box-shadow: inset 0 0 0 3px var(--ink-chapter-2);
  }
  .sample.done {
    opacity: 0.4;
  }
  .sample.collectible {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    transform: rotate(45deg);
    background: var(--foil-mid);
  }
  .sample.ink {
    background: conic-gradient(
      var(--ink-chapter-1) 0 25%,
      var(--ink-chapter-2) 0 50%,
      var(--ink-chapter-3) 0 75%,
      var(--ink-chapter-4) 0
    );
  }
</style>
