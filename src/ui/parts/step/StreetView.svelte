<!-- A street-level crop of the game's map in a 4:3 box: zoomed in on its marks (model/stepMap.ts picks the crop),
     street and place names in white over a dark halo, the start as an ink pin, other spots numbered, a scale bar.
     Reusable for collectibles: pass the view and what its pin and spots are called. -->
<script lang="ts">
  import {boxPointOf, placeLabelFits, scaleBarFor, streetCropFor, streetLabelFits} from '../../../model/stepMap.ts';
  import type {StreetView} from '../../../model/types.ts';

  let {
    view,
    title,
    pinLabel,
    spotLabel,
  }: {view: StreetView; title: string; pinLabel: string; spotLabel: (spotNumber: number) => string} = $props();

  const crop = $derived(streetCropFor(view));
  const imageAt = $derived(boxPointOf(crop, [0, 0]));
  const streets = $derived(view.streets.filter(([x, y]) => streetLabelFits(crop, x, y)));
  const places = $derived(view.places.filter(([x, y, name, side]) => placeLabelFits(crop, x, y, name, side)));
  const scaleBar = $derived(scaleBarFor(crop, view.scaleM));
  let loaded = $state(false);
  const percent = (fraction: number) => fraction * 100 + '%';
</script>

<div class="streetView">
  <div class="image" style:left={percent(imageAt[0])} style:top={percent(imageAt[1])} style:width={percent(crop.zoom)}>
    <img
      class={[loaded && 'loaded']}
      src={view.img}
      alt="Street map around {title}"
      draggable="false"
      decoding="async"
      onload={() => (loaded = true)}
    />
    <div class="overlay" aria-hidden="true">
      {#each streets as [x, y, angle, name] (name + x)}
        <span
          class="street"
          style:left={percent(x)}
          style:top={percent(y)}
          style:transform="translate(-50%,-50%) rotate({angle}deg)"
        >
          {name}
        </span>
      {/each}
      {#each places as [x, y, name, side] (name + x)}
        <span class={['place', side === 'r' && 'leftOfDot']} style:left={percent(x)} style:top={percent(y)}>
          {name}
        </span>
      {/each}
      {#each view.marks as [x, y, kind] (kind)}
        {#if kind === 'pin'}
          <span class={['pin', view.focus === 'pin' && 'focus']} style:left={percent(x)} style:top={percent(y)}></span>
        {:else}
          <span class={['spot', view.focus === kind && 'focus']} style:left={percent(x)} style:top={percent(y)}>
            {kind}
          </span>
        {/if}
      {/each}
    </div>
  </div>
  <span class="scale" aria-hidden="true">
    <i style:width={percent(scaleBar.widthFraction)}></i>{scaleBar.metres >= 1000
      ? scaleBar.metres / 1000 + ' km'
      : scaleBar.metres + ' m'}
  </span>
  <span class="visuallyHidden">
    {view.focus === 'pin' ? pinLabel : spotLabel(view.focus)}{view.road ? ', near ' + view.road : ''}
  </span>
</div>

<style>
  .streetView {
    position: absolute;
    inset: 0;
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
    background: var(--color-surface-raised);
  }
  .image {
    position: absolute;
    aspect-ratio: 8 / 5;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    opacity: 0;
    -webkit-user-drag: none;
    /* night stock: the bright game map dimmed so it sits in a dark room */
    filter: brightness(0.82) saturate(0.9);
    transition: opacity var(--duration-base) var(--ease-out);
  }
  img.loaded {
    opacity: 1;
  }
  .overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    --halo: 0 0 3px var(--color-background), 0 0 2px var(--color-background), 0 1px 4px var(--color-background);
  }
  .street,
  .place {
    position: absolute;
    white-space: nowrap;
    font: 650 var(--font-size-caption) / 1.1 var(--font-family-text);
    letter-spacing: 0.02em;
    color: var(--color-text);
    text-shadow: var(--halo);
  }
  .street {
    font-style: italic;
    color: color-mix(in srgb, var(--color-text) 86%, transparent);
  }
  .place {
    padding-left: 10px;
    transform: translate(-4px, -50%);
  }
  .place::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 6px;
    height: 6px;
    margin-top: -3px;
    border-radius: 50%;
    background: var(--color-text);
    box-shadow: 0 0 0 1.5px var(--color-background);
  }
  .place.leftOfDot {
    padding: 0 10px 0 0;
    transform: translate(calc(4px - 100%), -50%);
  }
  .place.leftOfDot::before {
    left: auto;
    right: 0;
  }
  /* the start: a teardrop in accent ink with a dark keyline, its point on the spot */
  .pin {
    position: absolute;
    width: 30px;
    height: 30px;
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
  .pin::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 42%;
    width: 7px;
    height: 7px;
    margin: -3.5px 0 0 -3.5px;
    border-radius: 50%;
    background: var(--color-on-accent);
  }
  .pin:not(.focus) {
    opacity: 0.85;
    transform: translate(-50%, -100%) scale(0.75);
    transform-origin: 50% 100%;
  }
  .spot {
    position: absolute;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    font: 800 var(--font-size-display-xs) / 1 var(--font-family-display);
    color: var(--color-text);
    background: var(--color-background);
    box-shadow:
      0 0 0 2px var(--color-text),
      0 2px 5px color-mix(in srgb, var(--color-background) 75%, transparent);
  }
  .spot.focus {
    width: 28px;
    height: 28px;
    font-size: var(--font-size-display-s);
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow:
      0 0 0 3px var(--color-on-accent),
      0 2px 6px color-mix(in srgb, var(--color-background) 75%, transparent);
  }
  .scale {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    font: var(--font-caption);
    color: var(--color-text);
    text-shadow: 0 0 3px var(--color-background);
    pointer-events: none;
  }
  .scale i {
    display: block;
    height: 5px;
    border: 2px solid var(--color-text);
    border-top: 0;
    filter: drop-shadow(0 0 2px var(--color-background));
  }
  .visuallyHidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
