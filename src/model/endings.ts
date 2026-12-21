/* The Story tab's rules: where each chapter stands for the player, and which of the story's points of no return are
   behind them. Pure. */
import {shortTitle, STORY_STEPS, type Step} from './guide.ts';
import {isDone, isPassed, type StoryProgress} from './story.ts';
import {STORY_POINTS_OF_NO_RETURN} from './storyArc.ts';

export type ChapterState = 'done' | 'here' | 'ahead';
export const chapterStateOf = (chapterNumber: number, currentChapterNumber: number): ChapterState =>
  chapterNumber < currentChapterNumber ? 'done' : chapterNumber === currentChapterNumber ? 'here' : 'ahead';

/** "The Cartel Heist (Ch3)" → the story step whose title starts with that name, or null */
export function storyStepNamed(missionLabel: string): Step | null {
  const name = missionLabel.replace(/\s*\(.*$/, '').toLowerCase();
  return STORY_STEPS.find((step) => shortTitle(step).toLowerCase().startsWith(name)) ?? null;
}

export type PointOfNoReturnState = 'passed' | 'next' | 'ahead';
/** each point of no return with its step and whether the player is past it (the first one ahead is "next") */
export function pointsOfNoReturnFor(progress: StoryProgress) {
  let nextPointFound = false;
  return STORY_POINTS_OF_NO_RETURN.map((point) => {
    const step = storyStepNamed(point.beforeMission);
    const passed = !!step && (isDone(progress, step) || isPassed(progress, step));
    let state: PointOfNoReturnState = 'passed';
    if (!passed) {
      state = nextPointFound ? 'ahead' : 'next';
      nextPointFound = true;
    }
    // "Sunset (Ch4; front-desk note at the Y Hotel)" → "Ch4; front-desk note at the Y Hotel"
    const whereNote = /\((.*)\)\s*$/.exec(point.beforeMission)?.[1] ?? '';
    return {...point, step, state, whereNote};
  });
}
