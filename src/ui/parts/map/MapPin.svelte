<!-- One pin on the poster, printed in ink: a dot in its chapter's ink (bigger for story missions, hollow when only the
     district is known), a silver diamond for a collectible, a numbered pill for a cluster. Only the current story
     mission is printed in full sun yellow, with a slow ring and its name on a flag; open missables carry a coral
     ring; done ones fade. Pins off the way ahead print `faint`: a small pale dot (a count, for a cluster), still
     tappable. The 44 px button is invisible around its mark. -->
<script lang="ts">
  import {cubicOut} from 'svelte/easing';
  import {fade, scale} from 'svelte/transition';
  import {DURATION, REDUCED_FADE_MS, reducedMotion} from '../../../kit/motion.ts';
  import {popIn} from '../../../kit/transitions.ts';
  import type {MapCluster} from '../../../model/mapLayers.ts';

  let {
    cluster,
    tappable,
    selected = false,
    landed = false,
    faint = false,
    ink,
    onpick,
  }: {
    cluster: MapCluster;
    tappable: boolean;
    selected?: boolean;
    /** a flight just landed here: an ink drop spreads once */
    landed?: boolean;
    /** off the way ahead: printed small and pale */
    faint?: boolean;
    /** the lone pin's ink (its chapter) */
    ink: string;
    onpick: (cluster: MapCluster) => void;
  } = $props();

  const lone = $derived(cluster.marks.length === 1 ? cluster.marks[0] : null);
  const holdsMissable = $derived(cluster.marks.some((mark) => mark.state === 'missable'));
  const STATE_WORDS = {current: ', up next', missable: ', missable', done: ', done', missed: ', missed', open: ''};
  // pins regroup as the map settles at a new zoom: marks settle in and fade out softly, no pop
  const regroupIn = (node: Element) =>
    reducedMotion.matches
      ? fade(node, {duration: REDUCED_FADE_MS})
      : scale(node, {start: 0.7, duration: DURATION.base, easing: cubicOut});
  const regroupOut = (node: Element) => fade(node, {duration: reducedMotion.matches ? REDUCED_FADE_MS : DURATION.fast});
  const label = $derived(
    lone
      ? lone.label + (lone.approximate ? ', approximate area' : '') + STATE_WORDS[lone.state]
      : cluster.marks.length + ' places here',
  );
</script>

