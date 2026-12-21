/* The whole story at a glance (spoiler-safe recaps, with what really happens behind a scratch): chapters,
   characters, endings and points of no return. Compiled 2026-12-21 from KeenGamer, gta.wiki, VGC, PowerPyx and others. */
import storyData from './data/story.json' with {type: 'json'};

export interface StoryChapter {
  /** 0 = prologue */
  n: number;
  title: string;
  missionTitles: string[];
  /** setup only: safe to read before playing it */
  recap: string;
  /** what actually happens */
  spoiler: string;
}
export interface Character {
  name: string;
  role: string;
}
export interface Endings {
  /** spoiler-safe facts about the endings, one bullet each */
  summary: string[];
  decidedBy: string[];
  /** who says what, and where they disagree: shown under Sources, not in the rules */
  sourceNotes: string[];
  spoiler: string;
}
export const STORY_CHAPTERS = storyData.chapters as StoryChapter[];
export const CHARACTERS = storyData.characters as Character[];
export const ENDINGS: Endings = storyData.endings;
export const STORY_POINTS_OF_NO_RETURN = storyData.pointsOfNoReturn as {beforeMission: string; whatYouLose: string[]}[];
export const STORY_SOURCES = storyData.sources;
export const chapterTitle = (chapterNumber: number) =>
  STORY_CHAPTERS.find((chapter) => chapter.n === chapterNumber)?.title ?? null;
export const storyChapterByNumber = (chapterNumber: number) =>
  STORY_CHAPTERS.find((chapter) => chapter.n === chapterNumber) ?? null;
