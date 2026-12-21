/* "I have an hour as Lucia": picks open steps worth doing in the time, near each other, with the current story
   mission last. Ported from the Mac guide's planner: scores, budgets and the region tour are unchanged. */
import {PLACES, STEPS, isTimed, placeName, playableBy, pointOf, shortTitle, type Step} from './guide.ts';
import {distance} from './map.ts';
import {MONEY_GATES, formatMoney} from './money.ts';
import {closesSoon, closingStepOf, isAvailable, isPassed, storyStepOf, storyStepsUntil} from './story.ts';
import type {StoryProgress} from './story.ts';
import type {Point, StepType} from './types.ts';

export type PlannerMinutes = 30 | 60 | 120;
export type PlannerWho = 'any' | 'J' | 'L';
export type PlannerTimeOfDay = 'any' | 'day' | 'night';
export interface PlannerChoice {
  minutes: PlannerMinutes;
  who: PlannerWho;
  timeOfDay: PlannerTimeOfDay;
}
export const PLANNER_MINUTES: [PlannerMinutes, string][] = [
  [30, '30 min'],
  [60, '1 hour'],
  [120, '2 h +'],
];
const BUDGET_MINUTES: Record<PlannerMinutes, number> = {30: 30, 60: 60, 120: 150};
const MINUTES_BY_TYPE: Record<StepType, number> = {story: 30, side: 20, money: 15, secret: 20, collect: 10, gang: 20};
const SCORE_BY_TYPE: Record<StepType, number> = {story: 40, side: 25, secret: 25, money: 20, gang: 15, collect: 5};
/** BuckMe payments: done from the phone in a couple of minutes */
const PHONE_TASK_IDS = new Set(['lorena-1', 'lorena-2', 'abe-75', 'abe-150', 'savings-start']);
/** normalised map units (~1.5 km): counts as "on the way" */
const NEARBY_DISTANCE = 0.035;
const NIGHT_ONLY_WINDOWS: Record<string, string> = {
  ufo: 'after 2 AM',
  'no-paws': '9 PM–4 AM',
  'circles-hell': 'midnight–4 AM',
  'ghost-ship': 'after 10 PM',
  marbelle: 'at night',
};
const NIGHT_WINDOW_PATTERN =
  /\b(after (?:1[0-2]|[1-9]) ?(?:AM|PM)|(?:1[0-2]|[1-9]) ?PM ?[–-] ?(?:1[0-2]|[1-9]) ?AM|midnight ?[–-] ?(?:1[0-2]|[1-9]) ?AM)\b/i;
const HIGH_VALUE_REWARD = /max (?:Health|Stamina|Focus)|\$\d{2,3}(?:k|,\d{3})|supercar/i;

export const nightWindowOf = (step: Step) =>
  NIGHT_ONLY_WINDOWS[step.id] ?? NIGHT_WINDOW_PATTERN.exec([step.where, ...step.tips].join(' '))?.[0] ?? null;
export const estimatedMinutes = (step: Step) => (PHONE_TASK_IDS.has(step.id) ? 2 : (MINUTES_BY_TYPE[step.type] ?? 20));

function regionOf(step: Step) {
  if (typeof step.at === 'string') return placeName(step.at);
  const point = pointOf(step);
  if (!point) return PHONE_TASK_IDS.has(step.id) ? 'Phone (BuckMe)' : 'Anywhere';
  let nearestKey = '',
    nearestDistance = Infinity;
  for (const [key, placePoint] of Object.entries(PLACES)) {
    const away = distance(point, placePoint);
    if (away < nearestDistance) [nearestDistance, nearestKey] = [away, key];
  }
  return placeName(nearestKey);
}

export interface PlannedStep {
  step: Step;
  score: number;
  reasons: string[];
  minutes: number;
  point: Point | null;
  region: string;
}
export interface Plan {
  regions: {name: string; items: PlannedStep[]}[];
  /** the current story mission, always last */
  story: PlannedStep | null;
  usedMinutes: number;
  budget: number;
  blocked: {step: Step; why: string; night: boolean}[];
  candidateCount: number;
}

