<!-- The Leonida poster as a map you move with one thumb: drag to pan (it coasts when flung), pinch to zoom, double-tap
     to zoom in ×2 where you tapped. The camera is three registered CSS properties on one element (`.stage`): the
     poster (one GPU layer) and every pin read them, so a frame is one style write and no re-render; Web Animations
     tween them for flights. Pins are clustered and culled only when the camera settles (model/mapLayers.ts). Pins near
     an edge (under the status bar, the tab bar or off screen) are drawn but not tappable. -->
<script module lang="ts">
  const CAMERA_PROPERTIES = {'--camera-x': '0', '--camera-y': '0', '--camera-scale': '1'};
  if (typeof CSS !== 'undefined' && 'registerProperty' in CSS)
    for (const [name, initialValue] of Object.entries(CAMERA_PROPERTIES)) {
      try {
        CSS.registerProperty({name, syntax: '<number>', inherits: true, initialValue});
      } catch (error) {
        // registered already (a hot reload); anything else is a real failure
        if (!(error instanceof DOMException && error.name === 'InvalidModificationError')) throw error;
      }
    }
</script>

<script lang="ts">
  import type {Snippet} from 'svelte';
  import {EASE, animate} from '../../../kit/motion.ts';
  import {
    MAX_SCALE,
    POSTER_HEIGHT,
    POSTER_WIDTH,
    clampCamera,
    fitScale,
    zoomCameraAt,
    type Camera,
  } from '../../../model/map.ts';
  import {clusterMarks, flightPath, type MapCluster, type MapMark} from '../../../model/mapLayers.ts';
  import posterUrl from '../../leonida-map.jpg';
  import {posterGestures} from './posterGestures.ts';

  let {
    marks,
    pin,
    onbackgroundtap,
    onsettle,
    onready,
  }: {
    marks: MapMark[];
    /** draws one cluster (a lone pin or a count); `tappable` is false near the edges */
    pin: Snippet<[cluster: MapCluster, tappable: boolean]>;
    onbackgroundtap?: () => void;
    /** the camera came to rest (after a gesture, a flight or a resize) */
    onsettle?: (camera: Camera) => void;
    /** the viewport was measured: the camera can be placed */
    onready?: () => void;
  } = $props();

  const CLUSTER_RADIUS_PX = 18;
  const HALF_TAP_PX = 22;

  let viewport: HTMLElement;
  let stage: HTMLElement;
  let safeFrame: HTMLElement;
  let camera: Camera = {x: 0, y: 0, scale: 0.1};
  let size = $state({width: 0, height: 0, safeTop: 0, safeBottom: 0});
  let settledScale = $state(0.1);
  let settledTranslate = $state({x: 0, y: 0});
  let posterLoaded = $state(false);
  let running: Animation | null = null;

  const clusters = $derived(clusterMarks(marks, settledScale, CLUSTER_RADIUS_PX));
  const shown = $derived.by(() => {
    const {width, height, safeTop, safeBottom} = size;
    const {x, y} = settledTranslate;
    const marginX = width / 4,
      marginY = height / 4;
    const result: {cluster: MapCluster; tappable: boolean}[] = [];
    for (const cluster of clusters) {
      const screenX = cluster.at[0] * settledScale + x,
        screenY = cluster.at[1] * settledScale + y;
      if (screenX < -marginX || screenX > width + marginX || screenY < -marginY || screenY > height + marginY) continue;
      const tappable =
        screenX >= HALF_TAP_PX &&
        screenX <= width - HALF_TAP_PX &&
        screenY >= safeTop + HALF_TAP_PX &&
        screenY <= height - safeBottom - HALF_TAP_PX;
      result.push({cluster, tappable});
    }
    return result;
  });

  function setCamera(next: Camera) {
    camera = next;
    stage.style.setProperty('--camera-x', String(next.x));
    stage.style.setProperty('--camera-y', String(next.y));
    stage.style.setProperty('--camera-scale', String(next.scale));
  }
  const clamped = (next: Camera) => clampCamera(next, size.width, size.height);
  function settle() {
    settledScale = camera.scale;
    settledTranslate = {x: camera.x, y: camera.y};
    onsettle?.({...camera});
  }
  /** a running flight stops where it is (a finger caught the map) */
  function stopMotion() {
    if (!running) return;
    const style = getComputedStyle(stage);
    const read = (name: string) => parseFloat(style.getPropertyValue(name));
    const now = {x: read('--camera-x'), y: read('--camera-y'), scale: read('--camera-scale')};
    running.cancel();
    running = null;
    if ([now.x, now.y, now.scale].every(Number.isFinite)) setCamera(now);
  }
  /** plays cameras as keyframes; resolves true when it lands, false when a finger or a newer move stopped it */
  function play(cameras: Camera[], options: KeyframeAnimationOptions): Promise<boolean> {
    stopMotion();
    const from = camera;
    setCamera(cameras.at(-1)!);
    const keyframes = [from, ...cameras.slice(1)].map((each) => ({
      '--camera-x': String(each.x),
      '--camera-y': String(each.y),
      '--camera-scale': String(each.scale),
    }));
    const animation = animate(stage, keyframes, options);
    if (!animation) {
      settle();
      return Promise.resolve(true);
    }
    running = animation;
    return animation.finished.then(
      () => {
        if (running !== animation) return false;
        running = null;
        // the landing shows first (an ink drop); the pins regroup for the new zoom a frame later
        requestAnimationFrame(settle);
        return true;
      },
      () => false,
    );
  }

  /** the camera that shows the whole printed map */
  export const fitCamera = () => clamped({x: 0, y: 0, scale: fitScale(size.width, size.height)});
  export const currentCamera = (): Camera => ({...camera});
  /** the viewport and the band of it clear of the status bar and the tab bar */
  export const viewportSize = () => ({...size});
  export function jumpTo(target: Camera) {
    stopMotion();
    setCamera(clamped(target));
    settle();
  }
  /** the signature move: zoom out a little, glide, zoom in (a jump under reduced motion) */
  export function flyTo(target: Camera) {
    const {cameras, durationMs} = flightPath(camera, clamped(target), size.width, size.height);
    return play(cameras, {duration: durationMs, easing: 'linear'});
  }
  /** a short, direct move (a double tap, a cluster opening, a fling) */
  export const glideTo = (target: Camera, duration = 380) =>
    play([camera, clamped(target)], {duration, easing: EASE.out});

  function zoomAbout(next: Camera, factor: number, screenX: number, screenY: number) {
    const minimum = fitScale(size.width, size.height);
    const bounded = Math.min(MAX_SCALE, Math.max(minimum, next.scale * factor)) / next.scale;
    return zoomCameraAt(next, bounded, screenX, screenY);
  }

  function measure() {
    const first = size.width === 0;
    size = {
      width: viewport.clientWidth,
      height: viewport.clientHeight,
      safeTop: safeFrame.offsetTop,
      safeBottom: viewport.clientHeight - safeFrame.offsetTop - safeFrame.offsetHeight,
    };
    if (!size.width || !size.height) return;
    if (first) {
      setCamera(fitCamera());
      settle();
      onready?.();
    } else jumpTo(camera);
  }

  const gestures = posterGestures({
    camera: () => camera,
    setCamera: (next) => setCamera(clamped(next)),
    zoomAbout,
    stopMotion,
    glideTo,
    settle,
    onbackgroundtap: () => onbackgroundtap?.(),
  });
  function watchSize(element: HTMLElement) {
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      running?.cancel();
    };
  }

  // a poster already in the cache can finish before the handler is attached
  const watchPoster = (image: HTMLImageElement) => {
    if (image.complete && image.naturalWidth) posterLoaded = true;
  };
