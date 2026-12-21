/* The scratch-off foil behind Foil.svelte: silver painted on a canvas over each line fragment of an inline element,
   erased where a finger rubs. Coverage is tracked on a coarse grid (no pixel readback), so rubbing stays at 60 fps.
   The canvas sits over the element's bounding box but paints only its line fragments: text sharing those lines stays
   readable. */

const BRUSH_RADIUS_PX = 13;
const GRID_CELL_PX = 6;
/** scratched past this share of the foil, the rest flakes away */
const CLEAR_AT = 0.45;
/** a pointer that travels less than this is a tap: the foil sweeps itself off */
const TAP_TRAVEL_PX = 8;
const SWEEP_MS = 420;
const FADE_MS = 240;

interface Options {
  /** a haptic tick as the scratching passes each quarter */
  onProgressTick: () => void;
  /** the text under the foil starts to show: a first rub ('scratch'), a tap's sweep, or the last flakes ('clear') */
  onUncover: (phase: 'scratch' | 'sweep' | 'clear') => void;
  /** the foil is gone: reveal for good */
  onCleared: () => void;
  /** reduced motion: a tap or rub clears at once, no sweep */
  reduced: boolean;
}

const token = (element: Element, name: string) => {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  if (!value) throw new Error('foil: missing CSS token ' + name);
  return value;
};

/** Foils mounting together (a screen of spoilers) measure all, then write all: one layout, not one per foil. Runs
    before the frame is painted (a microtask), so no foil shows unpainted. */
type MeasureFoilLayout = () => (() => void) | null;
let foilsAwaitingLayout: MeasureFoilLayout[] = [];
function layOutWithTheOtherFoilsMounting(measureFoilLayout: MeasureFoilLayout) {
  if (!foilsAwaitingLayout.length)
    queueMicrotask(() => {
      const measures = foilsAwaitingLayout;
      foilsAwaitingLayout = [];
      for (const writeLayout of measures.map((measure) => measure())) writeLayout?.();
    });
  foilsAwaitingLayout.push(measureFoilLayout);
}

