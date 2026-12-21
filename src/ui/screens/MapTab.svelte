<!-- The Map tab: the Leonida poster, full bleed, with the route's pins in chapter ink (the current mission alone in
     sun yellow), collectible layers as silver diamonds, clusters that open by zooming or as a list, and a ticket for
     the tapped pin above the tab bar. Opening the map flies to Up next (the first look, or when Up next has changed
     since the last) and inks the way ahead: a line through the route's next pins up to the point of no return, every
     other route pin faint. "Show on map" anywhere in the app lands here with a focus: the camera flies there (zoom
     out, glide, zoom in) and the ink drops on the pin. Two quiet buttons: Up next (the whole map, once there), and
     layers. -->
<script lang="ts">
  import {mapMemory} from '../parts/map/mapMemory.ts';
  import {chapterInk} from '../parts/chapterInk.ts';
  import {untrack} from 'svelte';
  import {lazyData, loadCollectibles} from '../../app/lazyData.svelte.ts';
  import {currentStoryStep, preferencesDocument, progressDocument} from '../../app/progress.svelte.ts';
  import {popIn, popOut} from '../../kit/transitions.ts';
  import {toast} from '../../kit/toasts.svelte.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {STEPS, STEP_BY_ID, chapterOfGroup, pointOf, stepById, stepsOfChapter, type Step} from '../../model/guide.ts';
  import {toPosterPixels, type Camera} from '../../model/map.ts';
  import {wayAheadOf} from '../../model/wayAhead.ts';
  import {
    cameraCentredOn,
    cameraForArea,
    cameraIntoCluster,
    clusterOpensByZooming,
    collectibleMarks,
    filtersActive,
    scaleForMapWidths,
    stepMarks,
    type MapCluster,
    type MapMark,
  } from '../../model/mapLayers.ts';
  import type {Point} from '../../model/types.ts';
  import Icon from '../parts/Icon.svelte';
  import MapClusterList from '../parts/map/MapClusterList.svelte';
  import MapCollectibleCard from '../parts/map/MapCollectibleCard.svelte';
  import MapLayersPanel from '../parts/map/MapLayersPanel.svelte';
  import MapPin from '../parts/map/MapPin.svelte';
  import MapStepCard from '../parts/map/MapStepCard.svelte';
  import MapWayAhead from '../parts/map/MapWayAhead.svelte';
  import PosterMap from '../parts/map/PosterMap.svelte';

  let {focusStepId, focusCollectibleId}: {focusStepId?: string; focusCollectibleId?: string} = $props();

  /** about how tall a pin's card is: a flight lands its pin in the middle of the map left above it */
  const CARD_HEIGHT_ESTIMATE_PX = 210;
  const COLLECTIBLE_MAP_WIDTHS = 8;
  /** the line runs through this many of the way's pins (the next stretch, not the whole chapter: a scribble); they
      never fold into clusters */
  const WAY_LINE_STOPS = 6;
  /** the opening flight centres Up next and tries to fit this many stops, zoomed in at least this far */
  const WAY_STOPS_FRAMED = 3;
  const WAY_MIN_MAP_WIDTHS = 2;
  const STEPS_WITH_PINS = STEPS.filter((step) => pointOf(step)).length;

  let posterMap = $state<ReturnType<typeof PosterMap>>();
  let drawer = $state<'card' | 'list' | 'layers' | null>(null);
  let selectedKey = $state<string | null>(null);
  let landedKey = $state<string | null>(null);
  let listMarks = $state<MapMark[]>([]);
  // a collectible stays on the map while its card is open, found or not
  let shownCollectibleId = $state<string | null>(untrack(() => focusCollectibleId) ?? null);
  let drawerHeight = $state(0);
  let ready = false;
  // read before the map's first settle overwrites it
  const cameraToRestore = mapMemory.camera;
  /** the way's line is on the map; `wayInked` draws it in (after the flight to Up next) */
  let wayShown = $state(false);
  let wayInked = $state(false);
  // the locate button turns into "the whole map" while the camera rests where it flew to Up next
  let upNextCamera = $state<Camera | null>(null);
  let settledCamera = $state<Camera | null>(null);

  const currentStep = $derived(currentStoryStep());
  const wayAhead = $derived(wayAheadOf(progressDocument.value));
  const wayStepIds = $derived(new Set(wayAhead.steps.map((step) => step.id)));
  const wayLineStops = $derived(wayAhead.steps.slice(0, WAY_LINE_STOPS));
  const selectedStepId = $derived(selectedKey?.startsWith('step:') ? selectedKey.slice(5) : null);
  const routeMarks = $derived(
    stepMarks(STEPS, progressDocument.value, preferencesDocument.value, [
      ...wayLineStops.map((step) => step.id),
      selectedStepId,
    ]),
  );
  const upNextMark = $derived(routeMarks.find((mark) => mark.state === 'current') ?? null);
  const showingUpNext = $derived(
    !!upNextCamera &&
      !!settledCamera &&
      Math.abs(upNextCamera.x - settledCamera.x) + Math.abs(upNextCamera.y - settledCamera.y) < 2 &&
      Math.abs(upNextCamera.scale / settledCamera.scale - 1) < 0.01,
  );
  const itemMarks = $derived(
    lazyData.collectibles
      ? collectibleMarks(
          lazyData.collectibles.COLLECTIBLES,
          progressDocument.value.found,
          preferencesDocument.value.mapCollectibleSets,
          shownCollectibleId,
        )
      : [],
  );
  const marks = $derived([...routeMarks, ...itemMarks]);
  const selectedMark = $derived(marks.find((mark) => mark.key === selectedKey) ?? null);
  const selectedStep = $derived(selectedMark?.kind === 'step' ? stepById(selectedMark.id) : null);
  const selectedItem = $derived(
    selectedMark?.kind === 'collectible'
      ? (lazyData.collectibles?.COLLECTIBLES.find((item) => item.id === selectedMark.id) ?? null)
      : null,
  );
  const filtering = $derived(filtersActive(preferencesDocument.value));

  // collectible layers load their chunk the first time one is on
  $effect(() => {
    if (preferencesDocument.value.mapCollectibleSets.length) void loadCollectibles();
  });

  const inkOf = (mark: MapMark) => (mark.kind === 'collectible' ? 'var(--foil-mid)' : chapterInk(mark.chapter));
  const isOffTheWay = (mark: MapMark) =>
    mark.kind === 'step' && mark.state !== 'current' && mark.key !== selectedKey && !wayStepIds.has(mark.id);
  const faintOf = (cluster: MapCluster) =>
    preferencesDocument.value.mapFadeOffWayAhead && cluster.marks.every(isOffTheWay);
  const stepMapWidths = (step: Step) => step.zoom ?? (step.position?.pos ? 5 : 2.6);

  function chapterCamera() {
    const {width, height, safeTop, safeBottom} = posterMap!.viewportSize();
    const points = stepsOfChapter(chapterOfGroup(currentStep.g))
      .map(pointOf)
      .filter((point): point is Point => !!point);
    return cameraForArea(points, width, height, height - safeTop - safeBottom);
  }
  /** the signature move: fly to a pin, leave it in the middle of the map above its card, drop ink on landing */
  async function flyToMark(mark: MapMark, mapWidths: number) {
    const {width, height, safeTop, safeBottom} = posterMap!.viewportSize();
    const screenY = (safeTop + height - safeBottom - CARD_HEIGHT_ESTIMATE_PX) / 2;
    landedKey = null;
    const landed = await posterMap!.flyTo(
      cameraCentredOn(mark.at, scaleForMapWidths(mapWidths, width), width, screenY),
    );
    if (landed) landedKey = mark.key;
    return landed;
  }
  /** the opening move: fly to Up next (centred, zoomed to show the next stops if they are near), then ink the way */
  async function flyToWayAhead() {
    const points = wayLineStops.slice(0, WAY_STOPS_FRAMED).map((step) => pointOf(step)!);
    if (!points.length) return void posterMap!.flyTo(chapterCamera());
    const {width, height, safeTop, safeBottom} = posterMap!.viewportSize();
    const framing = cameraForArea(points, width, height, height - safeTop - safeBottom);
    const scale = Math.max(framing.scale, scaleForMapWidths(WAY_MIN_MAP_WIDTHS, width));
    const target = cameraCentredOn(toPosterPixels(points[0]), scale, width, (safeTop + height - safeBottom) / 2);
    wayShown = false;
    const landed = await posterMap!.flyTo(target);
    if (landed) {
      upNextCamera = posterMap!.currentCamera();
      if (upNextMark) landedKey = upNextMark.key;
    }
    wayInked = landed;
    wayShown = true;
  }
  /** a tapped pin the card would cover slides up into view */
  function keepClearOfCard(mark: MapMark) {
    const camera = posterMap!.currentCamera();
    const {height, safeTop, safeBottom} = posterMap!.viewportSize();
    const visibleBottom = height - safeBottom - CARD_HEIGHT_ESTIMATE_PX - 24;
    const screenY = mark.at[1] * camera.scale + camera.y;
    if (screenY > safeTop + 40 && screenY < visibleBottom) return;
    void posterMap!.glideTo({...camera, y: camera.y + (safeTop + visibleBottom) / 2 - screenY}, 460);
  }

  function select(mark: MapMark) {
    selectedKey = mark.key;
    drawer = 'card';
    if (mark.kind === 'collectible') shownCollectibleId = mark.id;
  }
  function closeDrawer() {
    drawer = null;
    selectedKey = null;
    shownCollectibleId = null;
  }
  function pick(cluster: MapCluster) {
    if (cluster.marks.length === 1) {
      select(cluster.marks[0]);
      return keepClearOfCard(cluster.marks[0]);
    }
    const camera = posterMap!.currentCamera();
    if (clusterOpensByZooming(cluster, camera.scale)) {
      if (drawer !== 'layers') closeDrawer();
      const {width, height} = posterMap!.viewportSize();
      void posterMap!.glideTo(cameraIntoCluster(cluster, camera, width, height), 460);
      return;
    }
    selectedKey = null;
    listMarks = cluster.marks;
    drawer = 'list';
  }

  function focusStep(stepId: string) {
    const mark = routeMarks.find((each) => each.id === stepId);
    if (!mark) {
      toast('No map pin for ' + (STEP_BY_ID.get(stepId)?.t.replace(/:.*$/, '') ?? 'that step'));
      return void posterMap!.flyTo(chapterCamera());
    }
    select(mark);
    void flyToMark(mark, stepMapWidths(stepById(stepId)));
  }
  async function focusCollectible(collectibleId: string) {
    const data = await loadCollectibles();
    const item = data.COLLECTIBLES.find((each) => each.id === collectibleId);
    if (!item) return void toast('That collectible has no map pin');
    const sets = preferencesDocument.value.mapCollectibleSets;
    if (!sets.includes(item.set)) sets.push(item.set);
    const [mark] = collectibleMarks([item], progressDocument.value.found, [], item.id);
    select(mark);
    void flyToMark(mark, COLLECTIBLE_MAP_WIDTHS);
  }
  /** the locate button: to Up next with its card; once there, out to the whole map (a one-finger zoom out) */
  async function locateUpNext() {
    if (showingUpNext) {
      closeDrawer();
      return void posterMap!.flyTo(posterMap!.fitCamera());
    }
    if (!upNextMark) return void posterMap!.flyTo(chapterCamera());
    select(upNextMark);
    if (await flyToMark(upNextMark, stepMapWidths(stepById(upNextMark.id)))) upNextCamera = posterMap!.currentCamera();
  }

  function placeCamera() {
    ready = true;
    const upNextStepId = wayAhead.steps[0]?.id ?? null;
    const upNextChanged = mapMemory.upNextStepId !== null && mapMemory.upNextStepId !== upNextStepId;
    mapMemory.upNextStepId = upNextStepId;
    if (focusStepId || focusCollectibleId) wayShown = true;
    if (focusStepId) return focusStep(focusStepId);
    if (focusCollectibleId) return void focusCollectible(focusCollectibleId);
    if (cameraToRestore) {
      posterMap!.jumpTo(cameraToRestore);
      if (!upNextChanged) return void (wayShown = true);
    }
    // the first look (from the whole printed map), or a new Up next since the last: fly there and ink the way
    void flyToWayAhead();
  }
  // a new focus while the map is already showing
  $effect(() => {
    const stepId = focusStepId,
      collectibleId = focusCollectibleId;
    untrack(() => {
      if (!ready) return;
      if (stepId) focusStep(stepId);
      else if (collectibleId) void focusCollectible(collectibleId);
    });
  });
