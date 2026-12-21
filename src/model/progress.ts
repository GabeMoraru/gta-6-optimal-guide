/* The player's saved progress and preferences, and how any saved value (this app's, an older shape, the Mac guide's
   progress.json / localStorage "gta6-route-v1", or garbage) becomes a valid one. Never throws. Step ids are stable
   across both apps, so old progress maps straight in. */
import {STEP_BY_ID} from './guide.ts';
import {FIRST_STORY_STEP} from './story.ts';
import type {PlannerChoice, PlannerMinutes, PlannerTimeOfDay, PlannerWho} from './planner.ts';
import type {StepType} from './types.ts';

export interface Progress {
  /** step id → when it was marked done (ms; 0 = imported without a time) */
  done: Record<string, number>;
  storyStepId: string;
  /** step id → which "Bring" items are packed, by index */
  bring: Record<string, Record<string, boolean>>;
  /** collectible id → found */
  found: Record<string, true>;
  /** trophy id → earned */
  trophies: Record<string, true>;
  money: {savings: number | null; checking: number | null};
  /** spoiler keys the player has scratched off */
  revealed: Record<string, true>;
  /** last time the player changed anything (ms), for "welcome back" */
  lastActiveAt: number | null;
}

export interface Preferences {
  types: StepType[];
  who: 'all' | 'J' | 'L';
  hideDone: boolean;
  onlyMissables: boolean;
  /** every story outcome shown, no foil */
  spoilersShown: boolean;
  planner: PlannerChoice;
  /** collectible sets drawn on the map */
  mapCollectibleSets: string[];
  /** map pins off the way ahead print faint (on unless turned off) */
  mapFadeOffWayAhead: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const numberOrNull = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const trueKeys = (value: unknown): Record<string, true> =>
  isRecord(value)
    ? Object.fromEntries(
        Object.keys(value)
          .filter((key) => value[key])
          .map((key) => [key, true]),
      )
    : {};
const parseTime = (value: unknown) =>
  typeof value === 'number' ? value : typeof value === 'string' ? Date.parse(value) || null : null;

export function normalizeProgress(saved: unknown): Progress {
  const raw = isRecord(saved) ? saved : {};
  const done: Record<string, number> = {};
  if (isRecord(raw.done))
    for (const [id, when] of Object.entries(raw.done)) {
      if (!when || !STEP_BY_ID.has(id)) continue;
      done[id] = typeof when === 'number' && Number.isFinite(when) ? when : 0;
    }
  const story = typeof raw.storyStepId === 'string' ? STEP_BY_ID.get(raw.storyStepId) : undefined;
  const bring: Progress['bring'] = {};
  if (isRecord(raw.bring))
    for (const [id, packed] of Object.entries(raw.bring))
      if (isRecord(packed)) bring[id] = Object.fromEntries(Object.entries(packed).map(([k, v]) => [k, !!v]));
  const money = isRecord(raw.money) ? raw.money : {};
  return {
    done,
    storyStepId: story && story.type === 'story' ? story.id : FIRST_STORY_STEP.id,
    bring,
    found: trueKeys(raw.found),
    trophies: trueKeys(raw.trophies),
    money: {savings: numberOrNull(money.savings), checking: numberOrNull(money.checking)},
    revealed: trueKeys(raw.revealed),
    lastActiveAt: parseTime(raw.lastActiveAt),
  };
}

const STEP_TYPES: StepType[] = ['story', 'side', 'money', 'secret', 'collect', 'gang'];
const oneOf = <Value>(value: unknown, options: readonly Value[], fallback: Value): Value =>
  options.includes(value as Value) ? (value as Value) : fallback;

export function normalizePreferences(saved: unknown): Preferences {
  const raw = isRecord(saved) ? saved : {};
  const planner = isRecord(raw.planner) ? raw.planner : {};
  return {
    types: Array.isArray(raw.types) ? STEP_TYPES.filter((type) => (raw.types as unknown[]).includes(type)) : [],
    who: oneOf(raw.who, ['all', 'J', 'L'] as const, 'all'),
    hideDone: raw.hideDone === true,
    onlyMissables: raw.onlyMissables === true,
    spoilersShown: raw.spoilersShown === true,
    planner: {
      minutes: oneOf<PlannerMinutes>(planner.minutes, [30, 60, 120], 60),
      who: oneOf<PlannerWho>(planner.who, ['any', 'J', 'L'], 'any'),
      timeOfDay: oneOf<PlannerTimeOfDay>(planner.timeOfDay, ['any', 'day', 'night'], 'any'),
    },
    mapCollectibleSets: Array.isArray(raw.mapCollectibleSets)
      ? raw.mapCollectibleSets.filter((id): id is string => typeof id === 'string')
      : [],
    mapFadeOffWayAhead: raw.mapFadeOffWayAhead !== false,
  };
}

/** a backup the Mac guide (or this app) wrote: a JSON object with a `done` object */
export function readBackup(text: string): {progress: Progress; preferences: Preferences} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That isn't a backup: it isn't JSON.");
  }
  if (!isRecord(parsed)) throw new Error("That isn't a backup: expected an object.");
  // this app's own export wraps both documents
  const progressPart = isRecord(parsed.progress) ? parsed.progress : parsed;
  const preferencesPart = isRecord(parsed.preferences) ? parsed.preferences : parsed;
  if (!isRecord(progressPart.done)) throw new Error("That isn't a backup: it has no done steps.");
  return {progress: normalizeProgress(progressPart), preferences: normalizePreferences(preferencesPart)};
}