</script>

<div
  class="posterMap"
  role="region"
  aria-label="Map of Leonida"
  bind:this={viewport}
  {@attach gestures}
  {@attach watchSize}
>
  <div class="safeFrame" aria-hidden="true" bind:this={safeFrame}></div>
  <div class="stage" bind:this={stage}>
    <div
      class={['layer', 'skeleton', posterLoaded && 'loaded']}
      style:width="{POSTER_WIDTH}px"
      style:height="{POSTER_HEIGHT}px"
      aria-hidden="true"
    ></div>
    <img
      class={['layer', 'poster', posterLoaded && 'loaded']}
      src={posterUrl}
      width={POSTER_WIDTH}
      height={POSTER_HEIGHT}
      decoding="async"
      draggable="false"
      alt="The official Leonida map poster"
      onload={() => (posterLoaded = true)}
      {@attach watchPoster}
    />
    <div class="pins">
      {#each shown as { cluster, tappable } (cluster.key)}
        <div class={['slot', cluster.marks[0].solo && 'raised']} style:--px={cluster.at[0]} style:--py={cluster.at[1]}>
          {@render pin(cluster, tappable)}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .posterMap {
    position: absolute;
    inset: 0;
    overflow: clip;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    background: var(--color-background);
  }
  /* the band clear of the status bar and the tab bar, measured for which pins can be tapped */
  .safeFrame {
    position: absolute;
    inset: var(--top-clear) 0 var(--bottom-clear);
    pointer-events: none;
    visibility: hidden;
  }
  .stage {
    position: absolute;
    inset: 0;
  }
  .layer {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    transform: translate3d(calc(var(--camera-x) * 1px), calc(var(--camera-y) * 1px), 0) scale(var(--camera-scale));
    pointer-events: none;
  }
  .skeleton {
    background: var(--color-surface);
    animation: breathe 1.4s var(--ease-out) infinite alternate;
  }
  .skeleton.loaded {
    animation: none;
  }
  .poster {
    max-width: none;
    opacity: 0;
    will-change: transform;
    -webkit-user-drag: none;
    transition: opacity var(--duration-slow) var(--ease-out);
  }
  .poster.loaded {
    opacity: 1;
  }
  .pins {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .slot {
    position: absolute;
    left: 0;
    top: 0;
    width: 0;
    height: 0;
    transform: translate3d(
      calc((var(--px) * var(--camera-scale) + var(--camera-x)) * 1px),
      calc((var(--py) * var(--camera-scale) + var(--camera-y)) * 1px),
      0
    );
  }
  /* the current mission and the focused pin print over their neighbours */
  .raised {
    z-index: 1;
  }
  @keyframes breathe {
    from {
      opacity: 0.55;
    }
    to {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
    }
  }
</style>
