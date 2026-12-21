/* The way ahead on the Map: from Up next, the route's pinned steps in play order up to the next point of no return
   (or, past the last one, to the end of Up next's chapter). The map inks these in full, draws a line through the
   first few and prints every other route pin faint. Pure; never reaches past what the Route tab lists as ahead. */
import {STEPS, pointOf, type Step} from './guide.ts';
import {isClosed, isDone, nextPointOfNoReturn, nextUp, type StoryProgress} from './story.ts';

export interface WayAhead {
  /** pinned steps still to do, in play order, Up next's first (when it has a pin) */
  steps: Step[];
  /** the way's last step, when it is a point of no return (the chapter's missables close there) */
  pointOfNoReturn: Step | null;
}

export function wayAheadOf(progress: StoryProgress): WayAhead {
  const upNext = nextUp(progress);
  if (!upNext) return {steps: [], pointOfNoReturn: null};
  const pointOfNoReturn = nextPointOfNoReturn(progress);
  const lastIndex =
    pointOfNoReturn && pointOfNoReturn.index >= upNext.index
      ? pointOfNoReturn.index
      : (STEPS.findLast((step) => step.chapter === upNext.chapter)?.index ?? upNext.index);
  const steps = STEPS.slice(upNext.index, lastIndex + 1).filter(
    (step) => step.chapter === upNext.chapter && pointOf(step) && !isDone(progress, step) && !isClosed(progress, step),
  );
  return {steps, pointOfNoReturn: steps.at(-1) === pointOfNoReturn ? pointOfNoReturn : null};
}
