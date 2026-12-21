/* The poster map's touch: one finger pans (and coasts when flung), two pinch about their midpoint, a quick second tap
   on the map zooms in ×2 there; the click that ends a drag opens nothing; a tap on the map itself (not a pin) is a
   background tap. A trackpad or wheel zooms too (desktop). The camera itself lives in PosterMap.svelte. */
import {afterPaced} from '../../../kit/pace.svelte.ts';
import type {Camera} from '../../../model/map.ts';

export interface PosterCameraControls {
  camera: () => Camera;
  /** moves the camera (clamped to the poster); the screen catches up in the next frame */
  setCamera: (next: Camera) => void;
  /** `from` zoomed by `factor` about a screen point, within the zoom limits */
  zoomAbout: (from: Camera, factor: number, screenX: number, screenY: number) => Camera;
  /** a running flight stops where it is */
  stopMotion: () => void;
  glideTo: (target: Camera, durationMs?: number) => unknown;
  /** the camera came to rest */
  settle: () => void;
  onbackgroundtap: () => void;
}

const DRAG_THRESHOLD_PX = 4;
const DOUBLE_TAP_MS = 320;
const FLING_DURATION_MS = 900;
/** the --ease-out curve leaves at about 6× its average speed: a fling covers v · duration / 6 to match the finger */
const EASE_OUT_START_SLOPE = 6.25;

export const posterGestures = (controls: PosterCameraControls) => (element: HTMLElement) => {
  const {camera, setCamera, zoomAbout, stopMotion, glideTo, settle, onbackgroundtap} = controls;
  const pointers = new Map<number, {x: number; y: number}>();
  let moved = false,
    swallowNextClick = false,
    downAt = {x: 0, y: 0},
    lastTap: {time: number; x: number; y: number} | null = null,
    panSamples: {time: number; x: number; y: number}[] = [];
  // measured when a finger lands (and after a resize or scroll), not on every move
  let rect: DOMRect | null = null;
  const forgetRect = () => (rect = null);
  const local = (event: PointerEvent | WheelEvent) => {
    rect ??= element.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    stopMotion();
    if (pointers.size === 0) forgetRect();
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      moved = false;
      swallowNextClick = false;
      downAt = point;
      panSamples = [{time: event.timeStamp, ...point}];
    }
  };
  const onMove = (event: PointerEvent) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = local(event);
    if (!moved) {
      if (pointers.size === 1 && Math.hypot(point.x - downAt.x, point.y - downAt.y) <= DRAG_THRESHOLD_PX) return;
      moved = true;
      for (const id of pointers.keys()) element.setPointerCapture(id);
    }
    const now = camera();
    let next = now;
    if (pointers.size === 1) {
      next = {...now, x: now.x + point.x - previous.x, y: now.y + point.y - previous.y};
      panSamples.push({time: event.timeStamp, ...point});
      while (panSamples.length > 2 && event.timeStamp - panSamples[0].time > 100) panSamples.shift();
    } else {
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        const spreadBefore = Math.hypot(previous.x - other.x, previous.y - other.y),
          spreadAfter = Math.hypot(point.x - other.x, point.y - other.y);
        const midBefore = {x: (previous.x + other.x) / 2, y: (previous.y + other.y) / 2},
          midAfter = {x: (point.x + other.x) / 2, y: (point.y + other.y) / 2};
        next = spreadBefore > 0 ? zoomAbout(now, spreadAfter / spreadBefore, midBefore.x, midBefore.y) : now;
        next = {...next, x: next.x + midAfter.x - midBefore.x, y: next.y + midAfter.y - midBefore.y};
      }
      panSamples = [];
    }
    pointers.set(event.pointerId, point);
    setCamera(next);
  };
  const onUp = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size) {
      panSamples = [];
      return;
    }
    if (!moved) {
      if (event.type === 'pointerup') noteTap(event);
      return;
    }
    swallowNextClick = true;
    const first = panSamples[0],
      last = panSamples.at(-1);
    const elapsed = first && last ? last.time - first.time : 0;
    const stillFor = last ? event.timeStamp - last.time : Infinity;
    if (first && last && elapsed > 0 && stillFor < 60) {
      const velocityX = (last.x - first.x) / elapsed,
        velocityY = (last.y - first.y) / elapsed;
      if (Math.hypot(velocityX, velocityY) > 0.25) {
        const travel = FLING_DURATION_MS / EASE_OUT_START_SLOPE;
        const now = camera();
        void glideTo({...now, x: now.x + velocityX * travel, y: now.y + velocityY * travel}, FLING_DURATION_MS);
        return;
      }
    }
    settle();
  };
  const noteTap = (event: PointerEvent) => {
    const point = local(event);
    if ((event.target as Element).closest('button')) return void (lastTap = null);
    if (
      lastTap &&
      event.timeStamp - lastTap.time < DOUBLE_TAP_MS &&
      Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 32
    ) {
      lastTap = null;
      void glideTo(zoomAbout(camera(), 2, point.x, point.y));
    } else lastTap = {time: event.timeStamp, ...point};
  };
  // the click that ends a drag opens nothing
  const onClickCapture = (event: MouseEvent) => {
    if (!swallowNextClick) return;
    swallowNextClick = false;
    event.stopPropagation();
    event.preventDefault();
  };
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest('button')) onbackgroundtap();
  };
  let cancelWheelSettle = () => {};
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    stopMotion();
    const point = local(event);
    setCamera(zoomAbout(camera(), Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025)), point.x, point.y));
    cancelWheelSettle();
    cancelWheelSettle = afterPaced(120, settle);
  };
  const listeners: [string, EventListener, boolean | AddEventListenerOptions][] = [
    ['pointerdown', onDown as EventListener, false],
    ['pointermove', onMove as EventListener, false],
    ['pointerup', onUp as EventListener, false],
    ['pointercancel', onUp as EventListener, false],
    ['click', onClickCapture as EventListener, true],
    ['click', onClick as EventListener, false],
    ['wheel', onWheel as EventListener, {passive: false}],
  ];
  for (const [type, listener, options] of listeners) element.addEventListener(type, listener, options);
  addEventListener('resize', forgetRect);
  addEventListener('scroll', forgetRect, true);
  return () => {
    cancelWheelSettle();
    removeEventListener('resize', forgetRect);
    removeEventListener('scroll', forgetRect, true);
    for (const [type, listener, options] of listeners) element.removeEventListener(type, listener, options);
  };
};
