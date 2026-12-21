/* The player's progress and preferences (saved on every change, synced when signed in) and the changes a tap makes:
   marking steps done, moving the story pointer, finding collectibles, earning trophies, balances, scratching spoilers. */
import {haptic} from '../kit/haptics.ts';
import {persisted} from '../kit/persisted.svelte.ts';
import {navigator} from './navigation.svelte.ts';
import {STEP_BY_ID, stepById, type Step} from '../model/guide.ts';
import {normalizePreferences, normalizeProgress, readBackup} from '../model/progress.ts';
import {storyStepAfterDone, storyStepOf} from '../model/story.ts';

export const progressDocument = persisted('progress', 1, normalizeProgress);
export const preferencesDocument = persisted('preferences', 1, normalizePreferences);

/** when the player last changed anything before this launch (for "welcome back") */
export const previousSessionAt = progressDocument.value.lastActiveAt;
const touch = () => (progressDocument.value.lastActiveAt = Date.now());

export const isStepDone = (stepId: string) => stepId in progressDocument.value.done;
export const currentStoryStep = () => storyStepOf(progressDocument.value);

/** how marking each step done moved "I'm here", so taking the mark off again moves it back (until the app closes) */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
const storyMoves = new Map<string, {fromStepId: string; toStepId: string}>();

/**
 * marks a step done or not done; finishing the current story mission moves "I'm here" to the next one, and taking that
 * mark off again moves it back, unless the story has moved on since. Returns whether the chapter's celebration took over
 * the screen.
 */
export function setStepDone(step: Step, done: boolean): boolean {
  const value = progressDocument.value;
  const fromStepId = value.storyStepId;
  if (done) {
    value.done[step.id] = Date.now();
    value.storyStepId = storyStepAfterDone(value, step);
    if (value.storyStepId !== fromStepId) storyMoves.set(step.id, {fromStepId, toStepId: value.storyStepId});
  } else {
    delete value.done[step.id];
    const move = storyMoves.get(step.id);
    if (move && move.toStepId === fromStepId) value.storyStepId = move.fromStepId;
    storyMoves.delete(step.id);
  }
  touch();
  haptic();
  // finishing a chapter's last mission: the celebration
  const finishedChapter = stepById(fromStepId).chapter;
  const celebrate = done && finishedChapter != null && (stepById(value.storyStepId).chapter ?? 0) > finishedChapter;
  if (celebrate) navigator.push({screen: 'chapterDone', chapter: finishedChapter});
  return celebrate;
}
export const toggleStepDone = (step: Step) => setStepDone(step, !isStepDone(step.id));

/** "I'm here": the current story mission */
export function setStoryStep(stepId: string) {
  const step = STEP_BY_ID.get(stepId);
  if (!step || step.type !== 'story') throw new Error('setStoryStep: not a story mission: ' + stepId);
  progressDocument.value.storyStepId = stepId;
  touch();
  haptic();
}

export function toggleBringItem(stepId: string, itemIndex: number) {
  const packed = (progressDocument.value.bring[stepId] ??= {});
  packed[itemIndex] = !packed[itemIndex];
  touch();
}

export function toggleFound(collectibleId: string) {
  const found = progressDocument.value.found;
  if (found[collectibleId]) delete found[collectibleId];
  else found[collectibleId] = true;
  touch();
  haptic();
}
export function toggleTrophy(trophyId: string) {
  const trophies = progressDocument.value.trophies;
  if (trophies[trophyId]) delete trophies[trophyId];
  else trophies[trophyId] = true;
  touch();
  haptic();
}
export function setBalance(account: 'savings' | 'checking', amount: number | null) {
  if (amount != null && !(Number.isFinite(amount) && amount >= 0)) throw new Error('setBalance: invalid amount');
  progressDocument.value.money[account] = amount;
  touch();
}

/** a spoiler stays revealed once scratched (or all show, with the setting) */
export const isRevealed = (spoilerKey: string) =>
  preferencesDocument.value.spoilersShown || !!progressDocument.value.revealed[spoilerKey];
export function reveal(spoilerKey: string) {
  progressDocument.value.revealed[spoilerKey] = true;
}
export function setSpoilersShown(shown: boolean) {
  preferencesDocument.value.spoilersShown = shown;
}

/** this device's progress and preferences as a backup file's text */
export const backupText = () =>
  JSON.stringify(
    {
      app: 'leonida-route',
      savedAt: new Date(Date.now()).toISOString(), // eslint-disable-line svelte/prefer-svelte-reactivity
      progress: $state.snapshot(progressDocument.value),
      preferences: $state.snapshot(preferencesDocument.value),
    },
    null,
    1,
  );

/** replaces progress with a backup (this app's, or the Mac guide's progress.json); throws a readable Error. Returns how
    many steps the backup has done, and `undo`, which brings back what it replaced */
export function restoreBackup(text: string): {stepsDone: number; undo: () => void} {
  const restored = readBackup(text);
  const before = {
    progress: $state.snapshot(progressDocument.value),
    preferences: $state.snapshot(preferencesDocument.value),
  };
  progressDocument.value = restored.progress;
  preferencesDocument.value = restored.preferences;
  touch();
  storyMoves.clear();
  return {
    stepsDone: Object.keys(restored.progress.done).length,
    undo: () => {
      progressDocument.value = before.progress;
      preferencesDocument.value = before.preferences;
    },
  };
}