</script>

<Screen id="map" title="Map" immersive>
  <h1 class="srOnly">Map</h1>
  <PosterMap
    bind:this={posterMap}
    {marks}
    onready={placeCamera}
    onsettle={(camera) => (mapMemory.camera = settledCamera = camera)}
    onbackgroundtap={closeDrawer}
  >
    {#snippet overlay(layoutScale)}
      {#if wayShown}
        <MapWayAhead
          points={wayLineStops.map((step) => toPosterPixels(pointOf(step)!))}
          {layoutScale}
          ink={chapterInk(wayAhead.steps[0]?.chapter)}
          pointOfNoReturn={wayAhead.pointOfNoReturn && toPosterPixels(pointOf(wayAhead.pointOfNoReturn)!)}
          drawn={wayInked}
        />
      {/if}
    {/snippet}
    {#snippet pin(cluster, tappable)}
      <MapPin
        {cluster}
        {tappable}
        selected={cluster.key === selectedKey}
        landed={cluster.key === landedKey}
        faint={faintOf(cluster)}
        ink={inkOf(cluster.marks[0])}
        onpick={pick}
      />
    {/snippet}
  </PosterMap>

  {#if filtering}
    <button class="floating filtersOn" id="mapFiltersOn" onclick={() => (drawer = 'layers')} in:popIn out:popOut>
      <Icon name="filter" />Filters on<span class="serial">{routeMarks.length} of {STEPS_WITH_PINS}</span>
    </button>
  {/if}

  <div class="fabs" style:--lift="{drawerHeight ? drawerHeight + 8 : 0}px">
    <button
      class="floating fab"
      id="mapLocate"
      aria-label={showingUpNext ? 'Show the whole map' : 'Show Up next'}
      onclick={locateUpNext}
    >
      {#key showingUpNext}
        <span class="fabIcon" in:popIn out:popOut><Icon name={showingUpNext ? 'map' : 'locate'} /></span>
      {/key}
    </button>
    <button
      class={['floating', 'fab', drawer === 'layers' && 'open']}
      id="mapLayersButton"
      aria-label="Layers"
      aria-expanded={drawer === 'layers'}
      onclick={() => (drawer === 'layers' ? closeDrawer() : ((drawer = 'layers'), (selectedKey = null)))}
    >
      <Icon name="layers" />
    </button>
  </div>

  <div class="drawerSlot" bind:offsetHeight={drawerHeight}>
    {#if drawer === 'card' && selectedStep && selectedMark}
      <MapStepCard step={selectedStep} ink={inkOf(selectedMark)} onclose={closeDrawer} />
    {:else if drawer === 'card' && selectedItem}
      <MapCollectibleCard
        item={selectedItem}
        setLabel={lazyData.collectibles?.COLLECTIBLE_SETS.find((set) => set.id === selectedItem.set)?.label ?? ''}
        onclose={closeDrawer}
      />
    {:else if drawer === 'list'}
      <MapClusterList marks={listMarks} {inkOf} onpick={select} onclose={closeDrawer} />
    {:else if drawer === 'layers'}
      <MapLayersPanel stepsShown={routeMarks.length} stepsTotal={STEPS_WITH_PINS} onclose={closeDrawer} />
    {/if}
  </div>
</Screen>

<style>
  .filtersOn {
    position: absolute;
    top: calc(var(--top-clear) + var(--space-2));
    left: calc(var(--page-gutter) + var(--safe-left));
    z-index: 11;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--tap-min);
    padding: 0 var(--space-4) 0 var(--space-3);
    border-radius: var(--radius-pill);
    font: var(--font-callout);
    font-weight: 600;
  }
  /* the map's floating controls: solid raised stock, not glass (the tab bar is the one glass surface, and a blur over
     a panning map re-renders every frame) */
  .floating {
    border: 0;
    color: var(--color-text);
    background: var(--color-surface-raised);
    box-shadow: var(--shadow-floating);
    transition:
      background-color var(--duration-fast) var(--ease-out),
      color var(--duration-fast) var(--ease-out);
  }
  .floating:active {
    background: var(--color-surface-pressed);
  }
  .filtersOn :global(svg) {
    width: 18px;
    height: 18px;
    color: var(--color-accent);
  }
  .filtersOn .serial {
    color: var(--color-text-muted);
  }
  .fabs {
    position: absolute;
    right: calc(var(--page-gutter) + var(--safe-right));
    bottom: calc(var(--bottom-clear) + var(--space-3));
    z-index: 11;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    transform: translateY(calc(-1 * var(--lift)));
    transition: transform var(--duration-base) var(--ease-out);
  }
  .fab {
    display: grid;
    grid-template: 1fr / 1fr;
    place-items: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border-radius: 50%;
  }
  .fabIcon {
    grid-area: 1 / 1;
    display: grid;
  }
  .fab.open {
    color: var(--color-background);
    background: var(--color-text);
  }
  .drawerSlot {
    position: absolute;
    left: calc(var(--page-gutter) + var(--safe-left));
    right: calc(var(--page-gutter) + var(--safe-right));
    bottom: calc(var(--bottom-clear) + var(--space-3));
    z-index: 12;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    pointer-events: none;
  }
  .drawerSlot > :global(*) {
    grid-area: 1 / 1;
    align-self: end;
  }
</style>
