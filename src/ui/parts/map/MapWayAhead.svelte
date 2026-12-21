<!-- The way ahead, inked on the poster under the pins: a line in Up next's chapter ink through the route's next few
     pins in play order, cased in stock so it reads over the printed map; a coral perforated ring on the point of no
     return where the chapter's missables close. `drawn` lays the ink down from Up next outwards (once, when the map
     flies there); otherwise it is simply there. -->
<script lang="ts">
  import type {Point} from '../../../model/types.ts';

  let {
    points,
    layoutScale,
    ink,
    pointOfNoReturn,
    drawn,
  }: {
    /** poster pixels, in play order */
    points: Point[];
    /** the zoom the pins are laid out at (PosterMap's overlay) */
    layoutScale: number;
    ink: string;
    /** poster pixels of the point of no return the way stops at, if any */
    pointOfNoReturn: Point | null;
    drawn: boolean;
  } = $props();

  const screenPoints = $derived(points.map(([x, y]) => [x * layoutScale, y * layoutScale] as const));
  const pathData = $derived(screenPoints.map(([x, y], index) => (index ? 'L' : 'M') + x + ' ' + y).join(''));
</script>

<svg class={['wayAhead', drawn && 'drawn']} style:--ink={ink} aria-hidden="true">
  {#if screenPoints.length > 1}
    <path class="casing" d={pathData} pathLength="1" />
    <path class="line" d={pathData} pathLength="1" />
  {/if}
  {#if pointOfNoReturn}
    <circle class="tear" cx={pointOfNoReturn[0] * layoutScale} cy={pointOfNoReturn[1] * layoutScale} r="14" />
  {/if}
</svg>

<style>
  .wayAhead {
    position: absolute;
    left: 0;
    top: 0;
    width: 1px;
    height: 1px;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .casing {
    stroke: color-mix(in srgb, var(--color-background) 72%, transparent);
    stroke-width: 7;
  }
  .line {
    stroke: var(--ink);
    stroke-width: 3;
  }
  /* the chapter's missables close here: a ring of punched coral, the ticket's perforation */
  .tear {
    stroke: var(--color-missable);
    stroke-width: 2.5;
    stroke-dasharray: 3 3.6;
  }
  .drawn path {
    stroke-dasharray: 1;
    animation: inkTheWay calc(var(--duration-slow) * 2.4) var(--ease-out) both;
  }
  .drawn .tear {
    animation: tearAppears var(--duration-base) var(--ease-out) calc(var(--duration-slow) * 1.6) both;
  }
  @keyframes inkTheWay {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes tearAppears {
    from {
      opacity: 0;
      transform: scale(0.4);
    }
  }
  .tear {
    transform-box: fill-box;
    transform-origin: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .drawn path,
    .drawn .tear {
      animation: inkFades 150ms linear both;
    }
  }
  @keyframes inkFades {
    from {
      opacity: 0;
    }
  }
</style>
