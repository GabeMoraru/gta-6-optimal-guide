/* The guide's content, indexed: the route in play order with each step's chapter, approach and exact position merged
   in. Plain data, built once. Heavy tables (collectibles, street views) live in their own modules and load lazily. */
import approachesData from './data/approaches.json' with {type: 'json'};
import positionsData from './data/positions.json' with {type: 'json'};
import routeData from './data/route.json' with {type: 'json'};
import trophiesData from './data/trophies.json' with {type: 'json'};
import {chapterTitle} from './storyArc.ts';
import type {Approach, CheatCard, ExactPosition, Group, Point, RouteStep, StepType, Trophy, Who} from './types.ts';

export const MAP_CALIBRATION = routeData.calibration;
export const PLACES = routeData.places as unknown as Record<string, Point>;
export const GROUPS = routeData.groups as Group[];
export const STEP_TYPES = routeData.types as unknown as Record<StepType, {label: string}>;
/** who plays a step, spelled out (Jason, Lucia, Both, Anyone): filters, the step ticket, sentences */
export const WHO_LABEL = routeData.who as Record<Who, string>;
/** the same vocabulary as a row's ink chip (J, L, J+L, Any) */
export const WHO_CHIP: Record<Who, string> = {J: 'J', L: 'L', JL: 'J+L', any: 'Any'};
export const CHEATSHEET = routeData.cheatsheet as unknown as CheatCard[];
export const TROPHIES = trophiesData.trophies as Trophy[];
const APPROACHES = approachesData.approaches as Record<string, Approach>;
export const SURVIVAL_RULES = approachesData.survivalRules as [string, string][];
export const HEAT_RULES = approachesData.heatRules as [string, string][];
export const STEALTH_RULES = approachesData.stealthRules as [string, string][];
const POSITIONS = positionsData.positions as unknown as Record<string, ExactPosition>;

/** a route step with everything the app derives from the other tables */
export interface Step extends RouteStep {
  /** position in play order */
  index: number;
  chapter: number | null;
  group: Group;
  approach?: Approach;
  position?: ExactPosition;
}

const GROUP_BY_ID = new Map(GROUPS.map((group) => [group.id, group]));
const groupOrder = (id: string) => {
  const order = GROUPS.findIndex((group) => group.id === id);
  if (order < 0) throw new Error('route step in unknown group ' + id);
  return order;
};

/** every step, in play order (stable by group order, then as written) */
export const STEPS: Step[] = (routeData.route as unknown as RouteStep[])
  .map((step, written) => ({step, written}))
  .sort((a, b) => groupOrder(a.step.g) - groupOrder(b.step.g) || a.written - b.written)
  .map(({step}, index) => {
    const group = GROUP_BY_ID.get(step.g)!;
    return {
      ...step,
      index,
      chapter: group.chapter,
      group,
      approach: step.approach ?? APPROACHES[step.id],
      position: POSITIONS[step.id],
    };
  });
export const STEP_BY_ID = new Map(STEPS.map((step) => [step.id, step]));
export const stepById = (id: string): Step => {
  const step = STEP_BY_ID.get(id);
  if (!step) throw new Error('unknown route step ' + id);
  return step;
};
/** the gang operations (robberies), in order */
export const GANG_STEPS = STEPS.filter((step) => step.type === 'gang');
/** the main story's missions, in order */
export const STORY_STEPS = STEPS.filter((step) => step.type === 'story' && step.chapter != null);
export const TROPHY_BY_ID = new Map(TROPHIES.map((trophy) => [trophy.id, trophy]));
export const trophiesForStep = (id: string) => TROPHIES.filter((trophy) => trophy.steps.includes(id));

/** the chapters the route covers, in order, with their groups */
export interface Chapter {
  /** null: any-time groups (gang operations, running collections); 0: prologue; 99: post-game */
  number: number | null;
  key: string;
  title: string;
  groups: Group[];
}
const CHAPTER_TITLES: Record<string, string> = {
  '0': 'Prologue',
  '99': 'Post-game',
  any: 'Any time',
};
export const CHAPTERS: Chapter[] = (() => {
  const chapters: Chapter[] = [];
  for (const group of GROUPS) {
    const key = group.chapter == null ? 'any' : String(group.chapter);
    let chapter = chapters.find((each) => each.key === key);
    if (!chapter) {
      chapter = {
        number: group.chapter,
        key,
        title: CHAPTER_TITLES[key] ?? chapterTitle(group.chapter!) ?? 'Chapter ' + key,
        groups: [],
      };
      chapters.push(chapter);
    }
    chapter.groups.push(group);
  }
  // story chapters first, post-game, then the any-time groups
  const rank = (chapter: Chapter) => (chapter.number == null ? 1000 : chapter.number);
  return chapters.sort((a, b) => rank(a) - rank(b));
})();
/** a group's name where it adds something: null when it only repeats a name already on screen (the chapter's title,
    the step's own: "Prologue" printed three times) */
export const groupNameBeside = (group: Group, ...namesAlreadyShown: string[]) =>
  namesAlreadyShown.some((name) => name.toLowerCase() === group.name.toLowerCase()) ? null : group.name;
export const chapterOfGroup = (groupId: string) =>
  CHAPTERS.find((chapter) => chapter.groups.some((group) => group.id === groupId))!;
export const stepsOfChapter = (chapter: Chapter) =>
  STEPS.filter((step) => chapter.groups.some((group) => group.id === step.g));

const AREA_NAME_OVERRIDES: Record<string, string> = {
  vcia: 'VCIA',
  jackOfHearts: 'Jack of Hearts',
  mcKittrickFarm: 'McKittrick Farm',
  southOfHamlet: 'south of Hamlet',
  lakeLeonidaNorth: 'north Lake Leonida',
};
export const placeName = (key: string) =>
  AREA_NAME_OVERRIDES[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (first) => first.toUpperCase());
/** the district a step happens in, when the data names one */
export const areaNameOf = (step: RouteStep) => (typeof step.at === 'string' ? placeName(step.at) : null);
const areaPointOf = (step: RouteStep): Point | null => (typeof step.at === 'string' ? PLACES[step.at] : step.at);
/** the best single point for a step: its exact start, its district, or its first exact spot */
export function pointOf(step: Step): Point | null {
  const spot = step.position?.spots?.[0];
  return step.position?.pos ?? areaPointOf(step) ?? (spot ? [spot[0], spot[1]] : null);
}
/** "THE CARTEL HEIST: go for Perfect" → "THE CARTEL HEIST" */
export function shortTitle(step: RouteStep) {
  const title = step.t.replace(/:.*$/, '');
  // a title shouted in capitals in the data reads as body copy in title case; the display face adds emphasis itself
  return title === title.toUpperCase()
    ? title
        .toLowerCase()
        .replace(/(^|[\s(-])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase())
    : title;
}
export const isTimed = (step: RouteStep) => /^TIMED/.test(step.miss ?? '');
/** does someone playing as `who` see this step? (Jason sees J, JL and either) */
export const playableBy = (step: RouteStep, who: 'all' | 'J' | 'L') =>
  who === 'all' || step.who === who || step.who === 'any' || step.who === 'JL';