<!-- the rings sit beside the button, not in it: a ring spreading past 44 px would read as a clipped label -->
{#if lone?.state === 'current'}
  <span class="ring beacon" aria-hidden="true"></span>
  <span class="flag" aria-hidden="true" in:popIn>{lone.label}</span>
{/if}
{#if landed}<span class="ring inkDrop" aria-hidden="true"></span>{/if}
<button
  class={[
    'pin',
    lone ? lone.kind : 'cluster',
    lone?.state,
    lone?.story && 'story',
    lone?.approximate && 'approximate',
    !lone && holdsMissable && 'holdsMissable',
    selected && 'selected',
    faint && 'faint',
    !tappable && 'untappable',
  ]}
  style:--ink={ink}
  data-mark={lone?.key}
  aria-label={label}
  aria-pressed={lone ? selected : undefined}
  tabindex={tappable ? 0 : -1}
  onclick={() => onpick(cluster)}
>
  <span class="mark" in:regroupIn out:regroupOut>
    {#if !lone}<span class="count">{cluster.marks.length}</span>{/if}
  </span>
</button>

<style>
  .pin {
    position: absolute;
    left: -22px;
    top: -22px;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    background: none;
    pointer-events: auto;
  }
  .untappable {
    visibility: hidden;
    pointer-events: none;
  }
  .mark {
    position: relative;
    display: grid;
    place-items: center;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    visibility: visible;
    background: color-mix(in srgb, var(--ink) 88%, var(--color-background));
    box-shadow:
      0 0 0 2px var(--color-background),
      0 3px 8px color-mix(in srgb, var(--color-background) 70%, transparent);
    transition:
      opacity var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) var(--ease-out),
      box-shadow var(--duration-fast) var(--ease-out),
      transform var(--duration-base) var(--ease-spring);
  }
  .story .mark {
    width: 15px;
    height: 15px;
  }
  .approximate .mark {
    background: color-mix(in srgb, var(--ink) 18%, transparent);
    box-shadow:
      inset 0 0 0 3px var(--ink),
      0 0 0 1.5px var(--color-background);
  }
  .missable .mark {
    box-shadow:
      0 0 0 2px var(--color-background),
      0 0 0 4.5px var(--color-missable),
      0 3px 8px color-mix(in srgb, var(--color-background) 70%, transparent);
  }
  .done .mark {
    opacity: 0.4;
    transform: scale(0.8);
  }
  .missed .mark {
    opacity: 0.35;
    background: var(--color-text-faint);
  }
  .collectible .mark {
    width: 11px;
    height: 11px;
    border-radius: var(--radius-2xs);
    transform: rotate(45deg);
    background: linear-gradient(135deg, var(--foil-light), var(--foil-mid) 55%, var(--foil-shadow));
    box-shadow: 0 0 0 1.5px var(--color-background);
  }
  .cluster .mark {
    width: auto;
    min-width: 26px;
    height: 26px;
    padding: 0 7px;
    border-radius: var(--radius-pill);
    background: var(--color-surface-raised);
    box-shadow:
      inset 0 0 0 1.5px var(--color-line-strong),
      0 3px 8px color-mix(in srgb, var(--color-background) 70%, transparent);
  }
  .cluster.holdsMissable .mark {
    box-shadow:
      inset 0 0 0 2px var(--color-missable),
      0 3px 8px color-mix(in srgb, var(--color-background) 70%, transparent);
  }
  .count {
    font: var(--font-serial);
    font-size: var(--font-size-display-xs);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }
  /* the one pin in full ink */
  .current .mark {
    width: 22px;
    height: 22px;
    background: radial-gradient(circle, var(--color-on-accent) 0 3px, var(--color-accent) 3.5px);
    box-shadow:
      0 0 0 2.5px var(--color-background),
      0 4px 12px color-mix(in srgb, var(--color-background) 60%, transparent);
  }
  .selected .mark {
    transform: scale(1.35);
    box-shadow:
      0 0 0 2px var(--color-background),
      0 0 0 4px var(--color-text),
      0 4px 12px color-mix(in srgb, var(--color-background) 60%, transparent);
  }
  /* off the way ahead: a pale dot, no ring; a cluster keeps its count, quieter */
  .faint .mark {
    width: 7px;
    height: 7px;
    opacity: 0.5;
    box-shadow: 0 0 0 1.5px var(--color-background);
  }
  .faint.approximate .mark {
    background: none;
    box-shadow: inset 0 0 0 1.5px var(--ink);
  }
  .cluster.faint .mark {
    width: auto;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    opacity: 0.6;
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
  }
  .cluster.faint .count {
    color: var(--color-text-muted);
  }
  .collectible.selected .mark {
    transform: rotate(45deg) scale(1.45);
  }
  .ring {
    position: absolute;
    left: -13px;
    top: -13px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    pointer-events: none;
  }
  .beacon {
    box-shadow: 0 0 0 2px var(--color-accent);
    animation: beacon 2.4s var(--ease-out) infinite;
  }
  /* an ink drop where a flight lands */
  .inkDrop {
    border: 2px solid var(--color-text);
    animation: inkDrop 0.6s var(--ease-out) both;
  }
  .flag {
    position: absolute;
    left: 0;
    bottom: 18px;
    max-width: 170px;
    padding: 4px 8px 3px;
    border-radius: var(--radius-xs);
    translate: -50% 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: 800 var(--font-size-display-xs) / 1.1 var(--font-family-display);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--color-background) 60%, transparent);
    pointer-events: none;
  }
  @keyframes beacon {
    from {
      transform: scale(1);
      opacity: 0.9;
    }
    to {
      transform: scale(2.6);
      opacity: 0;
    }
  }
  /* the drop holds its ink while it spreads, then thins out: plainly seen for the first 0.4 s */
  @keyframes inkDrop {
    from {
      transform: scale(0.6);
      opacity: 1;
    }
    65% {
      opacity: 0.8;
    }
    to {
      transform: scale(3.4);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ring {
      animation: none;
      opacity: 0;
    }
  }
</style>
