/* Where the player is in the story and what that means for every step: passed, closed (missed), available now,
   closing before the next point of no return. Pure: every rule takes the player's progress as an argument. */
import {STEP_BY_ID, STEPS, STORY_STEPS, isTimed, shortTitle, type Step} from './guide.ts';
import {splitSentences} from './text.ts';

/** what the story pointer and the done marks need from the player's progress */
export interface StoryProgress {
  /** step id → when it was marked done (ms since epoch; 0 = before times were kept) */
  done: Record<string, number>;
  /** the current story mission ("I'm here") */
  storyStepId: string;
}

/** after each of these, that chapter's missables are gone */
export const POINTS_OF_NO_RETURN: Step[] = [
  'tourist-trap',
  'checking-out',
  'cartel-heist',
  'sunset',
  'protective-custody',
]
  .map((id) => STEP_BY_ID.get(id))
  .filter((step): step is Step => !!step);
/** missables that close earlier than their chapter's point of no return; null = only within its own run */
const MISSABLE_CLOSES_AT: Record<string, string | null> = {
  'its-a-date': 'making-gainz',
  'bad-driver': 'power-play',
  'naked-gene': 'sunset',
  'sunset-prep': 'sunset',
  'pre-heist': 'cartel-heist',
  hyde: null,
  audacity: null,
};
/** the step the guide starts a new player on: the first story mission */
export const FIRST_STORY_STEP = STORY_STEPS[0];
const ANY_TIME_NOTE = /any time/i;
const groupIsAnyTimeInChapter = (step: Step) => ANY_TIME_NOTE.test(step.group.note) && step.chapter != null;

export const isDone = (progress: StoryProgress, step: Step) => step.id in progress.done;

export function storyStepOf(progress: StoryProgress): Step {
  const step = STEP_BY_ID.get(progress.storyStepId);
  return step && step.type === 'story' && step.chapter != null ? step : FIRST_STORY_STEP;
}
export const currentChapterOf = (progress: StoryProgress) => storyStepOf(progress).chapter;

/** behind the player: an earlier chapter, or an earlier story mission */
export function isPassed(progress: StoryProgress, step: Step) {
  if (step.chapter == null) return false;
  const story = storyStepOf(progress);
  if (step.chapter < story.chapter!) return true;
  return step.type === 'story' && step.index < story.index;
}

/** the story step whose start closes this missable (itself for an in-mission pickup), or null */
export function closingStepOf(step: Step): Step | null {
  if (!step.miss) return null;
  if (step.id in MISSABLE_CLOSES_AT) {
    const closerId = MISSABLE_CLOSES_AT[step.id];
    if (closerId === null) return null;
    const closer = STEP_BY_ID.get(closerId);
    if (closer) return closer;
  }
  if (step.type === 'story') return step;
  return POINTS_OF_NO_RETURN.find((ponr) => ponr.chapter === step.chapter) ?? null;
}

/** the story has moved past the point where this could be done */
export function isClosed(progress: StoryProgress, step: Step) {
  const closer = closingStepOf(step);
  if (!closer) return false;
  return closer.index < storyStepOf(progress).index;
}

export const nextPointOfNoReturn = (progress: StoryProgress) =>
  POINTS_OF_NO_RETURN.find((ponr) => ponr.index >= storyStepOf(progress).index) ?? null;

/** an undone missable that closes at or before the next point of no return */
export function closesSoon(progress: StoryProgress, step: Step) {
  if (!step.miss || isDone(progress, step) || isClosed(progress, step)) return false;
  const closer = closingStepOf(step),
    ponr = nextPointOfNoReturn(progress);
  return !!closer && !!ponr && closer.index <= ponr.index;
}

/** story missions from the current one up to (not including) `target` */
export const storyStepsUntil = (progress: StoryProgress, target: Step) =>
  STORY_STEPS.filter((step) => step.index >= storyStepOf(progress).index && step.index < target.index).length;

/** playable right now (approximately): the current mission, side content the story has reached, any-time groups */
export function isAvailable(progress: StoryProgress, step: Step) {
  if (isDone(progress, step) || isClosed(progress, step)) return false;
  const story = storyStepOf(progress);
  if (step.type === 'story' && step.chapter != null) return step === story;
  if (step.chapter == null) return true;
  if (step.chapter < story.chapter!) return true;
  if (step.chapter > story.chapter!) return false;
  if (groupIsAnyTimeInChapter(step)) return true;
  return step.index < story.index;
}

