/* The step screen's two maps on a phone: which part of a street-level crop fits the 4:3 box (zoomed in, keeping every
   mark in view when it can), which labels survive the crop, and how the region poster frames a step. Pure. */
import {PLACES, placeName, type Step} from './guide.ts';
import {cameraFor, fitScale, POSTER_WIDTH} from './map.ts';
import type {Point, StreetView} from './types.ts';

/** street-view images are 8:5 and the phone box is 4:3: at zoom 1 (image as wide as the box) it is this much taller */
const IMAGE_HEIGHT_PER_BOX_HEIGHT = 5 / 8 / (3 / 4);
/** the Mac guide's phone crop: the middle 62.5% of the image */
const MAX_STREET_ZOOM = 1.6;
/** below this the image no longer covers the box's height */
const MIN_STREET_ZOOM = 1 / IMAGE_HEIGHT_PER_BOX_HEIGHT;
/** room kept around the marks, as image fractions */
const MARK_MARGIN = 0.07;

/** the part of a street-view image the box shows: `zoom` = image width / box width; left/top in image fractions */
export interface StreetCrop {
  zoom: number;
  left: number;
  top: number;
}
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** as close as the Mac guide's phone crop, zoomed out (to the image's full height) when that keeps every mark in
    view; when even that can't, centred on the focus mark */
export function streetCropFor(view: StreetView): StreetCrop {
  const xs = view.marks.map((mark) => mark[0]),
    ys = view.marks.map((mark) => mark[1]);
  let zoom = MAX_STREET_ZOOM,
    centre: Point = [0.5, 0.5];
  if (view.marks.length) {
    const spanX = Math.max(...xs) - Math.min(...xs) + 2 * MARK_MARGIN,
      spanY = Math.max(...ys) - Math.min(...ys) + 2 * MARK_MARGIN;
    const zoomFittingMarks = Math.min(1 / spanX, 1 / (spanY * IMAGE_HEIGHT_PER_BOX_HEIGHT));
    const focus = view.marks.find((mark) => mark[2] === view.focus) ?? view.marks[0];
    zoom = clamp(zoomFittingMarks, MIN_STREET_ZOOM, MAX_STREET_ZOOM);
    centre =
      zoomFittingMarks >= MIN_STREET_ZOOM
        ? [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2]
        : [focus[0], focus[1]];
  }
  const visibleWidth = 1 / zoom,
    visibleHeight = 1 / (zoom * IMAGE_HEIGHT_PER_BOX_HEIGHT);
  return {
    zoom,
    left: clamp(centre[0] - visibleWidth / 2, 0, 1 - visibleWidth),
    top: clamp(centre[1] - visibleHeight / 2, 0, 1 - visibleHeight),
  };
}

/** an image point → where it lands in the box, as box fractions */
export const boxPointOf = (crop: StreetCrop, [x, y]: Point): Point => [
  (x - crop.left) * crop.zoom,
  (y - crop.top) * crop.zoom * IMAGE_HEIGHT_PER_BOX_HEIGHT,
];
const insideVertically = (boxY: number) => boxY > 0.04 && boxY < 0.96;
/** a street name is centred on its point: drop it when its middle sits too near a side to fit */
export function streetLabelFits(crop: StreetCrop, x: number, y: number) {
  const [boxX, boxY] = boxPointOf(crop, [x, y]);
  return boxX > 0.13 && boxX < 0.87 && insideVertically(boxY);
}
/** estimated width of one character of a place label, as a fraction of a phone-wide box */
const PLACE_CHARACTER_WIDTH = 0.0176;
/** a place label runs right of its dot (left with side 'r'): drop it when it would be cut */
export function placeLabelFits(crop: StreetCrop, x: number, y: number, name: string, side?: 'r') {
  const [boxX, boxY] = boxPointOf(crop, [x, y]);
  const width = name.length * PLACE_CHARACTER_WIDTH;
  const fits = side === 'r' ? boxX < 0.98 && boxX - width > 0.02 : boxX > 0.02 && boxX + width < 0.98;
  return fits && insideVertically(boxY);
}

const SCALE_BAR_METRES = [25, 50, 100, 200, 250, 500, 1000, 2000];
/** the longest round distance whose bar stays under a third of the box */
export function scaleBarFor(crop: StreetCrop, scaleM: number) {
  const boxFractionPerMetre = crop.zoom / scaleM;
  const metres = SCALE_BAR_METRES.filter((each) => each * boxFractionPerMetre <= 0.33).pop() ?? SCALE_BAR_METRES[0];
  return {metres, widthFraction: metres * boxFractionPerMetre};
}

/** what the region poster marks for a step: exact start, numbered exact spots, or a ring round its district */
export function regionMarksOf(step: Step) {
  const pin = step.position?.pos ?? null;
  const spots = step.position?.spots ?? [];
  const district: Point | null = typeof step.at === 'string' ? (PLACES[step.at] ?? null) : step.at;
  return {pin, spots, ring: !pin && !spots.length ? district : null};
}
export const hasRegionMap = (step: Step) => {
  const marks = regionMarksOf(step);
  return !!(marks.pin || marks.spots.length || marks.ring);
};

/** the Mac guide's framing: several points fit with at most `zoom` (default 6) poster-widths per box width; one exact
    point at least 6; a district `zoom` or 4. Its zoom counts poster widths; cameraFor counts multiples of the fit. */
export function regionCameraFor(step: Step, width: number, height: number) {
  const {pin, spots, ring} = regionMarksOf(step);
  const points: Point[] = [...(pin ? [pin] : []), ...spots.map(([x, y]): Point => [x, y])];
  const posterWidths =
    points.length > 1
      ? (step.zoom ?? 6)
      : pin
        ? Math.max(step.zoom ?? 6, 6)
        : spots.length
          ? (step.zoom ?? 6)
          : (step.zoom ?? 4);
  const maxZoom = (posterWidths * width) / POSTER_WIDTH / fitScale(width, height);
  return cameraFor(points.length ? points : ring ? [ring] : [], width, height, maxZoom, 0.18);
}

/** "Approx. area: Little Havana" when only the district is known */
export const districtNameOf = (step: Step) => (typeof step.at === 'string' ? placeName(step.at) : 'district');
