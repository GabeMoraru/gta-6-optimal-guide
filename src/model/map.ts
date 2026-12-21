/* The Leonida poster (2805×3840 px) and the guide's normalised square frame laid over it. */
import {MAP_CALIBRATION} from './guide.ts';
import type {Point} from './types.ts';

export const POSTER_WIDTH = MAP_CALIBRATION.posterWidth;
export const POSTER_HEIGHT = MAP_CALIBRATION.posterHeight;
/** the printed map inside the poster's white border, as poster fractions [left, top, right, bottom] */
export const POSTER_MAP_FRAME = [0.033, 0.024, 0.968, 0.976] as const;
const FRAME_SIDE_PX = MAP_CALIBRATION.frameHeightFraction * POSTER_HEIGHT;

/** a normalised point → poster pixels */
export function toPosterPixels([x, y]: Point): Point {
  return [
    POSTER_WIDTH / 2 - FRAME_SIDE_PX / 2 + x * FRAME_SIDE_PX,
    MAP_CALIBRATION.frameTopFraction * POSTER_HEIGHT + y * FRAME_SIDE_PX,
  ];
}
/** poster pixels → a normalised point */
export function fromPosterPixels([px, py]: Point): Point {
  return [
    (px - POSTER_WIDTH / 2 + FRAME_SIDE_PX / 2) / FRAME_SIDE_PX,
    (py - MAP_CALIBRATION.frameTopFraction * POSTER_HEIGHT) / FRAME_SIDE_PX,
  ];
}
/** The poster ships as a grid of WebP tiles (scripts/poster-tiles.js), so a step's crop decodes only the tiles it shows,
    not 10.8 MP. Each tile reaches this far into its right and bottom neighbours: scaled, their edges overlap, no seam. */
export const POSTER_TILE_COLUMNS = 5;
export const POSTER_TILE_ROWS = 5;
export const POSTER_TILE_OVERLAP_PX = 1;
export interface PosterTile {
  column: number;
  row: number;
  /** poster pixels */
  left: number;
  top: number;
  width: number;
  height: number;
}
const tileEdges = (size: number, count: number) =>
  Array.from({length: count + 1}, (_, index) => Math.round((size * index) / count));
export const POSTER_TILES: PosterTile[] = (() => {
  const columnEdges = tileEdges(POSTER_WIDTH, POSTER_TILE_COLUMNS),
    rowEdges = tileEdges(POSTER_HEIGHT, POSTER_TILE_ROWS);
  return rowEdges.slice(1).flatMap((_, row) =>
    columnEdges.slice(1).map((_, column) => {
      const left = columnEdges[column],
        top = rowEdges[row];
      return {
        column,
        row,
        left,
        top,
        width: Math.min(POSTER_WIDTH, columnEdges[column + 1] + POSTER_TILE_OVERLAP_PX) - left,
        height: Math.min(POSTER_HEIGHT, rowEdges[row + 1] + POSTER_TILE_OVERLAP_PX) - top,
      };
    }),
  );
})();
/** the tiles a box of poster pixels [left, top, right, bottom] touches */
export const posterTilesIn = (left: number, top: number, right: number, bottom: number) =>
  POSTER_TILES.filter(
    (tile) => tile.left < right && tile.left + tile.width > left && tile.top < bottom && tile.top + tile.height > top,
  );
/** the radius of a district ("approximate area") ring, in poster pixels */
export const AREA_RING_RADIUS_PX = 0.016 * FRAME_SIDE_PX;
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** a pan/zoom camera over the poster: the screen position of poster pixel p is translate + p·scale */
export interface Camera {
  x: number;
  y: number;
  scale: number;
}
/** the scale that fits the printed map inside a viewport */
export function fitScale(viewportWidth: number, viewportHeight: number) {
  const [left, top, right, bottom] = POSTER_MAP_FRAME;
  return Math.min(viewportWidth / ((right - left) * POSTER_WIDTH), viewportHeight / ((bottom - top) * POSTER_HEIGHT));
}
export const MAX_SCALE = 2.5;

/** keeps the printed map covering the viewport (or centred, when smaller) */
export function clampCamera(camera: Camera, viewportWidth: number, viewportHeight: number): Camera {
  const minimum = fitScale(viewportWidth, viewportHeight);
  const scale = Math.min(MAX_SCALE, Math.max(minimum, camera.scale));
  const [left, top, right, bottom] = POSTER_MAP_FRAME;
  const clampAxis = (translate: number, viewport: number, from: number, to: number) => {
    const start = from * scale,
      end = to * scale;
    if (end - start <= viewport) return (viewport - (start + end)) / 2;
    return Math.min(-start, Math.max(viewport - end, translate));
  };
  return {
    scale,
    x: clampAxis(camera.x, viewportWidth, left * POSTER_WIDTH, right * POSTER_WIDTH),
    y: clampAxis(camera.y, viewportHeight, top * POSTER_HEIGHT, bottom * POSTER_HEIGHT),
  };
}
/** a camera centred on `points` (normalised), at most `maxZoom` × the fit scale, with `padding` around them */
export function cameraFor(points: Point[], viewportWidth: number, viewportHeight: number, maxZoom = 6, padding = 0.2) {
  const fit = fitScale(viewportWidth, viewportHeight);
  if (!points.length) return clampCamera({x: 0, y: 0, scale: fit}, viewportWidth, viewportHeight);
  const pixels = points.map(toPosterPixels);
  const xs = pixels.map((p) => p[0]),
    ys = pixels.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const spanScale = Math.min(
    (viewportWidth * (1 - 2 * padding)) / Math.max(1, maxX - minX),
    (viewportHeight * (1 - 2 * padding)) / Math.max(1, maxY - minY),
  );
  const scale = Math.min(fit * maxZoom, spanScale);
  const centreX = (minX + maxX) / 2,
    centreY = (minY + maxY) / 2;
  return clampCamera(
    {scale, x: viewportWidth / 2 - centreX * scale, y: viewportHeight / 2 - centreY * scale},
    viewportWidth,
    viewportHeight,
  );
}
/** zoom by `factor` about the screen point (sx, sy) */
export function zoomCameraAt(camera: Camera, factor: number, sx: number, sy: number): Camera {
  const scale = camera.scale * factor;
  return {scale, x: sx - (sx - camera.x) * factor, y: sy - (sy - camera.y) * factor};
}

/** greedy screen-space clustering: items within `radius` px of a cluster's running centre join it */
export function clusterOnScreen<Item>(items: {item: Item; at: Point}[], radius: number) {
  const clusters: {items: Item[]; at: Point}[] = [];
  for (const {item, at} of items) {
    const near = clusters.find((cluster) => distance(cluster.at, at) <= radius);
    if (near) {
      const count = near.items.push(item);
      near.at = [near.at[0] + (at[0] - near.at[0]) / count, near.at[1] + (at[1] - near.at[1]) / count];
    } else clusters.push({items: [item], at: [...at]});
  }
  return clusters;
}
