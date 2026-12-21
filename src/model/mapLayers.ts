/* The Map tab's rules: which steps and collectibles get a pin and how each one is printed, how pins gather into
   clusters, what tapping a cluster does, and the camera's flight from one place to another (zoom out, glide, zoom in:
   van Wijk & Nuij, "Smooth and efficient zooming and panning", 2003). Pure: the Map tab renders what these return. */
import {pointOf, playableBy, shortTitle, type Step} from './guide.ts';
import {
  MAX_SCALE,
  POSTER_HEIGHT,
  POSTER_MAP_FRAME,
  POSTER_WIDTH,
  cameraFor,
  clampCamera,
  clusterOnScreen,
  toPosterPixels,
  type Camera,
} from './map.ts';
import type {Preferences} from './progress.ts';
import {missStateOf, nextUp, type StoryProgress} from './story.ts';
import type {Collectible, Point} from './types.ts';

/** how a pin is printed: Up next in full ink, open missables ringed, done ones faded */
export type MarkState = 'current' | 'open' | 'missable' | 'done' | 'missed';

/** one pin on the poster */
export interface MapMark {
  /** unique across kinds: "step:<id>" or "collectible:<id>" */
  key: string;
  kind: 'step' | 'collectible';
  id: string;
  /** normalised guide frame */
  point: Point;
  /** poster pixels */
  at: Point;
  label: string;
  /** the step's chapter (null: any time); collectibles: null */
  chapter: number | null;
  story: boolean;
  /** only the district is known, not the exact start */
  approximate: boolean;
  state: MarkState;
  /** never folded into a cluster (the current mission, the focused pin) */
  solo: boolean;
}

/** the route filters (shared with the list's filter menu) */
export function stepPassesFilters(step: Step, preferences: Preferences, done: Record<string, number>) {
  if (preferences.types.length && !preferences.types.includes(step.type)) return false;
  if (!playableBy(step, preferences.who)) return false;
  if (preferences.hideDone && step.id in done) return false;
  if (preferences.onlyMissables && !step.miss) return false;
  return true;
}
export const filtersActive = (preferences: Preferences) =>
  preferences.types.length > 0 || preferences.who !== 'all' || preferences.hideDone || preferences.onlyMissables;

function stateOfStep(progress: StoryProgress, step: Step, upNextStepId: string | undefined): MarkState {
  if (step.id === upNextStepId) return 'current';
  const miss = missStateOf(progress, step);
  if (step.id in progress.done) return 'done';
  if (miss?.kind === 'missed') return 'missed';
  return miss ? 'missable' : 'open';
}

/** pins for the steps that pass the filters; `alwaysShownIds` (Up next, the focused step) pass anyway */
export function stepMarks(
  steps: Step[],
  progress: StoryProgress,
  preferences: Preferences,
  alwaysShownIds: (string | null | undefined)[] = [],
): MapMark[] {
  const marks: MapMark[] = [];
  const upNextStepId = nextUp(progress)?.id;
  for (const step of steps) {
    const point = pointOf(step);
    const always = alwaysShownIds.includes(step.id);
    if (!point || (!always && !stepPassesFilters(step, preferences, progress.done))) continue;
    const state = stateOfStep(progress, step, upNextStepId);
    marks.push({
      key: 'step:' + step.id,
      kind: 'step',
      id: step.id,
      point,
      at: toPosterPixels(point),
      label: shortTitle(step),
      chapter: step.chapter,
      story: step.type === 'story',
      approximate: !step.position?.pos,
      state,
      solo: always || state === 'current',
    });
  }
  return marks;
}

/** pins for the unfound items of the sets drawn on the map (and `focusedId`, found or not) */
export function collectibleMarks(
  items: Collectible[],
  found: Record<string, true>,
  setIds: string[],
  focusedId?: string | null,
): MapMark[] {
  return items
    .filter((item) => item.id === focusedId || (setIds.includes(item.set) && !found[item.id]))
    .map((item) => ({
      key: 'collectible:' + item.id,
      kind: 'collectible' as const,
      id: item.id,
      point: item.pos,
      at: toPosterPixels(item.pos),
      label: item.name,
      chapter: null,
      story: false,
      approximate: false,
      state: found[item.id] ? ('done' as const) : ('open' as const),
      solo: item.id === focusedId,
    }));
}

export interface MapCluster {
  /** stable across reclustering for a lone pin (its mark key) */
  key: string;
  marks: MapMark[];
  /** poster pixels: the centroid */
  at: Point;
}
/** pins within `radiusPx` on screen (at `scale`) gather into clusters; solo pins stay alone. Translation does not
    change on-screen distances, so the result depends on the scale only. */
export function clusterMarks(marks: MapMark[], scale: number, radiusPx = 18): MapCluster[] {
  const gathered = clusterOnScreen(
    marks.filter((mark) => !mark.solo).map((mark) => ({item: mark, at: [mark.at[0] * scale, mark.at[1] * scale]})),
    radiusPx,
  );
  const clusters: MapCluster[] = [
    ...gathered.map(({items, at}): MapCluster => ({
      key: items.length === 1 ? items[0].key : 'cluster:' + items[0].key + '+' + items.length,
      marks: items,
      at: [at[0] / scale, at[1] / scale],
    })),
    ...marks.filter((mark) => mark.solo).map((mark) => ({key: mark.key, marks: [mark], at: mark.at})),
  ];
  // in the marks' order: a pin that turns solo keeps its place, so the DOM node is not moved (a move drops transitions)
  const order = new Map(marks.map((mark, index) => [mark.key, index]));
  return clusters.sort((a, b) => order.get(a.marks[0].key)! - order.get(b.marks[0].key)!);
}

