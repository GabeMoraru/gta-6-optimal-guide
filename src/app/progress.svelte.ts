/* The player's progress and preferences (saved on every change, synced when signed in) and the changes a tap makes:
   marking steps done, moving the story pointer, finding collectibles, earning trophies, balances, scratching spoilers. */
import {haptic} from '../kit/haptics.ts';
import {persisted} from '../kit/persisted.svelte.ts';
import {toast} from '../kit/toasts.svelte.ts';
import {navigator} from './navigation.svelte.ts';
import {STEP_BY_ID, shortTitle, stepById, type Step} from '../model/guide.ts';
import {normalizePreferences, normalizeProgress, readBackup} from '../model/progress.ts';
import {storyStepAfterDone, storyStepOf} from '../model/story.ts';

export const progressDocument = persisted('progress', 1, normalizeProgress);
export const preferencesDocument = persisted('preferences', 1, normalizePreferences);

/** when the player last changed anything before this launch (for "welcome back") */
export const previousSessionAt = progressDocument.value.lastActiveAt;
const touch = () => (progressDocument.value.lastActiveAt = Date.now());

export const isStepDone = (stepId: string) => stepId in progressDocument.value.done;
export const currentStoryStep = () => storyStepOf(progressDocument.value);

/**
 * marks a step done or not done; finishing the current story mission moves "I'm here" to the next one. `onUndo` runs
 * after the toast's Undo restores the marks (e.g. going back to the step the player moved on from). Returns whether the
 * chapter's celebration took over the screen.
 */
export function setStepDone(
  step: Step,
  done: boolean,
  {offerUndo = true, onUndo}: {offerUndo?: boolean; onUndo?: () => void} = {},
): boolean {
  const value = progressDocument.value;
  const before = {done: value.done[step.id], storyStepId: value.storyStepId};
  if (done) {
    value.done[step.id] = Date.now();
    value.storyStepId = storyStepAfterDone(value, step);
  } else delete value.done[step.id];
  touch();
  haptic();
  // finishing a chapter's last mission: the celebration
  const finishedChapter = stepById(before.storyStepId).chapter;
  const celebrate = done && finishedChapter != null && (stepById(value.storyStepId).chapter ?? 0) > finishedChapter;
  // the celebration says what's next itself; marking it not done again is the undo
  if (celebrate) navigator.push({screen: 'chapterDone', chapter: finishedChapter});
  if (!offerUndo || celebrate) return celebrate;
  const movedOn = value.storyStepId !== before.storyStepId;
  toast(
    done ? (movedOn ? 'Story moves on: ' + shortTitle(stepById(value.storyStepId)) : 'Marked done') : 'Marked not done',
    {
      actionLabel: 'Undo',
      onAction: () => {
        if (before.done === undefined) delete value.done[step.id];
        else value.done[step.id] = before.done;
        value.storyStepId = before.storyStepId;
        onUndo?.();
      },
    },
  );
  return false;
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

/** replaces progress with a backup (this app's, or the Mac guide's progress.json); throws a readable Error */
export function restoreBackup(text: string) {
  const restored = readBackup(text);
  const before = {
    progress: $state.snapshot(progressDocument.value),
    preferences: $state.snapshot(preferencesDocument.value),
  };
  progressDocument.value = restored.progress;
  preferencesDocument.value = restored.preferences;
  touch();
  const count = Object.keys(restored.progress.done).length;
  toast(`Restored: ${count} steps done`, {
    actionLabel: 'Undo',
    onAction: () => {
      progressDocument.value = before.progress;
      preferencesDocument.value = before.preferences;
    },
  });
}
