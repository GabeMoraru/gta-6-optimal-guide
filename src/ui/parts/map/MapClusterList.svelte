<!-- The pins stacked on one spot, as a short list: tap one to open its card. -->
<script lang="ts">
  import {reveal} from '../../../kit/transitions.ts';
  import type {MapMark} from '../../../model/mapLayers.ts';
  import Icon from '../Icon.svelte';
  import MapDrawer from './MapDrawer.svelte';

  let {
    marks,
    inkOf,
    onpick,
    onclose,
  }: {marks: MapMark[]; inkOf: (mark: MapMark) => string; onpick: (mark: MapMark) => void; onclose: () => void} =
    $props();
  const STATE_TAG = {current: 'Up next', missable: 'Missable', done: 'Done', missed: 'Missed', open: ''};
</script>

<MapDrawer id="mapClusterList" heading="{marks.length} here" {onclose}>
  <ul class="list" {@attach reveal}>
    {#each marks as mark (mark.key)}
      <li>
        <button class="row" onclick={() => onpick(mark)}>
          <span class={['swatch', mark.kind, mark.state]} style:--ink={inkOf(mark)}></span>
          <span class="label">{mark.label}</span>
          {#if STATE_TAG[mark.state]}
            <span class={['tag', mark.state === 'missable' && 'missable', mark.state === 'done' && 'done']}>
              {STATE_TAG[mark.state]}
            </span>
          {/if}
          <Icon name="chevron" />
        </button>
      </li>
    {/each}
  </ul>
</MapDrawer>

<style>
  .list {
    margin: calc(-1 * var(--space-2)) 0 0;
    padding: 0;
    list-style: none;
  }
  .list li + li {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 48px;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    color: var(--color-text);
    font: var(--font-callout);
  }
  .row:active {
    color: var(--color-text-muted);
  }
  .label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row > :global(svg) {
    width: 16px;
    height: 16px;
    color: var(--color-text-faint);
  }
  .swatch {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--ink);
  }
  .swatch.collectible {
    width: 10px;
    height: 10px;
    margin: 0 1px;
    border-radius: var(--radius-2xs);
    transform: rotate(45deg);
    background: var(--foil-mid);
  }
  .swatch.current {
    background: var(--color-accent);
  }
  .swatch.done,
  .swatch.missed {
    opacity: 0.4;
  }
</style>
