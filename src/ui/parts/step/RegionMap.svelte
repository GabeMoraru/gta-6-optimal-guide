<!-- The Leonida poster cropped round a step, framed as the Mac guide did (model/stepMap.ts): its start as an ink pin,
     its exact spots numbered (numbers only up to 8), or a dashed ring when only the district is known. Static: the Map
     tab is where you pan. -->
<script lang="ts">
  import type {Step} from '../../../model/guide.ts';
  import {AREA_RING_RADIUS_PX, posterTilesIn, toPosterPixels} from '../../../model/map.ts';
  import {regionCameraFor, regionMarksOf} from '../../../model/stepMap.ts';
  import type {Point} from '../../../model/types.ts';
  import PosterTiles from '../map/PosterTiles.svelte';

  let {step}: {step: Step} = $props();
  let width = $state(0);
  const height = $derived(width * 0.75);
  const marks = $derived(regionMarksOf(step));
  const camera = $derived(width ? regionCameraFor(step, width, height) : null);
  const onScreen = (point: Point) => {
    const [px, py] = toPosterPixels(point);
    return {left: camera!.x + px * camera!.scale + 'px', top: camera!.y + py * camera!.scale + 'px'};
  };
  // only the tiles under the crop load (a few MB decoded, not the whole poster's 43)
  const tiles = $derived(
    camera
      ? posterTilesIn(
          -camera.x / camera.scale,
          -camera.y / camera.scale,
          (width - camera.x) / camera.scale,
          (height - camera.y) / camera.scale,
        )
      : [],
  );
</script>

<div class="region" bind:clientWidth={width}>
  {#if camera}
    <div class="poster" style:transform="translate({camera.x}px, {camera.y}px) scale({camera.scale})">
      <PosterTiles label="Map of Leonida around {step.t}" {tiles} />
    </div>
    <div class="marks" aria-hidden="true">
      {#if marks.ring}
        <span
          class="ring"
          style:left={onScreen(marks.ring).left}
          style:top={onScreen(marks.ring).top}
          style:--radius="{AREA_RING_RADIUS_PX * camera.scale}px"
        ></span>
      {/if}
      {#each marks.spots as [x, y, name], index (name + index)}
        <span class="spot" style:left={onScreen([x, y]).left} style:top={onScreen([x, y]).top}>
          {marks.spots.length <= 8 ? index + 1 : ''}
        </span>
      {/each}
      {#if marks.pin}
        <span class="pin" style:left={onScreen(marks.pin).left} style:top={onScreen(marks.pin).top}></span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .region {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: var(--color-surface-raised);
  }
  .poster {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    filter: brightness(0.85);
  }
  .marks {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .ring {
    position: absolute;
    width: calc(var(--radius) * 2);
    height: calc(var(--radius) * 2);
    transform: translate(-50%, -50%);
    border: 2.5px dashed var(--color-accent);
    border-radius: 50%;
    background: color-mix(in srgb, var(--color-accent) 14%, transparent);
    box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--color-background) 70%, transparent);
  }
  .spot {
    position: absolute;
    display: grid;
    place-items: center;
    min-width: 12px;
    height: 12px;
    padding: 0 3px;
    transform: translate(-50%, -50%);
    border-radius: var(--radius-pill);
    font: 800 var(--font-size-display-xs) / 1 var(--font-family-display);
    color: var(--color-text);
    background: var(--color-background);
    box-shadow: 0 0 0 2px var(--color-text);
  }
  .spot:not(:empty) {
    min-width: 20px;
    height: 20px;
  }
  .pin {
    position: absolute;
    width: 28px;
    height: 28px;
    transform: translate(-50%, -100%);
    filter: drop-shadow(0 3px 4px color-mix(in srgb, var(--color-background) 75%, transparent));
  }
  .pin::before {
    content: '';
    position: absolute;
    inset: 2px;
    border: 3px solid var(--color-on-accent);
    border-radius: 50% 50% 50% 0;
    background: var(--color-accent);
    transform: rotate(-45deg);
  }
</style>
