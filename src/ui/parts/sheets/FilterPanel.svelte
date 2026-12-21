<!-- The one filter menu: types, who plays it, hide done, missables only. Writes the saved preferences directly, so the
     map and lists that read them follow along. -->
<script lang="ts">
  import {preferencesDocument} from '../../../app/progress.svelte.ts';
  import {haptic} from '../../../kit/haptics.ts';
  import {STEP_TYPES} from '../../../model/guide.ts';
  import {activeFilterCount, noFilters} from '../../../model/search.ts';
  import type {StepType} from '../../../model/types.ts';
  import Switch from './Switch.svelte';
  import {radioGroupKeys} from '../radioGroupKeys.ts';

  const preferences = $derived(preferencesDocument.value);
  const STEP_TYPE_KEYS = Object.keys(STEP_TYPES) as StepType[];
  const WHO_OPTIONS = [
    ['all', 'Anyone'],
    ['J', 'Jason'],
    ['L', 'Lucia'],
  ] as const;

  function toggleType(type: StepType) {
    const types = preferences.types;
    preferences.types = types.includes(type) ? types.filter((each) => each !== type) : [...types, type];
    haptic();
  }
  function resetFilters() {
    Object.assign(preferences, noFilters());
    haptic();
  }
</script>

<div class="panel" id="filterPanel">
  <p class="groupLabel">Type</p>
  <div class="types">
    {#each STEP_TYPE_KEYS as type (type)}
      <button
        class="check typeOption"
        id="filterType-{type}"
        aria-pressed={preferences.types.includes(type)}
        onclick={() => toggleType(type)}
      >
        <span class="box">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>{STEP_TYPES[type].label}
      </button>
    {/each}
  </div>

  <p class="groupLabel">Playing as</p>
  <div class="segmented whoChoice" role="radiogroup" {@attach radioGroupKeys} aria-label="Playing as">
    {#each WHO_OPTIONS as [who, label] (who)}
      <button
        role="radio"
        id="filterWho-{who}"
        aria-checked={preferences.who === who}
        onclick={() => {
          preferences.who = who;
          haptic();
        }}
      >
        {label}
      </button>
    {/each}
  </div>

  <ul class="group">
    <li>
      <Switch
        id="filterHideDone"
        label="Hide done"
        checked={preferences.hideDone}
        onchange={(checked) => (preferences.hideDone = checked)}
      />
    </li>
    <li>
      <Switch
        id="filterOnlyMissables"
        label="Missables only"
        checked={preferences.onlyMissables}
        onchange={(checked) => (preferences.onlyMissables = checked)}
      />
    </li>
  </ul>

  <button class="button reset" id="resetFilters" disabled={activeFilterCount(preferences) === 0} onclick={resetFilters}>
    Reset filters
  </button>
</div>

<style>
  .panel {
    padding: var(--space-3) 0 var(--space-5);
  }
  .types {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px var(--space-2);
    margin-bottom: var(--space-4);
  }
  .typeOption {
    width: 100%;
    height: auto;
    min-height: var(--tap-min);
    display: flex;
    justify-content: flex-start;
    gap: var(--space-3);
    padding: 0 var(--space-4);
    border-radius: var(--radius-small);
    font: var(--font-callout);
    color: var(--color-text);
    text-align: left;
  }
  .typeOption:active {
    background: var(--color-surface-pressed);
  }
  .typeOption .box {
    flex: none;
    width: 22px;
    height: 22px;
    border-radius: var(--radius-small);
  }
  .whoChoice {
    margin-bottom: var(--space-4);
  }
  .whoChoice button {
    min-height: var(--tap-min);
  }
  .group {
    margin-bottom: var(--space-3);
    background: var(--color-surface-raised);
  }
  .reset {
    width: 100%;
    min-height: var(--tap-min);
  }
</style>
