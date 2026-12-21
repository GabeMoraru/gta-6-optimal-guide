/* The guide's data shapes (src/model/data/*.json). Coordinates are normalised 0–1 on a square frame laid over the
   official Leonida map poster (north up); see map.ts for the poster math. */

export type Point = [x: number, y: number];
export type Who = 'J' | 'L' | 'JL' | 'any';
export type StepType = 'story' | 'side' | 'money' | 'secret' | 'collect' | 'gang';

export interface Approach {
  entry?: string;
  route?: string;
  loot?: string;
  escape?: string;
  avoid?: string;
  loud?: string;
}

/** one step of the route: a mission, side job, money move, secret, collectible run or gang operation */
export interface RouteStep {
  id: string;
  /** group id */
  g: string;
  type: StepType;
  who: Who;
  /** title */
  t: string;
  /** a PLACES key, an exact point, or unknown */
  at: string | Point | null;
  /** how many map-widths to zoom in when framing it (bigger = closer) */
  zoom?: number;
  where: string;
  bring: string[];
  tips: string[];
  reward: string;
  /** what becomes missable, and when */
  miss?: string;
  /** inline approach (gang operations); story steps get theirs from approaches.json */
  approach?: Approach;
  src: string[];
  /** single source: verify in game */
  unv?: boolean;
}

export interface Group {
  id: string;
  /** story chapter; 99 = post-game; null = any time */
  chapter: number | null;
  name: string;
  note: string;
}

export interface ExactPosition {
  pos?: Point;
  label?: string;
  /** other exact places: [x, y, name] */
  spots?: [number, number, string][];
  link?: string;
  /** the link shows every spot of this kind */
  linkAll?: boolean;
}

/** a street-level crop of the game's map with overlays, all in fractions of the image */
export interface StreetView {
  img: string;
  focus: 'pin' | number;
  marks: [number, number, 'pin' | number][];
  /** [x, y, angle in degrees, name] */
  streets: [number, number, number, string][];
  /** [x, y, name, side?: 'r' = label on the left] */
  places: ([number, number, string] | [number, number, string, 'r'])[];
  /** metres across the image width */
  scaleM: number;
  road?: string;
}

export interface CheatCard {
  h: string;
  rows: [label: string, text: string][];
}

export interface CollectibleSet {
  id: string;
  label: string;
  total: number;
  needed: number;
  reward: string;
  tips: string[];
  src: string[];
}

export interface Collectible {
  id: string;
  set: string;
  name: string;
  pos: Point;
  region: string;
  note: string;
  /** key into the street views */
  view?: string;
}

export type TrophyTier = 'Platinum' | 'Gold' | 'Silver' | 'Bronze';
export interface Trophy {
  id: string;
  name: string;
  tier: TrophyTier;
  hidden: boolean;
  desc: string;
  /** route step ids that earn or progress it */
  steps: string[];
  tip: string;
  missable: boolean;
}

export interface MapCalibration {
  posterWidth: number;
  posterHeight: number;
  frameTopFraction: number;
  frameHeightFraction: number;
}

/** spoiler patterns as [source, flags], per owner id ("*" = every text) */
export type SpoilerRules = Record<string, [string, string][]>;