/** the step marked done most recently ("Last time: finished Lab Fees"), or null when no mark has a time */
export function lastFinishedStep(progress: StoryProgress): Step | null {
  let latestStep: Step | null = null,
    latestAt = 0;
  for (const [stepId, doneAt] of Object.entries(progress.done)) {
    const step = STEP_BY_ID.get(stepId);
    if (step && doneAt > latestAt) [latestStep, latestAt] = [step, doneAt];
  }
  return latestStep;
}

/** the one thing to do next */
export function nextUp(progress: StoryProgress): Step | null {
  return (
    STEPS.find((step) => isAvailable(progress, step) && !isPassed(progress, step)) ??
    STEPS.find((step) => !isDone(progress, step) && !isPassed(progress, step)) ??
    null
  );
}

/** what Up next becomes once `step` is marked done (the step screen's Done hands the player straight to it) */
export function nextUpAfterDone(progress: StoryProgress, step: Step): Step | null {
  const storyStepId = storyStepAfterDone(progress, step);
  return nextUp({...progress, done: {...progress.done, [step.id]: 0}, storyStepId});
}

const timedRank = (step: Step) => (isTimed(step) ? 0 : 1);
const timedFirstThenRouteOrder = (a: Step, b: Step) => timedRank(a) - timedRank(b) || a.index - b.index;

/** the open missables to clear before the next point of no return, timed ones first */
export const urgentMissables = (progress: StoryProgress): Step[] =>
  STEPS.filter((step) => closesSoon(progress, step)).sort(timedFirstThenRouteOrder);

export const isPointOfNoReturn = (step: Step) => POINTS_OF_NO_RETURN.includes(step);

/**
 * the missables still open that are gone once this point of no return is played (its own in-mission pickup aside: that
 * is the mission itself), timed ones first; [] for any other step, or one already done. The gate before marking it done.
 */
export function openMissablesBefore(progress: StoryProgress, pointOfNoReturn: Step): Step[] {
  if (!isPointOfNoReturn(pointOfNoReturn) || isDone(progress, pointOfNoReturn)) return [];
  return STEPS.filter((step) => {
    if (step === pointOfNoReturn || !step.miss || isDone(progress, step) || isClosed(progress, step)) return false;
    const closer = closingStepOf(step);
    return !!closer && closer.index <= pointOfNoReturn.index;
  }).sort(timedFirstThenRouteOrder);
}

/** where the story pointer goes after `step` is marked done: the next undone mission after it, or unchanged */
export function storyStepAfterDone(progress: StoryProgress, step: Step): string {
  const story = storyStepOf(progress);
  if (step.type !== 'story' || step.chapter == null || step.index < story.index) return story.id;
  const next = STORY_STEPS.find((each) => each.index > step.index && !(each.id in progress.done));
  return next?.id ?? story.id;
}

/** a missable's state in words, for the callout under it */
export type MissState =
  | {kind: 'done'}
  | {kind: 'missed'; closer: Step}
  | {kind: 'this-mission'}
  | {kind: 'closes'; closer: Step; storyStepsAway: number; soon: boolean}
  | {kind: 'open'};
export function missStateOf(progress: StoryProgress, step: Step): MissState | null {
  if (!step.miss) return null;
  if (isDone(progress, step)) return {kind: 'done'};
  const closer = closingStepOf(step);
  if (!closer) return {kind: 'open'};
  if (isClosed(progress, step)) return {kind: 'missed', closer};
  if (closer === step) return {kind: 'this-mission'};
  return {
    kind: 'closes',
    closer,
    storyStepsAway: storyStepsUntil(progress, closer),
    soon: closesSoon(progress, step),
  };
}

/** a missable's first sentence, for one glance on a ticket ("TIMED." alone says nothing the clock icon doesn't) */
export const missHeadline = (step: Step) =>
  splitSentences(step.miss ?? '').find((sentence) => !/^timed\.?$/i.test(sentence)) ?? '';

/** done / total over some steps */
export const countDone = (progress: StoryProgress, steps: Step[]) => ({
  done: steps.filter((step) => isDone(progress, step)).length,
  total: steps.length,
});

/** "12 missables before Tourist Trap" (the celebration's hand-off), or '' when none close before the next point of no
    return */
export function missablesBeforeNextPointOfNoReturn(progress: StoryProgress): string {
  const pointOfNoReturn = nextPointOfNoReturn(progress);
  const count = pointOfNoReturn ? urgentMissables(progress).length : 0;
  if (!pointOfNoReturn || !count) return '';
  return `${count} ${count === 1 ? 'missable' : 'missables'} before ${shortTitle(pointOfNoReturn)}`;
}