function scoreOf(progress: StoryProgress, step: Step, checking: number | null, timeOfDay: PlannerTimeOfDay) {
  const reasons: string[] = [];
  let score = SCORE_BY_TYPE[step.type] ?? 15;
  if (isPassed(progress, step)) score -= 10;
  if (isTimed(step)) {
    score += 100;
    reasons.push('Timed');
  }
  if (closesSoon(progress, step)) {
    const closer = closingStepOf(step)!;
    score += 60 + Math.max(0, 20 - 2 * storyStepsUntil(progress, closer));
    reasons.push(closer === step ? 'Missable pickup' : 'Closes at ' + shortTitle(closer));
  }
  const gate = MONEY_GATES.find((each) => each.stepId === step.id);
  if (gate) {
    if (checking == null) {
      score += 30;
      reasons.push('Needs ' + formatMoney(gate.amount) + ' checking');
    } else if (checking >= gate.amount) {
      score += 80;
      reasons.push('Fee payable now');
    } else return {blocked: formatMoney(gate.amount - checking) + ' short', night: false};
  }
  if (HIGH_VALUE_REWARD.test(step.reward)) {
    score += 15;
    reasons.push('High value');
  }
  if (estimatedMinutes(step) <= 15) score += 5;
  const night = nightWindowOf(step);
  if (night) {
    if (timeOfDay === 'day') return {blocked: 'Night only (' + night + ')', night: true};
    if (timeOfDay === 'night') score += 25;
    reasons.push('Night: ' + night);
  }
  return {score, reasons};
}

const centreOf = (items: PlannedStep[]): Point | null => {
  const points = items.map((item) => item.point).filter((point): point is Point => !!point);
  if (!points.length) return null;
  return [
    points.reduce((sum, p) => sum + p[0], 0) / points.length,
    points.reduce((sum, p) => sum + p[1], 0) / points.length,
  ];
};

export function planSession(progress: StoryProgress, choice: PlannerChoice, checking: number | null): Plan {
  const budget = BUDGET_MINUTES[choice.minutes] ?? 60;
  const candidates: PlannedStep[] = [],
    blocked: Plan['blocked'] = [];
  const storyStep = storyStepOf(progress);
  // the Prologue is linear (Lucia in prison): nothing else is reachable until free roam opens with Chapter 1
  const freeRoamOpen = storyStep.chapter !== 0;
  for (const step of STEPS) {
    if (!isAvailable(progress, step) || step.g === 'always') continue;
    if (!freeRoamOpen && step !== storyStep) continue;
    if (!playableBy(step, choice.who === 'any' ? 'all' : choice.who)) continue;
    const verdict = scoreOf(progress, step, checking, choice.timeOfDay);
    if ('blocked' in verdict) {
      blocked.push({step, why: verdict.blocked!, night: verdict.night!});
      continue;
    }
    candidates.push({
      step,
      score: verdict.score,
      reasons: verdict.reasons,
      minutes: estimatedMinutes(step),
      point: pointOf(step),
      region: regionOf(step),
    });
  }
  const story = candidates.find((candidate) => candidate.step === storyStep) ?? null;
  const picked: PlannedStep[] = [];
  let usedMinutes = story ? story.minutes : 0;
  const remaining = candidates.filter((candidate) => candidate !== story);
  // greedy: best score first, +20 for being near a stop already picked, until the time is used
  while (remaining.length) {
    let bestIndex = -1,
      bestValue = -Infinity;
    remaining.forEach((candidate, index) => {
      if ((picked.length || story) && usedMinutes + candidate.minutes > budget) return;
      const near =
        candidate.point &&
        picked.some((pick) => pick.point && distance(pick.point, candidate.point!) < NEARBY_DISTANCE);
      const value = candidate.score + (near ? 20 : 0);
      if (value > bestValue) [bestValue, bestIndex] = [value, index];
    });
    if (bestIndex < 0) break;
    const [choiceMade] = remaining.splice(bestIndex, 1);
    picked.push(choiceMade);
    usedMinutes += choiceMade.minutes;
  }
  // phone tasks and placeless stops first, then regions as a nearest-neighbour tour from the top pick's region
  const byRegion = new Map<string, PlannedStep[]>();
  for (const pick of picked) byRegion.set(pick.region, [...(byRegion.get(pick.region) ?? []), pick]);
  const regions = [...byRegion].map(([name, items]) => ({name, items, centre: centreOf(items)}));
  const ordered = regions.filter((region) => !region.centre);
  const open = regions.filter((region) => region.centre);
  let cursor = open.find((region) => region.items.includes(picked.find((pick) => pick.point)!))?.centre ?? null;
  while (open.length && cursor) {
    const from = cursor;
    open.sort((a, b) => distance(a.centre!, from) - distance(b.centre!, from));
    const next = open.shift()!;
    ordered.push(next);
    cursor = next.centre;
  }
  return {
    regions: ordered.map(({name, items}) => ({name, items})),
    story,
    usedMinutes,
    budget,
    blocked,
    candidateCount: candidates.length,
  };
}