/** a cluster spread over the poster opens by zooming in; one stacked on a single spot (or at full zoom) lists its pins */
export function clusterOpensByZooming(cluster: MapCluster, scale: number) {
  const xs = cluster.marks.map((mark) => mark.at[0] / POSTER_WIDTH),
    ys = cluster.marks.map((mark) => mark.at[1] / POSTER_HEIGHT);
  const spread = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
  return spread > 0.0004 && scale < MAX_SCALE * 0.95;
}

/** the camera that opens a cluster: centred on it, zoomed so its pins spread (×2 to ×4) */
export function cameraIntoCluster(cluster: MapCluster, camera: Camera, viewportWidth: number, viewportHeight: number) {
  const xs = cluster.marks.map((mark) => mark.at[0]),
    ys = cluster.marks.map((mark) => mark.at[1]);
  const spanScale = Math.min(
    (viewportWidth * 0.5) / Math.max(1, Math.max(...xs) - Math.min(...xs)),
    (viewportHeight * 0.4) / Math.max(1, Math.max(...ys) - Math.min(...ys)),
  );
  const scale = Math.min(camera.scale * 4, Math.max(camera.scale * 2, spanScale));
  return cameraCentredOn(cluster.at, scale, viewportWidth, viewportHeight / 2);
}

/** a camera with poster pixel `at` at the screen point (viewportWidth / 2, screenY); not clamped */
export const cameraCentredOn = (at: Point, scale: number, viewportWidth: number, screenY: number): Camera => ({
  scale,
  x: viewportWidth / 2 - at[0] * scale,
  y: screenY - at[1] * scale,
});

/** the map's first look: the area of `points` (the current chapter), at least zoomed so the printed map fills the
    band of the screen between the status bar and the tab bar (on a phone the whole map leaves half the screen empty) */
export function cameraForArea(points: Point[], viewportWidth: number, viewportHeight: number, bandHeight: number) {
  const framing = cameraFor(points, viewportWidth, viewportHeight, 2.4, 0.14);
  const coverScale = bandHeight / ((POSTER_MAP_FRAME[3] - POSTER_MAP_FRAME[1]) * POSTER_HEIGHT);
  if (framing.scale >= coverScale || !points.length) return framing;
  const pixels = points.map(toPosterPixels);
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const centre: Point = [middle(pixels.map((pixel) => pixel[0])), middle(pixels.map((pixel) => pixel[1]))];
  return clampCamera(
    cameraCentredOn(centre, coverScale, viewportWidth, viewportHeight / 2),
    viewportWidth,
    viewportHeight,
  );
}

/** the scale at which the poster is `mapWidths` × the viewport wide (the guide's `zoom` unit) */
export const scaleForMapWidths = (mapWidths: number, viewportWidth: number) =>
  Math.min(MAX_SCALE, (mapWidths * viewportWidth) / POSTER_WIDTH);

const FLIGHT_RHO = 1.3;
const FLIGHT_SAMPLES = 36;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The cameras of a flight from `from` to `to`, evenly spaced in time (play them as linear keyframes): far apart, it
 * zooms out, glides and zooms back in; close, it simply pans and zooms. Every sample is clamped to the poster.
 * `durationMs` grows with the distance (about 900 ms across the map).
 */
export function flightPath(from: Camera, to: Camera, viewportWidth: number, viewportHeight: number) {
  const centreOf = (camera: Camera): [number, number, number] => [
    (viewportWidth / 2 - camera.x) / camera.scale,
    (viewportHeight / 2 - camera.y) / camera.scale,
    viewportWidth / camera.scale,
  ];
  const [ux0, uy0, w0] = centreOf(from),
    [ux1, uy1, w1] = centreOf(to);
  const rho2 = FLIGHT_RHO * FLIGHT_RHO,
    rho4 = rho2 * rho2;
  const dx = ux1 - ux0,
    dy = uy1 - uy0,
    d2 = dx * dx + dy * dy;
  let at: (s: number) => [number, number, number];
  let pathLength: number;
  if (d2 < 1e-6) {
    pathLength = Math.abs(Math.log(w1 / w0)) / FLIGHT_RHO;
    const sign = Math.sign(Math.log(w1 / w0));
    at = (s) => [
      ux0 + (s / (pathLength || 1)) * dx,
      uy0 + (s / (pathLength || 1)) * dy,
      w0 * Math.exp(sign * FLIGHT_RHO * s),
    ];
  } else {
    const d1 = Math.sqrt(d2);
    const b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1),
      b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0),
      r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
    pathLength = (r1 - r0) / FLIGHT_RHO;
    at = (s) => {
      const u = (w0 / (rho2 * d1)) * (Math.cosh(r0) * Math.tanh(FLIGHT_RHO * s + r0) - Math.sinh(r0));
      return [ux0 + u * dx, uy0 + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(FLIGHT_RHO * s + r0)];
    };
  }
  const cameras: Camera[] = [];
  for (let index = 0; index <= FLIGHT_SAMPLES; index++) {
    const t = index / FLIGHT_SAMPLES;
    const [ux, uy, w] = index === FLIGHT_SAMPLES ? [ux1, uy1, w1] : at(easeInOutCubic(t) * pathLength);
    const scale = viewportWidth / w;
    cameras.push(
      clampCamera(
        {scale, x: viewportWidth / 2 - ux * scale, y: viewportHeight / 2 - uy * scale},
        viewportWidth,
        viewportHeight,
      ),
    );
  }
  const durationMs = Math.round(Math.min(1100, Math.max(450, 500 + pathLength * 310)));
  return {cameras, durationMs};
}