export function createFoilScratch(wrap: HTMLElement, {onProgressTick, onUncover, onCleared, reduced}: Options) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  // no canvas 2D: the flat silver stays and a tap reveals
  if (!context) {
    const reveal = () => onCleared();
    wrap.addEventListener('click', reveal);
    return {sweep: reveal, dispose: () => wrap.removeEventListener('click', reveal)};
  }
  wrap.append(canvas);
  const colors = {
    light: token(wrap, '--foil-light'),
    mid: token(wrap, '--foil-mid'),
    shadow: token(wrap, '--foil-shadow'),
  };

  let fragments: DOMRect[] = [];
  let cells = new Set<string>();
  let scratched = new Set<string>();
  let ticksGiven = 0;
  let finished = false;
  let width = 0,
    height = 0;

  /** reads where the line fragments are; null when nothing moved since the last layout (a resize that changed nothing,
      or the observer's first report, which only repeats the layout made at mount) */
  function measureLayout() {
    const lineBoxes = [...wrap.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
    if (!lineBoxes.length) return null;
    const box = wrap.getBoundingClientRect();
    const first = lineBoxes[0];
    // the wrap's padding is a bigger rub/tap box, not foil: paint and count only the text's own box
    const style = getComputedStyle(wrap);
    const padTop = parseFloat(style.paddingTop) || 0,
      padBottom = parseFloat(style.paddingBottom) || 0,
      padLeft = parseFloat(style.paddingLeft) || 0,
      padRight = parseFloat(style.paddingRight) || 0;
    const measured = {
      pixelRatio: Math.min(2, devicePixelRatio || 1),
      width: box.width,
      height: box.height,
      // an inline element's absolute children are placed from its first line fragment's top-left
      left: box.left - first.left,
      top: box.top - first.top,
      fragments: lineBoxes.map(
        (rect) =>
          new DOMRect(
            rect.left - box.left + padLeft,
            rect.top - box.top + padTop,
            Math.max(1, rect.width - padLeft - padRight),
            Math.max(1, rect.height - padTop - padBottom),
          ),
      ),
    };
    const signature = JSON.stringify([
      measured,
      measured.fragments.map((rect) => [rect.x, rect.y, rect.width, rect.height]),
    ]);
    if (signature === laidOutSignature) return null;
    laidOutSignature = signature;
    return measured;
  }
  let laidOutSignature = '';

  function applyLayout(measured: NonNullable<ReturnType<typeof measureLayout>>) {
    ({width, height, fragments} = measured);
    canvas.style.left = measured.left + 'px';
    canvas.style.top = measured.top + 'px';
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.width = Math.ceil(width * measured.pixelRatio);
    canvas.height = Math.ceil(height * measured.pixelRatio);
    context!.setTransform(measured.pixelRatio, 0, 0, measured.pixelRatio, 0, 0);
    cells = new Set();
    scratched = new Set();
    for (const rect of fragments)
      for (let x = rect.left; x < rect.right; x += GRID_CELL_PX)
        for (let y = rect.top; y < rect.bottom; y += GRID_CELL_PX)
          cells.add(Math.floor(x / GRID_CELL_PX) + ',' + Math.floor(y / GRID_CELL_PX));
    paint();
  }
  const layout = () => {
    const measured = measureLayout();
    if (measured) applyLayout(measured);
  };

  function paint() {
    const ctx = context!;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    for (const rect of fragments) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rect.left, rect.top, rect.width, rect.height, 4);
      ctx.clip();
      const sheen = ctx.createLinearGradient(rect.left, rect.top, rect.right, rect.bottom);
      sheen.addColorStop(0, colors.shadow);
      sheen.addColorStop(0.32, colors.light);
      sheen.addColorStop(0.55, colors.mid);
      sheen.addColorStop(0.8, colors.light);
      sheen.addColorStop(1, colors.shadow);
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.left, rect.top, rect.width, rect.height);
      // the foil's pressed grain: fine diagonal lines, then a scatter of brighter specks
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = colors.shadow;
      ctx.lineWidth = 1;
      for (let x = rect.left - rect.height; x < rect.right; x += 4) {
        ctx.beginPath();
        ctx.moveTo(x, rect.bottom);
        ctx.lineTo(x + rect.height, rect.top);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = colors.light;
      for (let speck = 0; speck < rect.width / 6; speck++)
        ctx.fillRect(rect.left + Math.random() * rect.width, rect.top + Math.random() * rect.height, 1, 1);
      ctx.restore();
    }
    wrap.classList.add('painted');
  }

  /** erases a stroke and counts the cells it covered */
  function scratchLine(from: [number, number], to: [number, number]) {
    const ctx = context!;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = BRUSH_RADIUS_PX * 2;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / GRID_CELL_PX));
    const reach = Math.ceil(BRUSH_RADIUS_PX / GRID_CELL_PX);
    for (let step = 0; step <= steps; step++) {
      const x = from[0] + ((to[0] - from[0]) * step) / steps,
        y = from[1] + ((to[1] - from[1]) * step) / steps;
      const cx = Math.floor(x / GRID_CELL_PX),
        cy = Math.floor(y / GRID_CELL_PX);
      for (let dx = -reach; dx <= reach; dx++)
        for (let dy = -reach; dy <= reach; dy++) {
          if (dx * dx + dy * dy > reach * reach) continue;
          const key = cx + dx + ',' + (cy + dy);
          if (cells.has(key)) scratched.add(key);
        }
    }
    const share = cells.size ? scratched.size / cells.size : 1;
    while (ticksGiven < 3 && share >= (ticksGiven + 1) * 0.15) {
      ticksGiven++;
      onProgressTick();
    }
    if (share >= CLEAR_AT) clear();
  }

  function clear() {
    if (finished) return;
    finished = true;
    if (reduced) return onCleared();
    onUncover('clear');
    const fade = canvas.animate(
      [
        {opacity: 1, filter: 'blur(0)', transform: 'none'},
        {opacity: 0, filter: 'blur(3px)', transform: 'translateY(-3px) scale(1.04)'},
      ],
      {duration: FADE_MS, easing: 'ease-out', fill: 'forwards'},
    );
    fade.onfinish = () => onCleared();
  }

  /** a tap: a zig-zag stroke scratches across each line, then the rest flakes away */
  function sweep() {
    if (finished) return;
    if (reduced) return clear();
    onUncover('sweep');
    const started = performance.now();
    const path: [number, number][] = fragments.flatMap((rect) => {
      const zigs = Math.max(2, Math.round(rect.width / 26));
      return Array.from({length: zigs + 1}, (_, index): [number, number] => [
        rect.left + (rect.width * index) / zigs,
        index % 2 ? rect.top + 2 : rect.bottom - 2,
      ]);
    });
    let drawn = 0;
    const frame = (now: number) => {
      if (finished) return;
      const target = Math.min(path.length - 1, Math.floor(((now - started) / SWEEP_MS) * (path.length - 1)));
      for (; drawn < target; drawn++) scratchLine(path[drawn], path[drawn + 1]);
      if (drawn < path.length - 1) requestAnimationFrame(frame);
      else clear();
    };
    requestAnimationFrame(frame);
  }

  // ---- rubbing
  let last: [number, number] | null = null;
  let travel = 0;
  // read once per stroke: a vertical drag that would move the canvas scrolls the page and cancels the stroke (pan-y)
  let canvasBox = new DOMRect();
  const local = (event: PointerEvent): [number, number] => [
    event.clientX - canvasBox.left,
    event.clientY - canvasBox.top,
  ];
  function onDown(event: PointerEvent) {
    if (finished) return;
    canvasBox = canvas.getBoundingClientRect();
    last = local(event);
    travel = 0;
    canvas.setPointerCapture?.(event.pointerId);
  }
  function onMove(event: PointerEvent) {
    if (!last || finished) return;
    const point = local(event);
    travel += Math.hypot(point[0] - last[0], point[1] - last[1]);
    if (travel > TAP_TRAVEL_PX) {
      if (!scratched.size) onUncover('scratch');
      scratchLine(last, point);
    }
    last = point;
  }
  function onUp() {
    if (last && travel <= TAP_TRAVEL_PX) sweep();
    last = null;
  }
  const onCancel = () => (last = null);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  // a click that reaches the wrap (keyboard, assistive tech) sweeps too
  // scratching inside a row or ticket never also opens it
  const onClick = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    if (event.target === wrap) sweep();
  };
  wrap.addEventListener('click', onClick);

  const resizeObserver = new ResizeObserver(() => {
    if (!finished && !scratched.size) layout();
  });
  resizeObserver.observe(wrap);
  layOutWithTheOtherFoilsMounting(() => {
    const measured = finished ? null : measureLayout();
    return measured && (() => applyLayout(measured));
  });

  return {
    sweep,
    dispose() {
      finished = true;
      resizeObserver.disconnect();
      wrap.removeEventListener('click', onClick);
      canvas.remove();
      wrap.classList.remove('painted');
    },
  };
}
