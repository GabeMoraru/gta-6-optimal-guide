<!-- Where a step happens, two levels deep: the street-level crop (default, when the step has one) or the region on
     the poster; the location in words, the exact-spot link, the big map; numbered spots that switch street views. -->
<script lang="ts">
  import {loadStreetViews, lazyData} from '../../../app/lazyData.svelte.ts';
  import {showStepOnMap} from '../../../app/navigation.svelte.ts';
  import {rise} from '../../../kit/transitions.ts';
  import {pointOf, shortTitle, type Step} from '../../../model/guide.ts';
  import {districtNameOf, hasRegionMap} from '../../../model/stepMap.ts';
  import Icon from '../Icon.svelte';
  import {glideOnReflow} from '../glideOnReflow.ts';
  import RegionMap from './RegionMap.svelte';
  import StreetView from './StreetView.svelte';
  import {radioGroupKeys} from '../radioGroupKeys.ts';

  let {step}: {step: Step} = $props();

  $effect(() => void loadStreetViews());
  const loading = $derived(!lazyData.streetViews);
  const views = $derived(lazyData.streetViews?.STREET_VIEWS[step.id] ?? []);
  let chosenLevel = $state<'street' | 'region'>('street');
  let viewIndex = $state(0);
  const level = $derived(views.length && chosenLevel === 'street' ? 'street' : 'region');
  const view = $derived(views[viewIndex] ?? views[0]);
  const position = $derived(step.position);
  const spots = $derived(position?.spots ?? []);
  const pinLabel = $derived(position?.label ?? shortTitle(step));
  const spotLabel = (spotNumber: number) => spots[spotNumber - 1]?.[2] ?? 'Spot ' + spotNumber;
  const shown = $derived(loading || views.length > 0 || hasRegionMap(step));

  const cleanTitle = $derived(
    step.t
      .replace(/[⏳:→·]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
  const exactLink = $derived(
    position?.link
      ? {url: position.link, label: position.linkAll ? 'All spots on GTA Boss' : 'Open exact spot'}
      : {
          url: 'https://www.google.com/search?q=' + encodeURIComponent(`GTA 6 ${cleanTitle} location map`),
          label: position?.pos ? 'Search guides' : 'Find exact spot',
        },
  );
  const viewForSpot = (spotNumber: number) => views.findIndex((each) => each.focus === spotNumber);
  const pinChip = $derived(views.length > 1 && views[0].focus === 'pin');
  // spots that all share one name (possible spawns) print as numbers only: the location line names the chosen one
  // one spot whose street view is the only one: the map and the location line already show it, a chip would be a dead control
  const onlySpotAlreadyShown = $derived(spots.length === 1 && !pinChip && views.length === 1 && views[0].focus === 1);
  const spotsShareOneName = $derived(spots.length > 1 && new Set(spots.map((spot) => spot[2])).size === 1);
  // the location line says what the map shows: it changes with the level and the street view
  const locationKey = $derived(level === 'street' && view ? view.img : 'region');

  function showView(index: number) {
    viewIndex = index;
    chosenLevel = 'street';
  }
</script>

{#if shown}
  <section class="stepMap" {@attach glideOnReflow}>
    <div class="head">
      <h2 class="sectionLabel">Map</h2>
      {#if views.length}
        <div
          class="segmented levels"
          role="radiogroup"
          {@attach radioGroupKeys}
          aria-label="Map detail"
          in:rise={{y: 6}}
        >
          {#each [['street', 'Street'], ['region', 'Region']] as const as [key, label] (key)}
            <button role="radio" aria-checked={level === key} onclick={() => (chosenLevel = key)}>{label}</button>
          {/each}
        </div>
      {/if}
    </div>

    <div class={['box', loading && 'skeleton']}>
      {#if !loading}
        {#key level === 'street' ? view.img : 'region'}
          <div class="layer" transition:rise={{y: 0, duration: 260}}>
            {#if level === 'street'}
              <StreetView {view} title={pinLabel} {pinLabel} {spotLabel} />
            {:else}
              <RegionMap {step} />
            {/if}
          </div>
        {/key}
      {/if}
    </div>

    {#key locationKey}
      <p class="location" in:rise={{y: 4}}>
        {#if level === 'street' && view}
          <span class="label"><Icon name="pin" />{view.focus === 'pin' ? pinLabel : spotLabel(view.focus)}</span>
          {#if view.road}<span>near {view.road}</span>{/if}
          {#if view.focus === 'pin'}<span>exact start</span>{/if}
        {:else if position?.pos}
          <span class="label"><Icon name="pin" />{pinLabel}</span><span>exact start</span>
        {:else if spots.length}
          <span class="label">{spots.length} exact spot{spots.length > 1 ? 's' : ''}</span>
        {:else}
          <span class="label approximate">Approx. area: {districtNameOf(step)}</span><span>exact spot unknown</span>
        {/if}
      </p>
    {/key}

    {#if spots.length && spots.length <= 8 && !onlySpotAlreadyShown}
      <div class="spots">
        {#if pinChip}
          <button class="spotChip" aria-pressed={level === 'street' && viewIndex === 0} onclick={() => showView(0)}>
            <i class="pinMark"></i>{pinLabel}
          </button>
        {/if}
        {#each spots as [, , name], index (name + index)}
          {#if viewForSpot(index + 1) > -1}
            <button
              class={['spotChip', spotsShareOneName && 'numberOnly']}
              aria-label={spotsShareOneName ? `${index + 1}. ${name}` : undefined}
              aria-pressed={level === 'street' && viewIndex === viewForSpot(index + 1)}
              onclick={() => showView(viewForSpot(index + 1))}
            >
              <i>{index + 1}</i>{#if !spotsShareOneName}{name}{/if}
            </button>
          {:else}
            <span class="spotChip still"><i>{index + 1}</i>{name}</span>
          {/if}
        {/each}
      </div>
    {:else if views.length > 1}
      <label class="viewPicker">
        <span>Street view of</span>
        <select value={viewIndex} onchange={(event) => showView(Number(event.currentTarget.value))}>
          {#each views as each, index (index)}
            <option value={index}>{each.focus === 'pin' ? pinLabel : `${each.focus}. ${spotLabel(each.focus)}`}</option>
          {/each}
        </select>
      </label>
    {/if}

    <div class="mapActions">
      {#if pointOf(step)}
        <button class="button" id="showStepOnMap" onclick={() => showStepOnMap(step.id)}>
          <Icon name="map" />Big map
        </button>
      {/if}
      <a class="button" href={exactLink.url} target="_blank" rel="noopener">
        {exactLink.label}<Icon name="external" />
      </a>
    </div>
  </section>
{/if}

<style>
  .stepMap {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 48px;
  }
  .head .sectionLabel {
    margin: 0;
  }
  .levels {
    width: 180px;
  }
  .levels button {
    min-height: 44px;
  }
  .box {
    position: relative;
    aspect-ratio: 4 / 3;
    border-radius: var(--radius-large);
    overflow: hidden;
    isolation: isolate;
    background: var(--color-surface-raised);
    box-shadow:
      var(--shadow-raised),
      inset 0 0 0 1px var(--color-line);
  }
  .box::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
    pointer-events: none;
  }
  .layer {
    position: absolute;
    inset: 0;
  }
  /* loading the street views: a quiet sheen crosses the empty box */
  .skeleton {
    background:
      linear-gradient(
          100deg,
          transparent 30%,
          color-mix(in srgb, var(--color-text) 6%, transparent) 50%,
          transparent 70%
        )
        0 0 / 250% 100%,
      var(--color-surface-raised);
    animation: sheen 1.2s var(--ease-out) infinite;
  }
  @keyframes sheen {
    from {
      background-position-x: 120%;
    }
    to {
      background-position-x: -120%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
    }
  }
  .location {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px var(--space-2);
    margin: var(--space-1) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  /* the place on its own line, its details below it, separated by dots between them only */
  .location .label {
    flex-basis: 100%;
  }
  .location > span:not(.label) + span::before {
    content: '·';
    margin-right: var(--space-2);
    color: var(--color-text-faint);
  }
  .label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font: var(--font-callout);
    font-weight: 600;
    color: var(--color-text);
  }
  .label :global(svg) {
    width: 16px;
    height: 16px;
    color: var(--color-accent);
  }
  .approximate {
    color: var(--color-text-muted);
  }
  .spots {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .spotChip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 44px;
    max-width: 100%;
    padding: 0 var(--space-3) 0 6px;
    border: 0;
    border-radius: var(--radius-pill);
    font: var(--font-footnote);
    font-weight: 600;
    color: var(--color-text);
    background: var(--color-surface);
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
    text-align: left;
    transition:
      box-shadow var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) var(--ease-out);
  }
  .spotChip.numberOnly {
    justify-content: center;
    width: 44px;
    padding: 0;
  }
  .spotChip.still {
    min-height: 36px;
    color: var(--color-text-muted);
    box-shadow: inset 0 0 0 1px var(--color-line);
  }
  .spotChip i {
    display: grid;
    place-items: center;
    flex: none;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font: 800 var(--font-size-display-xs) / 1 var(--font-family-display);
    font-style: normal;
    color: var(--color-background);
    background: var(--color-text-muted);
  }
  .spotChip .pinMark {
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg) scale(0.8);
    background: var(--color-accent);
  }
  .spotChip[aria-pressed='true'] {
    background: color-mix(in srgb, var(--color-accent) 14%, var(--color-surface));
    box-shadow: inset 0 0 0 2px var(--color-accent);
  }
  .spotChip[aria-pressed='true'] i:not(.pinMark) {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .spotChip:active {
    background: var(--color-surface-pressed);
  }
  .viewPicker {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .viewPicker select {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-medium);
    /* body, not callout: iOS zooms into a field under 16px, and pinch zoom is on (index.html) */
    font: var(--font-body);
    color: var(--color-text);
    background: var(--color-surface-raised);
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
  }
  .mapActions {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: var(--space-2);
  }
  .mapActions .button {
    min-height: 44px;
    white-space: normal;
    text-align: center;
    padding: 0 var(--space-3);
    font: var(--font-callout);
    font-weight: 600;
    text-decoration: none;
  }
  .mapActions :global(svg) {
    width: 18px;
    height: 18px;
  }
  .mapActions a :global(svg) {
    color: var(--color-text-muted);
  }
</style>
